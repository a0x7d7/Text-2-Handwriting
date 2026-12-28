import { CalligrapherModel, parseCalligrapherWeights } from "longhand/ink-calligrapher";
import { offsetsToLine } from "longhand/ink-core";
import { alignLine, lineToSvg } from "longhand/ink-render";
import weightsUrl from "longhand/calligrapher.bin?url";
import "./style.css";

const PAGE_W = 794;
const PAGE_H = 1123;
const MARGIN_X = 112;
const MARGIN_TOP = 70;
const MARGIN_BOTTOM = 65;
const PAPER = "#fffefb";
const BASE_INK = "#000000";
const RIBBON_WIDTH = 1.35;
const app = document.querySelector<HTMLDivElement>("#app")!;
const yieldToBrowser = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

app.innerHTML = `
  <main class="shell">
    <header>
      <h1>Text 2 Handwriting</h1>
      <p class="support">you can support me at <a href="https://buymeacoffee.com/cofei" target="_blank" rel="noopener noreferrer">buymeacoffee.com/cofei</a></p>
    </header>
    <section class="workspace">
      <div class="editor panel">
        <div class="mode-toolbar"><button id="pair-mode" type="button" aria-pressed="true">Pair mode</button><button id="strikethrough-mode" type="button" aria-pressed="false">Strikethroughs</button></div>
        <div id="strikethrough-settings" class="speed-settings" hidden>
          <div><label for="strikethrough-rate">Strikethrough rate <output id="strikethrough-rate-value">5%</output></label><input id="strikethrough-rate" type="range" min="0" max="100" step="0.1" value="6.2" data-rate="0.05"></div>
        </div>
        <div id="speed-settings" class="speed-settings">
          <div><label for="word-spacing">Word spacing <output id="word-spacing-value">8 px</output></label><input id="word-spacing" type="range" min="0" max="48" step="1" value="8"></div>
          <div><label for="line-spacing">Line spacing <output id="line-spacing-value">5 px</output></label><input id="line-spacing" type="range" min="0" max="72" step="1" value="5"></div>
          <div><label for="top-spacing">Top spacing <output id="top-spacing-value">115 px</output></label><input id="top-spacing" type="range" min="20" max="180" step="5" value="115"></div>
          <div><label for="left-spacing">Left spacing <output id="left-spacing-value">110 px</output></label><input id="left-spacing" type="range" min="20" max="220" step="1" value="110"></div>
        </div>
        <div class="text-input-heading"><label for="text">Your text</label></div>
        <div id="text" class="text-editor" contenteditable="plaintext-only" role="textbox" aria-label="Your text" aria-multiline="true" spellcheck="false">The quick brown fox jumps over the lazy dog.

This is a handwriting sample generated with Longhand. Type anything you want in this box, then generate your pages.</div>
        <div class="settings">
          <div><label for="style">Handwriting style</label><select id="style">
            <option value="2" selected>Style 2</option><option value="1">Style 1</option><option value="3">Style 3</option><option value="4">Style 4</option><option value="5">Style 5</option><option value="6">Style 6</option><option value="7">Style 7</option><option value="8">Style 8</option><option value="9">Style 9</option>
          </select></div>
          <div><label for="ink">Ink colour</label><select id="ink">
            <option value="#203b68" selected>Blue</option><option value="#202020">Black</option><option value="#7a4a21">Sepia</option><option value="#b3261e">Red</option>
          </select></div>
          <div class="size-setting"><label for="text-size">Text size <output id="text-size-value">100%</output></label><input id="text-size" type="range" min="55" max="145" step="5" value="100"></div>
        </div>
        <div class="actions">
          <button id="generate" class="primary" disabled>Generate pages</button>
          <button id="apply-shadow" type="button" aria-pressed="false">Apply shadow</button>
          <button id="download-page" type="button" title="Download the currently displayed page as a PNG" disabled>Download page (.png)</button>
          <button id="download" disabled>Download all pages (.zip)</button>
        </div>
        <div id="generation-progress" class="generation-progress" hidden>
          <div class="progress-heading"><span class="progress-label">Progress</span><span id="progress-percent">0%</span></div>
          <div class="progress-track"><div id="progress-fill" class="progress-fill"></div></div>
        </div>
        <p id="status" class="status" aria-live="polite"></p>
      </div>
      <div class="preview panel">
        <div class="preview-head"><span>PAGE PREVIEW</span><span id="page-info">No pages yet</span></div>
        <div class="page-toolbar">
          <div class="page-controls"><button id="prev-page" disabled>← Previous</button><span id="page-number">Page 0 of 0</span><button id="next-page" disabled>Next →</button></div>
          <div class="background-switcher" aria-label="Page background"><button id="background-prev" type="button" title="Previous background" aria-label="Previous background">←</button><span id="background-name">Lined</span><button id="background-next" type="button" title="Next background" aria-label="Next background">→</button></div>
          <div class="zoom-controls" aria-label="Page zoom controls"><button id="zoom-out" type="button" title="Zoom out" disabled>−</button><span id="zoom-level">100%</span><button id="zoom-in" type="button" title="Zoom in" disabled>+</button><button id="zoom-fit" type="button" disabled>Fit</button></div>
        </div>
        <div class="paper-wrap" id="paper-wrap">
          <div class="page-stage" id="page-stage" hidden>
            <svg id="preview" viewBox="0 0 794 1123" role="img" aria-label="Generated handwritten page preview"></svg>
          </div>
          <div id="placeholder" class="placeholder">Your handwritten pages will appear here.</div>
        </div>
      </div>
      <aside class="how-to panel">
        <h2>How to use</h2>
        <div class="how-to-content">
          <ul>
            <li>Type or paste your text.</li>
            <li>Choose a handwriting style, ink colour and text size.</li>
            <li>Adjust word, line, top and left spacing.</li>
            <li>Turn on Pair mode or Strikethroughs. Toggle Apply shadow if you want a page shadow.</li>
            <li>Click Generate pages.</li>
            <li>Click or drag to select words. Drag to move; use the handles to resize or rotate.</li>
            <li>Press Ctrl+R to regenerate selected words.</li>
            <li>Switch between lined and blank paper with the arrows above the preview.</li>
            <li>Download the current page as a PNG or all pages as a ZIP.</li>
          </ul>
        </div>
      </aside>
    </section>
  </main>`;

const $ = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
const textArea = $("#text") as HTMLDivElement;
const styleSelect = $("#style") as HTMLSelectElement;
const inkSelect = $("#ink") as HTMLSelectElement;
const pairModeButton = $("#pair-mode") as HTMLButtonElement;
const strikethroughModeButton = $("#strikethrough-mode") as HTMLButtonElement;
const strikethroughSettings = $("#strikethrough-settings") as HTMLDivElement;
const strikethroughRate = $("#strikethrough-rate") as HTMLInputElement;
const strikethroughRateValue = $("#strikethrough-rate-value") as HTMLOutputElement;
const applyShadowButton = $("#apply-shadow") as HTMLButtonElement;
const wordSpacing = $("#word-spacing") as HTMLInputElement;
const wordSpacingValue = $("#word-spacing-value") as HTMLOutputElement;
const lineSpacing = $("#line-spacing") as HTMLInputElement;
const lineSpacingValue = $("#line-spacing-value") as HTMLOutputElement;
const topSpacing = $("#top-spacing") as HTMLInputElement;
const topSpacingValue = $("#top-spacing-value") as HTMLOutputElement;
const leftSpacing = $("#left-spacing") as HTMLInputElement;
const leftSpacingValue = $("#left-spacing-value") as HTMLOutputElement;
const backgroundPrevButton = $("#background-prev") as HTMLButtonElement;
const backgroundNextButton = $("#background-next") as HTMLButtonElement;
const backgroundName = $("#background-name") as HTMLSpanElement;
const textSize = $("#text-size") as HTMLInputElement;
const textSizeValue = $("#text-size-value") as HTMLOutputElement;
const generateButton = $("#generate") as HTMLButtonElement;
const downloadPageButton = $("#download-page") as HTMLButtonElement;
const downloadButton = $("#download") as HTMLButtonElement;
const prevButton = $("#prev-page") as HTMLButtonElement;
const nextButton = $("#next-page") as HTMLButtonElement;
const pageNumber = $("#page-number") as HTMLSpanElement;
const pageInfo = $("#page-info") as HTMLSpanElement;
const status = $("#status") as HTMLParagraphElement;
const generationProgress = $("#generation-progress") as HTMLDivElement;
const progressFill = $("#progress-fill") as HTMLDivElement;
const progressPercent = $("#progress-percent") as HTMLSpanElement;
const preview = $("#preview") as SVGSVGElement;
const placeholder = $("#placeholder") as HTMLDivElement;
const pageStage = $("#page-stage") as HTMLDivElement;
const paperWrap = $("#paper-wrap") as HTMLDivElement;
const zoomOutButton = $("#zoom-out") as HTMLButtonElement;
const zoomInButton = $("#zoom-in") as HTMLButtonElement;
const zoomFitButton = $("#zoom-fit") as HTMLButtonElement;
const zoomLevel = $("#zoom-level") as HTMLSpanElement;

type WordType = "word" | "struck-through";
interface SpeedWord { id: number; text: string; wordType: WordType; style: number; width: number; height: number; baseline: number; body: string; strikeSvg: string; paragraphEnd: boolean; localScale: number; postScale: number; offsetX: number; offsetY: number; rotation: number }
interface PlacedWord { word: SpeedWord; x: number; y: number; width: number; height: number; scale: number }
interface PageDocument { svg: string; words: PlacedWord[] }
interface DocumentSnapshot { speedWords: SpeedWord[] | null; pages: PageDocument[]; currentPage: number; selectedWordIds: number[]; textSize: string; wordSpacing: string; lineSpacing: string; topSpacing: string; leftSpacing: string; ink: string; backgroundMode: number }
let model: CalligrapherModel | null = null;
let pages: PageDocument[] = [];
let speedWords: SpeedWord[] | null = null;
let speedTextSize = 1;
let pairMode = true;
let strikethroughsEnabled = false;
let applyShadow = false;
let regeneratingSelectedWords = false;
let shadowAngle = 0;
let backgroundMode = 1;
let lastInk = inkSelect.value;
let currentPage = 0;
let selectedWordIds = new Set<number>();
let dragState: { startX: number; startY: number; items: Array<{ id: number; offsetX: number; offsetY: number }>; before: DocumentSnapshot; changed: boolean } | null = null;
let resizeState: { handle: string; startX: number; startY: number; bounds: { left: number; top: number; right: number; bottom: number }; items: Array<{ id: number; left: number; top: number; width: number; height: number; scale: number; postScale: number }>; before: DocumentSnapshot; changed: boolean } | null = null;
let rotationState: { centerX: number; centerY: number; startAngle: number; items: Array<{ id: number; left: number; top: number; width: number; height: number; rotation: number }>; before: DocumentSnapshot; changed: boolean } | null = null;
let marqueeState: { startX: number; startY: number; currentX: number; currentY: number; additive: boolean; baseSelection: number[]; changed: boolean } | null = null;
let nextWordId = 1;
const undoStack: DocumentSnapshot[] = [];
const redoStack: DocumentSnapshot[] = [];
let pageZoom = 1;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 2.5;
function applyPageZoom() {
  const fitWidth = Math.max(220, Math.min(520, paperWrap.clientWidth - 24));
  pageStage.style.width = `${Math.round(fitWidth * pageZoom)}px`;
  zoomLevel.textContent = `${Math.round(pageZoom * 100)}%`;
  zoomOutButton.disabled = !pages.length || pageZoom <= MIN_ZOOM;
  zoomInButton.disabled = !pages.length || pageZoom >= MAX_ZOOM;
  zoomFitButton.disabled = !pages.length;
}

function setStatus(message: string) { status.textContent = message; }
function copyDocumentGraph(words: SpeedWord[] | null, sourcePages: PageDocument[]) {
  const wordCopies = new Map<number, SpeedWord>();
  for (const word of words ?? []) wordCopies.set(word.id, { ...word });
  for (const page of sourcePages) for (const placed of page.words) if (!wordCopies.has(placed.word.id)) wordCopies.set(placed.word.id, { ...placed.word });
  return {
    speedWords: words?.map((word) => wordCopies.get(word.id)!) ?? null,
    pages: sourcePages.map((page) => ({ svg: page.svg, words: page.words.map((placed) => ({ ...placed, word: wordCopies.get(placed.word.id)! })) })),
  };
}
function captureDocument(): DocumentSnapshot {
  const graph = copyDocumentGraph(speedWords, pages);
  return {
    ...graph, currentPage, selectedWordIds: [...selectedWordIds],
    textSize: textSize.value, wordSpacing: wordSpacing.value, lineSpacing: lineSpacing.value, topSpacing: topSpacing.value, leftSpacing: leftSpacing.value,
    ink: inkSelect.value, backgroundMode,
  };
}
function pushUndo(snapshot: DocumentSnapshot) {
  undoStack.push(snapshot);
  if (undoStack.length > 50) undoStack.shift();
  redoStack.length = 0;
}
function restoreDocument(snapshot: DocumentSnapshot) {
  const graph = copyDocumentGraph(snapshot.speedWords, snapshot.pages);
  speedWords = graph.speedWords; pages = graph.pages;
  currentPage = Math.min(snapshot.currentPage, Math.max(0, pages.length - 1));
  selectedWordIds = new Set(snapshot.selectedWordIds);
  textSize.value = snapshot.textSize; wordSpacing.value = snapshot.wordSpacing; lineSpacing.value = snapshot.lineSpacing; topSpacing.value = snapshot.topSpacing; leftSpacing.value = snapshot.leftSpacing;
  inkSelect.value = snapshot.ink; lastInk = snapshot.ink;
  backgroundMode = snapshot.backgroundMode; backgroundName.textContent = backgroundMode === 0 ? "Blank" : "Lined";
  speedTextSize = Number(textSize.value) / 100;
  textSizeValue.value = `${textSize.value}%`; textSizeValue.textContent = `${textSize.value}%`;
  updateSpacingOutputs();
  if (pages.length) { pageStage.hidden = false; placeholder.hidden = true; renderCurrentPage(); } else {
    downloadPageButton.disabled = true; downloadButton.disabled = true; prevButton.disabled = true; nextButton.disabled = true;
    pageNumber.textContent = "Page 0 of 0"; pageInfo.textContent = "No pages yet";
    pageStage.hidden = true; placeholder.hidden = false; applyPageZoom();
  }
}
function undoDocument() {
  const previous = undoStack.pop(); if (!previous) return;
  redoStack.push(captureDocument()); restoreDocument(previous);
}
function redoDocument() {
  const next = redoStack.pop(); if (!next) return;
  undoStack.push(captureDocument()); restoreDocument(next);
}
function readEditorText(): { text: string; scales: number[] } {
  let text = ""; const scales: number[] = [];
  const walker = document.createTreeWalker(textArea, NodeFilter.SHOW_TEXT);
  let node: Node | null;
  while ((node = walker.nextNode())) {
    const value = node.nodeValue ?? "";
    let scale = 1; let foundScale = false; let parent = node.parentElement;
    while (parent && parent !== textArea && !foundScale) {
      const localLevel = parent.getAttribute("data-local-level");
      if (localLevel !== null) { scale = 1 + 0.2 * Number(localLevel); foundScale = true; }
      parent = parent.parentElement;
    }
    text += value;
    for (let i = 0; i < value.length; i++) scales.push(scale);
  }
  return { text, scales };
}
function normalizeText(input: string, activeModel: CalligrapherModel): string {
  const replacements: Record<string, string> = { "’": "'", "‘": "'", "“": '"', "”": '"', "—": "-", "–": "-", "…": "...", "\u00a0": " " };
  return [...input].map((char) => replacements[char] ?? char).join("")
    .split("\n").map((paragraph) => [...paragraph].map((char) => activeModel.supports(char) ? char : " ").join("").replace(/[ \t]+/g, " ").trim()).join("\n").trim();
}
function innerSvg(svgText: string): { width: number; height: number; body: string } {
  const parsed = new DOMParser().parseFromString(svgText, "image/svg+xml"); const root = parsed.documentElement;
  if (root.tagName.toLowerCase() !== "svg" || parsed.querySelector("parsererror")) throw new Error("The renderer returned invalid SVG.");
  const nums = (root.getAttribute("viewBox") ?? "0 0 1 1").trim().split(/\s+/).map(Number);
  const inheritedPaint = ["fill", "stroke", "stroke-linecap", "stroke-linejoin"].map((name) => {
    const value = root.getAttribute(name); return value === null ? "" : ` ${name}="${value}"`;
  }).join("");
  const body = [...root.childNodes].map((node) => new XMLSerializer().serializeToString(node)).join("");
  return { width: nums[2] || 1, height: nums[3] || 1, body: `<g${inheritedPaint}>${body}</g>` };
}
function baselineInSvg(line: ReturnType<typeof offsetsToLine>, padding = 2): number {
  const ys = line.strokes.flatMap((stroke) => stroke.points.map(([, y]) => y));
  if (!ys.length) return padding;
  const minY = Math.min(...ys);
  const fittedBaseline = ys.reduce((sum, y) => sum + y, 0) / ys.length;
  return fittedBaseline - minY + padding;
}
async function loadModel(): Promise<CalligrapherModel> {
  const response = await fetch(weightsUrl); if (!response.ok) throw new Error(`Could not load model weights (HTTP ${response.status}).`);
  return new CalligrapherModel(parseCalligrapherWeights(await response.arrayBuffer()));
}
async function buildPages(
  activeModel: CalligrapherModel,
  input: string,
  style: number,
  size: number,
  onProgress: (percent: number, message: string) => void,
): Promise<PageDocument[]> {
  const cleaned = normalizeText(input, activeModel);
  if (!cleaned) throw new Error("Enter some text first.");

  const availableW = PAGE_W - MARGIN_X - 60;
  const bottomY = PAGE_H - MARGIN_BOTTOM;
  const paragraphs = cleaned.split(/\n+/).map((paragraph) => paragraph.trim());
  const totalWords = Math.max(1, paragraphs.reduce((sum, paragraph) => sum + (paragraph ? paragraph.split(/\s+/).length : 0), 0));
  let processedWords = 0;
  const rows: Array<{ text: string; paragraphGap: boolean }> = [];
  const seed = Math.floor(Math.random() * 1_000_000);

  // Measure the actual handwriting, rather than estimating line length by character count.
  // The selected size is the intended scale; smaller sizes therefore fit more words per line.
  const measureWidth = (text: string, lineSeed: number) => {
    const offsets = activeModel.write(text, { bias: 0.6, style, seed: lineSeed });
    const line = alignLine(offsetsToLine(offsets));
    const svg = lineToSvg(line, { renderer: "ribbon", scale: 1, padding: 2, ink: BASE_INK, ribbonWidth: RIBBON_WIDTH });
    return innerSvg(svg).width;
  };

  let lineSeed = seed;
  for (let paragraphIndex = 0; paragraphIndex < paragraphs.length; paragraphIndex++) {
    const paragraph = paragraphs[paragraphIndex];
    if (!paragraph) continue;
    const words = paragraph.split(/\s+/);
    let currentLine = "";
    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      const candidateWidth = measureWidth(candidate, lineSeed);
      if (currentLine && candidateWidth * size > availableW) {
        rows.push({ text: currentLine, paragraphGap: false });
        currentLine = word;
      } else {
        currentLine = candidate;
      }
      processedWords++;
      const percent = Math.min(65, Math.round(processedWords / totalWords * 65));
      onProgress(percent, `Laying out text · ${processedWords} of ${totalWords} words`);
      // Timer yields continue in hidden tabs; batching avoids one throttled timer per word.
      if (processedWords % 8 === 0) await yieldToBrowser();
      lineSeed++;
    }
    if (currentLine) rows.push({ text: currentLine, paragraphGap: false });
    if (paragraphIndex < paragraphs.length - 1 && paragraphs.slice(paragraphIndex + 1).some((item) => item.length)) {
      rows.push({ text: "", paragraphGap: true });
    }
  }

  const output: PageDocument[] = [];
  let elements: string[] = [];
  let y = MARGIN_TOP;
  let renderedLines = 0;
  const lineRows = rows.filter((row) => row.text).length;
  const startPage = () => { elements = []; y = MARGIN_TOP; };
  const finishPage = () => {
    output.push({ svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_W}" height="${PAGE_H}" viewBox="0 0 ${PAGE_W} ${PAGE_H}"><rect width="100%" height="100%" fill="${PAPER}"/>${elements.join("\n")}</svg>`, words: [] });
  };
  startPage();
  for (const row of rows) {
    if (!row.text) {
      const gapHeight = 20 * size;
      if (y + gapHeight > bottomY && elements.length) { finishPage(); startPage(); }
      y += gapHeight;
      continue;
    }
    const offsets = activeModel.write(row.text, { bias: 0.6, style, seed: seed + renderedLines });
    const line = alignLine(offsetsToLine(offsets));
    const raw = lineToSvg(line, { renderer: "ribbon", scale: 1, padding: 2, ink: BASE_INK, ribbonWidth: RIBBON_WIDTH });
    const rawLayout = innerSvg(raw);
    const scale = Math.min(size, availableW / rawLayout.width);
    const rendered = lineToSvg(line, { renderer: "ribbon", scale, padding: 2, ink: BASE_INK, ribbonWidth: RIBBON_WIDTH * scale });
    const layout = innerSvg(rendered);
    const gap = row.paragraphGap ? 10 * size : 0;
    const lineHeight = layout.height + 8 * size + gap;
    if (y + lineHeight > bottomY && elements.length) { finishPage(); startPage(); }
    y += gap;
    elements.push(`<svg x="${MARGIN_X}" y="${y.toFixed(1)}" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}" overflow="visible">${layout.body}</svg>`);
    y += layout.height + 8 * size;
    renderedLines++;
    onProgress(65 + Math.round(renderedLines / Math.max(1, lineRows) * 35), `Rendering handwriting · ${renderedLines} of ${lineRows} lines`);
    if (renderedLines % 4 === 0) await yieldToBrowser();
  }
  if (elements.length || output.length === 0) finishPage();
  onProgress(100, `Finished · ${output.length} page${output.length === 1 ? "" : "s"}`);
  return output;
}
async function buildSpeedWords(
  activeModel: CalligrapherModel,
  input: string,
  inputScales: number[],
  style: number,
  groupSingles: boolean,
  correctionsEnabled: boolean,
  correctionRate: number,
  onProgress: (percent: number, message: string) => void,
): Promise<SpeedWord[]> {
  const tokens: Array<{ text: string; start: number; end: number; localScale: number; paragraphEnd: boolean }> = [...input.matchAll(/\S+/g)].map((match) => {
    const start = match.index ?? 0;
    const text = normalizeText(match[0], activeModel).replace(/\s+/g, "");
    const scales = inputScales.slice(start, start + match[0].length);
    const localScale = scales.length ? scales.reduce((sum, value) => sum + value, 0) / scales.length : 1;
    return { text, start, end: start + match[0].length, localScale, paragraphEnd: false };
  }).filter((token) => token.text);
  if (!tokens.length) throw new Error("Enter some text first.");
  for (let index = 0; index < tokens.length; index++) {
    const next = tokens[index + 1];
    tokens[index].paragraphEnd = !next || input.slice(tokens[index].end, next.start).includes("\n");
  }
  const groups: Array<(typeof tokens)[number] & { partCount: number }> = [];
  for (let index = 0; index < tokens.length; index++) {
    const token = tokens[index];
    const next = tokens[index + 1];
    if (groupSingles && /^[^A-Za-z0-9]*[A-Za-z][^A-Za-z0-9]*$/.test(token.text)) {
      if (next && !input.slice(token.end, next.start).includes("\n")) {
        const textLength = token.text.length + next.text.length;
        groups.push({
          ...token, text: `${token.text} ${next.text}`, end: next.end,
          localScale: (token.localScale * token.text.length + next.localScale * next.text.length) / textLength,
          paragraphEnd: next.paragraphEnd, partCount: 2,
        });
        index++;
        continue;
      }
      const previous = groups.at(-1);
      if (previous?.partCount === 1 && !input.slice(previous.end, token.start).includes("\n")) {
        const textLength = previous.text.length + token.text.length;
        groups[groups.length - 1] = {
          ...previous, text: `${previous.text} ${token.text}`, end: token.end,
          localScale: (previous.localScale * previous.text.length + token.localScale * token.text.length) / textLength,
          paragraphEnd: token.paragraphEnd, partCount: 2,
        };
        continue;
      }
    }
    groups.push({ ...token, partCount: 1 });
  }
  const correctionPairs = [
    ["a", "o"], ["a", "d"], ["a", "e"], ["a", "c"], ["a", "u"],
    ["b", "d"], ["b", "h"], ["b", "l"], ["b", "p"],
    ["c", "e"], ["c", "o"], ["d", "p"], ["e", "i"], ["e", "l"], ["e", "o"],
    ["f", "t"], ["g", "j"], ["g", "q"], ["g", "y"], ["h", "k"], ["h", "n"],
    ["i", "j"], ["i", "l"], ["i", "t"], ["k", "h"], ["l", "t"],
    ["m", "n"], ["m", "w"], ["n", "h"], ["n", "r"], ["n", "u"],
    ["o", "c"], ["o", "q"], ["o", "u"], ["p", "b"], ["p", "q"],
    ["q", "g"], ["q", "p"], ["r", "s"], ["r", "v"], ["s", "f"], ["s", "z"],
    ["t", "f"], ["u", "v"], ["v", "w"], ["v", "y"], ["w", "m"], ["x", "k"], ["z", "s"],
  ] as const;
  const alternatives = new Map<string, Set<string>>();
  for (const [first, second] of correctionPairs) {
    alternatives.set(first, new Set([...(alternatives.get(first) ?? []), second]));
    alternatives.set(second, new Set([...(alternatives.get(second) ?? []), first]));
  }
  const specs: Array<(typeof groups)[number] & { wordType: WordType }> = [];
  for (const token of groups) {
    let typo: string | null = null;
    if (correctionsEnabled && correctionRate > 0 && Math.random() < correctionRate) {
      const letters = [...token.text].map((character, index) => ({ character, index })).filter(({ character }) => /[a-z]/i.test(character));
      const middleStart = Math.floor(letters.length / 4);
      const middleEnd = Math.ceil(letters.length * 3 / 4);
      const middleLetters = letters.length > 4 ? letters.slice(middleStart, middleEnd) : [];
      const selected = middleLetters[Math.floor(Math.random() * middleLetters.length)];
      const choices = selected ? [...(alternatives.get(selected.character.toLowerCase()) ?? [])] : [];
      if (selected && choices.length) {
        const mistaken = choices[Math.floor(Math.random() * choices.length)];
        const replacement = selected.character === selected.character.toUpperCase() ? mistaken.toUpperCase() : mistaken;
        typo = token.text.slice(0, selected.index) + replacement;
      }
    }
    if (typo) specs.push({ ...token, text: typo, paragraphEnd: false, wordType: "struck-through" });
    specs.push({ ...token, wordType: "word" });
  }
  const total = specs.length;
  const output: SpeedWord[] = [];
  const seed = Math.floor(Math.random() * 1_000_000);
  let completed = 0;
  for (const token of specs) {
    const offsets = activeModel.write(token.text, { bias: 0.6, style, seed: seed + completed });
    const line = offsetsToLine(offsets);
    const layout = innerSvg(lineToSvg(line, { renderer: "ribbon", scale: 1, padding: 2, ink: BASE_INK, ribbonWidth: RIBBON_WIDTH }));
    const baseline = Math.max(0, Math.min(layout.height, baselineInSvg(line)));
    output.push({
      id: nextWordId++, text: token.text, wordType: token.wordType, style, width: layout.width, height: layout.height, baseline, body: layout.body,
      strikeSvg: token.wordType === "struck-through" ? makeStrikethroughSvg(layout.width, layout.height) : "",
      paragraphEnd: token.paragraphEnd, localScale: token.localScale, postScale: 1, offsetX: 0, offsetY: 0, rotation: 0,
    });
    completed++;
    onProgress(Math.round(completed / total * 88), `Drawing words · ${completed} of ${total}`);
    if (completed % 8 === 0) await yieldToBrowser();
  }
  onProgress(90, "Placing words on pages...");
  return output;
}
function makeStrikethroughSvg(width: number, height: number): string {
  const strokes = 2 + Math.floor(Math.random() * 2);
  const paths: string[] = [];
  for (let index = 0; index < strokes; index++) {
    const startX = -width * (0.015 + Math.random() * 0.045);
    const endX = width * (1.01 + Math.random() * 0.045);
    const spacing = strokes > 1 ? index / (strokes - 1) : 0.5;
    const middleY = height * (0.32 + spacing * 0.36 + (Math.random() - 0.5) * 0.04);
    const tilt = (Math.random() - 0.5) * height * 0.4;
    const pointCount = 4 + Math.floor(Math.random() * 2);
    const points = Array.from({ length: pointCount }, (_, pointIndex) => {
      const progress = pointIndex / (pointCount - 1);
      const x = startX + (endX - startX) * progress + (Math.random() - 0.5) * width * 0.025;
      const y = middleY + tilt * (progress - 0.5) + (Math.random() - 0.5) * height * 0.075;
      return { x, y };
    });
    let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
    for (let pointIndex = 0; pointIndex < points.length - 1; pointIndex++) {
      const previous = points[Math.max(0, pointIndex - 1)];
      const first = points[pointIndex];
      const second = points[pointIndex + 1];
      const next = points[Math.min(points.length - 1, pointIndex + 2)];
      const control1 = { x: first.x + (second.x - previous.x) / 6, y: first.y + (second.y - previous.y) / 6 };
      const control2 = { x: second.x - (next.x - first.x) / 6, y: second.y - (next.y - first.y) / 6 };
      d += ` C ${control1.x.toFixed(1)} ${control1.y.toFixed(1)} ${control2.x.toFixed(1)} ${control2.y.toFixed(1)} ${second.x.toFixed(1)} ${second.y.toFixed(1)}`;
    }
    paths.push(`<path d="${d}" fill="none" stroke="${BASE_INK}" stroke-width="${RIBBON_WIDTH}" stroke-linecap="round" stroke-linejoin="round" stroke-opacity="${(0.94 + Math.random() * 0.06).toFixed(2)}"/>`);
  }
  return paths.join("");
}
function composeSpeedPages(words: SpeedWord[], size: number, wordGap: number, lineGap: number, topMargin: number, leftMargin: number): PageDocument[] {
  const availableW = PAGE_W - leftMargin - 60;
  const bottomY = PAGE_H - MARGIN_BOTTOM;
  const rows: Array<{ words: PlacedWord[]; ascent: number; descent: number; height: number }> = [];
  let row: { words: PlacedWord[]; ascent: number; descent: number; height: number } = { words: [], ascent: 0, descent: 0, height: 0 };
  let x = 0;
  const finishRow = () => {
    if (row.words.length) rows.push(row);
    row = { words: [], ascent: 0, descent: 0, height: 0 }; x = 0;
  };
  for (const word of words) {
    const scale = Math.min(size * word.localScale * word.postScale, availableW / word.width);
    const width = word.width * scale;
    const height = word.height * scale;
    const gap = row.words.length ? Math.max(0, wordGap * size) : 0;
    if (row.words.length && x + gap + width > availableW) finishRow();
    const actualGap = row.words.length ? Math.max(0, wordGap * size) : 0;
    x += actualGap;
    row.words.push({ word, x, y: 0, scale, width, height });
    row.ascent = Math.max(row.ascent, word.baseline * scale);
    row.descent = Math.max(row.descent, (word.height - word.baseline) * scale);
    row.height = row.ascent + row.descent;
    x += width;
    if (word.paragraphEnd) finishRow();
  }
  finishRow();

  const output: PageDocument[] = [];
  let elements: string[] = [];
  let pageWords: PlacedWord[] = [];
  let y = topMargin;
  const finishPage = () => output.push({ svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_W}" height="${PAGE_H}" viewBox="0 0 ${PAGE_W} ${PAGE_H}"><rect width="100%" height="100%" fill="${PAPER}"/>${elements.join("\n")}</svg>`, words: pageWords });
  for (const line of rows) {
    const lineHeight = line.height + lineGap;
    if (y + lineHeight > bottomY && elements.length) { finishPage(); elements = []; pageWords = []; y = topMargin; }
    for (const placed of line.words) {
      const top = y + line.ascent - placed.word.baseline * placed.scale;
      placed.x += leftMargin; placed.y = top;
      pageWords.push(placed);
      elements.push(wordSvgMarkup(placed));
    }
    y += lineHeight;
  }
  if (elements.length || output.length === 0) finishPage();
  return output;
}
function wordSvgMarkup(placed: PlacedWord): string {
  return `<svg x="${placed.x.toFixed(1)}" y="${placed.y.toFixed(1)}" width="${placed.width.toFixed(1)}" height="${placed.height.toFixed(1)}" viewBox="0 0 ${placed.word.width} ${placed.word.height}" overflow="visible">${placed.word.body}${placed.word.strikeSvg}</svg>`;
}
function recolor(markup: string): string { return markup.replaceAll(BASE_INK, inkSelect.value); }
function pageBackgroundSvg(): string {
  return backgroundMode === 0
    ? `<rect width="100%" height="100%" fill="${PAPER}"/>`
    : (() => {
      const scale = PAGE_W / 400;
      const em = 10 * 96 / 72;
      const rowHeight = em * 1.5 * scale;
      const ruleHeight = em * 0.05 * scale;
      const fadeEnd = em * 0.1 * scale;
      const topMargin = 50 * scale;
      const leftMargin = 50 * scale;
      const marginRule = 2 * scale;
      return `<defs><linearGradient id="lined-rule-fade" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="${rowHeight}"><stop offset="0%" stop-color="#999"/><stop offset="${(100 * ruleHeight / rowHeight).toFixed(3)}%" stop-color="#999"/><stop offset="${(100 * fadeEnd / rowHeight).toFixed(3)}%" stop-color="#999" stop-opacity="0"/><stop offset="100%" stop-color="#999" stop-opacity="0"/></linearGradient><pattern id="lined-paper" x="0" y="${topMargin}" width="${PAGE_W}" height="${rowHeight}" patternUnits="userSpaceOnUse"><rect width="${PAGE_W}" height="${rowHeight}" fill="url(#lined-rule-fade)"/></pattern></defs><rect width="100%" height="100%" fill="#fff"/><rect x="0" y="${topMargin}" width="${PAGE_W}" height="${PAGE_H - topMargin}" fill="url(#lined-paper)"/><rect x="0" y="${topMargin - marginRule / 2}" width="${PAGE_W}" height="${marginRule}" fill="#ffc0cb"/><rect x="${leftMargin - marginRule / 2}" y="0" width="${marginRule}" height="${PAGE_H}" fill="#ffc0cb"/>`;
    })();
}
function shadowGradientSvg(): string {
  const radians = shadowAngle * Math.PI / 180;
  const gradientLength = Math.abs(PAGE_W * Math.sin(radians)) + Math.abs(PAGE_H * Math.cos(radians));
  const dx = Math.sin(radians) * gradientLength / 2; const dy = Math.cos(radians) * gradientLength / 2;
  const centerX = PAGE_W / 2; const centerY = PAGE_H / 2;
  return `<defs><linearGradient id="shadow-gradient" gradientUnits="userSpaceOnUse" x1="${(centerX - dx).toFixed(2)}" y1="${(centerY + dy).toFixed(2)}" x2="${(centerX + dx).toFixed(2)}" y2="${(centerY - dy).toFixed(2)}"><stop offset="0" stop-color="#000" stop-opacity="${(0x88 / 0xff).toFixed(6)}"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient></defs>`;
}
function placedVisualBounds(placed: PlacedWord) {
  const rotation = (placed.word.rotation || 0) * Math.PI / 180;
  const width = Math.abs(placed.width * Math.cos(rotation)) + Math.abs(placed.height * Math.sin(rotation));
  const height = Math.abs(placed.width * Math.sin(rotation)) + Math.abs(placed.height * Math.cos(rotation));
  const centerX = placed.x + placed.word.offsetX + placed.width / 2;
  const centerY = placed.y + placed.word.offsetY + placed.height / 2;
  return { left: centerX - width / 2, top: centerY - height / 2, right: centerX + width / 2, bottom: centerY + height / 2 };
}
function svgPoint(event: PointerEvent) {
  const rect = preview.getBoundingClientRect();
  return { x: Math.max(0, Math.min(PAGE_W, (event.clientX - rect.left) * PAGE_W / rect.width)), y: Math.max(0, Math.min(PAGE_H, (event.clientY - rect.top) * PAGE_H / rect.height)) };
}
function serializePage(page: PageDocument, hitTargets = false): string {
  const words = page.words.map((placed) => {
    const { word } = placed; const x = placed.x + word.offsetX; const y = placed.y + word.offsetY;
    const centerX = x + placed.width / 2; const centerY = y + placed.height / 2;
    const rotation = word.rotation || 0;
    const transform = rotation ? ` transform="rotate(${rotation.toFixed(2)} ${centerX.toFixed(1)} ${centerY.toFixed(1)})"` : "";
    const ink = `<svg x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${placed.width.toFixed(1)}" height="${placed.height.toFixed(1)}" viewBox="0 0 ${word.width} ${word.height}" overflow="visible">${word.body}${word.strikeSvg}</svg>`;
    const hit = hitTargets ? `<rect class="word-hit" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${placed.width.toFixed(1)}" height="${placed.height.toFixed(1)}" fill="transparent"/>` : "";
    return `<g${hitTargets ? ` data-word-id="${word.id}"` : ""}${transform}>${ink}${hit}</g>`;
  }).join("");
  const selected = hitTargets ? page.words.filter((placed) => selectedWordIds.has(placed.word.id)) : [];
  const selection = selected.length ? (() => {
    const boxes = selected.map(placedVisualBounds);
    const left = Math.min(...boxes.map((box) => box.left)); const top = Math.min(...boxes.map((box) => box.top));
    const right = Math.max(...boxes.map((box) => box.right)); const bottom = Math.max(...boxes.map((box) => box.bottom));
    const wordBoxes = boxes.map((box) => `<rect class="selected-word" x="${box.left.toFixed(1)}" y="${box.top.toFixed(1)}" width="${(box.right - box.left).toFixed(1)}" height="${(box.bottom - box.top).toFixed(1)}"/>`).join("");
    const handle = (name: string, x: number, y: number) => `<rect class="resize-handle" data-resize-handle="${name}" x="${(x - 4).toFixed(1)}" y="${(y - 4).toFixed(1)}" width="8" height="8" rx="2"/>`;
    return `${wordBoxes}<rect class="word-selection" x="${left.toFixed(1)}" y="${top.toFixed(1)}" width="${(right - left).toFixed(1)}" height="${(bottom - top).toFixed(1)}"/>${handle("nw", left, top)}${handle("ne", right, top)}${handle("sw", left, bottom)}<circle class="rotate-handle" data-rotate-handle="true" cx="${right.toFixed(1)}" cy="${bottom.toFixed(1)}" r="5"><title>Drag to rotate</title></circle>`;
  })() : "";
  const marquee = hitTargets && marqueeState?.changed
    ? `<rect class="marquee-selection" x="${Math.min(marqueeState.startX, marqueeState.currentX).toFixed(1)}" y="${Math.min(marqueeState.startY, marqueeState.currentY).toFixed(1)}" width="${Math.abs(marqueeState.currentX - marqueeState.startX).toFixed(1)}" height="${Math.abs(marqueeState.currentY - marqueeState.startY).toFixed(1)}"/>`
    : "";
  const content = `${pageBackgroundSvg()}${words}${applyShadow ? `<rect width="100%" height="100%" fill="url(#shadow-gradient)"/>` : ""}`;
  const shadowDefs = applyShadow ? shadowGradientSvg() : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE_W}" height="${PAGE_H}" viewBox="0 0 ${PAGE_W} ${PAGE_H}">${shadowDefs}${content}${selection}${marquee}</svg>`;
}
function renderOverlay() {
  const page = pages[currentPage];
  if (!page) return;
  page.svg = recolor(serializePage(page));
  const content = serializePage(page, true).replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  preview.innerHTML = recolor(content);
}
function finalSvg(page: PageDocument): string { return recolor(serializePage(page)); }
function renderCurrentPage() {
  if (!pages.length) return;
  renderOverlay();
  pageNumber.textContent = `Page ${currentPage + 1} of ${pages.length}`;
  pageInfo.textContent = `A4 · ${pages.length} page${pages.length === 1 ? "" : "s"}`;
  prevButton.disabled = currentPage === 0; nextButton.disabled = currentPage === pages.length - 1;
  downloadPageButton.disabled = false;
  downloadButton.disabled = false;
  applyPageZoom();
}
function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = filename; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
async function pageToPng(page: PageDocument): Promise<Blob> {
  const url = URL.createObjectURL(new Blob([finalSvg(page)], { type: "image/svg+xml;charset=utf-8" }));
  try {
    const image = new Image(); image.src = url; await image.decode();
    const canvas = document.createElement("canvas"); canvas.width = PAGE_W * 2; canvas.height = PAGE_H * 2;
    const context = canvas.getContext("2d"); if (!context) throw new Error("Could not create the PNG canvas.");
    context.scale(2, 2); context.drawImage(image, 0, 0, PAGE_W, PAGE_H);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("PNG export failed.")), "image/png"));
  } finally { URL.revokeObjectURL(url); }
}
// Minimal ZIP writer (STORE method). PNGs are already compressed, so deflate is unnecessary.
const crcTable = (() => { const table = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1); table[n] = c >>> 0; } return table; })();
function crc32(data: Uint8Array): number { let crc = 0xffffffff; for (const byte of data) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8); return (crc ^ 0xffffffff) >>> 0; }
function makeZip(files: Array<{ name: string; data: Uint8Array }>): Blob {
  const encoder = new TextEncoder(); const localParts: Uint8Array[] = []; const centralParts: Uint8Array[] = []; let offset = 0;
  const put16 = (view: DataView, at: number, value: number) => view.setUint16(at, value, true);
  const put32 = (view: DataView, at: number, value: number) => view.setUint32(at, value >>> 0, true);
  for (const file of files) {
    const name = encoder.encode(file.name); const crc = crc32(file.data);
    const local = new Uint8Array(30 + name.length); const lv = new DataView(local.buffer);
    put32(lv, 0, 0x04034b50); put16(lv, 4, 20); put16(lv, 6, 0x0800); put16(lv, 8, 0); put32(lv, 14, crc); put32(lv, 18, file.data.length); put32(lv, 22, file.data.length); put16(lv, 26, name.length); local.set(name, 30);
    localParts.push(local, file.data);
    const central = new Uint8Array(46 + name.length); const cv = new DataView(central.buffer);
    put32(cv, 0, 0x02014b50); put16(cv, 4, 20); put16(cv, 6, 20); put16(cv, 8, 0x0800); put16(cv, 10, 0); put32(cv, 16, crc); put32(cv, 20, file.data.length); put32(cv, 24, file.data.length); put16(cv, 28, name.length); put32(cv, 42, offset); central.set(name, 46);
    centralParts.push(central); offset += local.length + file.data.length;
  }
  const centralSize = centralParts.reduce((sum, part) => sum + part.length, 0);
  const end = new Uint8Array(22); const ev = new DataView(end.buffer); put32(ev, 0, 0x06054b50); put16(ev, 8, files.length); put16(ev, 10, files.length); put32(ev, 12, centralSize); put32(ev, 16, offset);
  // Copy typed arrays into ArrayBuffer-backed views accepted by the DOM Blob typings.
  return new Blob([...localParts, ...centralParts, end].map((part) => new Uint8Array(part)), { type: "application/zip" });
}

textSize.addEventListener("input", () => {
  textSizeValue.value = `${textSize.value}%`; textSizeValue.textContent = `${textSize.value}%`;
  if (speedWords) { speedTextSize = Number(textSize.value) / 100; reflowSpeedPages(); }
});
function trackRangeHistory(input: HTMLInputElement) {
  let before: DocumentSnapshot | null = null;
  const begin = () => { if (!before) before = captureDocument(); };
  input.addEventListener("pointerdown", begin);
  input.addEventListener("keydown", (event) => { if (["ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"].includes(event.key)) begin(); });
  input.addEventListener("change", () => {
    if (before && (before.textSize !== textSize.value || before.wordSpacing !== wordSpacing.value || before.lineSpacing !== lineSpacing.value || before.topSpacing !== topSpacing.value || before.leftSpacing !== leftSpacing.value)) pushUndo(before);
    before = null;
  });
}
trackRangeHistory(textSize); trackRangeHistory(wordSpacing); trackRangeHistory(lineSpacing); trackRangeHistory(topSpacing); trackRangeHistory(leftSpacing);
function insertPlainText(value: string) {
  const selection = window.getSelection();
  if (!selection) return;
  const range = selection.rangeCount && textArea.contains(selection.anchorNode) ? selection.getRangeAt(0) : document.createRange();
  if (!textArea.contains(selection.anchorNode)) { range.selectNodeContents(textArea); range.collapse(false); }
  range.deleteContents();
  const inserted = document.createTextNode(value); range.insertNode(inserted); range.setStartAfter(inserted); range.collapse(true);
  selection.removeAllRanges(); selection.addRange(range);
  textArea.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: value }));
}
textArea.addEventListener("keydown", (event) => {
  if (event.key === "Enter") { event.preventDefault(); insertPlainText("\n"); }
});
textArea.addEventListener("paste", (event) => {
  event.preventDefault(); insertPlainText(event.clipboardData?.getData("text/plain") ?? "");
});
function updateSpacingOutputs() {
  wordSpacingValue.value = `${wordSpacing.value} px`; wordSpacingValue.textContent = `${wordSpacing.value} px`;
  lineSpacingValue.value = `${lineSpacing.value} px`; lineSpacingValue.textContent = `${lineSpacing.value} px`;
  topSpacingValue.value = `${topSpacing.value} px`; topSpacingValue.textContent = `${topSpacing.value} px`;
  leftSpacingValue.value = `${leftSpacing.value} px`; leftSpacingValue.textContent = `${leftSpacing.value} px`;
}
function reflowSpeedPages() {
  if (!speedWords) return;
  const previousPage = currentPage;
  pages = composeSpeedPages(speedWords, speedTextSize, Number(wordSpacing.value), Number(lineSpacing.value) - 8, Number(topSpacing.value), Number(leftSpacing.value));
  const selectedPage = pages.findIndex((page) => page.words.some((placed) => selectedWordIds.has(placed.word.id)));
  currentPage = selectedPage >= 0 ? selectedPage : Math.min(previousPage, pages.length - 1);
  const visibleIds = new Set(pages[currentPage]?.words.map((placed) => placed.word.id) ?? []);
  selectedWordIds = new Set([...selectedWordIds].filter((id) => visibleIds.has(id)));
  renderCurrentPage();
}
pairModeButton.addEventListener("click", () => {
  pairMode = !pairMode;
  pairModeButton.setAttribute("aria-pressed", String(pairMode));
});
strikethroughModeButton.addEventListener("click", () => {
  strikethroughsEnabled = !strikethroughsEnabled;
  strikethroughModeButton.setAttribute("aria-pressed", String(strikethroughsEnabled));
  strikethroughSettings.hidden = !strikethroughsEnabled;
});
strikethroughRate.addEventListener("input", () => {
  const position = Number(strikethroughRate.value) / 100;
  const maxRate = 0.25;
  const easing = (1 - 2 ** (-5 * position)) / (1 - 2 ** -5);
  const rate = maxRate * easing;
  strikethroughRate.dataset.rate = String(rate);
  const displayedRate = position === 0 || position === 1 ? (rate * 100).toFixed(0) : (rate * 100).toFixed(1);
  strikethroughRateValue.value = `${displayedRate}%`;
  strikethroughRateValue.textContent = strikethroughRateValue.value;
});
applyShadowButton.addEventListener("click", () => {
  applyShadow = !applyShadow;
  if (applyShadow) shadowAngle = Math.random() * 360;
  applyShadowButton.setAttribute("aria-pressed", String(applyShadow));
  if (pages.length) renderCurrentPage();
});
wordSpacing.addEventListener("input", () => { updateSpacingOutputs(); reflowSpeedPages(); });
lineSpacing.addEventListener("input", () => { updateSpacingOutputs(); reflowSpeedPages(); });
topSpacing.addEventListener("input", () => { updateSpacingOutputs(); reflowSpeedPages(); });
leftSpacing.addEventListener("input", () => { updateSpacingOutputs(); reflowSpeedPages(); });
function cycleBackground(direction: number) {
  const before = captureDocument();
  backgroundMode = (backgroundMode + direction + 2) % 2;
  backgroundName.textContent = backgroundMode === 0 ? "Blank" : "Lined";
  pushUndo(before);
  if (pages.length) renderCurrentPage();
}
backgroundPrevButton.addEventListener("click", () => cycleBackground(-1));
backgroundNextButton.addEventListener("click", () => cycleBackground(1));
inkSelect.addEventListener("change", () => {
  if (lastInk !== inkSelect.value) { const before = captureDocument(); before.ink = lastInk; pushUndo(before); lastInk = inkSelect.value; }
  if (pages.length) renderCurrentPage();
});
generateButton.addEventListener("click", async () => {
  if (!model) return;
  const beforeGeneration = captureDocument();
  generateButton.disabled = true; downloadPageButton.disabled = true; downloadButton.disabled = true;
  pairModeButton.disabled = true; strikethroughModeButton.disabled = true; strikethroughRate.disabled = true; applyShadowButton.disabled = true; wordSpacing.disabled = true; lineSpacing.disabled = true; topSpacing.disabled = true; leftSpacing.disabled = true;
  generationProgress.hidden = false; progressFill.style.width = "0%"; progressPercent.textContent = "0%";
  setStatus("Starting generation...");
  try {
    const report = (percent: number, message: string) => { progressFill.style.width = `${percent}%`; progressPercent.textContent = `${percent}%`; setStatus(message); };
    const editor = readEditorText();
    speedWords = await buildSpeedWords(model, editor.text, editor.scales, Number(styleSelect.value), pairMode, strikethroughsEnabled, Number(strikethroughRate.dataset.rate ?? 0), report);
    speedTextSize = Number(textSize.value) / 100;
    pages = composeSpeedPages(speedWords, speedTextSize, Number(wordSpacing.value), Number(lineSpacing.value) - 8, Number(topSpacing.value), Number(leftSpacing.value));
    pushUndo(beforeGeneration);
    report(100, `Finished · ${pages.length} page${pages.length === 1 ? "" : "s"}`);
    currentPage = 0; selectedWordIds.clear();
    pageStage.hidden = false; placeholder.hidden = true; renderCurrentPage();
    setStatus("");
  } catch (error) { setStatus(error instanceof Error ? error.message : String(error)); }
  finally {
    generateButton.disabled = false; pairModeButton.disabled = false; strikethroughModeButton.disabled = false; strikethroughRate.disabled = false; applyShadowButton.disabled = false;
    wordSpacing.disabled = false; lineSpacing.disabled = false; topSpacing.disabled = false; leftSpacing.disabled = false;
    downloadPageButton.disabled = !pages[currentPage];
    downloadButton.disabled = pages.length === 0;
  }
});
prevButton.addEventListener("click", () => { if (currentPage > 0) { currentPage--; selectedWordIds.clear(); renderCurrentPage(); } });
nextButton.addEventListener("click", () => { if (currentPage < pages.length - 1) { currentPage++; selectedWordIds.clear(); renderCurrentPage(); } });
preview.addEventListener("pointerdown", (event) => {
  const rotateHandle = (event.target as Element).closest<SVGCircleElement>("[data-rotate-handle]");
  const resizeHandle = (event.target as Element).closest<SVGRectElement>("[data-resize-handle]");
  const target = (event.target as Element).closest<SVGGElement>("[data-word-id]");
  const point = svgPoint(event);
  if (!rotateHandle && !resizeHandle && !target) {
    marqueeState = { startX: point.x, startY: point.y, currentX: point.x, currentY: point.y, additive: event.shiftKey, baseSelection: event.shiftKey ? [...selectedWordIds] : [], changed: false };
    preview.setPointerCapture(event.pointerId); event.preventDefault(); return;
  }
  if (rotateHandle) {
    const selected = pages[currentPage]?.words.filter((placed) => selectedWordIds.has(placed.word.id)) ?? [];
    if (!selected.length) return;
    const bounds = selected.map(placedVisualBounds);
    const centerX = (Math.min(...bounds.map((box) => box.left)) + Math.max(...bounds.map((box) => box.right))) / 2;
    const centerY = (Math.min(...bounds.map((box) => box.top)) + Math.max(...bounds.map((box) => box.bottom))) / 2;
    rotationState = {
      centerX, centerY, startAngle: Math.atan2(point.y - centerY, point.x - centerX),
      items: selected.map((placed) => ({ id: placed.word.id, left: placed.x + placed.word.offsetX, top: placed.y + placed.word.offsetY, width: placed.width, height: placed.height, rotation: placed.word.rotation || 0 })),
      before: captureDocument(), changed: false,
    };
    preview.setPointerCapture(event.pointerId); event.preventDefault(); return;
  }
  if (resizeHandle) {
    const selected = pages[currentPage]?.words.filter((placed) => selectedWordIds.has(placed.word.id)) ?? [];
    if (!selected.length) return;
    const items = selected.map((placed) => ({ id: placed.word.id, left: placed.x + placed.word.offsetX, top: placed.y + placed.word.offsetY, width: placed.width, height: placed.height, scale: placed.scale, postScale: placed.word.postScale }));
    resizeState = {
      handle: resizeHandle.dataset.resizeHandle ?? "se", startX: point.x, startY: point.y,
      bounds: { left: Math.min(...items.map((item) => item.left)), top: Math.min(...items.map((item) => item.top)), right: Math.max(...items.map((item) => item.left + item.width)), bottom: Math.max(...items.map((item) => item.top + item.height)) },
      items, before: captureDocument(), changed: false,
    };
    preview.setPointerCapture(event.pointerId); event.preventDefault(); return;
  }
  const wordId = Number(target!.dataset.wordId);
  if (event.shiftKey) {
    if (selectedWordIds.has(wordId)) selectedWordIds.delete(wordId); else selectedWordIds.add(wordId);
    renderOverlay(); event.preventDefault(); return;
  }
  if (!selectedWordIds.has(wordId)) selectedWordIds = new Set([wordId]);
  const selected = pages[currentPage]?.words.filter((placed) => selectedWordIds.has(placed.word.id)) ?? [];
  dragState = { startX: point.x, startY: point.y, items: selected.map((placed) => ({ id: placed.word.id, offsetX: placed.word.offsetX, offsetY: placed.word.offsetY })), before: captureDocument(), changed: false };
  preview.setPointerCapture(event.pointerId); event.preventDefault(); renderOverlay();
});
preview.addEventListener("pointermove", (event) => {
  if (marqueeState) {
    const point = svgPoint(event);
    marqueeState.currentX = point.x; marqueeState.currentY = point.y;
    if (Math.hypot(point.x - marqueeState.startX, point.y - marqueeState.startY) > 3) marqueeState.changed = true;
    if (!marqueeState.changed) return;
    const left = Math.min(marqueeState.startX, point.x); const right = Math.max(marqueeState.startX, point.x);
    const top = Math.min(marqueeState.startY, point.y); const bottom = Math.max(marqueeState.startY, point.y);
    selectedWordIds = new Set(marqueeState.baseSelection);
    for (const placed of pages[currentPage]?.words ?? []) {
      const bounds = placedVisualBounds(placed);
      if (bounds.left <= right && bounds.right >= left && bounds.top <= bottom && bounds.bottom >= top) selectedWordIds.add(placed.word.id);
    }
    renderOverlay(); return;
  }
  if (rotationState) {
    const point = svgPoint(event);
    const angle = Math.atan2(point.y - rotationState.centerY, point.x - rotationState.centerX);
    const delta = Math.atan2(Math.sin(angle - rotationState.startAngle), Math.cos(angle - rotationState.startAngle));
    if (Math.abs(delta) <= Math.PI / 180) return;
    if (!rotationState.changed) { pushUndo(rotationState.before); rotationState.changed = true; }
    const cos = Math.cos(delta); const sin = Math.sin(delta);
    for (const item of rotationState.items) {
      const placed = pages[currentPage]?.words.find((current) => current.word.id === item.id);
      if (!placed) continue;
      const itemCenterX = item.left + item.width / 2; const itemCenterY = item.top + item.height / 2;
      const relativeX = itemCenterX - rotationState.centerX; const relativeY = itemCenterY - rotationState.centerY;
      const nextCenterX = rotationState.centerX + relativeX * cos - relativeY * sin;
      const nextCenterY = rotationState.centerY + relativeX * sin + relativeY * cos;
      placed.word.offsetX = nextCenterX - item.width / 2 - placed.x;
      placed.word.offsetY = nextCenterY - item.height / 2 - placed.y;
      placed.word.rotation = item.rotation + delta * 180 / Math.PI;
    }
    renderOverlay(); return;
  }
  if (resizeState) {
    const point = svgPoint(event); const dx = point.x - resizeState.startX; const dy = point.y - resizeState.startY;
    if (Math.hypot(dx, dy) <= 2) return;
    if (!resizeState.changed) { pushUndo(resizeState.before); resizeState.changed = true; }
    const bounds = resizeState.bounds;
    const growsLeft = resizeState.handle.includes("w"); const growsTop = resizeState.handle.includes("n");
    const groupWidth = bounds.right - bounds.left; const groupHeight = bounds.bottom - bounds.top;
    const factor = Math.max(0.25, 1 + Math.max((growsLeft ? -dx : dx) / groupWidth, (growsTop ? -dy : dy) / groupHeight));
    const anchorX = growsLeft ? bounds.right : bounds.left; const anchorY = growsTop ? bounds.bottom : bounds.top;
    for (const item of resizeState.items) {
      const placed = pages[currentPage]?.words.find((current) => current.word.id === item.id);
      if (!placed) continue;
      const left = anchorX + (item.left - anchorX) * factor; const top = anchorY + (item.top - anchorY) * factor;
      placed.width = item.width * factor; placed.height = item.height * factor; placed.scale = item.scale * factor;
      placed.word.postScale = item.postScale * factor;
      placed.word.offsetX = left - placed.x; placed.word.offsetY = top - placed.y;
    }
    renderOverlay(); return;
  }
  if (!dragState) return;
  const point = svgPoint(event);
  const dx = point.x - dragState.startX; const dy = point.y - dragState.startY;
  if (Math.hypot(dx, dy) <= 2) return;
  if (!dragState.changed) { pushUndo(dragState.before); dragState.changed = true; }
  for (const item of dragState.items) {
    const placed = pages[currentPage]?.words.find((current) => current.word.id === item.id);
    if (placed) { placed.word.offsetX = item.offsetX + dx; placed.word.offsetY = item.offsetY + dy; }
  }
  renderOverlay();
});
async function regenerateSelectedWords() {
  if (!model || regeneratingSelectedWords) return;
  const selected = pages[currentPage]?.words.filter((placed) => selectedWordIds.has(placed.word.id)) ?? [];
  if (!selected.length) return;
  const before = captureDocument(); let changed = false;
  try {
    regeneratingSelectedWords = true;
    setStatus(`Regenerating ${selected.length} word${selected.length === 1 ? "" : " groups"}...`);
    for (const placed of selected) {
      const offsets = model.write(placed.word.text, { bias: 0.6, style: placed.word.style, seed: Math.floor(Math.random() * 1_000_000) });
      const line = offsetsToLine(offsets);
      const layout = innerSvg(lineToSvg(line, { renderer: "ribbon", scale: 1, padding: 2, ink: BASE_INK, ribbonWidth: RIBBON_WIDTH }));
      placed.word.width = layout.width; placed.word.height = layout.height; placed.word.baseline = Math.max(0, Math.min(layout.height, baselineInSvg(line))); placed.word.body = layout.body;
      placed.word.strikeSvg = placed.word.wordType === "struck-through" ? makeStrikethroughSvg(layout.width, layout.height) : "";
      changed = true;
    }
    if (changed) pushUndo(before);
    renderOverlay(); setStatus("");
  } catch (error) {
    if (changed) pushUndo(before);
    renderOverlay(); setStatus(error instanceof Error ? error.message : String(error));
  }
  finally { regeneratingSelectedWords = false; }
}
document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase(); const mod = event.ctrlKey || event.metaKey;
  const editingText = textArea.contains(document.activeElement);
  if (mod && key === "z" && !editingText) { event.preventDefault(); if (event.shiftKey) redoDocument(); else undoDocument(); return; }
  if (mod && key === "y" && !editingText) { event.preventDefault(); redoDocument(); return; }
  if (event.ctrlKey && key === "r" && selectedWordIds.size && pages.length) { event.preventDefault(); void regenerateSelectedWords(); }
});
preview.addEventListener("pointerup", () => {
  if (marqueeState) {
    if (!marqueeState.changed && !marqueeState.additive) selectedWordIds.clear();
    marqueeState = null; renderOverlay();
  }
  rotationState = null; resizeState = null; dragState = null;
});
preview.addEventListener("pointercancel", () => { dragState = null; resizeState = null; rotationState = null; marqueeState = null; renderOverlay(); });
document.addEventListener("pointerdown", (event) => {
  const target = event.target as Node;
  const clickedInsidePreview = event.composedPath().includes(preview);
  if (selectedWordIds.size && !clickedInsidePreview) {
    selectedWordIds.clear();
    if (pages.length) renderOverlay();
  }
});
zoomOutButton.addEventListener("click", () => { pageZoom = Math.max(MIN_ZOOM, Math.round((pageZoom - 0.1) * 10) / 10); applyPageZoom(); });
zoomInButton.addEventListener("click", () => { pageZoom = Math.min(MAX_ZOOM, Math.round((pageZoom + 0.1) * 10) / 10); applyPageZoom(); });
zoomFitButton.addEventListener("click", () => { pageZoom = 1; applyPageZoom(); paperWrap.scrollTo({ left: 0, top: 0, behavior: "smooth" }); });
const pageResizeObserver = new ResizeObserver(() => { if (pages.length) applyPageZoom(); });
pageResizeObserver.observe(paperWrap);

downloadButton.addEventListener("click", async () => {
  if (!pages.length) return; downloadButton.disabled = true; setStatus(`Rendering ${pages.length} PNG page${pages.length === 1 ? "" : "s"}...`);
  try {
    const files: Array<{ name: string; data: Uint8Array }> = [];
    for (let i = 0; i < pages.length; i++) {
      setStatus(`Rendering page ${i + 1} of ${pages.length}...`);
      const blob = await pageToPng(pages[i]); files.push({ name: `page-${String(i + 1).padStart(2, "0")}.png`, data: new Uint8Array(await blob.arrayBuffer()) });
    }
    downloadBlob(makeZip(files), "longhand-pages.zip"); setStatus(`Downloaded longhand-pages.zip (${pages.length} pages).`);
  } catch (error) { setStatus(error instanceof Error ? error.message : String(error)); }
  finally { downloadButton.disabled = false; }
});
downloadPageButton.addEventListener("click", async () => {
  const pageIndex = currentPage;
  const page = pages[pageIndex];
  if (!page) return;
  downloadPageButton.disabled = true;
  setStatus(`Rendering page ${pageIndex + 1}...`);
  try {
    const blob = await pageToPng(page);
    downloadBlob(blob, `longhand-page-${String(pageIndex + 1).padStart(2, "0")}.png`);
    setStatus(`Downloaded page ${pageIndex + 1}.`);
  } catch (error) { setStatus(error instanceof Error ? error.message : String(error)); }
  finally { downloadPageButton.disabled = !pages[currentPage]; }
});
(async () => {
  try { model = await loadModel(); setStatus(""); generateButton.disabled = false; }
  catch (error) { setStatus(error instanceof Error ? error.message : String(error)); }
})();
