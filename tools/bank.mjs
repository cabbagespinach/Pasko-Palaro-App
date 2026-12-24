// Game word bank tool. The bank is stored encoded so nobody sees spoilers by accident.
//   node tools/bank.mjs encode bank.txt   -> checks the words and writes words.js
//   node tools/bank.mjs decode bank.txt   -> SPOILERS: writes the real words to bank.txt
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../words.js', import.meta.url));
const SAMPLES = fileURLToPath(new URL('../samples.js', import.meta.url));
const load = (file, name) => new Function('window', readFileSync(file, 'utf8') + `;return window.${name};`)({});
const [mode, file] = process.argv.slice(2);
if (!file || !['encode', 'decode'].includes(mode)) {
  console.error('Usage: node tools/bank.mjs encode|decode <file>');
  process.exit(1);
}

if (mode === 'decode') {
  const bank = JSON.parse(Buffer.from(load(OUT, 'BANK'), 'base64').toString('utf8'));
  const line = (g, x) => g === 'password' ? `${x.word} | ${x.clues.join(', ')}` : g === 'songs' ? `${x.title} | ${x.lyrics}` : x;
  writeFileSync(file, Object.entries(bank).map(([g, xs]) => `[${g}]\n${xs.map(x => line(g, x)).join('\n')}\n`).join(''));
  process.exit();
}

const bank = {};
let game;
for (const raw of readFileSync(file, 'utf8').split('\n')) {
  const s = raw.trim();
  if (!s || s.startsWith('#')) continue;
  const head = s.match(/^\[(\w+)\]$/);
  if (head) { bank[game = head[1]] = []; continue; }
  const [a, b] = s.split(' | ');
  bank[game].push(game === 'password' ? { word: a, clues: b.split(', ') } : game === 'songs' ? { title: a, lyrics: b } : s);
}

const samples = load(SAMPLES, 'SAMPLES');
const key = x => (x.word || x.title || x).toLowerCase();
let errors = 0;
const fail = (g, n, why) => { errors++; console.error(`${g} item ${n + 1}: ${why}`); };
for (const [g, xs] of Object.entries(bank)) {
  const seen = new Set();
  const sample = new Set(samples[g].map(key));
  xs.forEach((x, n) => {
    if (seen.has(key(x))) fail(g, n, 'duplicate');
    seen.add(key(x));
    if (sample.has(key(x))) fail(g, n, 'also in the samples');
    if (g === 'jumbled' && !/^[A-Z]{6}$/.test(x)) fail(g, n, 'not 6 letters');
    if (g === 'songs' && !x.lyrics) fail(g, n, 'no lyrics');
    if (g === 'password') {
      if (x.clues.length !== 5 || new Set(x.clues).size !== 5) fail(g, n, 'needs 5 different clues');
      if (x.clues.some(c => /\s/.test(c))) fail(g, n, 'clue is not one word');
      if (x.clues.some(c => key(x).split(/\s/).includes(c.toLowerCase()))) fail(g, n, 'clue gives away the word');
    }
  });
  console.log(`${g}: ${xs.length} items`);
}
if (errors) process.exit(1);
writeFileSync(OUT, `// SPOILERS: encoded game words. See tools/bank.mjs.\nwindow.BANK = '${Buffer.from(JSON.stringify(bank)).toString('base64')}';\n`);
