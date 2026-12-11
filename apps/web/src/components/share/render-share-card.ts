import type { InviteContent, StatContent } from "./share-card-content";

export type WeekDot = { label: string; lit: boolean; isToday: boolean };

export type ShareCardSpec = {
  stat: StatContent;
  invite: InviteContent;
  mascot: string;
  /** Hanya kartu streak: titik hari minggu ini. */
  week?: WeekDot[];
};

// Digambar pada bidang 360×640 lalu diperbesar 3x, menjadi 1080×1920 (IG Story / WA Status).
const W = 360;
const H = 640;
const SCALE = 3;
const FONT = '"Plus Jakarta Sans Variable", "Plus Jakarta Sans", system-ui, sans-serif';
const C = {
  ink: "#14224e",
  muted: "#525c7d",
  blue: "#2c68fa",
  sun: "#ffc83d",
  sunLight: "#ffd65f",
  white: "#ffffff",
};

type TextStyle = { size: number; weight?: number; color?: string; maxWidth?: number };

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`Gambar ${src} gagal dimuat`));
    image.src = src;
  });
}

async function loadFonts() {
  if (!document.fonts) return;
  await Promise.all([700, 800].map((weight) => document.fonts.load(`${weight} 48px ${FONT}`).catch(() => [])));
}

/** Mengatur font, mengecilkannya sampai teks muat di `maxWidth`. */
function fitFont(ctx: CanvasRenderingContext2D, value: string, { size, weight = 700, maxWidth = W - 40 }: TextStyle) {
  let current = size;
  do {
    ctx.font = `${weight} ${current}px ${FONT}`;
    current -= 1;
  } while (ctx.measureText(value).width > maxWidth && current > 8);
}

function centered(ctx: CanvasRenderingContext2D, value: string, y: number, style: TextStyle) {
  fitFont(ctx, value, style);
  ctx.fillStyle = style.color ?? C.ink;
  ctx.textAlign = "center";
  ctx.fillText(value, W / 2, y);
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Latar kuning dengan sinar yang memancar dari belakang angka. */
function drawBackground(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = C.sun;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = C.sunLight;
  const step = Math.PI / 18;
  for (let i = 0; i < 36; i += 2) {
    ctx.beginPath();
    ctx.moveTo(W / 2, 200);
    ctx.arc(W / 2, 200, 320, i * step - Math.PI / 2, (i + 1) * step - Math.PI / 2);
    ctx.fill();
  }
}

function drawBrand(ctx: CanvasRenderingContext2D, logo: HTMLImageElement) {
  ctx.font = `800 18px ${FONT}`;
  const x = (W - (34 + 8 + ctx.measureText("Habitutor").width)) / 2;
  ctx.drawImage(logo, x, 22, 34, 34);
  ctx.fillStyle = C.ink;
  ctx.textAlign = "left";
  ctx.fillText("Habitutor", x + 42, 46);
}

/** Angka besar putih bergaris tebal. Skor berkoma lebih panjang, jadi dibuat lebih kecil supaya tidak sesak. */
function drawValue(ctx: CanvasRenderingContext2D, value: string) {
  const style = value.includes(",")
    ? { size: 84, spacing: "-3px", outline: 8, y: 191, maxWidth: W - 120 }
    : { size: 112, spacing: "-5px", outline: 10, y: 205, maxWidth: W - 50 };
  ctx.save();
  if ("letterSpacing" in ctx) ctx.letterSpacing = style.spacing;
  fitFont(ctx, value, { size: style.size, weight: 800, maxWidth: style.maxWidth });
  ctx.textAlign = "center";
  ctx.lineWidth = style.outline;
  ctx.lineJoin = "round";
  ctx.strokeStyle = C.ink;
  ctx.strokeText(value, W / 2, style.y);
  ctx.fillStyle = C.white;
  ctx.fillText(value, W / 2, style.y);
  ctx.restore();
}

/** Label miring seperti stiker. */
function drawBadge(ctx: CanvasRenderingContext2D, value: string) {
  ctx.save();
  ctx.translate(W / 2, 246);
  ctx.rotate((-3 * Math.PI) / 180);
  fitFont(ctx, value, { size: 14, weight: 800, maxWidth: W - 70 });
  const width = ctx.measureText(value).width + 32;
  box(ctx, -width / 2, -17, width, 34, 17, C.ink);
  ctx.fillStyle = C.white;
  ctx.textAlign = "center";
  ctx.fillText(value, 0, 5);
  ctx.restore();
}

function drawWeek(ctx: CanvasRenderingContext2D, week: WeekDot[]) {
  box(ctx, 34, 276, W - 68, 56, 16, C.white);
  week.forEach((dot, i) => {
    const x = 60 + i * 40;
    ctx.beginPath();
    ctx.arc(x, 295, 10, 0, Math.PI * 2);
    ctx.fillStyle = dot.lit ? C.sun : "#e3e9f5";
    ctx.fill();
    if (dot.lit || dot.isToday) {
      ctx.lineWidth = 2;
      ctx.strokeStyle = C.ink;
      ctx.stroke();
    }
    ctx.font = `700 10px ${FONT}`;
    ctx.fillStyle = C.muted;
    ctx.textAlign = "center";
    ctx.fillText(dot.label, x, 321);
  });
}

function drawMascot(ctx: CanvasRenderingContext2D, mascot: HTMLImageElement, top: number) {
  // Ujung bawah sedikit tertutup kartu ajakan, supaya tupainya tidak melayang.
  const height = 508 - top;
  const width = (mascot.width / mascot.height) * height;
  ctx.drawImage(mascot, (W - width) / 2, top, width, height);
}

function drawInvite(ctx: CanvasRenderingContext2D, invite: InviteContent) {
  box(ctx, 14, 494, W - 28, 132, 20, C.white);
  ctx.lineWidth = 3;
  ctx.strokeStyle = C.ink;
  ctx.stroke();

  if (invite.code && invite.offer) {
    centered(ctx, invite.offer, 523, { size: 13, maxWidth: W - 70 });
    box(ctx, 31, 535, W - 62, 42, 12, C.blue);
    ctx.save();
    if ("letterSpacing" in ctx) ctx.letterSpacing = "2px";
    centered(ctx, invite.code, 565, { size: 24, weight: 800, color: C.white, maxWidth: W - 90 });
    ctx.restore();
    centered(ctx, invite.link, 603, { size: 12, color: C.muted, maxWidth: W - 70 });
  } else {
    centered(ctx, invite.headline, 552, { size: 16, weight: 800, maxWidth: W - 70 });
    centered(ctx, invite.link, 586, { size: 14, color: C.muted, maxWidth: W - 70 });
  }
}

/** Menggambar kartu bagikan 1080×1920 di perangkat siswa dan mengembalikannya sebagai PNG. */
export async function renderShareCard(spec: ShareCardSpec): Promise<Blob> {
  const [logo, mascot] = await Promise.all([loadImage("/logo.webp"), loadImage(spec.mascot), loadFonts()]);
  const canvas = document.createElement("canvas");
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas tidak tersedia");
  ctx.scale(SCALE, SCALE);

  drawBackground(ctx);
  drawBrand(ctx, logo);
  centered(ctx, spec.stat.lead, 93, { size: 19 });
  drawValue(ctx, spec.stat.value);
  drawMascot(ctx, mascot, spec.week ? 340 : 270);
  if (spec.stat.badge) drawBadge(ctx, spec.stat.badge);
  if (spec.week) drawWeek(ctx, spec.week);
  drawInvite(ctx, spec.invite);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Gambar gagal dibuat"))), "image/png"),
  );
}
