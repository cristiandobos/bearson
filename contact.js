(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ContactMessage = factory();
})(typeof window === 'undefined' ? this : window, function () {
  'use strict';
  function buildLink(channel, recipient, values, audience) {
    const name = String(values.name || '').trim().replace(/\s+/g, ' ');
    const phone = String(values.phone || '').trim();
    const goal = String(values.goal || '').trim();
    if (name.length < 2 || !/^[+0-9() .\-]{7,24}$/.test(phone)) {
      throw new Error('Completează numele și un număr de telefon.');
    }
    const lines = ['Salut, Alex!', '', `Sunt ${name}.`, `Telefon: ${phone}`];
    if (audience && audience !== 'Homepage') lines.push(`Mă interesează: ${audience}.`);
    if (goal) lines.push('', `Ce mi-aș dori: ${goal}`);
    lines.push('', 'Aș vrea să vorbim despre antrenamente.');
    const message = lines.join('\n');
    if (channel === 'whatsapp') {
      const number = String(recipient).replace(/\D/g, '');
      if (!/^\d{8,15}$/.test(number)) throw new Error('Numărul de contact nu este configurat.');
      return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(recipient))) throw new Error('Adresa de contact nu este configurată.');
    return `mailto:${recipient}?subject=${encodeURIComponent('Antrenamente cu Alex Ursu')}&body=${encodeURIComponent(message)}`;
  }
  return Object.freeze({ buildLink });
});
