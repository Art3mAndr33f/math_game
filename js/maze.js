// Лабиринт-головоломка: остовное дерево делится дверями на отсеки.
// Листок i всегда лежит в отсеке, куда уже можно попасть, а решённый листок i
// открывает дверь i. Поэтому любой лабиринт проходим (это проверяют тесты).

export const DIRS = [
  { dx: 1, dy: 0 }, { dx: 0, dy: 1 }, { dx: -1, dy: 0 }, { dx: 0, dy: -1 },
];

export class Maze {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.right = new Uint8Array(w * h).fill(1); // стена справа от клетки
    this.down = new Uint8Array(w * h).fill(1); // стена снизу
    this.doors = []; // { a, b, open }
    this.region = new Uint8Array(w * h);
  }

  at(x, y) { return y * this.w + x; }
  xy(c) { return { x: c % this.w, y: Math.floor(c / this.w) }; }

  neighbour(c, dir) {
    const { x, y } = this.xy(c);
    const nx = x + DIRS[dir].dx;
    const ny = y + DIRS[dir].dy;
    return nx < 0 || ny < 0 || nx >= this.w || ny >= this.h ? -1 : this.at(nx, ny);
  }

  wall(c, dir) {
    if (this.neighbour(c, dir) < 0) return true;
    if (dir === 0) return !!this.right[c];
    if (dir === 1) return !!this.down[c];
    return dir === 2 ? !!this.right[c - 1] : !!this.down[c - this.w];
  }

  carve(c, dir) {
    if (dir === 0) this.right[c] = 0;
    else if (dir === 1) this.down[c] = 0;
    else if (dir === 2) this.right[c - 1] = 0;
    else this.down[c - this.w] = 0;
  }

  door(c, n) { return this.doors.find((d) => (d.a === c && d.b === n) || (d.a === n && d.b === c)); }

  /** Можно ли шагнуть из клетки в направлении dir. */
  open(c, dir) {
    if (this.wall(c, dir)) return false;
    const door = this.door(c, this.neighbour(c, dir));
    return !door || door.open;
  }

  /** Расстояния от клетки по открытым проходам; −1 — недостижимо. */
  distances(from) {
    const dist = new Int32Array(this.w * this.h).fill(-1);
    const queue = [from];
    dist[from] = 0;
    for (let i = 0; i < queue.length; i++) {
      for (let d = 0; d < 4; d++) {
        const n = this.neighbour(queue[i], d);
        if (n >= 0 && dist[n] < 0 && this.open(queue[i], d)) {
          dist[n] = dist[queue[i]] + 1;
          queue.push(n);
        }
      }
    }
    return dist;
  }

  /** Стереть стену ластиком. Дверь и край листа стереть нельзя. */
  erase(c, dir) {
    if (this.neighbour(c, dir) < 0 || !this.wall(c, dir)) return false;
    this.carve(c, dir);
    return true;
  }
}

/**
 * @param {{w:number,h:number,sheets:number,coins:number,enemies:number,erasers:number,loops?:number}} o
 */
export function buildMaze(o, rng) {
  const maze = new Maze(o.w, o.h);
  const size = o.w * o.h;
  const start = 0;

  // 1. Остовное дерево обходом в глубину.
  const parent = new Int32Array(size).fill(-1);
  const seen = new Uint8Array(size);
  const order = [start];
  const stack = [start];
  seen[start] = 1;
  while (stack.length) {
    const c = stack[stack.length - 1];
    const ways = [0, 1, 2, 3].filter((d) => { const n = maze.neighbour(c, d); return n >= 0 && !seen[n]; });
    if (!ways.length) { stack.pop(); continue; }
    const d = rng.pick(ways);
    const n = maze.neighbour(c, d);
    maze.carve(c, d);
    parent[n] = c;
    seen[n] = 1;
    order.push(n);
    stack.push(n);
  }

  // 2. Двери: каждый раз делим самый большой отсек ребром дерева как можно ровнее.
  const cuts = new Set();
  for (let k = 0; k < o.sheets; k++) {
    const top = new Int32Array(size); // корень отсека
    const total = new Int32Array(size);
    for (const c of order) top[c] = c === start || cuts.has(c) ? c : top[parent[c]];
    for (const c of order) total[top[c]]++;
    let big = start;
    for (const c of order) if (top[c] === c && total[c] > total[big]) big = c;
    const sub = new Int32Array(size);
    for (let i = order.length - 1; i >= 0; i--) {
      const c = order[i];
      sub[c]++;
      if (top[c] !== c) sub[parent[c]] += sub[c];
    }
    // Отсек, ближайший к старту, оставляем поменьше: первый листок найдётся быстро.
    const target = total[big] * (big === start ? 0.6 : 0.5);
    let best = -1;
    for (const c of order) {
      if (top[c] !== big || c === big) continue;
      if (best < 0 || Math.abs(sub[c] - target) < Math.abs(sub[best] - target)) best = c;
    }
    cuts.add(best);
  }

  // 3. Отсеки нумеруем в порядке обхода: родитель всегда раньше ребёнка.
  const roots = order.filter((c) => c === start || cuts.has(c));
  const index = new Map(roots.map((c, i) => [c, i]));
  for (const c of order) maze.region[c] = index.has(c) ? index.get(c) : maze.region[parent[c]];
  maze.doors = roots.slice(1).map((c) => ({ a: parent[c], b: c, open: false }));

  // 4. Немного петель внутри отсеков — чтобы от двойки можно было убежать.
  const walls = [];
  for (let c = 0; c < size; c++) {
    for (const d of [0, 1]) {
      const n = maze.neighbour(c, d);
      if (n >= 0 && maze.wall(c, d) && maze.region[n] === maze.region[c]) walls.push([c, d]);
    }
  }
  for (const [c, d] of rng.shuffle(walls).slice(0, Math.round(walls.length * (o.loops ?? 0.14)))) maze.carve(c, d);

  // 5. Раскладываем предметы.
  const taken = new Set([start]);
  const inRegion = (r) => order.filter((c) => maze.region[c] === r && !taken.has(c));
  const place = (cells, by) => {
    const c = by ? cells.reduce((a, b) => (by(b) > by(a) ? b : a)) : rng.pick(cells);
    taken.add(c);
    return c;
  };
  const opened = (n) => { maze.doors.forEach((d, i) => { d.open = i < n; }); };

  const sheets = [];
  for (let i = 0; i < o.sheets; i++) {
    opened(i);
    const entry = i === 0 ? start : roots[i];
    const dist = maze.distances(entry);
    sheets.push(place(inRegion(i), (c) => dist[c] + rng.next() * 3));
  }
  opened(o.sheets);
  const lastDist = maze.distances(roots[o.sheets]);
  const exit = place(inRegion(o.sheets), (c) => lastDist[c]);
  const fromStart = maze.distances(start);
  opened(0);

  const free = () => order.filter((c) => !taken.has(c));
  const coins = Array.from({ length: Math.min(o.coins, free().length) }, () => place(free()));
  const erasers = Array.from({ length: o.erasers }, () => place(free().filter((c) => fromStart[c] > 3)));
  const far = free().filter((c) => fromStart[c] >= 7);
  const enemies = Array.from({ length: o.enemies }, () => place(far.filter((c) => !taken.has(c))));
  return { maze, start, exit, sheets, coins, erasers, enemies };
}

/** Параметры этапа: чем старше класс и дальше этап, тем больше лист. */
export function stageOptions(grade, stage, sheets) {
  const grow = Math.floor((grade - 1) / 3);
  return {
    w: 9 + grow + stage * 2,
    h: 7 + Math.floor(grow / 2) + stage + (sheets > 2 ? 1 : 0),
    sheets,
    coins: 7 + stage * 2,
    erasers: 1,
    enemies: grade <= 2 ? stage : 1 + stage,
  };
}
