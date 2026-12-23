// Рисование тетрадного листа. Всё — векторами на canvas, без картинок.

export const INK = '#1f3f9c';
export const RED = '#d3222f';
const PAPER = '#edf3fa';
const GRID = '#c3d6ea';
const HAND = 'Neucha, "Comic Sans MS", cursive';

/** Псевдослучайное дрожание руки: одно и то же для одной линии. */
const wobble = (n, k) => {
  const v = Math.sin(n * 127.1 + k * 311.7) * 43758.5453;
  return (v - Math.floor(v) - 0.5) * 2;
};

export function paper(g, w, h, ox, oy, cell) {
  g.fillStyle = PAPER;
  g.fillRect(0, 0, w, h);
  const step = cell / 2;
  g.strokeStyle = GRID;
  g.lineWidth = 1;
  g.beginPath();
  for (let x = ((ox % step) + step) % step; x < w; x += step) { const v = Math.round(x) + 0.5; g.moveTo(v, 0); g.lineTo(v, h); }
  for (let y = ((oy % step) + step) % step; y < h; y += step) { const v = Math.round(y) + 0.5; g.moveTo(0, v); g.lineTo(w, v); }
  g.stroke();
}

/** Линия, проведённая от руки; part от 0 до 1 — сколько уже прочерчено. */
export function stroke(g, x1, y1, x2, y2, id, part, width, color = INK) {
  const j = width * 0.45;
  const ax = x1 + wobble(id, 1) * j, ay = y1 + wobble(id, 2) * j;
  const bx = x2 + wobble(id, 3) * j, by = y2 + wobble(id, 4) * j;
  const cx = (ax + bx) / 2 + wobble(id, 5) * j * 1.6, cy = (ay + by) / 2 + wobble(id, 6) * j * 1.6;
  g.strokeStyle = color;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(ax, ay);
  const t = part;
  // Начало квадратичной кривой до параметра t.
  const mx = ax + (cx - ax) * t, my = ay + (cy - ay) * t;
  const nx = cx + (bx - cx) * t, ny = cy + (by - cy) * t;
  g.quadraticCurveTo(mx, my, mx + (nx - mx) * t, my + (ny - my) * t);
  g.stroke();
}

function label(g, text, x, y, size, color) {
  g.fillStyle = color;
  g.font = `${size}px ${HAND}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, x, y + size * 0.04);
}

/** Дверь — полоска бумаги, приклеенная поперёк прохода, с номером листка. */
export function door(g, x, y, vertical, number, cell) {
  const long = cell * 0.96;
  const thick = cell * 0.2;
  g.save();
  g.translate(x, y);
  g.fillStyle = '#ffd84d';
  g.strokeStyle = INK;
  g.lineWidth = Math.max(1.5, cell * 0.035);
  g.beginPath();
  if (vertical) g.rect(-thick / 2, -long / 2, thick, long);
  else g.rect(-long / 2, -thick / 2, long, thick);
  g.fill();
  g.stroke();
  g.beginPath();
  g.arc(0, 0, cell * 0.24, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  label(g, String(number), 0, 0, cell * 0.38, INK);
  g.restore();
}

/** Листок с задачей. */
export function sheet(g, x, y, number, cell, time) {
  const s = cell * 0.6;
  const fold = s * 0.26;
  g.save();
  g.translate(x, y + Math.sin(time * 2.4 + number) * cell * 0.03);
  g.rotate(-0.09 + Math.sin(time * 1.3 + number) * 0.03);
  g.fillStyle = '#fff';
  g.strokeStyle = INK;
  g.lineWidth = Math.max(1.5, cell * 0.04);
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(-s * 0.4, -s * 0.5);
  g.lineTo(s * 0.4 - fold, -s * 0.5);
  g.lineTo(s * 0.4, -s * 0.5 + fold);
  g.lineTo(s * 0.4, s * 0.5);
  g.lineTo(-s * 0.4, s * 0.5);
  g.closePath();
  g.fill();
  g.stroke();
  g.beginPath();
  g.moveTo(s * 0.4 - fold, -s * 0.5);
  g.lineTo(s * 0.4 - fold, -s * 0.5 + fold);
  g.lineTo(s * 0.4, -s * 0.5 + fold);
  g.stroke();
  label(g, String(number), -s * 0.02, s * 0.1, s * 0.72, RED);
  g.restore();
}

export function clip(g, x, y, cell) {
  const s = cell * 0.13;
  g.save();
  g.translate(x, y);
  g.rotate(0.6);
  g.strokeStyle = '#5b6b7d';
  g.lineWidth = Math.max(1.5, cell * 0.045);
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-s, -s * 0.9);
  g.lineTo(-s, s);
  g.arc(0, s, s, Math.PI, 0, true);
  g.lineTo(s, -s * 1.3);
  g.arc(s * 0.35, -s * 1.3, s * 0.65, 0, Math.PI, true);
  g.lineTo(-s * 0.3, s * 0.7);
  g.stroke();
  g.restore();
}

export function eraser(g, x, y, cell) {
  g.save();
  g.translate(x, y);
  g.rotate(-0.4);
  const w = cell * 0.44, h = cell * 0.24;
  g.lineWidth = Math.max(1.5, cell * 0.035);
  g.strokeStyle = INK;
  g.fillStyle = '#f28fa5';
  g.fillRect(-w / 2, -h / 2, w, h);
  g.fillStyle = '#4b7fd1';
  g.fillRect(0, -h / 2, w / 2, h);
  g.strokeRect(-w / 2, -h / 2, w, h);
  g.restore();
}

/** Выход — пятёрка: бледная, пока решены не все листки. */
export function goal(g, x, y, cell, ready, time) {
  g.save();
  g.translate(x, y);
  const k = ready ? 1 + Math.sin(time * 4) * 0.05 : 1;
  g.scale(k, k);
  g.globalAlpha = ready ? 1 : 0.38;
  g.strokeStyle = RED;
  g.lineWidth = cell * 0.05;
  g.beginPath();
  g.ellipse(0, 0, cell * 0.37, cell * 0.34, -0.2, 0.3, Math.PI * 2 + 0.5);
  g.stroke();
  label(g, '5', 0, 0, cell * 0.6, RED);
  g.restore();
}

/** Двойка на ножках. */
export function two(g, x, y, cell, time, angry) {
  const step = Math.sin(time * 11);
  g.save();
  g.translate(x, y);
  g.rotate(step * 0.06);
  g.font = `${cell * 0.78}px ${HAND}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.strokeStyle = '#fff';
  g.lineWidth = cell * 0.1;
  g.strokeText('2', 0, -cell * 0.05);
  g.fillStyle = RED;
  g.fillText('2', 0, -cell * 0.05);
  g.strokeStyle = RED;
  g.lineWidth = cell * 0.05;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(-cell * 0.09, cell * 0.17);
  g.lineTo(-cell * 0.11, cell * (0.33 + step * 0.04));
  g.moveTo(cell * 0.09, cell * 0.17);
  g.lineTo(cell * 0.11, cell * (0.33 - step * 0.04));
  g.stroke();
  if (angry) {
    g.strokeStyle = RED;
    g.lineWidth = cell * 0.045;
    g.beginPath();
    g.moveTo(-cell * 0.22, -cell * 0.4); g.lineTo(-cell * 0.08, -cell * 0.34);
    g.moveTo(cell * 0.22, -cell * 0.4); g.lineTo(cell * 0.08, -cell * 0.34);
    g.stroke();
  }
  g.restore();
}

/** Герой — огрызок карандаша. */
export function pencil(g, x, y, cell, time, moving, facing) {
  const u = cell * 0.1;
  const hop = moving ? Math.abs(Math.sin(time * 14)) * u * 0.7 : 0;
  g.save();
  g.translate(x, y - hop);
  g.rotate(moving ? facing * 0.16 : Math.sin(time * 2) * 0.03);
  g.lineWidth = Math.max(1.4, cell * 0.035);
  g.strokeStyle = '#26324a';
  g.lineJoin = 'round';
  // резинка
  g.fillStyle = '#f28fa5';
  g.beginPath();
  g.roundRect(-u * 1.5, -u * 3.6, u * 3, u * 1.3, u * 0.5);
  g.fill(); g.stroke();
  // корпус
  g.fillStyle = '#ffc629';
  g.beginPath();
  g.rect(-u * 1.5, -u * 2.5, u * 3, u * 3.9);
  g.fill(); g.stroke();
  // заточка
  g.fillStyle = '#f6dfb8';
  g.beginPath();
  g.moveTo(-u * 1.5, u * 1.4); g.lineTo(u * 1.5, u * 1.4); g.lineTo(0, u * 3.9);
  g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = '#26324a';
  g.beginPath();
  g.moveTo(-u * 0.55, u * 3); g.lineTo(u * 0.55, u * 3); g.lineTo(0, u * 3.9);
  g.closePath();
  g.fill();
  // глаза
  const look = facing * u * 0.25;
  for (const side of [-1, 1]) {
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(side * u * 0.7, -u * 0.9, u * 0.58, 0, 7); g.fill();
    g.fillStyle = '#26324a';
    g.beginPath(); g.arc(side * u * 0.7 + look, -u * 0.85, u * 0.28, 0, 7); g.fill();
  }
  g.restore();
}
