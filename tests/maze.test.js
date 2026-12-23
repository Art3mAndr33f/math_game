import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMaze, stageOptions } from '../js/maze.js';
import { makeRng } from '../js/rng.js';

test('любой лабиринт проходим: листок i доступен после i решённых', () => {
  for (let seed = 1; seed <= 400; seed++) {
    const grade = 1 + (seed % 11);
    const stage = seed % 3;
    const n = 2 + stage;
    const o = stageOptions(grade, stage, n);
    const { maze, start, exit, sheets, coins, erasers, enemies } = buildMaze(o, makeRng(seed));
    assert.equal(maze.doors.length, n);
    for (let i = 0; i <= n; i++) {
      const dist = maze.distances(start);
      for (let j = 0; j < n; j++) {
        if (j <= i) assert.ok(dist[sheets[j]] >= 0, `seed ${seed}: листок ${j} закрыт на шаге ${i}`);
      }
      // До последнего листка выход заперт.
      assert.equal(dist[exit] >= 0, i === n, `seed ${seed}: выход на шаге ${i}`);
      if (i < n) maze.doors[i].open = true;
    }
    const all = [start, exit, ...sheets, ...coins, ...erasers, ...enemies];
    assert.equal(new Set(all).size, all.length, 'предметы не накладываются');
  }
});
