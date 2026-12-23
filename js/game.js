import { DIRS } from './maze.js';
import * as draw from './draw.js';
import { play } from './sound.js';

const HERO_SPEED = 6.2; // клеток в секунду
const KEYS = {
  ArrowRight: 0, KeyD: 0, ArrowDown: 1, KeyS: 1, ArrowLeft: 2, KeyA: 2, ArrowUp: 3, KeyW: 3,
};
const calm = matchMedia('(prefers-reduced-motion: reduce)');

/** Один этап: движение, двойки, предметы, рисование. О задачах ничего не знает. */
export class Game {
  /**
   * @param {HTMLCanvasElement} canvas
   * @param {ReturnType<import('./maze.js').buildMaze>} stage
   * @param {{sight:number, chase:number}} options
   * @param {{sheet:Function, exit:Function, clip:Function, caught:Function, eraser:Function, say:Function}} on
   */
  constructor(canvas, stage, options, on) {
    Object.assign(this, { canvas, options, on, g: canvas.getContext('2d') });
    this.maze = stage.maze;
    this.start = stage.start;
    this.exit = stage.exit;
    this.sheets = stage.sheets.map((cell) => ({ cell, solved: false }));
    this.clips = new Set(stage.coins);
    this.erasersOnFloor = new Set(stage.erasers);
    this.hero = { cell: stage.start, to: -1, t: 0, facing: 1 };
    this.enemies = stage.enemies.map((cell) => ({ cell, home: cell, to: -1, from: -1, t: 0, chasing: false }));
    this.held = [];
    this.path = [];
    this.erasers = 0;
    this.erasing = false;
    this.paused = false;
    this.time = 0;
    this.shield = 0;
    this.seen = new Uint8Array(this.maze.w * this.maze.h);
    this.walls = new Map(); // id стены → когда начали её рисовать
    this.camera = null;
    this.reveal();

    this.abort = new AbortController();
    const { signal } = this.abort;
    addEventListener('keydown', (e) => this.keydown(e), { signal });
    addEventListener('keyup', (e) => { this.held = this.held.filter((d) => d !== KEYS[e.code]); }, { signal });
    addEventListener('blur', () => { this.held = []; }, { signal });
    canvas.addEventListener('pointerdown', (e) => this.tap(e), { signal });
    this.sizer = new ResizeObserver(() => this.resize());
    this.sizer.observe(canvas);
    this.resize();
    let last = performance.now();
    const frame = (now) => {
      if (signal.aborted) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      this.time += dt;
      if (!this.paused) this.update(dt);
      this.render(dt);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  destroy() { this.abort.abort(); this.sizer.disconnect(); }

  pause(on) { this.paused = on; this.held = []; this.path = []; }

  get allSolved() { return this.sheets.every((s) => s.solved); }

  solve(i) {
    this.sheets[i].solved = true;
    this.maze.doors[i].open = true;
    this.reveal();
  }

  // ───── управление ─────

  keydown(e) {
    if (this.paused || e.ctrlKey || e.metaKey || e.altKey) return;
    const onButton = e.target instanceof HTMLButtonElement;
    if (e.code in KEYS) {
      e.preventDefault();
      const dir = KEYS[e.code];
      if (this.erasing) { this.erase(dir); return; }
      this.path = [];
      if (!e.repeat) this.held = [dir, ...this.held.filter((d) => d !== dir)];
      // Короткое нажатие не должно потеряться между кадрами.
      if (this.hero.to < 0) this.step(dir);
    } else if (e.code === 'KeyE') this.toggleEraser();
    else if (e.code === 'Escape' && this.erasing) this.toggleEraser();
    else if ((e.code === 'Enter' || e.code === 'Space') && !onButton) {
      e.preventDefault();
      this.touch(this.hero.cell);
    }
  }

  tap(e) {
    if (this.paused) return;
    const box = this.canvas.getBoundingClientRect();
    const x = Math.floor((e.clientX - box.left - this.ox) / this.cell);
    const y = Math.floor((e.clientY - box.top - this.oy) / this.cell);
    const inside = x >= 0 && y >= 0 && x < this.maze.w && y < this.maze.h;
    const target = inside ? this.maze.at(x, y) : -1;
    if (this.erasing) {
      const dir = [0, 1, 2, 3].find((d) => this.maze.neighbour(this.hero.cell, d) === target);
      if (target < 0 || dir === undefined) this.toggleEraser(); else this.erase(dir);
      return;
    }
    if (target < 0 || !this.seen[target]) return;
    if (target === this.hero.cell && this.hero.to < 0) { this.touch(target); return; }
    const from = this.hero.to >= 0 ? this.hero.to : this.hero.cell;
    const path = this.route(from, target);
    if (path) this.path = path; else this.on.say('Туда пока не пройти: ищи другой ход.');
  }

  /** Кратчайший путь по уже нарисованной части лабиринта. */
  route(from, target) {
    const prev = new Map([[from, null]]);
    const queue = [from];
    for (let i = 0; i < queue.length && !prev.has(target); i++) {
      for (let d = 0; d < 4; d++) {
        const n = this.maze.neighbour(queue[i], d);
        if (n >= 0 && !prev.has(n) && this.seen[n] && this.maze.open(queue[i], d)) { prev.set(n, [queue[i], d]); queue.push(n); }
      }
    }
    if (!prev.has(target)) return null;
    const path = [];
    for (let p = prev.get(target); p; p = prev.get(p[0])) path.unshift(p[1]);
    return path;
  }

  toggleEraser() {
    if (!this.erasing && !this.erasers) { this.on.say('Ластика пока нет — поищи его в лабиринте.'); return; }
    this.erasing = !this.erasing;
    this.path = [];
    this.held = [];
    this.on.say(this.erasing ? 'Какую стену стереть? Стрелка или клик по соседней клетке.' : '');
    this.on.eraser(this.erasers, this.erasing);
  }

  erase(dir) {
    if (this.hero.to >= 0) return;
    const c = this.hero.cell;
    if (!this.maze.erase(c, dir)) { this.on.say('Здесь стирать нечего: выбери стену рядом с карандашом.'); return; }
    this.erasers--;
    this.erasing = false;
    play('erase');
    this.walls.delete(this.wallId(c, dir));
    this.reveal();
    this.on.say('Стены больше нет!');
    this.on.eraser(this.erasers, false);
  }

  // ───── мир ─────

  step(dir) {
    if (!this.maze.open(this.hero.cell, dir)) {
      const n = this.maze.neighbour(this.hero.cell, dir);
      const door = n >= 0 && !this.maze.wall(this.hero.cell, dir) && this.maze.door(this.hero.cell, n);
      if (door) this.on.say(`Дверь ${this.maze.doors.indexOf(door) + 1} откроет листок с тем же номером.`);
      return false;
    }
    this.hero.to = this.maze.neighbour(this.hero.cell, dir);
    this.hero.t = 0;
    if (DIRS[dir].dx) this.hero.facing = DIRS[dir].dx;
    return true;
  }

  update(dt) {
    const h = this.hero;
    this.shield = Math.max(0, this.shield - dt);
    if (h.to < 0) {
      if (this.path.length) { if (!this.step(this.path.shift())) this.path = []; }
      else this.held.some((d) => this.maze.open(h.cell, d) && this.step(d));
    }
    if (h.to >= 0) {
      h.t += dt * HERO_SPEED;
      if (h.t >= 1) {
        h.cell = h.to;
        h.to = -1;
        this.reveal();
        this.touch(h.cell);
        if (this.paused) return;
      }
    }
    for (const e of this.enemies) this.moveEnemy(e, dt);
    if (this.shield > 0) return;
    const me = this.place(h);
    if (this.enemies.some((e) => { const p = this.place(e); return Math.hypot(p.x - me.x, p.y - me.y) < 0.55; })) this.caught();
  }

  touch(cell) {
    if (this.clips.delete(cell)) { play('clip'); this.on.clip(); }
    if (this.erasersOnFloor.delete(cell)) {
      this.erasers++;
      play('clip');
      this.on.eraser(this.erasers, false);
      this.on.say('Ластик! Им можно стереть одну стену.');
    }
    const i = this.sheets.findIndex((s) => s.cell === cell && !s.solved);
    if (i >= 0) { play('sheet'); this.pause(true); this.on.sheet(i); return; }
    if (cell === this.exit) {
      if (this.allSolved) { this.pause(true); play('win'); this.on.exit(); }
      else this.on.say(`Пятёрку пока не поставят: осталось листков — ${this.sheets.filter((s) => !s.solved).length}.`);
    }
  }

  caught() {
    play('caught');
    Object.assign(this.hero, { cell: this.start, to: -1, t: 0 });
    this.path = [];
    this.held = [];
    this.shield = 2.5;
    for (const e of this.enemies) Object.assign(e, { cell: e.home, to: -1, from: -1, chasing: false });
    this.on.caught();
  }

  moveEnemy(e, dt) {
    if (e.to < 0) {
      const ways = [0, 1, 2, 3].filter((d) => this.maze.open(e.cell, d)).map((d) => this.maze.neighbour(e.cell, d));
      if (!ways.length) return;
      const dist = this.maze.distances(this.hero.cell);
      e.chasing = this.shield === 0 && dist[e.cell] >= 0 && dist[e.cell] <= this.options.chase;
      let next;
      if (e.chasing) next = ways.reduce((a, b) => (dist[b] < dist[a] ? b : a));
      else {
        const forward = ways.filter((n) => n !== e.from);
        const list = forward.length ? forward : ways;
        next = list[Math.floor(Math.random() * list.length)];
      }
      e.from = e.cell;
      e.to = next;
      e.t = 0;
    }
    e.t += dt * (e.chasing ? 2.9 : 2);
    if (e.t >= 1) { e.cell = e.to; e.to = -1; }
  }

  place(o) {
    const a = this.maze.xy(o.cell);
    if (o.to < 0) return a;
    const b = this.maze.xy(o.to);
    return { x: a.x + (b.x - a.x) * o.t, y: a.y + (b.y - a.y) * o.t };
  }

  wallId(c, dir) {
    if (dir === 2 && c % this.maze.w) return (c - 1) * 4;
    if (dir === 3 && c >= this.maze.w) return (c - this.maze.w) * 4 + 1;
    return c * 4 + dir;
  }

  reveal() {
    const dist = this.maze.distances(this.hero.cell);
    dist.forEach((d, c) => {
      if (d < 0 || d > this.options.sight || this.seen[c]) return;
      this.seen[c] = 1;
      for (let dir = 0; dir < 4; dir++) {
        const id = this.wallId(c, dir);
        if (this.maze.wall(c, dir) && !this.walls.has(id)) this.walls.set(id, this.time + d * 0.07);
      }
    });
  }

  // ───── рисование ─────

  resize() {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    const dpr = Math.min(2, devicePixelRatio || 1);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.vw = w;
    this.vh = h;
    this.cell = Math.max(44, Math.min(76, Math.floor(Math.min((w - 32) / this.maze.w, (h - 32) / this.maze.h))));
    this.camera = null;
    this.render(0);
  }

  aim(dt) {
    const p = this.place(this.hero);
    const axis = (view, size, at) => {
      const full = size * this.cell;
      if (full + 32 <= view) return (view - full) / 2;
      return Math.max(view - full - 16, Math.min(16, view / 2 - (at + 0.5) * this.cell));
    };
    const want = { x: axis(this.vw, this.maze.w, p.x), y: axis(this.vh, this.maze.h, p.y) };
    const k = this.camera && !calm.matches ? 1 - Math.exp(-dt * 7) : 1;
    this.camera ??= want;
    this.camera = { x: this.camera.x + (want.x - this.camera.x) * k, y: this.camera.y + (want.y - this.camera.y) * k };
    this.ox = Math.round(this.camera.x);
    this.oy = Math.round(this.camera.y);
  }

  render(dt) {
    const { g, maze, cell } = this;
    this.aim(dt);
    const { ox, oy } = this;
    draw.paper(g, this.vw, this.vh, ox, oy, cell);
    const time = calm.matches ? 0 : this.time;
    const mid = (c) => { const p = maze.xy(c); return [ox + (p.x + 0.5) * cell, oy + (p.y + 0.5) * cell]; };

    g.fillStyle = 'rgba(255, 255, 255, 0.8)';
    this.seen.forEach((s, c) => { if (s) { const p = maze.xy(c); g.fillRect(ox + p.x * cell, oy + p.y * cell, cell, cell); } });

    // Бледный контур: видно, где кончается лабиринт.
    g.strokeStyle = '#8fabcc';
    g.lineWidth = 1.5;
    g.setLineDash([6, 6]);
    g.strokeRect(ox, oy, maze.w * cell, maze.h * cell);
    g.setLineDash([]);

    const width = Math.max(2.5, cell * 0.075);
    for (const [id, born] of this.walls) {
      const part = calm.matches ? 1 : Math.min(1, (this.time - born) / 0.22);
      if (part <= 0) continue;
      const { x, y } = maze.xy(id >> 2);
      const [x1, y1, x2, y2] = [[1, 0, 1, 1], [0, 1, 1, 1], [0, 0, 0, 1], [0, 0, 1, 0]][id & 3];
      draw.stroke(g, ox + (x + x1) * cell, oy + (y + y1) * cell, ox + (x + x2) * cell, oy + (y + y2) * cell, id + 1, part, width);
    }

    if (this.erasing) {
      g.setLineDash([cell * 0.14, cell * 0.12]);
      for (let d = 0; d < 4; d++) {
        if (maze.neighbour(this.hero.cell, d) < 0 || !maze.wall(this.hero.cell, d)) continue;
        const [cx, cy] = mid(this.hero.cell);
        const { dx, dy } = DIRS[d];
        const px = cx + (dx * cell) / 2, py = cy + (dy * cell) / 2;
        draw.stroke(g, px - (dy * cell) / 2, py - (dx * cell) / 2, px + (dy * cell) / 2, py + (dx * cell) / 2, 1, 1, width * 1.9, draw.RED);
      }
      g.setLineDash([]);
    }

    for (const c of this.clips) if (this.seen[c]) draw.clip(g, ...mid(c), cell);
    for (const c of this.erasersOnFloor) if (this.seen[c]) draw.eraser(g, ...mid(c), cell);
    if (this.seen[this.exit]) draw.goal(g, ...mid(this.exit), cell, this.allSolved, time);
    this.sheets.forEach((s, i) => { if (!s.solved && this.seen[s.cell]) draw.sheet(g, ...mid(s.cell), i + 1, cell, time); });
    maze.doors.forEach((d, i) => {
      if (d.open || !(this.seen[d.a] || this.seen[d.b])) return;
      const [ax, ay] = mid(d.a);
      const [bx, by] = mid(d.b);
      draw.door(g, (ax + bx) / 2, (ay + by) / 2, ay === by, i + 1, cell);
    });
    for (const e of this.enemies) {
      if (!this.seen[e.cell] && !(e.to >= 0 && this.seen[e.to])) continue;
      const p = this.place(e);
      draw.two(g, ox + (p.x + 0.5) * cell, oy + (p.y + 0.5) * cell, cell, time + e.home, e.chasing);
    }
    const p = this.place(this.hero);
    if (this.shield === 0 || calm.matches || Math.sin(this.time * 22) > -0.3) {
      draw.pencil(g, ox + (p.x + 0.5) * cell, oy + (p.y + 0.5) * cell, cell, time, this.hero.to >= 0, this.hero.facing);
    }
  }
}
