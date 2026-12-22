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
