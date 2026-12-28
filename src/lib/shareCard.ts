import { computeStyleSignature, type StyleSignature } from "./styleSignature";
import { localDateKey } from "./storage";

export type GameKey = "orbit" | "alibi" | "leap";
export type ShareCardAspect = "landscape" | "portrait";

export interface ShareCardPayload {
  game: GameKey;
  date: string;
  headlineMetric: string;
  subMetric: string;
  aspect?: ShareCardAspect;
  orbitRegions?: number[][];
  leapRarities?: number[];
  alibiStates?: Array<"cleared" | "accused" | "neutral">;
  styleSignature?: StyleSignature;
  seasonLabel?: string;
  dropType?: string;
}

const PALETTE = {
  bg: "#F6F3EC",
  surface: "#EAE4D7",
  ink: "#16161A",
  muted: "#4A4A55",
  border: "rgba(22, 22, 26, 0.18)",
  orbit: "#E05A47",
  alibi: "#2B6CB0",
  leap: "#4D7C0F",
};

function accentFor(game: GameKey): string {
  if (game === "orbit") return PALETTE.orbit;
  if (game === "alibi") return PALETTE.alibi;
  return PALETTE.leap;
}

function labelFor(game: GameKey): string {
  if (game === "orbit") return "ORBIT · 2-STAR BATTLE";
  if (game === "alibi") return "ALIBI · DEDUCTION";
  return "LEAP · RARITY HOP";
}

export async function renderShareCardPng(payload: ShareCardPayload): Promise<Blob> {
  const styleSignature = payload.styleSignature ?? computeStyleSignature(payload.date);
  const aspect = payload.aspect ?? "landscape";
  const width = aspect === "landscape" ? 1200 : 1080;
  const height = aspect === "landscape" ? 630 : 1350;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D is unavailable.");

  const accent = accentFor(payload.game);
  ctx.fillStyle = PALETTE.bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 3;
  ctx.strokeRect(28, 28, width - 56, height - 56);
  ctx.strokeStyle = PALETTE.border;
  ctx.lineWidth = 1;
  ctx.strokeRect(40, 40, width - 80, height - 80);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = "600 18px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("PLAYBRAINSCAPE", 76, 96);
  ctx.textAlign = "right";
  ctx.fillText(payload.date, width - 76, 96);
  ctx.textAlign = "left";

  ctx.fillStyle = accent;
  ctx.fillRect(76, 128, 14, 34);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "700 22px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(labelFor(payload.game), 104, 153);

  const seasonDropLabel = [payload.seasonLabel, payload.dropType && `${payload.dropType} Drop`]
    .filter((value): value is string => Boolean(value?.trim()))
    .join(" · ");
  if (seasonDropLabel) {
    ctx.fillStyle = PALETTE.muted;
    ctx.font = "600 15px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(seasonDropLabel, 76, 195, aspect === "landscape" ? 600 : 920);
  }

  ctx.fillStyle = PALETTE.ink;
  ctx.font = "800 84px ui-serif, Georgia, serif";
  ctx.fillText(payload.headlineMetric, 76, 285);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = "500 26px ui-sans-serif, system-ui, sans-serif";
  ctx.fillText(payload.subMetric, 76, 336);

  const panelX = aspect === "landscape" ? 720 : 120;
  const panelY = aspect === "landscape" ? 136 : 580;
  const panelW = aspect === "landscape" ? 396 : 840;
  const panelH = aspect === "landscape" ? 340 : 590;
  ctx.fillStyle = PALETTE.surface;
  ctx.fillRect(panelX, panelY, panelW, panelH);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(panelX, panelY, panelW, panelH);

  if (payload.game === "orbit") {
    drawOrbitRegions(ctx, panelX, panelY, panelW, panelH, payload.orbitRegions, aspect);
  } else if (payload.game === "leap") {
    drawLeapRarities(ctx, panelX, panelY, panelW, panelH, accent, payload.leapRarities, aspect);
  } else {
    drawAlibiStates(ctx, panelX, panelY, panelW, panelH, accent, payload.alibiStates, aspect);
  }

  drawGameSummaryStrip(
    ctx,
    styleSignature,
    getSolvedGames(payload.date),
    aspect,
  );
  drawStyleSignature(ctx, styleSignature, accent, aspect);

  ctx.fillStyle = PALETTE.muted;
  ctx.font = "600 18px ui-monospace, SFMono-Regular, Menlo, monospace";
  ctx.textAlign = "left";
  ctx.fillText("playbrainscape.com · spoiler-free fingerprint", 76, height - 68);
  return canvasToBlob(canvas);
}

function drawGameSummaryStrip(
  ctx: CanvasRenderingContext2D,
  signature: StyleSignature,
  solved: Record<GameKey, boolean>,
  aspect: ShareCardAspect,
): void {
  const x = aspect === "landscape" ? 76 : 120;
  const y = 350;
  const width = aspect === "landscape" ? 600 : 840;
  const height = aspect === "landscape" ? 64 : 72;
  const columnWidth = width / 3;
  const games: Array<{ key: GameKey; label: string; accent: string; metric: string }> = [
    {
      key: "orbit",
      label: "ORBIT",
      accent: PALETTE.orbit,
      metric: signature.orbitSeconds > 0
        ? `${formatDuration(signature.orbitSeconds)} · ${signature.orbitUndos} undo${signature.orbitUndos === 1 ? "" : "s"}`
        : "Time not tracked",
    },
    {
      key: "alibi",
      label: "ALIBI",
      accent: PALETTE.alibi,
      metric: `${signature.alibiWrongAccusations} wrong pick${signature.alibiWrongAccusations === 1 ? "" : "s"}`,
    },
    {
      key: "leap",
      label: "LEAP",
      accent: PALETTE.leap,
      metric: signature.leapAverageRarity > 0
        ? `Avg rarity ${Math.round(signature.leapAverageRarity * 100)}%`
        : "No rounds yet",
    },
  ];

  games.forEach((game, index) => {
    const cardX = x + index * columnWidth;
    ctx.fillStyle = PALETTE.surface;
    ctx.fillRect(cardX, y, columnWidth - 6, height);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 1;
    ctx.strokeRect(cardX, y, columnWidth - 6, height);
    ctx.fillStyle = game.accent;
    ctx.fillRect(cardX, y, columnWidth - 6, 5);

    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = "left";
    ctx.font = "800 11px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(game.label, cardX + 10, y + 23);
    ctx.fillStyle = solved[game.key] ? PALETTE.leap : PALETTE.muted;
    ctx.beginPath();
    ctx.arc(cardX + columnWidth - 21, y + 19, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = PALETTE.ink;
    ctx.font = "600 10px ui-sans-serif, system-ui, sans-serif";
    ctx.fillText(game.metric, cardX + 10, y + 45, columnWidth - 27);
  });
}

function getSolvedGames(date: string): Record<GameKey, boolean> {
  const unsolved: Record<GameKey, boolean> = { orbit: false, alibi: false, leap: false };
  if (typeof window === "undefined") return unsolved;
  try {
    const raw = window.localStorage.getItem("playbrainscape-progress-v1");
    if (!raw) return unsolved;
    const progress: unknown = JSON.parse(raw);
    if (!progress || typeof progress !== "object" || !("solved" in progress)) return unsolved;
    const solved = progress.solved;
    if (!solved || typeof solved !== "object") return unsolved;
    return {
      orbit: "orbit" in solved && solved.orbit === date,
      alibi: "alibi" in solved && solved.alibi === date,
      leap: "leap" in solved && solved.leap === date,
    };
  } catch (error) {
    console.warn("Could not read puzzle completion status for the share card.", error);
    return unsolved;
  }
}

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = String(Math.floor(totalSeconds % 60)).padStart(2, "0");
  return `${minutes}:${seconds}`;
}

function drawStyleSignature(
  ctx: CanvasRenderingContext2D,
  signature: StyleSignature,
  accent: string,
  aspect: ShareCardAspect,
): void {
  const x = aspect === "landscape" ? 76 : 120;
  const boxY = aspect === "landscape" ? 430 : 436;
  const boxW = aspect === "landscape" ? 600 : 840;
  const textX = x + 36;

  const lineHeight = 19;
  const maxTaglineLines = aspect === "landscape" ? 3 : 4;
  ctx.font = "500 16px ui-sans-serif, system-ui, sans-serif";
  const lines = wrapText(ctx, signature.tagline, boxW - 54);
  const displayLines = lines.slice(0, maxTaglineLines);
  if (lines.length > maxTaglineLines) {
    displayLines[maxTaglineLines - 1] = truncateWithEllipsis(
      ctx,
      displayLines[maxTaglineLines - 1],
      boxW - 54,
    );
  }
  const boxH = 48 + displayLines.length * lineHeight;

  ctx.fillStyle = PALETTE.surface;
  ctx.fillRect(x, boxY, boxW, boxH);
  ctx.strokeStyle = PALETTE.ink;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, boxY, boxW, boxH);
  ctx.fillStyle = accent;
  ctx.fillRect(x, boxY, 9, boxH);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = "800 12px ui-sans-serif, system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText("STYLE SIGNATURE", textX, boxY + 24);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = "700 17px ui-serif, Georgia, serif";
  ctx.fillText(signature.label, textX + 126, boxY + 24);

  ctx.fillStyle = PALETTE.ink;
  ctx.font = "500 16px ui-sans-serif, system-ui, sans-serif";
  displayLines.forEach((line, index) => {
    ctx.fillText(line, textX, boxY + 53 + index * lineHeight);
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  if (!words.length || !text.trim()) return [""];
  let line = "";
  const lines: string[] = [];

  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(candidate).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function truncateWithEllipsis(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  let shortened = text.trimEnd();
  while (shortened && ctx.measureText(`${shortened}…`).width > maxWidth) {
    shortened = shortened.slice(0, -1).trimEnd();
  }
  return `${shortened}…`;
}

export function buildShareClipboardText(
  shareText: string,
  styleSignature?: StyleSignature,
  date = localDateKey(),
): string {
  const signature = styleSignature ?? computeStyleSignature(date);
  return `${shareText}\nStyle: ${signature.label} — ${signature.tagline}`;
}

export async function downloadShareCardPng(payload: ShareCardPayload): Promise<void> {
  const blob = await renderShareCardPng(payload);
  downloadPngBlob(blob, payload);
}

export async function copyOrDownloadShareCard(payload: ShareCardPayload): Promise<"copied" | "downloaded"> {
  const blob = await renderShareCardPng(payload);
  if (typeof ClipboardItem !== "undefined" && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
      return "copied";
    } catch (error) {
      console.warn("Could not write the share card to the clipboard.", error);
    }
  }

  downloadPngBlob(blob, payload);
  return "downloaded";
}

function downloadPngBlob(blob: Blob, payload: ShareCardPayload): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `playbrainscape-${payload.game}-${payload.date}-${payload.aspect ?? "landscape"}.png`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function drawOrbitRegions(
  ctx: CanvasRenderingContext2D,
  panelX: number,
  panelY: number,
  panelW: number,
  panelH: number,
  regions?: number[][],
  aspect: ShareCardAspect = "landscape",
): void {
  const size = 8;
  const cell = aspect === "landscape" ? 36 : 72;
  const ox = panelX + (panelW - size * cell) / 2;
  const oy = panelY + (panelH - size * cell) / 2;
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      const x = ox + col * cell;
      const y = oy + row * cell;
      const region = regions?.[row]?.[col];
      ctx.strokeStyle = PALETTE.border;
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, cell, cell);
      if (region === undefined) continue;

      ctx.strokeStyle = PALETTE.ink;
      ctx.lineWidth = 3;
      if (row === 0 || regions?.[row - 1]?.[col] !== region) {
        drawLine(ctx, x, y, x + cell, y);
      }
      if (row === size - 1 || regions?.[row + 1]?.[col] !== region) {
        drawLine(ctx, x, y + cell, x + cell, y + cell);
      }
      if (col === 0 || regions?.[row]?.[col - 1] !== region) {
        drawLine(ctx, x, y, x, y + cell);
      }
      if (col === size - 1 || regions?.[row]?.[col + 1] !== region) {
        drawLine(ctx, x + cell, y, x + cell, y + cell);
      }
    }
  }
}

function drawLeapRarities(
  ctx: CanvasRenderingContext2D,
  panelX: number,
  panelY: number,
  panelW: number,
  panelH: number,
  accent: string,
  rarities?: number[],
  aspect: ShareCardAspect = "landscape",
): void {
  const values = Array.from({ length: 7 }, (_, index) => {
    const rarity = rarities?.[index];
    return typeof rarity === "number" && Number.isFinite(rarity) ? rarity : 0.5;
  });
  const barW = aspect === "landscape" ? 36 : 72;
  const gap = aspect === "landscape" ? 14 : 28;
  const totalW = values.length * barW + (values.length - 1) * gap;
  const startX = panelX + (panelW - totalW) / 2;
  const maxBarHeight = aspect === "landscape" ? 200 : 460;
  const baseY = panelY + panelH - (aspect === "landscape" ? 56 : 80);
  values.forEach((rarity, index) => {
    const clamped = Math.max(0.12, Math.min(1, rarity));
    const barH = Math.round(clamped * maxBarHeight);
    const x = startX + index * (barW + gap);
    ctx.fillStyle = clamped >= 0.75 ? PALETTE.orbit : accent;
    ctx.fillRect(x, baseY - barH, barW, barH);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2;
    ctx.strokeRect(x, baseY - barH, barW, barH);
  });
}

function drawAlibiStates(
  ctx: CanvasRenderingContext2D,
  panelX: number,
  panelY: number,
  panelW: number,
  panelH: number,
  accent: string,
  states?: ShareCardPayload["alibiStates"],
  aspect: ShareCardAspect = "landscape",
): void {
  const values = Array.from({ length: 4 }, (_, index) => states?.[index] ?? "neutral");
  const boxW = aspect === "landscape" ? 72 : 140;
  const gap = aspect === "landscape" ? 18 : 32;
  const boxH = aspect === "landscape" ? 96 : 180;
  const totalW = values.length * boxW + (values.length - 1) * gap;
  const startX = panelX + (panelW - totalW) / 2;
  const y = panelY + panelH / 2 - boxH / 2;

  values.forEach((state, index) => {
    const x = startX + index * (boxW + gap);
    ctx.fillStyle = state === "accused" ? accent : state === "cleared" ? PALETTE.bg : PALETTE.ink;
    ctx.fillRect(x, y, boxW, boxH);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, y, boxW, boxH);
  });
}

function drawLine(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number): void {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not export the share card as a PNG."));
    }, "image/png");
  });
}
