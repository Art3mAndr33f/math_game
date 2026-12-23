import { store } from './store.js';

let ctx;
const TUNES = {
  step: [[220, 0.02, 0.02]],
  clip: [[880, 0.06, 0.06], [1175, 0.08, 0.06]],
  sheet: [[523, 0.08, 0.07], [659, 0.1, 0.07]],
  right: [[523, 0.09, 0.09], [659, 0.09, 0.09], [784, 0.18, 0.09]],
  wrong: [[233, 0.14, 0.07], [196, 0.2, 0.07]],
  caught: [[330, 0.08, 0.09], [262, 0.08, 0.09], [196, 0.2, 0.09]],
  erase: [[150, 0.06, 0.08], [120, 0.06, 0.08], [150, 0.06, 0.08]],
  win: [[523, 0.1, 0.09], [659, 0.1, 0.09], [784, 0.1, 0.09], [1047, 0.3, 0.09]],
};

export function play(name) {
  if (!store.sound) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
    let at = ctx.currentTime;
    for (const [freq, length, volume] of TUNES[name]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(volume, at);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
      osc.connect(gain).connect(ctx.destination);
      osc.start(at);
      osc.stop(at + length);
      at += length;
    }
  } catch { /* звук не обязателен */ }
}
