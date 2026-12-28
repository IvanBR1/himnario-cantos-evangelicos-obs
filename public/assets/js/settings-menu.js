(() => {
  const root = document.documentElement;
  const page = document.querySelector('.main-container');
  const drawer = document.getElementById('settings-drawer');
  const opener = document.getElementById('settings-button');
  const closer = document.getElementById('settings-close');

  function setOpen(open) {
    drawer.hidden = !open;
    page.inert = open;
    root.classList.toggle('settings-open', open);
    opener.setAttribute('aria-expanded', String(open));
    if (open) closer.focus({ preventScroll: true });
    else opener.focus({ preventScroll: true });
  }

  opener.addEventListener('click', () => setOpen(true));
  closer.addEventListener('click', () => setOpen(false));
  drawer.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    event.stopPropagation();
    const anchor = document.getElementById('anchor-popover');
    if (anchor instanceof HTMLDetailsElement ? anchor.open : !anchor.hidden) {
      if (anchor instanceof HTMLDetailsElement) anchor.open = false;
      else anchor.hidden = true;
      const button = document.getElementById('anchor-button');
      if (button.hasAttribute('aria-expanded')) button.setAttribute('aria-expanded', 'false');
      button.focus({ preventScroll: true });
      return;
    }
    setOpen(false);
  });
})();
