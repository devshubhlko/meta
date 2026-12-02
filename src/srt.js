import fs from 'node:fs';

/**
 * Convert SRT timestamp (HH:MM:SS,mmm) to seconds.
 */
function parseTimestamp(ts) {
  const match = ts.trim().match(/^(\d{2}):(\d{2}):(\d{2})[,.](\d{3})$/);
  if (!match) {
    throw new Error(`Invalid SRT timestamp: "${ts}"`);
  }
  const [, h, m, s, ms] = match;
  return Number(h) * 3600 + Number(m) * 60 + Number(s) + Number(ms) / 1000;
}

/**
 * Parse inline style tags like {gold:Khayaal} or {bold:KISI KA}.
 * Returns null if no tags are found.
 */
function parseTaggedText(rawText) {
  const tagRegex = /\{(bold|script|gold|serif|muted|white):([^}]+)\}/g;
  if (!tagRegex.test(rawText)) return null;

  tagRegex.lastIndex = 0;
  const lines = rawText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  return lines.map((line) => {
    const tokens = [];
    let lastIdx = 0;
    let match;
    while ((match = tagRegex.exec(line)) !== null) {
      if (match.index > lastIdx) {
        const plain = line.slice(lastIdx, match.index).trim();
        if (plain) tokens.push({ text: plain, style: 'serif' });
      }
      const style = match[1] === 'gold' ? 'script' : match[1] === 'white' ? 'bold' : match[1];
      tokens.push({ text: match[2].trim(), style });
      lastIdx = tagRegex.lastIndex;
    }
    if (lastIdx < line.length) {
      const rest = line.slice(lastIdx).trim();
      if (rest) tokens.push({ text: rest, style: 'serif' });
    }
    return tokens;
  });
}

/**
 * Automatically split plain lyric text into a stylish mixed-typography layout
 * inspired by kinetic lyric videos (condensed uppercase + script gold + serif).
 */
function autoStyleText(rawText) {
  const clean = rawText.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
  const words = clean.split(' ').filter(Boolean);

  if (words.length <= 3) {
    return [[{ text: clean, style: 'bold' }]];
  }
  if (words.length <= 5) {
    const mid = Math.ceil(words.length / 2);
    return [
      [{ text: words.slice(0, mid).join(' '), style: 'serif' }],
      [{ text: words.slice(mid).join(' ').toUpperCase(), style: 'bold' }],
    ];
  }

  // 6+ words: 3 balanced rows
  const r1End = Math.max(1, Math.floor(words.length / 3));
  const r2End = Math.max(r1End + 1, Math.floor((words.length * 2) / 3));

  const row1 = [{ text: words.slice(0, r1End).join(' '), style: 'serif' }];
  const row2 = [{ text: words.slice(r1End, r2End).join(' ').toUpperCase(), style: 'bold' }];
  const row3Text = words.slice(r2End).join(' ');
  const rows = [row1, row2];
  if (row3Text) rows.push([{ text: row3Text, style: 'muted' }]);

  return rows;
}

/**
 * Parse an SRT file into timed, styled lyric cues.
 */
export function parseSrt(filePath) {
  const content = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '');
  const blocks = content.trim().split(/\r?\n\s*\r?\n/);
  const cues = [];

  for (const block of blocks) {
    const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length < 2) continue;

    const timeLineIdx = lines[0].includes('-->') ? 0 : 1;
    const timeLine = lines[timeLineIdx];
    if (!timeLine || !timeLine.includes('-->')) continue;

    const [startStr, endStr] = timeLine.split('-->');
    const start = parseTimestamp(startStr);
    const end = parseTimestamp(endStr);
    const rawText = lines.slice(timeLineIdx + 1).join('\n');

    const rows = parseTaggedText(rawText) ?? autoStyleText(rawText);
    cues.push({ start, end, rawText, rows });
  }

  return cues;
}
