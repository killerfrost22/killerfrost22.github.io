// The two sites have separate browser storage. Only send the court record, never media or voice training.
const studio = new URL(document.querySelector('link[rel="canonical"]').href);
studio.search = location.search;
studio.hash = location.hash;
const requested = studio.searchParams.get('recover') === '1';
if (requested) studio.searchParams.delete('recover');
const handled = 'hajimi.court.moved';

function redirect() {
  location.replace(studio.href);
}

function start() {
  if (window.top !== window || location.origin !== 'https://killerfrost22.github.io') return redirect();
  let raw;
  try {
    if (!requested && localStorage.getItem(handled)) return redirect();
    raw = localStorage.getItem('hajimi.court');
  } catch {
    if (!requested) return redirect();
    return show('Storage is blocked', 'Allow this site to read browser storage, then reload to try again.');
  }
  if (!raw && !requested) return redirect();
  if (!raw) return show('No old save found', 'Try the browser and profile where you played before the move. A home-screen copy may have its own save.');
  show('Bring your progress along?', 'Clover Court has moved to TwoTurtles Studio. Review your progress and settings in a new tab before copying. Your original stays here. Custom music and voice training stay behind.', raw);
}

function remember() {
  try {
    localStorage.setItem(handled, '1');
  } catch {
    // A full or read-only store may ask again. Never delete the original to make space.
  }
}

function show(heading, text, raw) {
  const style = document.createElement('link');
  style.rel = 'stylesheet';
  style.href = './recover.css';
  document.head.append(style);
  const main = document.createElement('main');
  const name = document.createElement('strong');
  name.textContent = 'Hajimi · Clover Court';
  const title = document.createElement('h1');
  title.textContent = heading;
  const info = document.createElement('p');
  info.setAttribute('role', 'status');
  info.textContent = text;
  const play = document.createElement('button');
  play.textContent = raw ? 'Continue without copying' : 'Back to the game';
  play.onclick = () => {
    if (raw) remember();
    redirect();
  };
  main.append(name, title, info, play);
  document.body.replaceChildren(main);
  if (!raw) return;

  const review = document.createElement('button');
  review.textContent = 'Review my save';
  play.before(review);
  const copy = new URL(studio);
  copy.searchParams.set('restore', 'copy');
  let game;
  let sent = false;
  review.onclick = () => {
    if (game && !game.closed) return game.focus();
    sent = false;
    game = window.open(copy.href, '_blank');
    if (!game) info.textContent = 'Allow this site to open a tab, or download your save below and open the file on the studio site.';
  };
  window.addEventListener('message', function send(event) {
    if (!game || event.origin !== studio.origin || event.source !== game) return;
    if (event.data === 'hajimi:ready' && !sent) {
      sent = true;
      game.postMessage({ type: 'hajimi:save', raw }, studio.origin);
      review.textContent = 'Return to the game tab';
    } else if (event.data === 'hajimi:copied' && sent) {
      window.removeEventListener('message', send);
      remember();
      title.textContent = 'Save copied';
      info.textContent = 'Continue playing in the studio tab. You can close this one.';
      review.onclick = () => game.closed ? redirect() : game.focus();
      play.remove();
      files.remove();
    }
  });

  const files = document.createElement('p');
  const download = document.createElement('a');
  download.textContent = 'Download save';
  download.download = 'clover-court.json';
  download.href = '#';
  download.addEventListener('click', () => {
    download.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
  }, { once: true });
  const open = document.createElement('a');
  open.textContent = 'Open a save file';
  const manual = new URL(studio);
  manual.searchParams.set('restore', '1');
  open.href = manual.href;
  files.append(download, ' · ', open);
  main.append(files);
}

start();
