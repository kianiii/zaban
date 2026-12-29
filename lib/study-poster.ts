import type { LessonText } from "./content";
import type { Lesson, Pair } from "./types";
import { studyGuide } from "./study-guides";

const width = 900;
const margin = 30;
const inner = width - margin * 2;
const ink = "#183143";
const teal = "#17685e";
const muted = "#526c70";
const paper = "#f4eddd";
const amber = "#ac6416";

type TextStyle = { size: number; color?: string; weight?: number; rtl?: boolean };

function clean(value: string) {
  return value.replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").replace(/\s+/g, " ").trim();
}

function pairs(items: Pair[]) {
  const seen = new Set<string>();
  return items.map(({ en, fa }) => ({ en: clean(en), fa: clean(fa) })).filter(item => {
    const key = `${item.en.toLowerCase()}|${item.fa}`;
    if (!item.en || !item.fa || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function tokens(value: string) {
  return clean(value).toLowerCase().replace(/[’']/g, "").match(/[a-z]+/g) || [];
}

function keySentences(lesson: Lesson, content: LessonText) {
  const titleWords = new Set(tokens(lesson.title).filter(word => word.length > 2));
  const candidates = pairs(content.sentences).filter(item => {
    const words = tokens(item.en);
    return words.length >= 3 && item.en.length < 205 && !/\bi would you like\b/i.test(item.en);
  });
  if (candidates.length <= 6) return candidates;

  const ranked = candidates.map((item, index) => {
    const words = tokens(item.en);
    const matched = words.filter(word => titleWords.has(word)).length;
    const relevance = matched / Math.max(1, titleWords.size);
    const concise = Math.max(0, 1 - words.length / 28);
    return { item, index, score: relevance * 4 + concise };
  }).sort((a, b) => b.score - a.score || a.index - b.index);
  const selected = [ranked[0]];
  const signature = (item: Pair) => tokens(item.en).slice(0, 3).join(" ");
  const signatures = new Set([signature(ranked[0].item)]);
  for (const candidate of ranked.slice(1)) {
    if (selected.length >= 4) break;
    const key = signature(candidate.item);
    if (signatures.has(key)) continue;
    selected.push(candidate);
    signatures.add(key);
  }
  for (const position of [Math.floor(candidates.length / 2), candidates.length - 1]) {
    if (!selected.some(item => item.index === position)) selected.push({ item: candidates[position], index: position, score: 0 });
  }
  for (const candidate of ranked) {
    if (selected.length >= 6) break;
    if (!selected.some(item => item.index === candidate.index)) selected.push(candidate);
  }
  return selected.slice(0, 6).sort((a, b) => a.index - b.index).map(({ item }) => item);
}

// Small, unambiguous visual cues reinforce concrete vocabulary. Abstract or
// ambiguous words stay as text rather than receiving misleading pictures.
const cues: [RegExp, string][] = [
  [/^(apple|apples)\b/i, "🍎"], [/^(banana|bananas)\b/i, "🍌"], [/^(egg|eggs)\b/i, "🥚"],
  [/^(tomato|tomatoes)\b/i, "🍅"], [/^(carrot|carrots)\b/i, "🥕"], [/^(potato|potatoes)\b/i, "🥔"],
  [/^(grape|grapes)\b/i, "🍇"], [/^(orange|oranges)\b/i, "🍊"], [/^(cheese)\b/i, "🧀"],
  [/^(bread|loaf)\b/i, "🍞"], [/^(milk)\b/i, "🥛"], [/^(tea|coffee)\b/i, "☕"],
  [/^(cake|cakes)\b/i, "🍰"], [/^(fish)\b/i, "🐟"], [/^(steak)\b/i, "🥩"],
  [/^(water)\b/i, "💧"], [/^(ice cream)\b/i, "🍦"], [/^(pizza)\b/i, "🍕"],
  [/^(food|meal|dinner|lunch|breakfast|restaurant|menu)\b/i, "🍽️"],
  [/^(father|dad|brother|husband|uncle|man|son)\b/i, "👨"],
  [/^(mother|mom|sister|wife|aunt|woman|daughter)\b/i, "👩"],
  [/^(parents|family)\b/i, "👪"], [/^(grandfather)\b/i, "👴"], [/^(grandmother)\b/i, "👵"],
  [/^(baby|infant)\b/i, "👶"], [/^(friend|partner|colleague)\b/i, "🤝"],
  [/^(doctor|nurse|hospital|ambulance)\b/i, "🏥"], [/^(teacher|school|classroom)\b/i, "🏫"],
  [/^(book|notebook|read|reading)\b/i, "📖"], [/^(pen|pencil|write|writing)\b/i, "✏️"],
  [/^(car|automobile|taxi)\b/i, "🚗"], [/^(bus)\b/i, "🚌"], [/^(train)\b/i, "🚆"],
  [/^(bicycle|bike)\b/i, "🚲"], [/^(truck|lorry)\b/i, "🚚"], [/^(airplane|plane|flight|airport)\b/i, "✈️"],
  [/^(petrol|gasoline|fuel|petrol station)\b/i, "⛽"], [/^(ship|boat)\b/i, "🚢"],
  [/^(passport|ticket)\b/i, "🎫"], [/^(luggage|suitcase|baggage)\b/i, "🧳"],
  [/^(house|home|apartment)\b/i, "🏠"], [/^(door)\b/i, "🚪"], [/^(key|keys)\b/i, "🔑"],
  [/^(window|curtain)\b/i, "🪟"], [/^(bed|sleep|nap)\b/i, "🛏️"], [/^(chair|seat)\b/i, "🪑"],
  [/^(telephone|phone|call)\b/i, "☎️"], [/^(clock|watch|time)\b/i, "🕒"], [/^(calendar|appointment)\b/i, "📅"],
  [/^(money|cash|coin|salary|price|cost)\b/i, "💵"], [/^(bank|bank account)\b/i, "🏦"],
  [/^(bag|handbag|purse)\b/i, "👜"], [/^(shirt|t-shirt)\b/i, "👕"], [/^(shoes|shoe)\b/i, "👞"],
  [/^(dog|dogs)\b/i, "🐕"], [/^(cat|cats)\b/i, "🐈"], [/^(horse)\b/i, "🐎"],
  [/^(cow|ox)\b/i, "🐂"], [/^(butterfly)\b/i, "🦋"], [/^(bird)\b/i, "🐦"],
  [/^(flower|flowers)\b/i, "🌷"], [/^(tree|trees)\b/i, "🌳"], [/^(rain)\b/i, "🌧️"],
  [/^(sun|sunny)\b/i, "☀️"], [/^(snow)\b/i, "❄️"], [/^(fire|fireplace)\b/i, "🔥"],
  [/^(happy|happiness|smile)\b/i, "😊"], [/^(sad|unhappy)\b/i, "😢"], [/^(angry|anger)\b/i, "😠"],
  [/^(tired|exhausted)\b/i, "😴"], [/^(surprised|surprise)\b/i, "😮"], [/^(scared|frightened|frighten)\b/i, "😨"],
  [/^(gift|present)\b/i, "🎁"], [/^(birthday|party)\b/i, "🎉"], [/^(music|song|sing)\b/i, "🎵"],
  [/^(camera|photograph|photo)\b/i, "📷"], [/^(film|movie|cinema)\b/i, "🎬"], [/^(football|soccer)\b/i, "⚽"],
  [/^(chess)\b/i, "♟️"], [/^(computer|laptop)\b/i, "💻"], [/^(letter|mail|envelope)\b/i, "✉️"],
  [/^(map|direction)\b/i, "🗺️"], [/^(scissors)\b/i, "✂️"], [/^(umbrella)\b/i, "☂️"],
];

function cue(word: string) {
  return cues.find(([pattern]) => pattern.test(word))?.[1] || "";
}

function exercise(example: Pair) {
  const markers = /\b(would have|have been|has been|going to|supposed to|would like|could|shall|should|would|must|can't|can|have|has|was|were|doesn't|don't|did|is|are|am|if|since|wish)\b/i;
  const match = example.en.match(markers);
  const answer = match?.[0] || example.en.match(/[A-Za-z]+(?=[.!?]*$)/)?.[0] || "";
  return { question: answer ? example.en.replace(answer, "______") : example.en, answer, fa: example.fa };
}

let atlasPromise: Promise<HTMLImageElement | null> | undefined;

function loadAtlas() {
  if (!atlasPromise) atlasPromise = new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => { atlasPromise = undefined; resolve(null); };
    image.src = `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/study/illustrations.webp`;
  });
  return atlasPromise;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) { line = next; continue; }
    if (line) { lines.push(line); line = ""; }
    for (const character of Array.from(word)) {
      if (line && ctx.measureText(line + character).width > maxWidth) { lines.push(line); line = ""; }
      line += character;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawPoster(ctx: CanvasRenderingContext2D, lesson: Lesson, content: LessonText, atlas: HTMLImageElement | null, font: string, painting: boolean) {
  const guide = studyGuide(lesson);
  const vocabulary = pairs(content.words);
  const sentences = keySentences(lesson, content);
  const quiz = exercise(guide.examples[0]);
  let y = margin;

  function box(x: number, top: number, w: number, h: number, fill: string, radius = 20) {
    if (!painting) return;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, top, w, h, radius);
    ctx.fill();
  }

  function text(value: string, x: number, top: number, w: number, style: TextStyle, draw = true) {
    const { size, weight = 500, color = ink, rtl = false } = style;
    ctx.font = `${weight} ${size}px ${font}`;
    ctx.direction = rtl ? "rtl" : "ltr";
    ctx.textAlign = rtl ? "right" : "left";
    ctx.textBaseline = "top";
    ctx.fillStyle = color;
    const lines = wrap(ctx, clean(value), w);
    const lineHeight = Math.ceil(size * 1.48);
    if (painting && draw) lines.forEach((line, index) => ctx.fillText(line, rtl ? x + w : x, top + index * lineHeight));
    return lines.length * lineHeight;
  }

  const measure = (value: string, w: number, style: TextStyle) => text(value, 0, 0, w, style, false);

  function heading(title: string, description?: string) {
    y += 14;
    y += text(title, margin, y, inner, { size: 37, weight: 800, rtl: true, color: teal });
    if (description) y += text(description, margin, y + 2, inner, { size: 25, rtl: true, color: muted });
    y += 14;
  }

  function pairHeight(item: Pair, w: number, icons: boolean) {
    const hasCue = icons && !!cue(item.en);
    const textW = w - 42 - (hasCue ? 55 : 0);
    return 32 + measure(item.en, textW, { size: 33, weight: 800 }) +
      measure(item.fa, w - 42, { size: 29, rtl: true, color: muted }) + 8;
  }

  function pairCard(item: Pair, x: number, top: number, w: number, h: number, index: number, icons = false) {
    const symbol = icons ? cue(item.en) : "";
    box(x, top, w, h, index % 2 ? "#ffffff" : "#e9f4ed", 17);
    if (symbol && painting) {
      ctx.font = '39px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
      ctx.textBaseline = "top";
      ctx.textAlign = "left";
      ctx.direction = "ltr";
      ctx.fillText(symbol, x + 17, top + 19);
    }
    const offset = symbol ? 75 : 21;
    let line = top + 15;
    line += text(item.en, x + offset, line, w - offset - 21, { size: 33, weight: 800 });
    text(item.fa, x + 21, line + 8, w - 42, { size: 29, rtl: true, color: muted });
  }

  // Measure on a small canvas before drawing at the exact required height.
  if (painting) { ctx.fillStyle = paper; ctx.fillRect(0, 0, width, ctx.canvas.height); }
  const heroTop = y;
  const heroWidth = atlas ? 530 : inner - 50;
  const heroX = width - margin - 24 - heroWidth;
  const heroTitle = measure(guide.topic, heroWidth, { size: 45, weight: 900, rtl: true });
  const heroVoice = measure(lesson.title.replace(/^\d+-/, ""), heroWidth, { size: 33, weight: 750 });
  const heroHeight = Math.max(250, 116 + heroTitle + heroVoice);
  box(margin, heroTop, inner, heroHeight, "#173e43", 25);
  if (painting && atlas) {
    const tile = atlas.width / 4;
    const x = margin + 16;
    const top = heroTop + (heroHeight - 207) / 2;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(x, top, 207, 207, 19); ctx.clip();
    ctx.drawImage(atlas, (guide.picture % 4) * tile + 2, Math.floor(guide.picture / 4) * tile + 2, tile - 4, tile - 4, x, top, 207, 207);
    ctx.restore();
  }
  let heroY = heroTop + 22;
  heroY += text(`مرور تصویری · ویس ${lesson.id}`, heroX, heroY, heroWidth, { size: 25, color: "#fbd08b", rtl: true, weight: 700 });
  heroY += 8 + text(guide.topic, heroX, heroY + 8, heroWidth, { size: 45, color: "#ffffff", rtl: true, weight: 900 });
  text(lesson.title.replace(/^\d+-/, ""), heroX, heroY + 10, heroWidth, { size: 33, color: "#e8f4ec", weight: 750 });
  y += heroHeight + 20;

  heading("الگوی طلایی", "قاعده را یاد بگیر و با مثال به خاطر بسپار.");
  const patternHeight = measure(guide.pattern, inner - 48, { size: 38, weight: 850 });
  const explainHeight = measure(guide.explanation, inner - 48, { size: 32, rtl: true });
  box(margin, y, inner, patternHeight + explainHeight + 70, "#d8ece4", 20);
  text(guide.pattern, margin + 24, y + 22, inner - 48, { size: 38, weight: 850, color: teal });
  text(guide.explanation, margin + 24, y + patternHeight + 43, inner - 48, { size: 32, rtl: true });
  y += patternHeight + explainHeight + 82;

  const memoryHeight = measure(guide.memory, inner - 48, { size: 32, rtl: true, weight: 700 });
  box(margin, y, inner, memoryHeight + 77, "#ffe3ab", 19);
  text("به خاطر بسپار", margin + 24, y + 12, inner - 48, { size: 27, rtl: true, weight: 800, color: amber });
  text(guide.memory, margin + 24, y + 54, inner - 48, { size: 32, rtl: true, weight: 700 });
  y += memoryHeight + 93;

  heading("مثال‌های تمرینی");
  for (const [index, example] of guide.examples.entries()) {
    const h = pairHeight(example, inner, false);
    pairCard(example, margin, y, inner, h, index);
    y += h + 12;
  }

  if (vocabulary.length) {
    heading(`لغت‌ها و عبارت‌ها · ${vocabulary.length}`, "تصویر، واژه انگلیسی و معنای فارسی را به هم پیوند بده.");
    const gap = 14;
    const cell = (inner - gap) / 2;
    for (let index = 0; index < vocabulary.length; index += 2) {
      const first = vocabulary[index];
      const second = vocabulary[index + 1];
      const height = Math.max(pairHeight(first, cell, true), second ? pairHeight(second, cell, true) : 0);
      pairCard(first, margin + cell + gap, y, cell, height, index, true);
      if (second) pairCard(second, margin, y, cell, height, index + 1, true);
      y += height + gap;
    }
  }

  if (sentences.length) {
    heading(vocabulary.length ? "جمله‌های منتخب همان ویس" : "عبارت‌ها و جمله‌های کلیدی همین مرور", "معنی فارسی را بخوان و جملهٔ انگلیسی را بدون نگاه کردن بگو.");
    for (const [index, sentence] of sentences.entries()) {
      const h = pairHeight(sentence, inner, false);
      pairCard(sentence, margin, y, inner, h, index);
      y += h + 12;
    }
  }

  heading("مرور فعال");
  const quizHeight = measure(quiz.question, inner - 48, { size: 36, weight: 800 });
  const quizFaHeight = measure(quiz.fa, inner - 48, { size: 30, rtl: true });
  const instruction = "جمله را کامل کن، سپس با همین الگو یک جمله درباره خودت بساز.";
  const instructionHeight = measure(instruction, inner - 48, { size: 30, rtl: true });
  const answerHeight = measure(`Answer: ${quiz.answer}`, inner - 48, { size: 27, color: teal });
  const recallHeight = quizHeight + quizFaHeight + instructionHeight + answerHeight + 75;
  box(margin, y, inner, recallHeight, "#fff7dd", 19);
  let line = y + 16;
  line += text(instruction, margin + 24, line, inner - 48, { size: 30, rtl: true });
  line += 12 + text(quiz.question, margin + 24, line + 12, inner - 48, { size: 36, weight: 800 });
  line += 5 + text(quiz.fa, margin + 24, line + 5, inner - 48, { size: 30, rtl: true, color: muted });
  text(`Answer: ${quiz.answer}`, margin + 24, line + 14, inner - 48, { size: 27, color: teal });
  y += recallHeight + 18;
  y += text("مرور پیشنهادی: امروز • فردا • سه روز دیگر", margin, y, inner, { size: 26, rtl: true, color: muted });
  return Math.ceil(y + margin);
}

export type StudyPoster = { blob: Blob; width: number; height: number };

export async function createStudyPoster(lesson: Lesson, content: LessonText): Promise<StudyPoster> {
  const [atlas] = await Promise.all([loadAtlas(), document.fonts.ready]);
  const font = getComputedStyle(document.body).fontFamily || "Tahoma, sans-serif";
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  canvas.height = drawPoster(ctx, lesson, content, atlas, font, false);
  drawPoster(ctx, lesson, content, atlas, font, true);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error("Image creation failed")), "image/png"));
  return { blob, width, height: canvas.height };
}
