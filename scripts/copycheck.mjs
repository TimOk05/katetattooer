import { readFile } from 'node:fs/promises';
import dictionary from 'dictionary-en-gb';
import nspell from 'nspell';

const spell = nspell(dictionary);
for (const word of ['Cape', 'Dorset', 'Get', 'Hawthorn', 'Instagram', 'Kate', 'Poole', 'Tattooer', 'Tim']) {
  spell.add(word);
}
const [html, js] = await Promise.all(['index.html', 'app.js'].map(file => readFile(file, 'utf8')));
const copy = html.replace(/<head[\s\S]*?<\/head>|<svg[\s\S]*?<\/svg>/g, ' ')
  .replace(/<[^>]+>|&amp;/g, ' ');
const messages = [...js.matchAll(/textContent = '([^']+)'|setCustomValidity\([^\n]+'([^']+\.)' :/g)]
  .map(match => match[1] || match[2]).join(' ');
const words = new Set((copy + ' ' + messages).match(/\p{L}+(?:[’']\p{L}+)*/gu));
const flagged = [...words].filter(word => !spell.correct(word.replaceAll('’', "'")));
console.log(flagged.length ? 'Terms to review: ' + flagged.join(', ') : 'No en-GB spelling findings.');
