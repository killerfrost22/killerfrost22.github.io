// Super Chess moved to TwoTurtles Studio, whose site has its own browser storage. Once, this page offers to copy the offline
// progress kept here; its recovery page reviews it before saving anything. Online games and seat keys stay behind, nothing
// travels in a URL, and the original is never changed.
const OLD = 'https://killerfrost22.github.io';
const home = new URL(document.querySelector('link[rel="canonical"]').href);
const studio = new URL(location.pathname.endsWith('/index.html') ? 'index.html' : '', home);
studio.search = location.search;
studio.hash = location.hash;
const requested = studio.searchParams.get('recover') === '1';
if (requested) studio.searchParams.delete('recover');
const recovery = new URL('recover.html', home);
// Either tab can continue the invitation after the copy. Never put saved data into the address.
recovery.search = studio.search;
recovery.hash = studio.hash;
const handled = 'powerchess.moved';
// The keys and values the game kept (its ui.html). A tab reads its own copy of the game and puzzles first.
const GAME = 'powerchess.v1';
const PUZZLES = 'powerchess.puzzles';
const PREFS = { 'powerchess.theme': ['light', 'dark'], 'powerchess.mute': ['1', 'music'], 'powerchess.flat': ['1'], 'powerchess.story': ['1', 'next'] };
const OFFLINE = ['bot', 'local', 'puzzle'];

const isObj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
function parse(raw) {
  try { return JSON.parse(raw); } catch { return null; }
}
// The same rules as the recovery page's: the offline game (a tutorial keeps only an offline game to go back to), puzzle
// progress and the preferences. An online game leaves only its settings.
function keptGame(k) {
  if (!isObj(k) || !OFFLINE.includes(k.mode)) return null;
  const game = { ...k, online: null };
  delete game.story;
  return game;
}
function offlineGame(raw) {
  const d = parse(raw);
  if (!isObj(d)) return null;
  if (d.mode !== 'story' && !OFFLINE.includes(d.mode)) return isObj(d.settings) ? JSON.stringify({ v: 2, settings: d.settings }) : null;
  const game = { ...d, online: null };
  if ('story' in d) game.story = isObj(d.story) ? { ...d.story, kept: keptGame(d.story.kept) } : null;
  return JSON.stringify(game);
}
function offline(get) {
  const entries = {};
  const game = offlineGame(get(GAME));
  if (game) entries[GAME] = game;
  if (isObj(parse(get(PUZZLES)))) entries[PUZZLES] = get(PUZZLES);
  for (const key in PREFS) if (PREFS[key].includes(get(key))) entries[key] = get(key);
  return entries;
}

function redirect() {
  location.replace(studio.href);
}

function start() {
  if (window.top !== window || location.origin !== OLD) return redirect();
  let entries;
  try {
    if (!requested && localStorage.getItem(handled)) return redirect();
    entries = offline((key) => ((key === GAME || key === PUZZLES) && sessionStorage.getItem(key)) || localStorage.getItem(key));
  } catch {
    if (!requested) return redirect();
    return show('Storage is blocked', 'Allow this site to read its browser storage, then reload to try again.');
  }
  if (!requested && !(GAME in entries || PUZZLES in entries)) return redirect();
  if (!Object.keys(entries).length) return show('No old progress found', 'Try the browser and profile where you played before the move.');
  show('Bring your progress along?', 'Super Chess has moved to TwoTurtles Studio, whose site keeps its own storage. Review this in a new tab there before anything is saved. Your original stays here.', entries);
}

function remember() {
  try {
    localStorage.setItem(handled, '1');
  } catch {
    // A full or read-only store may ask again. Never delete the original to make space.
  }
}

function show(heading, text, entries) {
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = './recover.css';
  document.head.append(style);
  const main = document.createElement('main');
  const name = document.createElement('strong');
  name.textContent = 'Super Chess';
  const title = document.createElement('h1');
  title.tabIndex = -1;
  title.textContent = heading;
  const info = document.createElement('p');
  info.setAttribute('role', 'status');
  info.textContent = text;
  const play = document.createElement('button');
  play.textContent = entries ? 'Continue without copying' : 'Back to the game';
  play.onclick = () => {
    if (entries) remember();
    redirect();
  };
  main.append(name, title, info, play);
  document.body.replaceChildren(main);
  if (!entries) return;

  const list = document.createElement('ul');
  const game = parse(entries[GAME]);
  for (const line of [
    game && (game.mode ? 'Your offline game, settings and tutorial progress' : 'Your settings and tutorial progress'),
    PUZZLES in entries && 'Your puzzle progress',
    Object.keys(PREFS).some((key) => key in entries) && 'Your theme, sound and board choices',
    'Online games and their seat keys stay behind',
  ]) {
    if (!line) continue;
    const item = document.createElement('li');
    item.textContent = line;
    list.append(item);
  }
  info.after(list);
  const review = document.createElement('button');
  review.textContent = 'Review and copy';
  play.before(review);
  const payload = { type: 'superchess:progress', entries };
  // Without pop-ups: the same message as a file, to open on the recovery page.
  const files = document.createElement('p');
  const download = document.createElement('a');
  download.textContent = 'Download a save file';
  download.download = 'super-chess-progress.json';
  download.href = '#';
  download.addEventListener('click', () => {
    download.href = URL.createObjectURL(new Blob([JSON.stringify(payload)], { type: 'application/json' }));
  }, { once: true });
  const open = document.createElement('a');
  open.textContent = 'recovery page';
  open.href = recovery.href;
  files.append('No pop-ups? ', download, ' and open it on the ', open, '.');
  main.append(files);

  let tab;
  review.onclick = () => {
    if (tab && !tab.closed) return tab.focus();
    tab = window.open(recovery.href, '_blank');
    if (!tab) info.textContent = 'Your browser blocked the new tab. Allow pop-ups for this site, or download a save file below and open it on the recovery page.';
  };
  window.addEventListener('message', function listen(event) {
    if (!tab || event.source !== tab || event.origin !== recovery.origin) return;
    if (event.data === 'superchess:ready') {
      tab.postMessage(payload, recovery.origin);
      review.textContent = 'Go to the review tab';
    } else if (event.data === 'superchess:copied') {
      window.removeEventListener('message', listen);
      remember();
      title.textContent = 'Progress copied';
      info.textContent = 'Super Chess at TwoTurtles Studio has your progress now. Your original stays here.';
      play.textContent = 'Continue to Super Chess';
      play.onclick = redirect;
      list.remove();
      review.remove();
      files.remove();
      title.focus();
    }
  });
}

start();
