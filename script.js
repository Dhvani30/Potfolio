(() => {
  const root = document.documentElement;
  const menuButton = document.getElementById('menu-button');
  const menu = document.getElementById('mobile-menu');
  const menuLinks = [...menu.querySelectorAll('a')];
  const navLinks = [...document.querySelectorAll('.nav-links a')];

  function setMenuOpen(open) {
    menuButton.setAttribute('aria-expanded', String(open));
    menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    menu.classList.toggle('open', open);
    menu.setAttribute('aria-hidden', String(!open));
    document.body.classList.toggle('menu-open', open);
    if (open) menuLinks[0].focus();
  }

  menuButton.addEventListener('click', () => {
    setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
  });
  menuLinks.forEach((link) => link.addEventListener('click', () => setMenuOpen(false)));
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
      setMenuOpen(false);
      menuButton.focus();
    }
  });
  window.matchMedia('(min-width: 621px)').addEventListener('change', (event) => {
    if (event.matches && menuButton.getAttribute('aria-expanded') === 'true') setMenuOpen(false);
  });

  const sectionObserver = new IntersectionObserver((entries) => {
    const current = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (!current) return;
    const id = current.target.id;
    navLinks.forEach((link) => {
      if (link.hash === `#${id}`) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    root.dataset.scene = current.target.dataset.scene || id;
  }, { rootMargin: '-38% 0px -42% 0px', threshold: [0, .15, .35, .6] });
  document.querySelectorAll('.scene-section').forEach((section) => sectionObserver.observe(section));

  const copyButton = document.getElementById('copy-email');
  const emailLink = document.getElementById('email-address');
  copyButton.addEventListener('click', async () => {
    const original = 'Copy email';
    try {
      await navigator.clipboard.writeText(emailLink.textContent.trim());
      copyButton.textContent = 'Copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(emailLink);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copyButton.textContent = 'Select and copy';
    }
    window.setTimeout(() => { copyButton.textContent = original; }, 1800);
  });

})();
