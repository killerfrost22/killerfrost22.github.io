// killerfrost22.github.io: small enhancements. Every fact and link is in the HTML without this file.

// The time in College Park, beside the location in the hero.
const clock = document.querySelector('[data-clock]');
if (clock) {
  const format = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' });
  const tick = () => {
    const now = new Date();
    clock.textContent = ` · ${format.format(now)}`;
    setTimeout(tick, 60000 - (now.getTime() % 60000));
  };
  tick();
  clock.hidden = false;
}

// The button that copies the email address.
const copy = document.querySelector('[data-copy]');
const copyStatus = document.querySelector('[data-copy-status]');
if (copy && navigator.clipboard && window.isSecureContext) {
  const label = copy.textContent;
  let reset = 0;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    let copied = true;
    try {
      await navigator.clipboard.writeText(copy.dataset.copy);
    } catch {
      copied = false;
    }
    copy.textContent = copied ? 'Copied' : 'Copy failed';
    copy.dataset.state = copied ? 'done' : 'failed';
    copyStatus.textContent = copied ? 'Email address copied.' : 'The address could not be copied.';
    clearTimeout(reset);
    reset = setTimeout(() => {
      copy.textContent = label;
      delete copy.dataset.state;
      copyStatus.textContent = '';
    }, 2000);
  });
}

// With a mouse or trackpad, pointing at a row floats its screenshot just above the row (below it
// near the top of the window), sliding along with the pointer, so the row itself stays readable.
// Keyboard focus does the same over the row's name. Touch screens keep the screenshots in the rows.
const lists = document.querySelectorAll('[data-peek]');
const fine = matchMedia('(min-width: 60em) and (hover: hover) and (pointer: fine)');
const still = matchMedia('(prefers-reduced-motion: reduce)');

if (lists.length) {
  const peek = document.createElement('div');
  const card = document.createElement('div');
  const image = document.createElement('img');
  peek.className = 'peek';
  peek.setAttribute('aria-hidden', 'true');
  card.className = 'peek__card';
  image.alt = '';
  image.decoding = 'async';
  card.append(image);
  peek.append(card);
  document.body.append(peek);

  const masthead = document.querySelector('.masthead');
  const edge = 16; // keep clear of the window's edges
  const space = 12; // between the card and the row
  let row = null;
  let mode = null; // 'pointer' or 'focus' while the card is showing
  let w = 0;
  let h = 0;
  let x = 0;
  let y = 0;
  let tx = 0;
  let ty = 0;
  let px = 0;
  let py = 0;
  let frame = 0;
  let queued = false;
  let inside = false; // the mouse is over one of the lists

  const fit = (source) => {
    const ratio = source.getAttribute('width') / source.getAttribute('height');
    const widest = Math.min(Math.max(innerWidth * 0.28, 288), 560);
    w = Math.round(Math.min(widest, innerHeight * 0.45 * ratio));
    h = Math.round(w / ratio);
    peek.style.width = `${w}px`;
    peek.style.height = `${h}px`;
  };

  const top = () => (masthead ? masthead.offsetHeight : 0) + edge;

  // Centered on x, above the row if it fits there, else below it, else as close as the window allows.
  const aim = (entry, cx) => {
    const box = entry.getBoundingClientRect();
    const above = box.top - space - h >= top();
    const below = !above && box.bottom + space + h <= innerHeight - edge;
    const wanted = below ? box.bottom + space : box.top - space - h;
    tx = Math.min(Math.max(cx - w / 2, edge), innerWidth - w - edge);
    ty = Math.min(Math.max(wanted, top()), innerHeight - h - edge);
    card.style.setProperty('--origin', below ? 'center top' : 'center bottom');
  };

  const nameCenter = (entry) => {
    const name = entry.querySelector('.entry__name a') || entry.querySelector('.entry__name');
    const box = name.getBoundingClientRect();
    return box.left + box.width / 2;
  };

  const draw = () => {
    const dx = tx - x;
    const dy = ty - y;
    const settled = still.matches || (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5);
    x = settled ? tx : x + dx * 0.2;
    y = settled ? ty : y + dy * 0.2;
    const tilt = settled ? 0 : Math.max(-5, Math.min(5, dx * 0.03));
    peek.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${tilt.toFixed(2)}deg)`;
    frame = settled ? 0 : requestAnimationFrame(draw);
  };

  const hide = () => {
    row = null;
    if (!mode) return;
    mode = null;
    peek.classList.remove('is-on');
  };

  // The row's own screenshot has usually loaded by the time it is pointed at, so the swap is instant.
  const show = (entry, how) => {
    const source = entry && entry.querySelector('.entry__shot img');
    if (!source) {
      hide();
      return;
    }
    if (entry !== row) {
      row = entry;
      image.sizes = source.sizes;
      image.srcset = source.srcset;
      image.src = source.src;
      fit(source);
      if (mode && !still.matches) {
        image.animate([{ opacity: 0.4, transform: 'scale(1.04)' }, { opacity: 1, transform: 'none' }], {
          duration: 350,
          easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
        });
      }
    }
    aim(entry, how === 'pointer' ? px : nameCenter(entry));
    if (!mode) {
      x = tx;
      y = ty;
      peek.classList.add('is-on');
    }
    mode = how;
    if (!frame) frame = requestAnimationFrame(draw);
  };

  for (const list of lists) {
    list.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse' || !fine.matches) return;
      inside = true;
      px = event.clientX;
      py = event.clientY;
      show(event.target.closest('.entry'), 'pointer');
    });
    list.addEventListener('pointerleave', () => {
      inside = false;
      if (mode === 'pointer') hide();
    });
    list.addEventListener('focusin', (event) => {
      if (!fine.matches || !event.target.matches(':focus-visible')) return;
      // Wait for the browser to scroll the focused link into view before measuring the row.
      requestAnimationFrame(() => show(event.target.closest('.entry'), 'focus'));
    });
    list.addEventListener('focusout', (event) => {
      if (mode === 'focus' && !list.contains(event.relatedTarget)) hide();
    });
  }

  // Scrolling moves the rows: keep the card with its row, and under a still pointer, find the row there now.
  addEventListener(
    'scroll',
    () => {
      if ((!inside && mode !== 'focus') || queued) return;
      queued = true;
      requestAnimationFrame(() => {
        queued = false;
        if (mode === 'focus') {
          show(row, 'focus');
          return;
        }
        if (!inside) return;
        const under = document.elementFromPoint(px, py);
        inside = Boolean(under && under.closest('[data-peek]'));
        show(inside ? under.closest('.entry') : null, 'pointer');
      });
    },
    { passive: true },
  );

  addEventListener('resize', hide);
  fine.addEventListener('change', hide);
}
