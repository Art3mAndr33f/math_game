// Собирает игру в один файл labirint.html: он открывается двойным щелчком, без сервера и интернета.
import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const root = new URL('../', import.meta.url);
const read = (path, as = 'utf8') => readFile(new URL(path, root), as);

const { outputFiles } = await build({
  entryPoints: [new URL('js/app.js', root).pathname], bundle: true, minify: true, write: false, format: 'iife', target: 'es2022', charset: 'utf8',
});
let css = await read('css/style.css');
for (const [whole, path] of [...css.matchAll(/url\(\.\.\/(fonts\/[^)]+)\)/g)]) {
  css = css.replace(whole, `url(data:font/woff2;base64,${await read(path, 'base64')})`);
}
const swap = (html, from, to) => {
  if (!html.includes(from)) throw new Error(`В index.html нет строки: ${from}`);
  return html.replace(from, () => to);
};
let html = (await read('index.html')).replace(/\s*<link rel="preload"[^>]*>/, '');
html = swap(html, '<link rel="stylesheet" href="css/style.css">', `<style>\n${css}</style>`);
html = swap(html, '<script type="module" src="js/app.js"></script>', `<script>\n${outputFiles[0].text}</script>`);
await writeFile(new URL('labirint.html', root), html);
console.log(`labirint.html: ${Math.round(Buffer.byteLength(html) / 1024)} КБ`);
