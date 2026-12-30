import { poster } from "./visual-poster";
import type { Segment, VisualCard, VisualStudy, VisualSlide } from "./visual-study-types";

const W = 1080;
const H = 1920;
const M = 48;
const C = W - M * 2;
const colors = {
  background: "#f8f8ff", ink: "#21314b", muted: "#52667b", blue: "#1c5db4", orange: "#c25411",
  green: "#19734e", purple: "#7245a3", red: "#b12d42", line: "#e4e6e9", white: "#ffffff",
};

type TextStyle = { size: number; color?: string; rtl?: boolean; weight?: number };

const atlases = new Map<string, Promise<HTMLImageElement>>();
function loadAtlas(path: string) {
  const cached = atlases.get(path);
  if (cached) return cached;
  const request = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => { atlases.delete(path); reject(new Error("Illustration unavailable")); };
    image.src = `${process.env.NEXT_PUBLIC_BASE_PATH || ""}${path}`;
  });
  atlases.set(path, request);
  return request;
}

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number) {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function painter(ctx: CanvasRenderingContext2D, font: string, document: VisualStudy, slide: VisualSlide, page: number, atlas: HTMLImageElement) {
  function box(x: number, y: number, w: number, h: number, fill: string, radius = 30, border?: string) {
    rounded(ctx, x, y, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (border) { ctx.lineWidth = 3; ctx.strokeStyle = border; ctx.stroke(); }
  }

  function wrap(value: string, maxWidth: number) {
    const lines: string[] = [];
    let current = "";
    for (const word of value.split(/\s+/).filter(Boolean)) {
      const next = current ? `${current} ${word}` : word;
      if (ctx.measureText(next).width <= maxWidth) { current = next; continue; }
      if (current) { lines.push(current); current = ""; }
      for (const char of Array.from(word)) {
        if (current && ctx.measureText(current + char).width > maxWidth) { lines.push(current); current = ""; }
        current += char;
      }
    }
    if (current) lines.push(current);
    return lines;
  }

  function text(value: string, x: number, y: number, w: number, style: TextStyle, paint = true) {
    const { size, weight = 600, color = colors.ink, rtl = false } = style;
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.textAlign = rtl ? "right" : "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = color;
    const lines = wrap(value, w);
    const lineHeight = Math.ceil(size * 1.33);
    if (paint) lines.forEach((line, i) => ctx.fillText(line, rtl ? x + w : x, y + i * lineHeight));
    return lines.length * lineHeight;
  }

  function measure(value: string, w: number, style: TextStyle) { return text(value, 0, 0, w, style, false); }

  function segments(parts: Segment[], x: number, y: number, w: number, size: number, paint = true) {
    ctx.font = `800 ${size}px ${font}`;
    ctx.direction = "ltr"; ctx.textAlign = "left"; ctx.textBaseline = "top";
    let offset = 0;
    let line = 0;
    const lineH = Math.ceil(size * 1.35);
    for (const part of parts) {
      const words = part.text.match(/\S+|\s+/g) || [];
      ctx.fillStyle = part.tone === "fixed" ? colors.blue : colors.orange;
      for (const word of words) {
        const wordW = ctx.measureText(word).width;
        if (offset > 0 && offset + wordW > w && word.trim()) { line++; offset = 0; }
        if (offset === 0 && !word.trim()) continue;
        if (paint) ctx.fillText(word, x + offset, y + line * lineH);
        offset += wordW;
      }
    }
    return (line + 1) * lineH;
  }

  function tile(index: number, x: number, y: number, size: number) {
    const tw = atlas.width / document.atlas.columns, th = atlas.height / document.atlas.rows;
    ctx.save();
    rounded(ctx, x, y, size, size, 28); ctx.clip();
    ctx.drawImage(atlas, (index % document.atlas.columns) * tw, Math.floor(index / document.atlas.columns) * th, tw, th, x, y, size, size);
    ctx.restore();
  }

  function rule(value: string, y: number, background: string, tone: string, label: string, rtl = true) {
    const h = measure(value, C - 48, { size: 42, rtl, weight: 650 });
    box(M, y, C, h + 81, background);
    text(label, M + 24, y + 15, C - 48, { size: 34, color: tone, rtl: true, weight: 800 });
    text(value, M + 24, y + 60, C - 48, { size: 42, rtl });
    return y + h + 96;
  }

  const category = slide.kind === "pattern" ? "الگوهای جمله‌سازی" : slide.kind === "vocabulary" ? "لغات تصویری" : slide.kind === "chunks" ? "ترکیب‌ها" : slide.kind === "story" ? "داستان تصویری" : slide.kind === "memory" ? "تکنیک حافظه" : "مرور سریع";
  const accent = slide.kind === "pattern" ? colors.blue : slide.kind === "vocabulary" || slide.kind === "chunks" ? colors.green : colors.purple;
  ctx.fillStyle = colors.background; ctx.fillRect(0, 0, W, H);
  box(0, 0, W, 140, "#572498", 30);
  text(`ویس ${document.lessonId} · ${category}`, M, 24, C - 175, { size: 36, rtl: true, color: "#fff", weight: 900 });
  box(W - 186, 24, 138, 76, "#ffffff", 26);
  text(`${page + 1}/${document.slides.length}`, W - 169, 43, 113, { size: 31, color: accent, weight: 850 });
  text(document.title.split(" · ")[0], M, 83, C - 10, { size: 35, weight: 750, color: "#fff" });
  let y = 172;
  y += text(slide.title, M, y, C, { size: 59, weight: 900, color: accent, rtl: true }) + 16;

  if (slide.kind === "pattern") {
    // The persistent color legend is also repeated in each marked formula.
    text("آبی: ثابت  •  نارنجی: قابل تغییر", M, y, C, { size: 32, color: colors.muted, rtl: true });
    y += 52;
    const formulaH = segments(slide.formula, 0, 0, C - 52, 55, false);
    box(M, y, C, formulaH + 55, "#edf3fc", 28, "#c7d9f4");
    segments(slide.formula, M + 26, y + 20, C - 52, 55);
    y += formulaH + 70;
    const tx = M + 214;
    const tw = C - 234;
    const meaningH = measure(slide.meaning, tw, { size: 45, weight: 840, rtl: true });
    const usageH = measure(slide.use, tw, { size: 39, rtl: true, color: colors.purple });
    const introH = Math.max(206, meaningH + usageH + 22);
    tile(slide.tile, M, y, 190);
    text(slide.meaning, tx, y, tw, { size: 45, weight: 840, rtl: true });
    text(slide.use, tx, y + meaningH + 12, tw, { size: 39, rtl: true, color: colors.purple });
    y += introH + 23;
    for (const example of slide.examples) {
      const enH = segments(example.parts, 0, 0, C - 52, 48, false);
      const faH = measure(example.fa, C - 52, { size: 40, rtl: true });
      const h = enH + faH + 49;
      box(M, y, C, h, colors.white, 24, colors.line);
      segments(example.parts, M + 26, y + 14, C - 52, 48);
      text(example.fa, M + 26, y + 22 + enH, C - 52, { size: 40, rtl: true, color: colors.muted });
      y += h + 13;
    }
    y = rule(slide.swap, y, "#fff0dd", colors.orange, "جایگزین کن و جملهٔ تازه بساز");
    if (slide.mistake) {
      const wrong = `✕ ${slide.mistake.wrong}`;
      const right = `✓ ${slide.mistake.right}`;
      const wrongH = measure(wrong, C - 48, { size: 37, weight: 750 });
      const rightH = measure(right, C - 48, { size: 37, weight: 750 });
      const noteH = measure(slide.mistake.note, C - 48, { size: 36, rtl: true });
      const h = wrongH + rightH + noteH + 75;
      box(M, y, C, h, "#fce9eb");
      text("اشتباه رایج", M + 24, y + 10, C - 48, { size: 31, color: colors.red, rtl: true, weight: 850 });
      text(wrong, M + 24, y + 53, C - 48, { size: 37, color: colors.red, weight: 750 });
      text(right, M + 24, y + 53 + wrongH, C - 48, { size: 37, color: colors.green, weight: 750 });
      text(slide.mistake.note, M + 24, y + 59 + wrongH + rightH, C - 48, { size: 36, rtl: true });
      y += h;
    }
  } else if (slide.kind === "vocabulary" || slide.kind === "chunks") {
    y += text(slide.subtitle, M, y, C, { size: 40, rtl: true, color: colors.muted }) + 21;
    const gap = 20;
    const cardW = (C - gap) / 2;
    const rows = Math.ceil(slide.cards.length / 2);
    const cardH = Math.min(470, Math.floor((1802 - y - (rows - 1) * gap) / rows));
    for (const [i, card] of slide.cards.entries()) {
      const x = M + (i % 2 === 0 ? cardW + gap : 0);
      const top = y + Math.floor(i / 2) * (cardH + gap);
      box(x, top, cardW, cardH, "#ffffff", 30, "#dce7dc");
      const icon = Math.min(210, cardH - 190);
      tile(card.tile, x + (cardW - icon) / 2, top + 16, icon);
      let a = top + icon + 30;
      a += text(card.en, x + 24, a, cardW - 48, { size: 47, color: colors.green, weight: 850 }) + 6;
      a += text(card.fa, x + 24, a, cardW - 48, { size: 42, rtl: true }) + 4;
      if (card.note) a += text(card.note, x + 24, a, cardW - 48, { size: 35, color: colors.purple, rtl: true });
      if (a > top + cardH - 5) throw new Error(`Vocabulary card too long: ${card.en}`);
    }
    y += rows * cardH + (rows - 1) * gap;
  } else if (slide.kind === "story") {
    y += text(slide.subtitle, M, y, C, { size: 40, rtl: true, color: colors.muted }) + 18;
    for (const [index, card] of slide.cards.entries()) {
      const tx = M + 205, tw = C - 230;
      const enH = measure(card.en, tw, { size: 48, weight: 850 });
      const faH = measure(card.fa, tw, { size: 42, rtl: true });
      const h = Math.max(184, enH + faH + 39);
      box(M, y, C, h, index % 2 ? "#ffffff" : "#edf3fc", 28, colors.line);
      tile(card.tile, M + 16, y + (h - 150) / 2, 150);
      text(card.en, tx, y + 15, tw, { size: 48, weight: 850, color: index % 2 ? colors.green : colors.blue });
      text(card.fa, tx, y + 22 + enH, tw, { size: 42, rtl: true });
      y += h + 18;
    }
  } else if (slide.kind === "memory") {
    y += text(slide.subtitle, M, y, C, { size: 40, rtl: true, color: colors.muted }) + 25;
    for (const comparison of slide.comparisons) {
      const titleH = measure(comparison.title, C - 48, { size: 42, rtl: true, weight: 850 });
      const ruleH = measure(comparison.rule, C - 48, { size: 38 });
      const cardH = 365;
      const h = titleH + cardH + ruleH + 92;
      box(M, y, C, h, "#f0ebfb", 30, "#e0d4f1");
      text(comparison.title, M + 24, y + 18, C - 48, { size: 42, rtl: true, weight: 850, color: colors.purple });
      const rowY = y + titleH + 30;
      const cardW = (C - 105) / 2;
      const drawCard = (card: VisualCard, x: number) => {
        box(x, rowY, cardW, cardH, colors.white, 25);
        tile(card.tile, x + (cardW - 185) / 2, rowY + 13, 185);
        const enH = text(card.en, x + 17, rowY + 210, cardW - 34, { size: 43, weight: 850, color: colors.green });
        text(card.fa, x + 17, rowY + 219 + enH, cardW - 34, { size: 38, rtl: true });
      };
      drawCard(comparison.left, M + 24);
      drawCard(comparison.right, W - M - 24 - cardW);
      text("↔", W / 2 - 24, rowY + 130, 55, { size: 57, weight: 900, color: colors.purple });
      text(comparison.rule, M + 24, rowY + cardH + 19, C - 48, { size: 38, color: colors.purple, weight: 750 });
      y += h + 24;
    }
  } else if (slide.kind === "review") {
    const review = slide;
    for (const formula of review.formulas) {
      const h = segments(formula, 0, 0, C - 48, 47, false) + 35;
      box(M, y, C, h, "#edf3fc");
      segments(formula, M + 24, y + 12, C - 48, 47);
      y += h + 12;
    }
    if (review.words.length) {
      y = rule(review.words.join(" · "), y, "#e4f4e9", colors.green, "لغت‌های کلیدی", false);
    }
    if (review.exercises.length) {
      y += text("قبل از نگاه به پاسخ، جای خالی را پر کن.", M, y, C, { size: 43, color: colors.purple, rtl: true, weight: 800 }) + 12;
      for (const item of review.exercises) {
        const enH = measure(item.prompt, C - 48, { size: 49, weight: 850 });
        const faH = measure(item.fa, C - 48, { size: 39, rtl: true });
        const h = enH + faH + 40;
        box(M, y, C, h, colors.white, 24, colors.line);
        text(item.prompt, M + 24, y + 12, C - 48, { size: 49, weight: 850 });
        text(item.fa, M + 24, y + 18 + enH, C - 48, { size: 39, rtl: true, color: colors.muted });
        y += h + 13;
      }
      y += text(`Answers: ${review.exercises.map((item, i) => `${i + 1}. ${item.answer}`).join("   ")}`, M, y + 8, C, { size: 40, weight: 800, color: colors.green }) + 20;
    }
    if (review.prompts.length) {
      y += text("از روی فارسی، بدون نگاه‌کردن به پاسخ، انگلیسی بگو.", M, y, C, { size: 46, color: colors.purple, rtl: true, weight: 800 }) + 20;
      for (const [i, prompt] of review.prompts.entries()) {
        const h = measure(prompt.fa, C - 48, { size: 52, rtl: true }) + 105;
        box(M, y, C, h, colors.white, 24, colors.line);
        text(`${i + 1}. ${prompt.fa}`, M + 24, y + 15, C - 48, { size: 52, rtl: true });
        ctx.strokeStyle = "#b8c5d6"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(M + 24, y + h - 30); ctx.lineTo(W - M - 24, y + h - 30); ctx.stroke();
        y += h + 18;
      }
      y += text("پاسخ پیشنهادی", M, y, C, { size: 40, rtl: true, color: colors.green, weight: 850 }) + 15;
      for (const [i, prompt] of review.prompts.entries()) y += text(`${i + 1}. ${prompt.answer}`, M, y, C, { size: 46, color: colors.green, weight: 800 }) + 14;
    }
  }

  if (y > 1825) throw new Error(`Slide ${page + 1} has too much content (${y}px); split it into slides instead of shrinking type`);
  box(0, 1840, W, 80, "#e8eff8", 0);
  text("مرور امروز  ←  فردا  ←  سه روز بعد", M, 1854, C, { size: 34, rtl: true, color: colors.muted, weight: 750 });
}

export async function renderVisualSlide(study: VisualStudy, page: number, landscape = false) {
  const [atlas] = await Promise.all([loadAtlas(study.atlas.path), document.fonts.ready]);
  const canvas = document.createElement("canvas");
  canvas.width = landscape ? 3072 : W; canvas.height = landscape ? 2048 : H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  if (landscape) poster(ctx, study, atlas);
  else painter(ctx, getComputedStyle(document.body).fontFamily || "Tahoma, sans-serif", study, study.slides[page], page, atlas);
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG rendering failed")), "image/png"));
}
