'use strict';

/* Master Limp — script compartilhado pelas versões 1 e 2.
   Ganchos: .site-header, .menu, .menu-toggle [data-menu-label], .hero,
   #contato, .mobile-cta, [data-reveal], [data-reveal-group], [data-year],
   [data-map-address], [data-route], [data-map-frame], details.faq-item. */

const root = document.documentElement;
const header = document.querySelector('.site-header');
const menu = document.querySelector('.menu');
const menuButton = document.querySelector('.menu-toggle');
const mobileLayout = window.matchMedia('(max-width: 64rem)');

/* Menu mobile ------------------------------------------------------------- */

function setMenu(open) {
  menu.classList.toggle('is-open', open);
  header.classList.toggle('menu-open', open);
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.querySelector('[data-menu-label]').textContent = open ? 'Fechar' : 'Menu';
}

menuButton.hidden = false;
menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
menu.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setMenu(false)));
mobileLayout.addEventListener('change', () => setMenu(false));

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.classList.contains('is-open')) {
    setMenu(false);
    menuButton.focus();
  }
});

document.addEventListener('pointerdown', (event) => {
  if (menu.classList.contains('is-open') && !header.contains(event.target)) setMenu(false);
});

/* Cabeçalho: sombra depois que a página rola ------------------------------ */

let ticking = false;
function updateHeader() {
  header.classList.toggle('is-scrolled', window.scrollY > 8);
  ticking = false;
}
window.addEventListener('scroll', () => {
  if (!ticking) {
    ticking = true;
    requestAnimationFrame(updateHeader);
  }
}, { passive: true });
updateHeader();

/* Link ativo no menu conforme a seção visível ----------------------------- */

const navLinks = [...menu.querySelectorAll('a[href^="#"]')];
const sections = navLinks
  .map((link) => document.querySelector(link.getAttribute('href')))
  .filter((section) => section && section.tagName === 'SECTION');

if ('IntersectionObserver' in window && sections.length) {
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navLinks.forEach((link) => {
        if (link.getAttribute('href') === `#${entry.target.id}`) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sections.forEach((section) => spy.observe(section));
}

/* Revelação ao rolar: uma vez por elemento, atrasos decrescentes no grupo -- */

const STAGGER = [0, 70, 130, 180, 220, 255, 285, 310, 330, 345];

document.querySelectorAll('[data-reveal-group]').forEach((group) => {
  [...group.children].forEach((child, index) => {
    child.style.setProperty('--delay', `${STAGGER[Math.min(index, STAGGER.length - 1)]}ms`);
  });
});

const revealTargets = document.querySelectorAll('[data-reveal], [data-reveal-group]');
if ('IntersectionObserver' in window) {
  const revealer = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      // Depois da entrada, devolve ao elemento as próprias transições (hover etc.).
      window.setTimeout(() => entry.target.classList.add('is-done'), 1200);
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  revealTargets.forEach((element) => revealer.observe(element));
} else {
  revealTargets.forEach((element) => element.classList.add('is-visible', 'is-done'));
}

/* CTA fixo no celular: aparece depois do hero, some no contato ------------ */

const mobileCta = document.querySelector('.mobile-cta');
const hero = document.querySelector('.hero');
const contact = document.querySelector('#contato');

if (mobileCta && hero && contact && 'IntersectionObserver' in window) {
  let heroVisible = true;
  let contactVisible = false;
  const updateCta = () => {
    const show = !heroVisible && !contactVisible;
    mobileCta.classList.toggle('is-visible', show);
    mobileCta.toggleAttribute('inert', !show);
  };
  mobileCta.toggleAttribute('inert', true);
  new IntersectionObserver(([entry]) => { heroVisible = entry.isIntersecting; updateCta(); }).observe(hero);
  new IntersectionObserver(([entry]) => { contactVisible = entry.isIntersecting; updateCta(); }).observe(contact);
}

/* Dúvidas: abrir uma fecha as outras -------------------------------------- */

const faqItems = [...document.querySelectorAll('details.faq-item')];
faqItems.forEach((item) => {
  item.addEventListener('toggle', () => {
    if (item.open) faqItems.forEach((other) => { if (other !== item) other.open = false; });
  });
});

/* Ano no rodapé ----------------------------------------------------------- */

document.querySelectorAll('[data-year]').forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

/* Como chegar: mapa e rotas saem do endereço escrito na página.
   Para trocar o endereço, edite só o texto de [data-map-address]. ---------- */

const mapAddress = document.querySelector('[data-map-address]');
if (mapAddress) {
  const query = encodeURIComponent(mapAddress.textContent.replace(/\s+/g, ' ').trim());
  const routes = {
    google: `https://www.google.com/maps/dir/?api=1&destination=${query}`,
    waze: `https://waze.com/ul?q=${query}&navigate=yes`,
  };
  document.querySelectorAll('[data-route]').forEach((link) => {
    const href = routes[link.dataset.route];
    if (href && link.href !== href) link.href = href;
  });
  const frame = document.querySelector('[data-map-frame]');
  const embed = `https://www.google.com/maps?q=${query}&hl=pt-BR&z=16&output=embed`;
  if (frame && frame.getAttribute('src') !== embed) frame.setAttribute('src', embed);
}

root.classList.add('is-ready');
