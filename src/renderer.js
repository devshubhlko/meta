import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { TEMPLATE_PACK } from './templates.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FONTS_DIR = path.resolve(__dirname, '..', 'fonts');

let fontsRegistered = false;

export function registerFonts() {
  if (fontsRegistered) return;
  GlobalFonts.registerFromPath(path.join(FONTS_DIR, 'BebasNeue-Regular.ttf'), 'BebasNeue');
  GlobalFonts.registerFromPath(path.join(FONTS_DIR, 'GreatVibes-Regular.ttf'), 'GreatVibes');
  GlobalFonts.registerFromPath(path.join(FONTS_DIR, 'PlayfairDisplay-Bold.ttf'), 'PlayfairDisplay');
  GlobalFonts.registerFromPath(path.join(FONTS_DIR, 'Montserrat-SemiBold.ttf'), 'Montserrat');
  GlobalFonts.registerFromPath(path.join(FONTS_DIR, 'NotoSansDevanagari-Bold.ttf'), 'NotoSansDevanagari');
  GlobalFonts.registerFromPath(path.join(FONTS_DIR, 'Kalam-Regular.ttf'), 'Kalam');
  fontsRegistered = true;
}

const TEMPLATES = {
  'classic-gold': {
    bg: '#000000',
    glow: 'rgba(32, 24, 16, 0.28)',
    bold: { fontFamily: 'BebasNeue', sizeRatio: 0.115, color: '#FFFFFF', shadow: null, boxBg: null, underline: null },
    serif: { fontFamily: 'PlayfairDisplay', sizeRatio: 0.068, color: '#DCDCDC', shadow: null, boxBg: null, underline: null },
    script: { fontFamily: 'GreatVibes', sizeRatio: 0.135, color: '#D4944A', shadow: 'rgba(212, 148, 74, 0.35)', boxBg: null, underline: null },
    muted: { fontFamily: 'PlayfairDisplay', sizeRatio: 0.068, color: '#9A9A9A', shadow: null, boxBg: null, underline: null },
  },
  'lime-punch': {
    bg: '#070B14',
    glow: 'rgba(163, 230, 53, 0.12)',
    bold: { fontFamily: 'BebasNeue', sizeRatio: 0.16, color: '#A3E635', shadow: 'rgba(0,0,0,0.6)', boxBg: null, underline: null },
    serif: { fontFamily: 'GreatVibes', sizeRatio: 0.085, color: '#FFFFFF', shadow: 'rgba(0,0,0,0.7)', boxBg: null, underline: null },
    script: { fontFamily: 'BebasNeue', sizeRatio: 0.16, color: '#A3E635', shadow: 'rgba(0,0,0,0.6)', boxBg: null, underline: null },
    muted: { fontFamily: 'Montserrat', sizeRatio: 0.055, color: '#E4E4E7', shadow: null, boxBg: null, underline: null },
  },
  'box-highlight': {
    bg: '#090D16',
    glow: 'rgba(239, 68, 68, 0.10)',
    bold: { fontFamily: 'Montserrat', sizeRatio: 0.072, color: '#111111', shadow: null, boxBg: '#EAB308', underline: null },
    serif: { fontFamily: 'Montserrat', sizeRatio: 0.072, color: '#FFFFFF', shadow: null, boxBg: '#EF4444', underline: null },
    script: { fontFamily: 'Montserrat', sizeRatio: 0.078, color: '#FFFFFF', shadow: null, boxBg: '#EF4444', underline: null },
    muted: { fontFamily: 'Montserrat', sizeRatio: 0.065, color: '#FFFFFF', shadow: null, boxBg: '#78350F', underline: null },
  },
  'editorial-serif': {
    bg: '#080B12',
    glow: 'rgba(255, 255, 255, 0.08)',
    bold: { fontFamily: 'PlayfairDisplay', sizeRatio: 0.13, color: '#FFFFFF', shadow: null, boxBg: null, underline: null },
    serif: { fontFamily: 'Montserrat', sizeRatio: 0.048, color: '#E4E4E7', shadow: null, boxBg: null, underline: null },
    script: { fontFamily: 'PlayfairDisplay', sizeRatio: 0.13, color: '#FFFFFF', shadow: null, boxBg: null, underline: null },
    muted: { fontFamily: 'Montserrat', sizeRatio: 0.048, color: '#A1A1AA', shadow: null, boxBg: null, underline: null },
  },
  'neon-underline': {
    bg: '#070B14',
    glow: 'rgba(249, 115, 22, 0.12)',
    bold: { fontFamily: 'Montserrat', sizeRatio: 0.085, color: '#FFFFFF', shadow: null, boxBg: null, underline: '#A3E635' },
    serif: { fontFamily: 'PlayfairDisplay', sizeRatio: 0.068, color: '#E4E4E7', shadow: null, boxBg: null, underline: null },
    script: { fontFamily: 'BebasNeue', sizeRatio: 0.135, color: '#111111', shadow: null, boxBg: '#F97316', underline: null },
    muted: { fontFamily: 'Montserrat', sizeRatio: 0.058, color: '#FFFFFF', shadow: null, boxBg: null, underline: null },
  },
  'amber-stack': {
    bg: '#090D16',
    glow: 'rgba(251, 191, 36, 0.12)',
    bold: { fontFamily: 'BebasNeue', sizeRatio: 0.145, color: '#FBBF24', shadow: 'rgba(0,0,0,0.6)', boxBg: null, underline: null },
    serif: { fontFamily: 'GreatVibes', sizeRatio: 0.08, color: '#FFFFFF', shadow: 'rgba(0,0,0,0.6)', boxBg: null, underline: null },
    script: { fontFamily: 'BebasNeue', sizeRatio: 0.145, color: '#FBBF24', shadow: 'rgba(0,0,0,0.6)', boxBg: null, underline: null },
    muted: { fontFamily: 'GreatVibes', sizeRatio: 0.075, color: '#F4F4F5', shadow: null, boxBg: null, underline: null },
  },
  'white-brush': {
    bg: '#FAFAFA',
    glow: 'rgba(239, 68, 68, 0.06)',
    bold: { fontFamily: 'PlayfairDisplay', sizeRatio: 0.13, color: '#111111', shadow: null, boxBg: null, underline: null },
    serif: { fontFamily: 'PlayfairDisplay', sizeRatio: 0.11, color: '#111111', shadow: null, boxBg: null, underline: null },
    script: { fontFamily: 'Kalam', sizeRatio: 0.095, color: '#111111', shadow: null, boxBg: '#EF4444', underline: null },
    muted: { fontFamily: 'Kalam', sizeRatio: 0.085, color: '#111111', shadow: null, boxBg: '#EF4444', underline: null },
  },
  'red-impact': {
    bg: '#070B14',
    glow: 'rgba(239, 68, 68, 0.14)',
    bold: { fontFamily: 'BebasNeue', sizeRatio: 0.16, color: '#EF4444', shadow: 'rgba(0,0,0,0.6)', boxBg: null, underline: null },
    serif: { fontFamily: 'GreatVibes', sizeRatio: 0.085, color: '#FACC15', shadow: null, boxBg: null, underline: null },
    script: { fontFamily: 'GreatVibes', sizeRatio: 0.095, color: '#FACC15', shadow: null, boxBg: null, underline: null },
    muted: { fontFamily: 'Montserrat', sizeRatio: 0.055, color: '#E4E4E7', shadow: null, boxBg: null, underline: null },
  },
  'hindi-poetic': {
    bg: '#8E8CE8',
    glow: 'rgba(255, 255, 255, 0.18)',
    bold: { fontFamily: 'Kalam', sizeRatio: 0.088, color: '#111111', shadow: null, boxBg: null, underline: null },
    serif: { fontFamily: 'Kalam', sizeRatio: 0.088, color: '#111111', shadow: null, boxBg: null, underline: null },
    script: { fontFamily: 'Kalam', sizeRatio: 0.088, color: '#111111', shadow: null, boxBg: null, underline: null },
    muted: { fontFamily: 'Kalam', sizeRatio: 0.088, color: '#111111', shadow: null, boxBg: null, underline: null },
  },
  'desi-kalakaar': {
    bg: '#000000',
    glow: 'rgba(245, 158, 11, 0.10)',
    bold: { fontFamily: 'Montserrat', sizeRatio: 0.11, color: '#F59E0B', shadow: 'rgba(245, 158, 11, 0.75)', boxBg: null, underline: null },
    serif: { fontFamily: 'Montserrat', sizeRatio: 0.068, color: '#FFFFFF', shadow: 'rgba(255, 255, 255, 0.65)', boxBg: null, underline: null },
    script: { fontFamily: 'Montserrat', sizeRatio: 0.11, color: '#F59E0B', shadow: 'rgba(245, 158, 11, 0.75)', boxBg: null, underline: null },
    muted: { fontFamily: 'Montserrat', sizeRatio: 0.062, color: '#FFFFFF', shadow: 'rgba(255, 255, 255, 0.5)', boxBg: null, underline: null },
  },
};

function getFontFamily(tok, cfg) {
  if (/[\u0900-\u097F]/.test(tok.text)) {
    return tok.style === 'script' ? 'Kalam' : 'NotoSansDevanagari';
  }
  return cfg.fontFamily;
}

function easeOutCubic(t) {
  return 1 - Math.pow(1 - Math.max(0, Math.min(1, t)), 3);
}

/**
 * Create a reusable frame renderer for a given resolution.
 */
const COMBO_POOLS = {
  'combo-kinetic': ['rise', 'pop', 'pan', 'stomp'],
  'combo-energy': ['stomp', 'bounce', 'burst', 'neon'],
  'combo-editorial': ['fade', 'clarify', 'rise', 'spread'],
  'combo-playful': ['bounce', 'roll', 'skate', 'tumble'],
  'combo-random': ['rise', 'pop', 'pan', 'stomp', 'bounce', 'blur', 'neon', 'roll', 'skate', 'merge'],
};

function resolveEffect(rawAnim, seedIdx) {
  const pool = COMBO_POOLS[rawAnim];
  if (!pool) return rawAnim;
  return pool[Math.abs(seedIdx) % pool.length];
}

export async function createRenderer(width, height, templateName = 'classic-gold', bgImagePath = null, captionX = 0.5, captionY = 0.5, bgOverlay = false, colorR1 = '', colorR2 = '', colorR3 = '', customBgColor = '', customBoxColor = '', fontScale = 1.0, animation = 'rise', textFlow = 'word-by-word', customFont = '', customBold = false, customItalic = false, transparentBg = false, swFontMode = 'custom', swEnFont = '', swHiFont = '', swEnFontUrl = '', swHiFontUrl = '', customFontUrl = '') {
  registerFonts();
  const ensureRemoteFont = async (name, url) => {
    if (!name || !url) return;
    const safeName = name.replace(/[^a-zA-Z0-9_-]/g, '_');
    const fontPath = path.join(FONTS_DIR, `${safeName}.ttf`);
    if (!fs.existsSync(fontPath)) {
      const res = await fetch(url);
      if (res.ok) {
        const buf = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(fontPath, buf);
      }
    }
    if (fs.existsSync(fontPath)) {
      GlobalFonts.registerFromPath(fontPath, name);
    }
  };
  await ensureRemoteFont(customFont, customFontUrl);
  await ensureRemoteFont(swEnFont, swEnFontUrl);
  await ensureRemoteFont(swHiFont, swHiFontUrl);
  const packTpl = TEMPLATE_PACK[templateName];
  const baseTpl = packTpl
    ? { bg: packTpl.bg, glow: packTpl.glow, serif: packTpl.r1, bold: packTpl.r2, script: packTpl.r2, muted: packTpl.r3 }
    : (TEMPLATES[templateName] || TEMPLATES['classic-gold']);
  const tpl = {
    ...baseTpl,
    bg: customBgColor || baseTpl.bg,
    serif: colorR1 ? { ...baseTpl.serif, color: colorR1 } : baseTpl.serif,
    bold: colorR2 ? { ...baseTpl.bold, color: colorR2 } : baseTpl.bold,
    script: colorR2 ? { ...baseTpl.script, color: colorR2 } : baseTpl.script,
    muted: colorR3 ? { ...baseTpl.muted, color: colorR3 } : baseTpl.muted,
  };
  const bgImg = bgImagePath ? await loadImage(bgImagePath).catch(() => null) : null;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const baseUnit = Math.min(width, height);

  return function renderFrame(cue, timeSec, raw = false) {
    // 1. Background (transparent for BG video overlay, optional image, or solid + radial vignette)
    if (transparentBg) {
      ctx.clearRect(0, 0, width, height);
      if (bgOverlay) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
        ctx.fillRect(0, 0, width, height);
      }
    } else if (bgImg) {
      const scale = Math.max(width / bgImg.width, height / bgImg.height);
      const dw = bgImg.width * scale;
      const dh = bgImg.height * scale;
      ctx.drawImage(bgImg, (width - dw) / 2, (height - dh) / 2, dw, dh);
      if (bgOverlay) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
        ctx.fillRect(0, 0, width, height);
      }
    } else {
      ctx.fillStyle = tpl.bg;
      ctx.fillRect(0, 0, width, height);

      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        baseUnit * 0.05,
        width * 0.5,
        height * 0.5,
        Math.max(width, height) * 0.65
      );
      grad.addColorStop(0, tpl.glow);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    if (!cue) {
      return raw ? canvas.data() : canvas.toBuffer('image/png');
    }

    const cueDuration = Math.max(0.2, cue.end - cue.start);
    const elapsed = timeSec - cue.start;
    const remaining = cue.end - timeSec;

    // Fade-out over the last 0.25s of the cue
    const fadeOutDuration = Math.min(0.25, cueDuration * 0.25);
    const globalAlpha = remaining < fadeOutDuration ? easeOutCubic(remaining / fadeOutDuration) : 1;

    let rows = cue.rows;
    if (textFlow === 'single-word') {
      const allWords = [];
      cue.rows.forEach((tokens) => {
        tokens.forEach((tok) => {
          tok.text.split(/\s+/).filter(Boolean).forEach((w) => {
            allWords.push({ text: w, style: tok.style });
          });
        });
      });
      if (allWords.length > 0) {
        const progress = Math.max(0, Math.min(0.999, elapsed / cueDuration));
        const wordIdx = Math.floor(progress * allWords.length);
        const chosen = allWords[wordIdx];
        const isHiWord = /[\u0900-\u097F]/.test(chosen.text);
        let swFont = '';
        if (swFontMode === 'mixed') {
          const pool = isHiWord
            ? ['NotoSansDevanagari', 'Kalam', 'BebasNeue', 'Montserrat', 'PlayfairDisplay', 'GreatVibes']
            : ['BebasNeue', 'GreatVibes', 'PlayfairDisplay', 'Montserrat', 'Kalam', 'NotoSansDevanagari'];
          const seed = Math.abs(Math.round(cue.start * 100) + wordIdx * 31);
          swFont = pool[seed % pool.length];
        } else if (isHiWord && swHiFont) {
          swFont = swHiFont;
        } else if (!isHiWord && swEnFont) {
          swFont = swEnFont;
        }
        rows = [[{ text: chosen.text, style: chosen.style, swFont }]];
      }
    }
    const ROW_KEYS = ['serif', 'bold', 'muted'];
    const rowMetrics = rows.map((tokens, rowIdx) => {
      let rowWidth = 0;
      let maxHeight = 0;
      const rowKey = ROW_KEYS[rowIdx] || 'muted';
      const measuredTokens = tokens.map((tok, idx) => {
        const cfg = tpl[rowKey] || tpl.serif;
        const fontFamily = tok.swFont || customFont || getFontFamily(tok, cfg);
        const fontSize = Math.round(baseUnit * cfg.sizeRatio * fontScale);
        const weight = customBold ? '800 ' : (fontFamily === 'Montserrat' ? '800 ' : fontFamily === 'PlayfairDisplay' || fontFamily === 'NotoSansDevanagari' ? '700 ' : '');
        const italic = customItalic ? 'italic ' : '';
        ctx.font = `${italic}${weight}${fontSize}px ${fontFamily}`;
        const metrics = ctx.measureText(tok.text);
        const gap = idx > 0 ? fontSize * 0.35 : 0;
        rowWidth += gap + metrics.width;
        maxHeight = Math.max(maxHeight, fontSize);
        return { ...tok, cfg, fontFamily, fontSize, width: metrics.width, gap };
      });
      return { tokens: measuredTokens, rowWidth, maxHeight };
    });

    // Scale down if widest row exceeds 86% of canvas width
    const maxRowWidth = Math.max(...rowMetrics.map((r) => r.rowWidth), 1);
    const fitScale = Math.min(1, (width * 0.86) / maxRowWidth);

    const lineGap = baseUnit * 0.004 * fitScale;
    const totalHeight =
      rowMetrics.reduce((sum, r) => sum + r.maxHeight * fitScale, 0) +
      lineGap * Math.max(0, rowMetrics.length - 1);

    let currentY = height * captionY - totalHeight / 2;
    let globalWordIdx = 0;
    const totalWords = rowMetrics.reduce(
      (sum, r) => sum + r.tokens.reduce((s, t) => s + t.text.split(/\s+/).filter(Boolean).length, 0),
      0
    ) || 1;

    rowMetrics.forEach((row, rowIdx) => {
      const rowHeight = row.maxHeight * fitScale;
      const isWordByWord = textFlow === 'word-by-word';
      const p = easeOutCubic(elapsed / 0.36);
      const alpha = globalAlpha * p;
      const anim = resolveEffect(animation, rowIdx + Math.floor(cue.start));

      let offsetX = 0;
      let offsetY = 0;
      let animScale = 1;
      if (!isWordByWord) {
        if (anim === 'rise' || anim === 'baseline') offsetY = (1 - p) * (baseUnit * 0.03);
        else if (anim === 'pan' || anim === 'drift' || anim === 'wipe') offsetX = (1 - p) * (-baseUnit * 0.05);
        else if (anim === 'merge') offsetX = (rowIdx % 2 === 0 ? -1 : 1) * (1 - p) * (baseUnit * 0.06);
        else if (anim === 'pop' || anim === 'burst') animScale = 0.72 + 0.28 * p;
        else if (anim === 'stomp') animScale = 1.4 - 0.4 * p;
        else if (anim === 'bounce') offsetY = -Math.abs(Math.sin(p * Math.PI * 1.5)) * (1 - p) * (baseUnit * 0.035);
      }

      let cursorX = width * captionX - (row.rowWidth * fitScale) / 2 + offsetX;
      const baselineY = currentY + rowHeight * 0.82 + offsetY;

      for (const tok of row.tokens) {
        cursorX += tok.gap * fitScale;
        const scaledSize = Math.round(tok.fontSize * fitScale * animScale);
        const weight = customBold ? '800 ' : (tok.fontFamily === 'Montserrat' ? '800 ' : tok.fontFamily === 'PlayfairDisplay' || tok.fontFamily === 'NotoSansDevanagari' ? '700 ' : '');
        const italic = customItalic ? 'italic ' : '';

        if (!isWordByWord) {
          ctx.save();
          ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
          ctx.font = `${italic}${weight}${scaledSize}px ${tok.fontFamily}`;

          let drawText = tok.text;
          if ((anim === 'typewriter' || anim === 'block') && cueDuration > 0.2) {
            const chars = Math.max(1, Math.ceil(tok.text.length * Math.min(1, elapsed / (cueDuration * 0.65))));
            drawText = tok.text.slice(0, chars);
          }

          if (tok.cfg.boxBg) {
            const padX = scaledSize * 0.28;
            const padY = scaledSize * 0.16;
            ctx.fillStyle = customBoxColor || tok.cfg.boxBg;
            ctx.fillRect(cursorX - padX * 0.3, baselineY - scaledSize * 0.84 - padY * 0.2, tok.width * fitScale + padX * 1.1, scaledSize * 1.05 + padY * 0.5);
          }

          ctx.fillStyle = tok.cfg.color;
          if (anim === 'neon') {
            ctx.shadowColor = tok.cfg.color;
            ctx.shadowBlur = Math.round(scaledSize * 0.3 * p);
          } else if (tok.cfg.shadow) {
            ctx.shadowColor = tok.cfg.shadow;
            ctx.shadowBlur = Math.round(scaledSize * 0.22);
          }
          ctx.fillText(drawText, cursorX, baselineY);

          if (tok.cfg.underline) {
            ctx.fillStyle = customBoxColor || tok.cfg.underline;
            ctx.fillRect(cursorX, baselineY + scaledSize * 0.12, tok.width * fitScale, Math.max(3, scaledSize * 0.09));
          }
          ctx.restore();
          cursorX += tok.width * fitScale;
        } else {
          ctx.font = `${italic}${weight}${scaledSize}px ${tok.fontFamily}`;
          const spaceW = ctx.measureText(' ').width;
          const words = tok.text.split(/\s+/).filter(Boolean);
          let wx = cursorX;
          for (const wText of words) {
            const wWidth = ctx.measureText(wText).width;
            const wordStart = (globalWordIdx / totalWords) * (cueDuration * 0.8);
            const wp = easeOutCubic((elapsed - wordStart) / 0.24);
            if (wp > 0.01) {
              const wAnim = resolveEffect(animation, globalWordIdx);
              let ox = 0;
              let oy = 0;
              let wScale = 1;
              let wRot = 0;
              if (wAnim === 'rise' || wAnim === 'baseline') oy = (1 - wp) * (baseUnit * 0.025);
              else if (wAnim === 'pan' || wAnim === 'drift' || wAnim === 'wipe') ox = (1 - wp) * (-baseUnit * 0.035);
              else if (wAnim === 'merge') ox = (globalWordIdx % 2 === 0 ? -1 : 1) * (1 - wp) * (baseUnit * 0.045);
              else if (wAnim === 'pop' || wAnim === 'burst') wScale = 0.65 + 0.35 * wp;
              else if (wAnim === 'stomp') wScale = 1.45 - 0.45 * wp;
              else if (wAnim === 'bounce') oy = -Math.abs(Math.sin(wp * Math.PI * 1.5)) * (1 - wp) * (baseUnit * 0.03);
              else if (wAnim === 'roll' || wAnim === 'tumble' || wAnim === 'scrapbook') wRot = (1 - wp) * -0.18;

              ctx.save();
              ctx.globalAlpha = Math.max(0, Math.min(1, wp * globalAlpha));
              ctx.translate(wx + ox + wWidth / 2, baselineY + oy);
              if (wRot) ctx.rotate(wRot);
              if (wScale !== 1) ctx.scale(wScale, wScale);

              if (tok.cfg.boxBg) {
                const padX = scaledSize * 0.22;
                const padY = scaledSize * 0.16;
                ctx.fillStyle = customBoxColor || tok.cfg.boxBg;
                ctx.fillRect(-wWidth / 2 - padX * 0.3, -scaledSize * 0.84 - padY * 0.2, wWidth + padX * 1.1, scaledSize * 1.05 + padY * 0.5);
              }
              ctx.fillStyle = tok.cfg.color;
              if (wAnim === 'neon') {
                ctx.shadowColor = tok.cfg.color;
                ctx.shadowBlur = Math.round(scaledSize * 0.3 * wp);
              } else if (tok.cfg.shadow) {
                ctx.shadowColor = tok.cfg.shadow;
                ctx.shadowBlur = Math.round(scaledSize * 0.22);
              }
              let wDraw = wText;
              if (wAnim === 'typewriter' || wAnim === 'block') {
                wDraw = wText.slice(0, Math.max(1, Math.ceil(wText.length * wp)));
              }
              ctx.fillText(wDraw, -wWidth / 2, 0);
              if (tok.cfg.underline) {
                ctx.fillStyle = customBoxColor || tok.cfg.underline;
                ctx.fillRect(-wWidth / 2, scaledSize * 0.12, wWidth, Math.max(3, scaledSize * 0.09));
              }
              ctx.restore();
            }
            wx += wWidth + spaceW;
            globalWordIdx++;
          }
          cursorX += tok.width * fitScale;
        }
      }

      currentY += rowHeight + lineGap;
    });

    return raw ? canvas.data() : canvas.toBuffer('image/png');
  };
}
