import { BANK, GRADES, KINDS, LEVELS, level as levelInfo } from './bank/index.js';
import { answerText, check, isChoice } from './answer.js';
import { toHtml, toSpeech } from './markup.js';
import { buildMaze, stageOptions } from './maze.js';
import { makeDeck, sheetsPerStage } from './deck.js';
import { makeRng } from './rng.js';
import { Game } from './game.js';
import { play } from './sound.js';
import { STAGES, addSolved, markOf, save, setMark, store } from './store.js';

const $ = (id) => document.getElementById(id);
const HINT_PRICE = 3;
const THEFT = 3;

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const plural = (n, one, few, many) => {
  const d = n % 10, h = n % 100;
  if (d === 1 && h !== 11) return `${n} ${one}`;
  return `${n} ${d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many}`;
};
const source = (task) => task.src.replace(/№ /g, '№\u00a0');
const clipsText = (n) => plural(n, 'скрепку', 'скрепки', 'скрепок');

function show(id) {
  for (const s of ['cover', 'stage', 'bank']) $(s).hidden = s !== id;
  document.body.dataset.screen = id;
  scrollTo(0, 0);
}

// ───── Обложка ─────

const levelDone = (grade, key) => [0, 1, 2].every((s) => markOf(grade, key, s));

function unlocked(grade, index, stage) {
  if (store.free) return true;
  const before = index === 0 || levelDone(grade, LEVELS[index - 1].key);
  return before && (stage === 0 || markOf(grade, LEVELS[index].key, stage - 1) > 0);
}

function nextStage(grade) {
  for (let i = 0; i < LEVELS.length; i++) {
    for (let s = 0; s < STAGES; s++) if (!markOf(grade, LEVELS[i].key, s) && unlocked(grade, i, s)) return { index: i, stage: s };
  }
  return { index: LEVELS.length - 1, stage: 0 };
}

function radio(name, value, text, checked, onChange) {
  const input = el('input', { type: 'radio', name, value, checked });
  input.addEventListener('change', onChange);
  return el('label', {}, input, el('span', { textContent: text }));
}

function showCover() {
  $('grades').replaceChildren(...GRADES.map((n) => radio('grade', n, n, n === store.grade, () => { save({ grade: n }); renderLevels(); })));
  $('kinds').replaceChildren(...KINDS.map((k) => radio('kind', k.key, k.name, k.key === store.kind, () => save({ kind: k.key }))));
  $('free').checked = store.free;
  renderLevels();
  show('cover');
}

function renderLevels() {
  const { grade } = store;
  $('levels').replaceChildren(...LEVELS.map((l, i) => {
    const open = unlocked(grade, i, 0);
    const stages = Array.from({ length: STAGES }, (_, s) => {
      const mark = markOf(grade, l.key, s);
      const button = el('button', { type: 'button', disabled: !unlocked(grade, i, s), className: mark ? 'stage-button marked' : 'stage-button' });
      button.append(el('span', { textContent: `Этап ${s + 1}` }), ...(mark ? [el('b', { textContent: mark, title: 'Отметка за этап' })] : []));
      button.addEventListener('click', () => startStage(i, s));
      return button;
    });
    const note = open ? l.note : `Откроется после уровня «${LEVELS[i - 1].name}»`;
    return el('li', { className: open ? '' : 'locked' },
      el('div', {}, el('h3', { textContent: l.name }), el('p', { textContent: note })),
      el('div', { className: 'stage-buttons' }, ...stages));
  }));
  const next = nextStage(grade);
  $('play').textContent = `Играть: ${LEVELS[next.index].name.toLowerCase().replace(' олимпиада', '')}, этап ${next.stage + 1}`;
}

$('free').addEventListener('change', () => { save({ free: $('free').checked }); renderLevels(); });
$('play').addEventListener('click', () => { const n = nextStage(store.grade); startStage(n.index, n.stage); });
$('open-bank').addEventListener('click', () => showBank());

// ───── Этап ─────

let run = null; // { game, index, stage, deal, tasks, mistakes, helped }

function startStage(index, stage) {
  run?.game.destroy();
  const { grade, kind } = store;
  const level = LEVELS[index];
  const rng = makeRng();
  const sheets = sheetsPerStage(level.key, kind)[stage];
  const size = stageOptions(grade, stage, sheets);
  if (innerHeight > innerWidth) [size.w, size.h] = [size.h, size.w];
  show('stage');
  $('stage-title').textContent = level.name;
  $('stage-sub').textContent = `${grade} класс, этап ${stage + 1} из ${STAGES}`;
  $('sheets').replaceChildren(...Array.from({ length: sheets }, (_, i) => el('li', { textContent: i + 1 })));
  say('Найди листок 1. Лабиринт дорисуется, когда пойдёшь.');
  renderEraser(0, false);
  $('clips').textContent = store.clips;
  run = { index, stage, mistakes: 0, tasks: [], deal: makeDeck({ grade, level: level.key, kind, solved: store.solved, rng }) };
  run.game = new Game($('maze'), buildMaze(size, rng), { sight: grade <= 2 ? 4 : 3, chase: grade <= 4 ? 3 : 5 }, {
    say,
    sheet: openTask,
    exit: finishStage,
    eraser: renderEraser,
    clip: () => addClips(1),
    caught: () => {
      const lost = Math.min(THEFT, store.clips);
      addClips(-lost);
      say(lost ? `Двойка поймала карандаш и утащила ${clipsText(lost)}. Начинай с угла листа.` : 'Двойка поймала карандаш. Начинай с угла листа.');
    },
  });
  if (new URLSearchParams(location.search).has('debug')) window.mazeRun = run;
  document.activeElement?.blur();
}

const say = (text) => { $('say').textContent = text; };
const addClips = (n) => { save({ clips: store.clips + n }); $('clips').textContent = store.clips; };

function renderEraser(count, active) {
  $('eraser-count').textContent = count;
  $('eraser').disabled = !count;
  $('eraser').setAttribute('aria-pressed', active);
}

function leave() {
  run?.game.destroy();
  run = null;
  showCover();
}

$('leave').addEventListener('click', leave);
$('eraser').addEventListener('click', () => { run?.game.toggleEraser(); $('eraser').blur(); });
const renderSound = () => { $('sound').setAttribute('aria-pressed', store.sound); $('sound').textContent = store.sound ? 'Звук есть' : 'Звука нет'; };
$('sound').addEventListener('click', () => { save({ sound: !store.sound }); renderSound(); $('sound').blur(); });
renderSound();

function finishStage() {
  const { index, stage, mistakes } = run;
  const level = LEVELS[index];
  const wasDone = levelDone(store.grade, level.key);
  const mark = mistakes === 0 ? 5 : mistakes <= 2 ? 4 : 3;
  setMark(store.grade, level.key, stage, mark);
  const opened = !wasDone && levelDone(store.grade, level.key) && LEVELS[index + 1];
  const last = stage === STAGES - 1;
  const following = last ? (LEVELS[index + 1] ? [index + 1, 0] : null) : [index, stage + 1];
  $('done-mark').textContent = mark;
  $('done-title').textContent = opened ? `Открыт уровень «${opened.name}»` : last ? `Уровень «${level.name}» пройден` : `Этап ${stage + 1} пройден`;
  $('done-text').textContent = `${mistakes ? `Ошибок и показанных решений: ${mistakes}.` : 'Ни одной ошибки.'} Скрепок в запасе: ${store.clips}.`;
  const can = following && unlocked(store.grade, following[0], following[1]);
  $('done-next').hidden = !can;
  if (can) {
    $('done-next').textContent = last ? 'На следующий уровень' : `На этап ${following[1] + 1}`;
    $('done-next').onclick = () => { $('done').close(); startStage(...following); };
  }
  $('done').showModal();
}
$('done-cover').addEventListener('click', () => { $('done').close(); leave(); });
$('done').addEventListener('cancel', (e) => { e.preventDefault(); $('done').close(); leave(); });

// ───── Листок с задачей ─────

let open = null; // { slot, task, wrong, state: 'asking' | 'solved' | 'shown' }

function openTask(slot) {
  const kept = run.tasks[slot];
  open = kept ?? (run.tasks[slot] = { slot, task: run.deal(slot), wrong: 0, hint: false, state: 'asking' });
  renderTask();
  $('task').showModal();
  if (!isChoice(open.task.a) && matchMedia('(pointer: fine)').matches) $('task-input').focus();
}

function renderTask() {
  const { task, slot } = open;
  $('task-topic').textContent = `Листок ${slot + 1}. ${task.topic}`;
  $('task-text').innerHTML = toHtml(task.q);
  $('task-src').textContent = source(task);
  $('task-verdict').textContent = '';
  $('task-verdict').className = 'verdict';
  $('task-hint').hidden = !open.hint;
  $('task-hint').innerHTML = `<b>Подсказка.</b> ${toHtml(task.hint)}`;
  $('task-solution').hidden = true;
  $('task-form').hidden = false;
  $('task-close').hidden = false;
  $('task-next').hidden = true;
  $('task-give-up').hidden = open.wrong < 2;
  $('task-input').value = '';

  const choice = isChoice(task.a);
  $('task-field').hidden = choice;
  $('task-choices').replaceChildren(...(choice ? makeRng().shuffle([task.a.right, ...task.a.wrong]).map((text) => {
    const b = el('button', { type: 'button', innerHTML: toHtml(text) });
    b.addEventListener('click', () => { if (submit(text) !== 'right') b.disabled = true; });
    return b;
  }) : []));
  const small = store.grade <= 4;
  $('task-input').inputMode = small ? 'numeric' : 'decimal';
  $('task-keys').hidden = small;
  $('task-format').textContent = Array.isArray(task.a) ? 'Несколько чисел раздели точкой с запятой.' : small ? '' : 'Дробь можно записать как 3/4 или 0,75.';
  renderHintButton();
  $('task-speak').hidden = !('speechSynthesis' in window) || !speechSynthesis.getVoices().some((v) => v.lang.startsWith('ru'));
}

function renderHintButton() {
  const free = open.wrong > 0;
  $('task-ask').hidden = open.hint;
  $('task-ask').disabled = !free && store.clips < HINT_PRICE;
  $('task-ask').textContent = free ? 'Подсказка бесплатно' : `Подсказка за ${clipsText(HINT_PRICE)} (есть ${store.clips})`;
}

$('task-keys').replaceChildren(...[['−', 'минус'], ['/', 'дробная черта'], [',', 'запятая'], [';', 'точка с запятой']].map(([sign, name]) => {
  const b = el('button', { type: 'button', textContent: sign, ariaLabel: name });
  b.addEventListener('click', () => { const i = $('task-input'); i.setRangeText(sign, i.selectionStart, i.selectionEnd, 'end'); i.focus(); });
  return b;
}));

function verdict(text, kind) {
  $('task-verdict').textContent = text;
  $('task-verdict').className = `verdict ${kind}`;
}

function submit(input) {
  const result = check(open.task.a, input);
  if (result === 'unreadable') {
    verdict(Array.isArray(open.task.a) ? 'Запиши ответ числами через точку с запятой.' : 'Запиши ответ числом.', '');
    return result;
  }
  if (result === 'wrong') {
    open.wrong++;
    run.mistakes++;
    play('wrong');
    verdict(open.wrong === 1 ? 'Не сходится. Проверь вычисления или возьми подсказку.' : 'Снова не сходится. Можно посмотреть решение и взять другую задачу.', 'bad');
    $('task-give-up').hidden = open.wrong < 2;
    renderHintButton();
    return result;
  }
  play('right');
  open.state = 'solved';
  addSolved(open.task.id);
  addClips(2);
  run.game.solve(open.slot);
  $('sheets').children[open.slot].classList.add('solved');
  verdict('Верно! Плюс 2 скрепки.', 'good');
  reveal('Разбор', run.game.allSolved ? 'К пятёрке' : `Открыть дверь ${open.slot + 1}`);
  return result;
}

/** Показать решение и убрать форму. */
function reveal(title, nextText) {
  const { task } = open;
  $('task-solution').innerHTML = `<p><b>Ответ:</b> ${toHtml(answerText(task.a))}</p><p><b>${title}.</b> ${toHtml(task.sol)}</p>`;
  $('task-solution').hidden = false;
  $('task-form').hidden = true;
  $('task-ask').hidden = true;
  $('task-give-up').hidden = true;
  $('task-close').hidden = true;
  $('task-next').hidden = false;
  $('task-next').textContent = nextText;
  $('task-next').focus();
}

$('task-form').addEventListener('submit', (e) => { e.preventDefault(); if (open.state === 'asking') submit($('task-input').value); });
$('task-ask').addEventListener('click', () => {
  if (!open.wrong) addClips(-HINT_PRICE);
  open.hint = true;
  $('task-hint').hidden = false;
  renderHintButton();
});
$('task-give-up').addEventListener('click', () => {
  open.state = 'shown';
  verdict('', '');
  reveal('Решение', 'Взять другую задачу');
});
$('task-next').addEventListener('click', () => {
  if (open.state === 'solved') { $('task').close(); return; }
  run.tasks[open.slot] = undefined;
  $('task').close();
  openTask(open.slot);
  run.game.pause(true);
});
$('task-close').addEventListener('click', () => $('task').close());
$('task').addEventListener('cancel', (e) => { if (open.state === 'shown') { e.preventDefault(); $('task-next').click(); } });
$('task').addEventListener('close', () => {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if ($('task').open || !run) return;
  run.game.pause(false);
  if (open.state === 'solved') say(run.game.allSolved ? 'Все листки решены. Дверь открыта — ищи пятёрку!' : `Дверь ${open.slot + 1} открыта. Ищи листок ${open.slot + 2}.`);
  else say('Листок ждёт. Нажми на карандаш или пробел, чтобы открыть его снова.');
});
$('task-speak').addEventListener('click', () => {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(toSpeech(open.task.q));
  u.lang = 'ru-RU';
  u.rate = 0.9;
  speechSynthesis.speak(u);
});

// ───── Сборник ─────

$('bank-grade').replaceChildren(...GRADES.map((n) => el('option', { value: n, textContent: n })));
$('bank-level').replaceChildren(...LEVELS.map((l) => el('option', { value: l.key, textContent: l.name })));
for (const id of ['bank-grade', 'bank-level', 'bank-kind']) $(id).addEventListener('change', renderBank);
$('bank-back').addEventListener('click', showCover);

function showBank() {
  $('bank-grade').value = store.grade;
  renderBank();
  show('bank');
}

function renderBank() {
  const level = $('bank-level').value;
  const olympiad = levelInfo(level).olympiad;
  if (olympiad) $('bank-kind').value = '';
  $('bank-kind').disabled = olympiad;
  const kind = $('bank-kind').value;
  const tasks = BANK[$('bank-grade').value][level].filter((t) => !kind || t.kind === kind);
  $('bank-list').replaceChildren(...tasks.map((t) => {
    const item = el('li');
    const kindName = t.kind === 'school' ? 'Школьная программа' : 'Нестандартная';
    item.innerHTML = `<p class="src">${toHtml(t.topic)}. ${kindName}${t.src ? `. ${source(t)}` : ''}</p>
      <p class="task-text">${toHtml(t.q)}</p>
      <details><summary>Подсказка</summary><p>${toHtml(t.hint)}</p></details>
      <details><summary>Ответ и решение</summary><p><b>Ответ:</b> ${toHtml(answerText(t.a))}</p><p>${toHtml(t.sol)}</p></details>`;
    return item;
  }));
}

document.fonts?.load('20px Neucha');
showCover();
