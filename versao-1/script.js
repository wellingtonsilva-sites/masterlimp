'use strict';

window.__siteReady = true;

const root = document.documentElement;
const header = document.querySelector('.site-header');
const menu = document.querySelector('.menu');
const menuButton = document.querySelector('.menu-toggle');
const mobileLayout = window.matchMedia('(max-width: 70rem)');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/* ----------------------------------------------------------------------------
   Menu mobile
---------------------------------------------------------------------------- */

function setMenu(open) {
  menu.classList.toggle('is-open', open);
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

/* ----------------------------------------------------------------------------
   Cabeçalho: sombra depois que a página rola
---------------------------------------------------------------------------- */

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

/* ----------------------------------------------------------------------------
   Link ativo no menu conforme a seção visível
---------------------------------------------------------------------------- */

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

/* ----------------------------------------------------------------------------
   Revelação ao rolar — dispara uma vez por elemento.
   Atrasos decrescentes (0, 70, 130, 180…) para o grupo ler como uma onda,
   não como um metrônomo. O total fica abaixo de ~350ms.
---------------------------------------------------------------------------- */

const STAGGER = [0, 70, 130, 180, 220, 255, 285, 310, 330, 345];

document.querySelectorAll('[data-reveal-group]').forEach((group) => {
  [...group.children].forEach((child, index) => {
    child.style.setProperty('--delay', `${STAGGER[Math.min(index, STAGGER.length - 1)]}ms`);
  });
});

function finishReveal(element) {
  // Depois da entrada, devolve ao elemento as próprias transições (hover etc.).
  window.setTimeout(() => element.classList.add('is-done'), 1200);
}

const revealTargets = document.querySelectorAll('[data-reveal], [data-reveal-group]');
if ('IntersectionObserver' in window) {
  const revealer = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      finishReveal(entry.target);
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  revealTargets.forEach((element) => revealer.observe(element));
} else {
  revealTargets.forEach((element) => element.classList.add('is-visible', 'is-done'));
}

/* ----------------------------------------------------------------------------
   CTA fixo no celular: aparece depois do hero, some perto do formulário
---------------------------------------------------------------------------- */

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

/* ----------------------------------------------------------------------------
   Filtros do catálogo (quando existem)
---------------------------------------------------------------------------- */

const filters = document.querySelector('[data-filters]');
if (filters) {
  const grid = document.querySelector('.product-grid');
  const cards = [...document.querySelectorAll('[data-category]')];
  const buttons = [...filters.querySelectorAll('[data-filter]')];
  const status = document.querySelector('[data-filter-status]');
  const singular = filters.dataset.singular || 'item';
  const plural = filters.dataset.plural || 'itens';
  filters.hidden = false;

  buttons.forEach((button) => {
    button.addEventListener('click', () => {
      const category = button.dataset.filter;
      grid.toggleAttribute('data-filtered', true);
      buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      cards.forEach((card) => {
        card.hidden = Boolean(category) && card.dataset.category !== category;
      });
      const visibleCount = cards.filter((card) => !card.hidden).length;
      status.textContent = visibleCount === 1 ? `1 ${singular}` : `${visibleCount} ${plural}`;
    });
  });
}

/* ----------------------------------------------------------------------------
   Formulário: monta um texto pronto para copiar
---------------------------------------------------------------------------- */

// Páginas sem formulário de solicitação (ex.: loja com carrinho) pulam este bloco.
const form = document.querySelector('#solicitacao');
if (form) {
  const choice = form.elements.opcao;
  const request = document.querySelector('[data-request]');
  const requestText = document.querySelector('#texto-solicitacao');
  const copyButton = document.querySelector('[data-copy]');
  const copyLabel = copyButton.querySelector('[data-copy-label]');
  const copyStatus = document.querySelector('[data-copy-status]');
  const dateFormat = new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' });
  let copyTimer;
  form.hidden = false;

  document.querySelectorAll('[data-product]').forEach((link) => {
    link.addEventListener('click', () => {
      choice.value = link.dataset.product;
      request.hidden = true;
      // Foca depois da rolagem suave para não cortar a animação.
      window.setTimeout(() => choice.focus({ preventScroll: true }), reduceMotion.matches ? 0 : 450);
    });
  });

  form.addEventListener('input', () => {
    request.hidden = true;
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const lines = [form.dataset.requestTitle];

    form.querySelectorAll('input, select, textarea').forEach((field) => {
      const value = field.value.trim();
      if (value) {
        const formattedValue = field.type === 'date' ? dateFormat.format(new Date(`${value}T00:00:00Z`)) : value;
        lines.push(`${field.labels[0].textContent.trim()}: ${formattedValue}`);
      }
    });

    requestText.value = lines.join('\n');
    copyStatus.textContent = '';
    copyButton.classList.remove('is-copied');
    copyLabel.textContent = 'Copiar texto';
    request.hidden = false;
    requestText.focus();
  });

  copyButton.addEventListener('click', async () => {
    window.clearTimeout(copyTimer);
    try {
      await navigator.clipboard.writeText(requestText.value);
      copyButton.classList.add('is-copied');
      copyLabel.textContent = 'Copiado';
      copyStatus.textContent = 'Texto copiado. Agora é só colar na mensagem.';
      copyTimer = window.setTimeout(() => {
        copyButton.classList.remove('is-copied');
        copyLabel.textContent = 'Copiar texto';
      }, 2200);
    } catch {
      requestText.focus();
      requestText.select();
      copyStatus.textContent = 'Texto selecionado. Use o comando de copiar do seu dispositivo.';
    }
  });
}

/* ----------------------------------------------------------------------------
   Ano no rodapé
---------------------------------------------------------------------------- */

document.querySelectorAll('[data-year]').forEach((element) => {
  element.textContent = String(new Date().getFullYear());
});

root.classList.add('is-ready');

/* ----------------------------------------------------------------------------
   Como chegar: mapa e rotas saem do endereço escrito na página.
   Para trocar o endereço, edite só o texto de [data-map-address].
---------------------------------------------------------------------------- */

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

/* ============================================================================
   Lava Bem — comparador antes/depois.
   O arraste usa pointer events no quadro todo (o dedo acompanha 1:1, a página
   continua rolando na vertical por causa do touch-action: pan-y). O teclado
   usa o input range escondido. Quando o quadro aparece pela primeira vez, a
   barra faz um "aceno" curto para mostrar que dá para arrastar.
============================================================================ */
{
  const compare = document.querySelector('[data-compare]');
  if (compare) {
    const range = compare.querySelector('.lb-compare-range');
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let dragging = false;
    let hinted = false;
    let hintFrame = 0;

    const setPos = (value) => {
      const pos = Math.min(100, Math.max(0, value));
      compare.style.setProperty('--pos', `${pos}%`);
      range.value = String(Math.round(pos));
      range.setAttribute('aria-valuetext', `${Math.round(100 - pos)}% mostrando o depois`);
    };
    const fromPointer = (event) => {
      const box = compare.getBoundingClientRect();
      setPos(((event.clientX - box.left) / box.width) * 100);
    };
    const stopHint = () => { if (hintFrame) cancelAnimationFrame(hintFrame); hintFrame = 0; };

    compare.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      stopHint();
      dragging = true;
      compare.setPointerCapture(event.pointerId);
      compare.classList.add('is-dragging');
      fromPointer(event);
    });
    compare.addEventListener('pointermove', (event) => { if (dragging) fromPointer(event); });
    const end = () => { dragging = false; compare.classList.remove('is-dragging'); };
    compare.addEventListener('pointerup', end);
    compare.addEventListener('pointercancel', end);
    compare.addEventListener('click', () => range.focus({ preventScroll: true }));

    range.addEventListener('input', () => { stopHint(); setPos(Number(range.value)); });

    /* Abas: trocam o par (sofá, colchão, banco de carro) mantendo a posição da barra. */
    const tabs = [...document.querySelectorAll('[data-pair]')];
    const panels = [...compare.querySelectorAll('[data-pair-panel]')];
    const label = compare.querySelector('[data-compare-label]');
    const status = document.querySelector('[data-compare-status]');
    tabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const index = Number(tab.dataset.pair);
        tabs.forEach((item) => item.setAttribute('aria-pressed', String(item === tab)));
        panels.forEach((panel, i) => {
          panel.classList.toggle('is-active', i === index);
          panel.toggleAttribute('aria-hidden', i !== index);
        });
        const name = tab.textContent.trim().toLowerCase();
        label.textContent = `Comparar antes e depois do ${name}: posição da divisão`;
        status.textContent = `Mostrando antes e depois do ${name}.`;
      });
    });

    /* Aceno: 50 → 32 → 68 → 50, ease-in-out, uma vez só. */
    const hint = () => {
      if (hinted || still.matches) return;
      hinted = true;
      const keys = [50, 32, 68, 50];
      const duration = 1600;
      const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      let start;
      const tick = (now) => {
        start ??= now;
        const t = Math.min(1, (now - start) / duration);
        const segment = Math.min(keys.length - 2, Math.floor(t * (keys.length - 1)));
        const local = t * (keys.length - 1) - segment;
        setPos(keys[segment] + (keys[segment + 1] - keys[segment]) * ease(local));
        hintFrame = t < 1 ? requestAnimationFrame(tick) : 0;
      };
      hintFrame = requestAnimationFrame(tick);
    };
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) { window.setTimeout(hint, 450); io.disconnect(); }
      }, { threshold: .5 });
      io.observe(compare);
    }
    setPos(50);
  }
}
