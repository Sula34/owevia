const toggle = document.querySelector('.nav-toggle');
const mobileNav = document.querySelector('#mobile-nav');

toggle?.addEventListener('click', () => {
  if (!mobileNav) return;
  const open = mobileNav.hasAttribute('hidden');
  if (open) {
    mobileNav.removeAttribute('hidden');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', 'Close menu');
  } else {
    mobileNav.setAttribute('hidden', '');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open menu');
  }
});

document.addEventListener('click', (event) => {
  if (!mobileNav || mobileNav.hasAttribute('hidden') || !toggle) return;
  const target = event.target;
  if (!(target instanceof Node)) return;
  if (!mobileNav.contains(target) && !toggle.contains(target)) {
    mobileNav.setAttribute('hidden', '');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Open menu');
  }
});
