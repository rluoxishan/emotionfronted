/**
 * 生成微信小程序原生 tabBar 用 81×81 PNG（未选灰 / 选中青绿）
 * 运行：node scripts/gen-tab-icons.cjs
 */
const fs = require('fs');
const path = require('path');
const { PNG } = require('pngjs');

const W = 81;
const H = 81;
const OUT = path.join(__dirname, '../src/static/tab');

const BG_OFF = [238, 242, 241, 255];
const FG_OFF = [138, 148, 145, 255];
const BG_ON = [209, 250, 229, 255];
const FG_ON = [15, 118, 110, 255];
const ACC = [255, 255, 255, 255];

function setPx(png, x, y, c) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (W * y + x) << 2;
  png.data[i] = c[0];
  png.data[i + 1] = c[1];
  png.data[i + 2] = c[2];
  png.data[i + 3] = c[3];
}

function fillBg(png, bg) {
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) setPx(png, x, y, bg);
  }
}

function disk(png, cx, cy, r, c, fill) {
  const r2 = r * r;
  const inner = fill ? -1 : (r - 2.2) * (r - 2.2);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const d = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (fill) {
        if (d <= r2) setPx(png, x, y, c);
      } else if (d <= r2 && d >= inner) {
        setPx(png, x, y, c);
      }
    }
  }
}

function rect(png, x0, y0, x1, y1, c) {
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) setPx(png, x, y, c);
  }
}

function line(png, x0, y0, x1, y1, w, c) {
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len = Math.max(1, Math.hypot(dx, dy));
  const step = 1 / len;
  for (let t = 0; t <= 1; t += step) {
    const x = Math.round(x0 + dx * t);
    const y = Math.round(y0 + dy * t);
    for (let ox = -w; ox <= w; ox++) {
      for (let oy = -w; oy <= w; oy++) setPx(png, x + ox, y + oy, c);
    }
  }
}

/** 首页：相机简形 */
function drawCapture(png, on) {
  const bg = on ? BG_ON : BG_OFF;
  const fg = on ? FG_ON : FG_OFF;
  fillBg(png, bg);
  rect(png, 22, 28, 58, 52, fg);
  rect(png, 24, 30, 56, 50, bg);
  disk(png, 40, 40, 14, fg, true);
  disk(png, 40, 40, 10, bg, true);
  disk(png, 58, 32, 4, fg, true);
}

/** 记录：柱 + 折线 */
function drawCalendar(png, on) {
  const bg = on ? BG_ON : BG_OFF;
  const fg = on ? FG_ON : FG_OFF;
  fillBg(png, bg);
  rect(png, 22, 48, 28, 58, fg);
  rect(png, 34, 38, 40, 58, fg);
  rect(png, 46, 42, 52, 58, fg);
  line(png, 22, 32, 38, 24, 1, fg);
  line(png, 38, 24, 54, 36, 1, fg);
  line(png, 54, 36, 62, 28, 1, fg);
  const dot = on ? ACC : fg;
  disk(png, 22, 32, 3, dot, true);
  disk(png, 38, 24, 3, dot, true);
  disk(png, 54, 36, 3, dot, true);
}

/** 行动：对勾圆 */
function drawAction(png, on) {
  const bg = on ? BG_ON : BG_OFF;
  const fg = on ? FG_ON : FG_OFF;
  fillBg(png, bg);
  disk(png, 40, 40, 26, fg, false);
  const chk = on ? ACC : [220, 230, 228, 255];
  line(png, 26, 42, 36, 52, 1, chk);
  line(png, 36, 52, 58, 28, 1, chk);
}

/** 个人：人形简笔 */
function drawProfile(png, on) {
  const bg = on ? BG_ON : BG_OFF;
  const fg = on ? FG_ON : FG_OFF;
  fillBg(png, bg);
  disk(png, 40, 28, 10, fg, true);
  for (let y = 40; y <= 58; y++) {
    const span = 14 + Math.floor((y - 40) * 0.35);
    for (let x = 40 - span; x <= 40 + span; x++) setPx(png, x, y, fg);
  }
}

function save(name, drawFn, on) {
  const png = new PNG({ width: W, height: H, colorType: 6 });
  drawFn(png, on);
  fs.writeFileSync(path.join(OUT, name), PNG.sync.write(png));
}

fs.mkdirSync(OUT, { recursive: true });

save('tab-capture.png', drawCapture, false);
save('tab-capture-active.png', drawCapture, true);
save('tab-record.png', drawCalendar, false);
save('tab-record-active.png', drawCalendar, true);
save('tab-action.png', drawAction, false);
save('tab-action-active.png', drawAction, true);
save('tab-profile.png', drawProfile, false);
save('tab-profile-active.png', drawProfile, true);

console.log('Wrote 8 icons to', OUT);
