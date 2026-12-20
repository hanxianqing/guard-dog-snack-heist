// World's Worst Guard Dog: The Snack Heist — a wordless comedy image.
// The program draws the scene pixel by pixel (no assets, no network) and
// writes one PNG to /output/entry.png. Gate: whole PNG, at most 1 MiB and
// at most 1024x1024. This canvas is 768x768.
import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

const W = 768;
const H = 768;
const px = new Uint8Array(W * H * 3);

type RGB = [number, number, number];

function set(x: number, y: number, c: RGB): void {
  const xi = Math.round(x);
  const yi = Math.round(y);
  if (xi < 0 || yi < 0 || xi >= W || yi >= H) return;
  const i = (yi * W + xi) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function rect(x0: number, y0: number, x1: number, y1: number, c: RGB): void {
  for (let y = Math.max(0, Math.round(y0)); y <= Math.min(H - 1, Math.round(y1)); y++) {
    for (let x = Math.max(0, Math.round(x0)); x <= Math.min(W - 1, Math.round(x1)); x++) {
      set(x, y, c);
    }
  }
}

function ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
  for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
    for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) set(x, y, c);
    }
  }
}

function circle(cx: number, cy: number, r: number, c: RGB): void {
  ellipse(cx, cy, r, r, c);
}

// Filled polygon (convex or simple), scanline fill.
function poly(points: [number, number][], c: RGB): void {
  let minY = Infinity;
  let maxY = -Infinity;
  for (const [, y] of points) {
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [x1, y1] = points[i];
      const [x2, y2] = points[(i + 1) % points.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      for (let x = Math.ceil(xs[k]); x <= Math.floor(xs[k + 1]); x++) set(x, y, c);
    }
  }
}

function thickLine(x0: number, y0: number, x1: number, y1: number, w: number, c: RGB): void {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    circle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, w / 2, c);
  }
}

function arc(cx: number, cy: number, r: number, a0: number, a1: number, w: number, c: RGB): void {
  const steps = Math.max(8, Math.ceil(Math.abs(a1 - a0) * r));
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    circle(cx + Math.cos(a) * r, cy + Math.sin(a) * r, w / 2, c);
  }
}

// ---- palette ----
const WALL: RGB = [246, 232, 200];
const FLOOR: RGB = [217, 160, 102];
const COUNTER_TOP: RGB = [176, 122, 69];
const CABINET: RGB = [122, 82, 48];
const CABINET_DARK: RGB = [96, 62, 34];
const GOLD: RGB = [232, 169, 79];
const GOLD_DARK: RGB = [192, 127, 46];
const CREAM: RGB = [250, 228, 180];
const BROWN: RGB = [90, 58, 32];
const DARK: RGB = [58, 58, 58];
const GREY: RGB = [138, 143, 152];
const GREY_DARK: RGB = [90, 94, 104];
const COOKIE: RGB = [178, 120, 58];
const CHIP: RGB = [70, 42, 20];
const RED: RGB = [196, 74, 54];
const WHITE: RGB = [255, 255, 255];
const PINK: RGB = [240, 140, 140];
const JAR_BLUE: RGB = [96, 150, 196];

function drawScene(): void {
  // Wall and floor.
  rect(0, 0, W - 1, 519, WALL);
  rect(0, 520, W - 1, H - 1, FLOOR);
  // Floor boards.
  for (let y = 580; y < H; y += 60) thickLine(0, y, W - 1, y, 3, [200, 140, 84]);

  // Framed picture of a bone on the wall (no words, just a bone shape).
  rect(88, 84, 212, 188, [120, 86, 52]);
  rect(96, 92, 204, 180, [255, 246, 220]);
  thickLine(130, 140, 172, 140, 14, [232, 220, 200]);
  circle(126, 132, 9, [232, 220, 200]);
  circle(126, 148, 9, [232, 220, 200]);
  circle(176, 132, 9, [232, 220, 200]);
  circle(176, 148, 9, [232, 220, 200]);

  // Kitchen counter: top slab and cabinets below.
  rect(40, 470, 728, 500, COUNTER_TOP);
  rect(56, 500, 712, 700, CABINET);
  rect(56, 500, 384, 700, CABINET_DARK);
  rect(404, 500, 712, 700, CABINET);
  circle(380, 600, 8, GOLD);
  circle(420, 600, 8, GOLD);

  // ---- the guard dog, standing on hind legs, paws on the counter ----
  // Wagging tail, sweeping up behind him.
  thickLine(150, 560, 96, 470, 26, GOLD_DARK);
  thickLine(96, 470, 118, 392, 26, GOLD_DARK);
  // Wagging tail tip, blurred by the wag: two extra tail ghosts.
  thickLine(118, 392, 150, 330, 22, GOLD);
  // Hind legs and feet on the floor.
  ellipse(210, 640, 34, 66, GOLD);
  ellipse(300, 640, 34, 66, GOLD);
  ellipse(206, 706, 44, 20, GOLD_DARK);
  ellipse(304, 706, 44, 20, GOLD_DARK);
  // Body, leaning up toward the counter.
  ellipse(255, 520, 92, 118, GOLD);
  ellipse(255, 545, 62, 88, CREAM);
  // Little gold star badge on his chest: the world's worst guard, so proud.
  poly(
    [
      [255, 512],
      [264, 532],
      [286, 534],
      [269, 548],
      [275, 570],
      [255, 558],
      [235, 570],
      [241, 548],
      [224, 534],
      [246, 532],
    ],
    [255, 205, 60],
  );
  // Front legs reaching up, paws flat on the counter top.
  thickLine(200, 500, 168, 452, 34, GOLD);
  thickLine(312, 500, 344, 452, 34, GOLD);
  ellipse(166, 452, 26, 15, CREAM);
  ellipse(346, 452, 26, 15, CREAM);
  // Floppy ears.
  ellipse(178, 330, 30, 62, GOLD_DARK);
  ellipse(336, 330, 30, 62, GOLD_DARK);
  // Head.
  circle(257, 330, 82, GOLD);
  // Muzzle and big open beaming smile.
  ellipse(257, 372, 52, 36, CREAM);
  ellipse(257, 352, 20, 14, BROWN);
  arc(257, 372, 34, Math.PI * 0.15, Math.PI * 0.85, 7, BROWN);
  ellipse(257, 396, 22, 16, PINK);
  // Happy closed eyes, squeezed shut with pride.
  arc(212, 318, 16, Math.PI * 1.1, Math.PI * 1.9, 7, BROWN);
  arc(302, 318, 16, Math.PI * 1.1, Math.PI * 1.9, 7, BROWN);
  // Drool of delight.
  thickLine(282, 402, 288, 432, 6, [180, 220, 240]);
  circle(289, 436, 6, [180, 220, 240]);

  // ---- the tiny raccoon on the counter, cheeks stuffed ----
  // Striped tail curling up behind.
  thickLine(600, 470, 648, 420, 22, GREY);
  thickLine(648, 420, 636, 360, 22, GREY);
  thickLine(624, 448, 656, 438, 22, DARK);
  thickLine(640, 408, 664, 392, 22, DARK);
  // Body.
  ellipse(566, 428, 46, 52, GREY);
  ellipse(566, 440, 30, 36, [200, 204, 210]);
  // Little paws clutching a cookie.
  thickLine(540, 420, 520, 396, 16, GREY_DARK);
  thickLine(592, 420, 612, 396, 16, GREY_DARK);
  // Ears.
  poly([[524, 372], [536, 336], [552, 366]], GREY_DARK);
  poly([[586, 366], [602, 336], [614, 372]], GREY_DARK);
  // Head.
  circle(569, 372, 48, GREY);
  // Burglar mask.
  ellipse(569, 366, 44, 16, DARK);
  circle(549, 366, 9, WHITE);
  circle(589, 366, 9, WHITE);
  circle(549, 366, 4, DARK);
  circle(589, 366, 4, DARK);
  // Stuffed cheeks: two big round bulges, cookie crumbs on the chin.
  circle(540, 396, 20, GREY);
  circle(598, 396, 20, GREY);
  ellipse(569, 392, 12, 8, [70, 50, 36]);
  circle(556, 408, 4, CHIP);
  circle(584, 404, 4, CHIP);
  // Pink nose, smug little smile.
  ellipse(569, 380, 8, 6, PINK);
  arc(569, 388, 10, Math.PI * 0.15, Math.PI * 0.85, 4, DARK);

  // ---- the heist: cookies everywhere ----
  // Open cookie jar, tipped toward the raccoon, lid in the dog's paw is the
  // plate: the dog is proudly serving the thief.
  ellipse(470, 452, 44, 34, JAR_BLUE);
  rect(428, 420, 512, 452, JAR_BLUE);
  ellipse(470, 420, 42, 12, [70, 110, 150]);
  // Plate of cookies the dog is presenting, right under the raccoon.
  ellipse(470, 470, 62, 12, WHITE);
  // Cookies: on the plate, in the raccoon's paw, and spilling down.
  const cookie = (cx: number, cy: number, r: number): void => {
    circle(cx, cy, r, COOKIE);
    circle(cx - r / 3, cy - r / 4, r / 5, CHIP);
    circle(cx + r / 3, cy + r / 5, r / 5, CHIP);
    circle(cx + r / 5, cy - r / 2, r / 6, CHIP);
  };
  cookie(452, 462, 13);
  cookie(482, 460, 13);
  cookie(470, 452, 11);
  cookie(526, 392, 12);
  cookie(392, 478, 11);
  cookie(340, 486, 10);
  cookie(640, 478, 11);
  cookie(676, 490, 10);
  // Crumbs trailing across the counter and down to the floor.
  circle(420, 492, 4, CHIP);
  circle(452, 494, 3, CHIP);
  circle(520, 494, 4, CHIP);
  circle(600, 494, 3, CHIP);
  circle(180, 730, 5, CHIP);
  circle(330, 742, 4, CHIP);
  circle(610, 736, 5, CHIP);
  // A knocked-over biscuit box on the counter, biscuits spilling out.
  poly([[640, 452], [700, 440], [712, 466], [652, 478]], RED);
  cookie(706, 486, 10);
  cookie(716, 470, 9);
}

// ---- minimal PNG encoder (truecolor, filter 0) ----
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0;
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // truecolor
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

drawScene();
const png = encodePNG();
if (png.length > 1048576) {
  throw new Error(`entry.png is ${png.length} bytes; the gate allows at most 1048576`);
}
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "./output";
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "entry.png"), png);
console.error(`entry.png: ${W}x${H}, ${png.length} bytes (gate: <=1024x1024, <=1048576 bytes)`);
