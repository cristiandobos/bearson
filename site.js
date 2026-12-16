'use strict';
const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('#main-menu');
function closeMenu(restoreFocus = false) {
  menu.classList.remove('is-open');
  menuButton.setAttribute('aria-expanded', 'false');
  if (restoreFocus) menuButton.focus();
}
menuButton.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  menu.classList.toggle('is-open', open);
  if (open) menu.querySelector('a').focus();
});
menu.querySelectorAll('a').forEach(link => link.addEventListener('click', () => closeMenu()));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('is-open')) closeMenu(true);
});
document.addEventListener('click', event => {
  if (!event.target.closest('.header-inner')) closeMenu();
});
document.querySelectorAll('.lead-form').forEach(form => {
  form.addEventListener('submit', event => {
    event.preventDefault();
    const status = form.querySelector('.form-status');
    try {
      const values = Object.fromEntries(new FormData(form));
      const destination = ContactMessage.buildLink(form.dataset.channel, form.dataset.recipient, values, form.dataset.audience);
      status.textContent = form.dataset.channel === 'whatsapp'
        ? 'Se deschide WhatsApp cu mesajul pregătit. Îl poți verifica și trimite.'
        : 'Se deschide aplicația de email cu mesajul pregătit. Îl poți verifica și trimite.';
      window.location.assign(destination);
    } catch (error) {
      status.textContent = error.message;
    }
  });
});
document.querySelectorAll('a[href="#formular"]').forEach(link => {
  link.addEventListener('click', () => {
    const form = document.querySelector('#formular');
    if (form) form.querySelector('input').focus({ preventScroll: true });
  });
});
