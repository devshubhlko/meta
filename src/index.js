import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { parseSrt } from './srt.js';
import { createRenderer } from './renderer.js';

const ASPECT_PRESETS = {
  '16:9': { width: 1920, height: 1080 },
  '9:16': { width: 1080, height: 1920 },
  '1:1': { width: 1080, height: 1080 },
};

function getAudioDuration(audioPath) {
  try {
    const out = execFileSync(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', audioPath],
      { encoding: 'utf8' }
    );
    const sec = parseFloat(out.trim());
    return Number.isFinite(sec) ? sec : null;
  } catch {
    return null;
  }
}

function printUsage() {
  console.log(`
Stylish Lyrical Video Generator (Node.js + FFmpeg)

Usage:
  node src/index.js --srt <path.srt> --audio <path.mp3> [options]

Options:
  --srt <path>       Path to .srt subtitle/lyrics file (required)
  --audio <path>     Path to audio file (.mp3, .wav, .m4a, etc.) (required)
  --out <path>       Output .mp4 path (default: output/video.mp4)
  --aspect <ratio>   16:9 (default), 9:16 (Reels/Shorts), or 1:1
  --fps <number>     Frames per second (default: 30)
  --help             Show this help message
`);
}

async function main() {
  const { values } = parseArgs({
    options: {
      srt: { type: 'string' },
      audio: { type: 'string' },
      out: { type: 'string', default: 'output/video.mp4' },
      aspect: { type: 'string', default: '16:9' },
      fps: { type: 'string', default: '30' },
      help: { type: 'boolean', default: false },
    },
  });

  if (values.help || !values.srt || !values.audio) {
    printUsage();
    process.exit(values.help ? 0 : 1);
  }

  const srtPath = path.resolve(values.srt);
  const audioPath = path.resolve(values.audio);
  const outPath = path.resolve(values.out);
  const fps = Math.max(15, Math.min(60, parseInt(values.fps, 10) || 30));
  const preset = ASPECT_PRESETS[values.aspect] || ASPECT_PRESETS['16:9'];

  if (!fs.existsSync(srtPath)) {
    console.error(`SRT file not found: ${srtPath}`);
    process.exit(1);
  }
  if (!fs.existsSync(audioPath)) {
    console.error(`Audio file not found: ${audioPath}`);
    process.exit(1);
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });

  const cues = parseSrt(srtPath);
  if (cues.length === 0) {
    console.error('No valid cues found in SRT file.');
    process.exit(1);
  }

  const audioDuration = getAudioDuration(audioPath);
  const lastCueEnd = Math.max(...cues.map((c) => c.end));
  const totalDuration = audioDuration ?? lastCueEnd + 1;
  const totalFrames = Math.ceil(totalDuration * fps);

  console.log(`Loaded ${cues.length} lyric cues`);
  console.log(`Resolution: ${preset.width}x${preset.height} @ ${fps}fps | Duration: ${totalDuration.toFixed(2)}s (${totalFrames} frames)`);

  const renderFrame = createRenderer(preset.width, preset.height);

  const ffmpegArgs = [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'png',
    '-r', String(fps),
    '-i', '-',
    '-i', audioPath,
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    outPath,
  ];

  const ffmpeg = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'inherit', 'pipe'] });

  let ffmpegErr = '';
  ffmpeg.stderr.on('data', (chunk) => {
    ffmpegErr += chunk.toString();
  });

  const exitPromise = new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg exited with code ${code}\n${ffmpegErr.slice(-800)}`));
    });
  });

  let cueIdx = 0;
  for (let frame = 0; frame < totalFrames; frame++) {
    const t = frame / fps;
    while (cueIdx < cues.length && cues[cueIdx].end < t) {
      cueIdx++;
    }
    const activeCue =
      cueIdx < cues.length && t >= cues[cueIdx].start && t <= cues[cueIdx].end
        ? cues[cueIdx]
        : null;

    const pngBuffer = renderFrame(activeCue, t);
    const canContinue = ffmpeg.stdin.write(pngBuffer);
    if (!canContinue) {
      await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
    }

    if (frame % fps === 0 || frame === totalFrames - 1) {
      const pct = Math.round(((frame + 1) / totalFrames) * 100);
      process.stdout.write(`\rRendering: ${pct}% (${frame + 1}/${totalFrames} frames)`);
    }
  }

  ffmpeg.stdin.end();
  await exitPromise;
  console.log(`\nDone! Saved lyrical video to: ${outPath}`);
}

main().catch((err) => {
  console.error('\nError:', err.message);
  process.exit(1);
});
