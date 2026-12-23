// Мини-разметка формул → HTML. Без внешних библиотек.
//   x^2  x^{n+1}  a_1  √{x+1}  [[числитель|знаменатель]]
// Одиночные латинские буквы и обозначения вроде ABC выводятся курсивом.

const FUNCTIONS = new Set(['sin', 'cos', 'tg', 'ctg', 'log', 'lg', 'ln', 'lim', 'arcsin', 'arccos']);
const LANGUAGES = new Set(['Python', 'Java', 'C']); // встречаются в условиях, это не переменные
const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };

/** Индекс парной закрывающей скобки; open указывает на открывающую. */
function closing(text, open, left, right) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text.startsWith(left, i)) { depth++; i += left.length - 1; }
    else if (text.startsWith(right, i)) {
      depth--;
      if (depth === 0) return i;
      i += right.length - 1;
    }
  }
  return -1;
}

export function toHtml(text) {
  let out = '';
  let i = 0;
  while (i < text.length) {
    if (text.startsWith('[[', i)) {
      const end = closing(text, i, '[[', ']]');
      const body = text.slice(i + 2, end);
      let depth = 0;
      let bar = -1;
      for (let j = 0; j < body.length; j++) {
        if (body.startsWith('[[', j)) { depth++; j++; }
        else if (body.startsWith(']]', j)) { depth--; j++; }
        else if (body[j] === '|' && depth === 0) { bar = j; break; }
      }
      out += `<span class="frac" role="math"><span>${toHtml(body.slice(0, bar))}</span><span class="frac-bar">/</span><span>${toHtml(body.slice(bar + 1))}</span></span>`;
      i = end + 2;
      continue;
    }
    const ch = text[i];
    if ((ch === '^' || ch === '_') && i + 1 < text.length) {
      const tag = ch === '^' ? 'sup' : 'sub';
      if (text[i + 1] === '{') {
        const end = closing(text, i + 1, '{', '}');
        out += `<${tag}>${toHtml(text.slice(i + 2, end))}</${tag}>`;
        i = end + 1;
      } else {
        const token = /^(\d+|.)/u.exec(text.slice(i + 1))[0];
        out += `<${tag}>${toHtml(token)}</${tag}>`;
        i += 1 + token.length;
      }
      continue;
    }
    if (ch === '√' && text[i + 1] === '{') {
      const end = closing(text, i + 1, '{', '}');
      out += `<span class="root">√<span>${toHtml(text.slice(i + 2, end))}</span></span>`;
      i = end + 1;
      continue;
    }
    const word = /^[A-Za-z]+′?/.exec(text.slice(i));
    if (word) {
      const plain = FUNCTIONS.has(word[0]) || LANGUAGES.has(word[0]);
      out += plain ? word[0] : `<i>${word[0]}</i>`;
      i += word[0].length;
      continue;
    }
    out += ESCAPES[ch] ?? ch;
    i++;
  }
  return out;
}

/** Текст без разметки — для озвучивания. */
export function toSpeech(text) {
  return text
    .replace(/\[\[(.+?)\|(.+?)\]\]/g, '$1 дробь $2')
    .replace(/\^\{?2\}?/g, ' в квадрате')
    .replace(/[{}^_]/g, ' ')
    .replace(/ − /g, ' минус ').replace(/ · /g, ' умножить на ').replace(/ : (?=[\d(])/g, ' разделить на ')
    .replace(/ × /g, ' на ');
}
