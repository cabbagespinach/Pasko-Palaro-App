const GAMES = {
  relay: { name: 'Christmas Song Relay', color: '#ff8a80', how: 'May lalabas na salita. Kumanta ng kantang may ganoong salita!' },
  category: { name: 'Pasko Category Game', color: '#ffc53d', how: 'May lalabas na kategorya. Magbigay ng mga sagot na pasok dito, bawal umulit!' },
  jumbled: { name: 'Jumbled Letters', color: '#6fd3b0', how: 'Ayusin ang anim na letra para mabuo ang salita.' },
  password: { name: 'Password', color: '#8cc4ff', how: 'Hulaan ang salita gamit ang mga clue. Isa-isa lang ang labas!' },
  songs: { name: 'Guess the Song', color: '#d9b3ff', how: 'Basahin ang lyrics sa itaas. Para sa host ang pamagat sa ibaba, kaya huwag ipakita ang screen!' },
  henyo: { name: 'Pinoy Henyo', color: '#ffab66', how: 'Ipakita ang salita sa lahat maliban sa manghuhula. Oo, hindi, o puwede lang ang sagot!' }
};
const $ = id => document.getElementById(id);
const screens = ['home', 'intro', 'play'];
let game, queue, item, clues, revealed, wakeLock, lastNext = 0;

const show = id => { screens.forEach(s => { $(s).hidden = s !== id; }); scrollTo(0, 0); };
const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; e.textContent = text ?? ''; return e; };

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function jumble(word) {
  let out;
  do out = shuffle(word).join(''); while (out === word);
  return out;
}
function bank() {
  if ($('test').checked) return window.SAMPLES;
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(window.BANK), c => c.charCodeAt(0))));
}
// Largest font size that fits the given share of the stage.
function fit(node, share, max = 120) {
  const stage = $('stage');
  let size = max;
  node.style.fontSize = size + 'px';
  while (size > 18 && (node.scrollWidth > stage.clientWidth || node.offsetHeight > stage.clientHeight * share)) {
    size -= 2;
    node.style.fontSize = size + 'px';
  }
}

function render() {
  const stage = $('stage'), reveal = $('reveal');
  stage.replaceChildren();
  stage.className = item ? game : '';
  reveal.hidden = true;
  $('next').textContent = item ? 'Next →' : 'Bumalik sa mga laro';
  $('pause').hidden = !item;
  if (!item) {
    stage.append(el('p', 'answer', 'Ubos na!'), el('p', '', 'Lumabas na ang lahat ng items sa larong ito.'));
  } else if (game === 'jumbled') {
    const tiles = el('div', 'tiles');
    [...item.shown].forEach(c => tiles.append(el('span', '', c)));
    stage.append(tiles);
    if (revealed) stage.append(el('p', 'answer', item.word));
    reveal.hidden = revealed;
    reveal.textContent = 'Ipakita ang sagot';
  } else if (game === 'password') {
    const list = el('ol', 'clues');
    item.clues.slice(0, clues).forEach(c => list.append(el('li', '', c)));
    stage.append(el('p', '', `Clue ${clues} of ${item.clues.length}`), list);
    if (revealed) stage.append(el('p', 'answer', 'Sagot: ' + item.word));
    reveal.hidden = revealed;
    reveal.textContent = clues < item.clues.length ? 'Isa pang clue' : 'Ipakita ang sagot';
  } else if (game === 'songs') {
    const lyrics = el('p', 'big', item.lyrics), title = el('p', 'big title', item.title);
    stage.append(lyrics, title);
    fit(lyrics, .55, 52);
    fit(title, .35, 34);
  } else {
    const word = el('p', 'big', item);
    stage.append(word);
    fit(word, .95, game === 'category' ? 60 : 120);
  }
}

function next() {
  if (!$('paused').hidden || $('confirm').open) return;
  if (Date.now() - lastNext < 350) return; // ignore accidental double taps
  lastNext = Date.now();
  if (!item) return end();
  draw();
}
function draw() {
  item = queue.pop();
  if (item && game === 'jumbled') item = { word: item, shown: jumble(item) };
  clues = 1;
  revealed = false;
  render();
}
async function keepAwake() {
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { /* optional */ }
}
function start() {
  queue = shuffle(bank()[game]);
  $('paused').hidden = true;
  show('play');
  lastNext = Date.now();
  draw();
  keepAwake();
  history.pushState({ playing: true }, '');
}
function end() {
  queue = item = undefined;
  if ($('confirm').open) $('confirm').close();
  $('stage').replaceChildren();
  wakeLock?.release();
  wakeLock = undefined;
  show('home');
  if (history.state?.playing) history.back();
}

for (const [id, g] of Object.entries(GAMES)) {
  const b = el('button', '', g.name);
  b.style.setProperty('--c', g.color);
  b.onclick = () => {
    game = id;
    document.body.style.setProperty('--c', g.color);
    $('introName').textContent = $('playName').textContent = g.name;
    $('introHow').textContent = g.how;
    document.querySelectorAll('.badge').forEach(x => { x.hidden = !$('test').checked; });
    show('intro');
  };
  $('games').append(b);
}
$('back').onclick = () => show('home');
$('start').onclick = start;
$('next').onclick = next;
$('reveal').onclick = () => {
  if (game === 'password' && clues < item.clues.length) clues++; else revealed = true;
  render();
};
$('pause').onclick = () => { $('paused').hidden = false; $('resume').focus(); };
$('resume').onclick = () => { $('paused').hidden = true; render(); };
$('quit').onclick = () => { if (item) $('confirm').showModal(); else end(); };
$('stay').onclick = () => $('confirm').close();
$('leave').onclick = end;

// The phone's back button asks before quitting too.
addEventListener('popstate', () => {
  if ($('play').hidden) return;
  if (!item) return end();
  history.pushState({ playing: true }, '');
  if (!$('confirm').open) $('confirm').showModal();
});
addEventListener('beforeunload', e => { if (item) e.preventDefault(); });
addEventListener('resize', () => { if (!$('play').hidden && $('paused').hidden) render(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && item) keepAwake(); });

let touch;
$('play').addEventListener('touchstart', e => { touch = e.touches.length === 1 ? e.touches[0] : null; }, { passive: true });
$('play').addEventListener('touchend', e => {
  if (!touch || !item) return;
  const dx = e.changedTouches[0].clientX - touch.clientX, dy = e.changedTouches[0].clientY - touch.clientY;
  if (dx < -60 && Math.abs(dx) > Math.abs(dy) * 1.5) next();
});
