import express from 'express';
import multer from 'multer';
import youtubedl from 'yt-dlp-exec';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { parseSrt } from './srt.js';
import { createRenderer } from './renderer.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const UPLOAD_DIR = path.join(ROOT_DIR, 'uploads');
const OUTPUT_DIR = path.join(ROOT_DIR, 'output');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(OUTPUT_DIR, { recursive: true });

const app = express();
const upload = multer({ dest: UPLOAD_DIR });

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

async function generateVideo({ srtPath, audioPath, outPath, aspect = '16:9', fps = 24, maxDuration = 0, startTime = 0, endTime = 0, template = 'classic-gold', bgImagePath = null, bgVideoPath = null, captionX = 0.5, captionY = 0.5, bgOverlay = false, colorR1 = '', colorR2 = '', colorR3 = '', customBoxColor = '', customBgColor = '', fontScale = 1.0, animation = 'rise', textFlow = 'word-by-word', customFont = '', customFontUrl = '', customBold = false, customItalic = false, swFontMode = 'custom', swEnFont = '', swHiFont = '', swEnFontUrl = '', swHiFontUrl = '' }) {
  const preset = ASPECT_PRESETS[aspect] || ASPECT_PRESETS['16:9'];
  const cues = parseSrt(srtPath);
  if (cues.length === 0) {
    throw new Error('No valid cues found in SRT.');
  }

  const audioDuration = getAudioDuration(audioPath);
  const lastCueEnd = Math.max(...cues.map((c) => c.end));
  const fullDuration = audioDuration ?? lastCueEnd + 1;

  const clipStart = Math.max(0, startTime || 0);
  let clipEnd = endTime > clipStart ? Math.min(endTime, fullDuration) : fullDuration;
  if (maxDuration > 0 && endTime <= clipStart) {
    clipEnd = Math.min(fullDuration, clipStart + maxDuration);
  }
  const totalDuration = Math.max(1, clipEnd - clipStart);
  const totalFrames = Math.ceil(totalDuration * fps);

  const renderFrame = await createRenderer(preset.width, preset.height, template, bgImagePath, captionX, captionY, bgOverlay, colorR1, colorR2, colorR3, customBgColor, customBoxColor, fontScale, animation, textFlow, customFont, customBold, customItalic, Boolean(bgVideoPath), swFontMode, swEnFont, swHiFont, swEnFontUrl, swHiFontUrl, customFontUrl);

  const ffmpegArgs = bgVideoPath
    ? [
        '-y',
        '-stream_loop', '-1',
        '-i', bgVideoPath,
        '-f', 'rawvideo',
        '-pix_fmt', 'rgba',
        '-s', `${preset.width}x${preset.height}`,
        '-r', String(fps),
        '-i', '-',
        ...(clipStart > 0 ? ['-ss', String(clipStart)] : []),
        '-i', audioPath,
        '-filter_complex', `[0:v]scale=${preset.width}:${preset.height}:force_original_aspect_ratio=increase,crop=${preset.width}:${preset.height},setsar=1[bg];[bg][1:v]overlay=0:0:shortest=1[v]`,
        '-map', '[v]',
        '-map', '2:a',
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-crf', '17',
        '-pix_fmt', 'yuv420p',
        '-c:a', 'aac',
        '-b:a', '192k',
        '-shortest',
        outPath,
      ]
    : [
        '-y',
        '-f', 'rawvideo',
        '-pix_fmt', 'rgba',
        '-s', `${preset.width}x${preset.height}`,
        '-r', String(fps),
        '-i', '-',
        ...(clipStart > 0 ? ['-ss', String(clipStart)] : []),
        '-i', audioPath,
        '-c:v', 'libx264',
        '-preset', 'medium',
        '-crf', '17',
        '-pix_fmt', 'yuv420p',
        '-c:a', 'aac',
        '-b:a', '192k',
        '-shortest',
        outPath,
      ];

  const ffmpeg = spawn('ffmpeg', ffmpegArgs, { stdio: ['pipe', 'ignore', 'pipe'] });
  let ffmpegErr = '';
  ffmpeg.stderr.on('data', (chunk) => {
    ffmpegErr += chunk.toString();
  });

  const exitPromise = new Promise((resolve, reject) => {
    ffmpeg.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`FFmpeg failed (code ${code}): ${ffmpegErr.slice(-500)}`));
    });
  });

  let cueIdx = 0;
  for (let frame = 0; frame < totalFrames; frame++) {
    const t = clipStart + frame / fps;
    while (cueIdx < cues.length && cues[cueIdx].end < t) {
      cueIdx++;
    }
    const activeCue =
      cueIdx < cues.length && t >= cues[cueIdx].start && t <= cues[cueIdx].end
        ? cues[cueIdx]
        : null;

    const rawBuffer = renderFrame(activeCue, t, true);
    if (!ffmpeg.stdin.write(rawBuffer)) {
      await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
    }
    if (frame % (fps * 5) === 0) {
      console.log(`Rendering: ${Math.round(((frame + 1) / totalFrames) * 100)}%`);
    }
  }

  ffmpeg.stdin.end();
  await exitPromise;
}

app.use(express.static(PUBLIC_DIR));
app.use('/output', express.static(OUTPUT_DIR));
app.use('/uploads', express.static(UPLOAD_DIR));

app.get('/api/itunes-search', async (req, res) => {
  const term = req.query.term?.toString().trim();
  if (!term) return res.json({ results: [] });
  try {
    const r = await fetch('https://itunes.apple.com/search?entity=song&limit=8&term=' + encodeURIComponent(term));
    const data = await r.json();
    res.json(data);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/yt-search', async (req, res) => {
  const q = req.query.q?.toString().trim();
  if (!q) return res.json([]);
  try {
    const info = await youtubedl(`ytsearch5:${q}`, {
      dumpSingleJson: true,
      flatPlaylist: true,
      noWarnings: true,
    });
    const entries = (info.entries || []).map((e) => ({
      id: e.id,
      title: e.title,
      channel: e.uploader || e.channel || '',
      thumb: `https://i.ytimg.com/vi/${e.id}/hqdefault.jpg`,
      url: `https://www.youtube.com/watch?v=${e.id}`,
    }));
    res.json(entries);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/yt-captions', async (req, res) => {
  const url = req.query.url?.toString().trim();
  if (!url) return res.status(400).json({ error: 'URL required' });
  const base = path.join(UPLOAD_DIR, `cap-${Date.now()}`);
  try {
    await youtubedl(url, {
      skipDownload: true,
      writeSub: true,
      writeAutoSub: true,
      subFormat: 'srt',
      subLang: 'hi,en',
      output: base,
      noWarnings: true,
    });
    const dirFiles = fs.readdirSync(UPLOAD_DIR);
    const capFile = dirFiles.find((f) => f.startsWith(path.basename(base)) && f.endsWith('.srt'));
    if (!capFile) return res.json({ srt: '' });
    const fullPath = path.join(UPLOAD_DIR, capFile);
    const srt = fs.readFileSync(fullPath, 'utf8');
    fs.rmSync(fullPath, { force: true });
    res.json({ srt });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/audio-preview', async (req, res) => {
  const q = req.query.q?.toString().trim();
  if (!q) return res.status(400).json({ error: 'Query required' });
  try {
    const isUrl = /^https?:\/\//i.test(q);
    const target = isUrl ? q : `ytsearch1:${q}`;
    const id = `preview-${Date.now()}`;
    const dlBase = path.join(UPLOAD_DIR, id);
    await youtubedl(target, {
      extractAudio: true,
      audioFormat: 'mp3',
      output: `${dlBase}.%(ext)s`,
      noPlaylist: true,
    });
    res.json({ audioUrl: `/uploads/${id}.mp3` });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/videos', (req, res) => {
  try {
    const files = fs
      .readdirSync(OUTPUT_DIR)
      .filter((f) => f.endsWith('.mp4'))
      .map((f) => {
        const stat = fs.statSync(path.join(OUTPUT_DIR, f));
        return { filename: f, url: `/output/${f}`, mtime: stat.mtimeMs };
      })
      .sort((a, b) => b.mtime - a.mtime);
    res.json(files);
  } catch {
    res.json([]);
  }
});

app.delete('/api/videos/:filename', (req, res) => {
  const safeName = path.basename(req.params.filename);
  const filePath = path.join(OUTPUT_DIR, safeName);
  if (!safeName.endsWith('.mp4') || !fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Video not found' });
  }
  try {
    fs.rmSync(filePath, { force: true });
    res.json({ deleted: safeName });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/clear-all', (req, res) => {
  try {
    for (const dir of [UPLOAD_DIR, OUTPUT_DIR]) {
      if (fs.existsSync(dir)) {
        for (const f of fs.readdirSync(dir)) {
          fs.rmSync(path.join(dir, f), { recursive: true, force: true });
        }
      }
    }
    res.json({ cleared: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post(
  '/api/generate',
  upload.fields([
    { name: 'srtFile', maxCount: 1 },
    { name: 'audioFile', maxCount: 1 },
    { name: 'bgImage', maxCount: 1 },
  ]),
  async (req, res) => {
    const audioFile = req.files?.audioFile?.[0];
    const srtFile = req.files?.srtFile?.[0];
    const bgImage = req.files?.bgImage?.[0];
    const srtText = req.body?.srtText?.trim();
    const audioQuery = req.body?.audioQuery?.trim();
    const aspect = req.body?.aspect || '16:9';
    const template = req.body?.template || 'classic-gold';
    const captionX = Math.max(0.1, Math.min(0.9, parseFloat(req.body?.captionX) || 0.5));
    const captionY = Math.max(0.1, Math.min(0.9, parseFloat(req.body?.captionY) || 0.5));
    const bgOverlay = req.body?.bgOverlay === 'on' || req.body?.bgOverlay === 'true';
    const colorR1 = req.body?.colorR1?.trim() || '';
    const colorR2 = req.body?.colorR2?.trim() || '';
    const colorR3 = req.body?.colorR3?.trim() || '';
    const customBoxColor = req.body?.customBoxColor?.trim() || '';
    const customBgColor = req.body?.customBgColor?.trim() || '';
    const fontScale = Math.max(0.5, Math.min(2.0, parseFloat(req.body?.fontScale) || 1.0));
    const animation = req.body?.animation || 'rise';
    const textFlow = req.body?.textFlow || 'word-by-word';
    const customFont = req.body?.customFont?.trim() || '';
    const customFontUrl = req.body?.customFontUrl?.trim() || '';
    const swFontMode = req.body?.swFontMode || 'custom';
    const swEnFont = req.body?.swEnFont?.trim() || '';
    const swHiFont = req.body?.swHiFont?.trim() || '';
    const swEnFontUrl = req.body?.swEnFontUrl?.trim() || '';
    const swHiFontUrl = req.body?.swHiFontUrl?.trim() || '';
    const customBold = req.body?.customBold === '1';
    const customItalic = req.body?.customItalic === '1';
    const maxDuration = Math.max(0, parseInt(req.body?.maxDuration, 10) || 0);
    const startTime = Math.max(0, parseFloat(req.body?.startTime) || 0);
    const endTime = Math.max(0, parseFloat(req.body?.endTime) || 0);

    if (!audioFile && !audioQuery) {
      return res.status(400).json({ error: 'Audio file ya YouTube URL / Song query zaroori hai.' });
    }
    if (!srtFile && !srtText) {
      return res.status(400).json({ error: 'Please upload an .srt file or paste SRT text.' });
    }

    let tempAudioPath = audioFile ? audioFile.path : null;
    const tempSrtPath = srtFile ? srtFile.path : path.join(UPLOAD_DIR, `paste-${Date.now()}.srt`);
    if (!srtFile && srtText) {
      fs.writeFileSync(tempSrtPath, srtText, 'utf8');
    }

    const outFilename = `lyrical-${Date.now()}.mp4`;
    const outPath = path.join(OUTPUT_DIR, outFilename);

    try {
      if (!tempAudioPath && audioQuery) {
        const isUrl = /^https?:\/\//i.test(audioQuery);
        const target = isUrl ? audioQuery : `ytsearch1:${audioQuery}`;
        const dlBase = path.join(UPLOAD_DIR, `yt-${Date.now()}`);
        await youtubedl(target, {
          extractAudio: true,
          audioFormat: 'mp3',
          output: `${dlBase}.%(ext)s`,
          noPlaylist: true,
        });
        tempAudioPath = `${dlBase}.mp3`;
      }

      const isBgVideo = bgImage && bgImage.mimetype && bgImage.mimetype.startsWith('video/');
      await generateVideo({
        srtPath: tempSrtPath,
        audioPath: tempAudioPath,
        outPath,
        aspect,
        template,
        bgImagePath: bgImage && !isBgVideo ? bgImage.path : null,
        bgVideoPath: isBgVideo ? bgImage.path : null,
        captionX,
        captionY,
        bgOverlay,
        colorR1,
        colorR2,
        colorR3,
        customBoxColor,
        customBgColor,
        fontScale,
        animation,
        textFlow,
        customFont,
        customFontUrl,
        swFontMode,
        swEnFont,
        swHiFont,
        swEnFontUrl,
        swHiFontUrl,
        customBold,
        customItalic,
        fps: 24,
        maxDuration,
        startTime,
        endTime,
      });
      res.json({ videoUrl: `/output/${outFilename}`, filename: outFilename });
    } catch (err) {
      res.status(500).json({ error: err.message });
    } finally {
      try { if (tempAudioPath) fs.rmSync(tempAudioPath, { force: true }); } catch {}
      try { if (bgImage) fs.rmSync(bgImage.path, { force: true }); } catch {}
      try { fs.rmSync(tempSrtPath, { force: true }); } catch {}
    }
  }
);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Lyrical Video Studio running at http://localhost:${PORT}`);
});
