import { initializeLanguageSwitcher, t } from './i18n.js';
import './link-sounds.js';

const menuButton = document.querySelector('.menu-toggle');
const nav = document.querySelector('.main-nav');

initializeLanguageSwitcher();
const navGroups = [...(nav?.querySelectorAll('.nav-explore') || [])];
navGroups.forEach((group) => group.addEventListener('toggle', () => {
  if (group.open) navGroups.forEach((other) => { if (other !== group) other.open = false; });
}));

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  const openDisclosure = document.querySelector('.nav-explore[open]');
  if (openDisclosure) {
    openDisclosure.removeAttribute('open');
    openDisclosure.querySelector('summary')?.focus();
  }
  if (menuButton?.getAttribute('aria-expanded') === 'true') {
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', t('menuOpen'));
    nav?.classList.remove('open');
    menuButton.focus();
  }
});

menuButton?.addEventListener('click', () => {
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!isOpen));
  menuButton.setAttribute('aria-label', isOpen ? t('menuOpen') : t('menuClose'));
  nav?.classList.toggle('open', !isOpen);
});

nav?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    menuButton?.setAttribute('aria-expanded', 'false');
    menuButton?.setAttribute('aria-label', t('menuOpen'));
    nav.classList.remove('open');
    nav.querySelectorAll('.nav-explore[open]').forEach((item) => item.removeAttribute('open'));
  });
});

document.addEventListener('click', (event) => {
  if (event.target.closest('.site-header')) return;
  nav?.querySelectorAll('.nav-explore[open]').forEach((item) => item.removeAttribute('open'));
  if (!nav?.classList.contains('open')) return;
  menuButton?.setAttribute('aria-expanded', 'false');
  menuButton?.setAttribute('aria-label', t('menuOpen'));
  nav.classList.remove('open');
  nav.querySelectorAll('.nav-explore[open]').forEach((item) => item.removeAttribute('open'));
});

window.addEventListener('raheeq:languagechange', () => {
  navGroups.forEach((group) => { group.open = false; });
  menuButton?.setAttribute('aria-expanded', 'false');
  menuButton?.setAttribute('aria-label', t('menuOpen'));
  nav?.classList.remove('open');
});

function initializeTechniqueFilters() {
  const searchInput = document.querySelector('#technique-search');
  const resultCount = document.querySelector('#technique-result-count');
  const emptyState = document.querySelector('#technique-no-results');
  const clearButton = document.querySelector('#technique-clear-filter');
  const familyButtons = [...document.querySelectorAll('[data-technique-family-filter]')];
  const clusters = [...document.querySelectorAll('.technique-cluster[data-technique-family]')];

  if (!searchInput || !resultCount || !emptyState || !clearButton || !clusters.length) return;

  let selectedFamily = 'all';
  const normalize = (value) => value
    .toLocaleLowerCase()
    .normalize('NFKC')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[\u064B-\u065F\u0670ـ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  const applyFilters = () => {
    const query = normalize(searchInput.value);
    let visible = 0;

    clusters.forEach((cluster) => {
      const familyMatches = selectedFamily === 'all' || cluster.dataset.techniqueFamily === selectedFamily;
      const cards = [...cluster.querySelectorAll('.technique-card')];
      let clusterHasVisibleCards = false;

      cards.forEach((card) => {
        const matches = familyMatches && (!query || normalize(card.textContent).includes(query));
        card.hidden = !matches;
        if (matches) {
          visible += 1;
          clusterHasVisibleCards = true;
        }
      });

      cluster.hidden = !clusterHasVisibleCards;
    });

    familyButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.techniqueFamilyFilter === selectedFamily));
    });
    resultCount.textContent = t('techniqueResults', { visible, total: 14 });
    emptyState.hidden = visible > 0;
    clearButton.disabled = selectedFamily === 'all' && !query;
  };

  familyButtons.forEach((button) => {
    button.addEventListener('click', () => {
      selectedFamily = button.dataset.techniqueFamilyFilter || 'all';
      applyFilters();
    });
  });
  searchInput.addEventListener('input', applyFilters);
  clearButton.addEventListener('click', () => {
    selectedFamily = 'all';
    searchInput.value = '';
    applyFilters();
    searchInput.focus();
  });
  window.addEventListener('raheeq:languagechange', applyFilters);
  applyFilters();
}

initializeTechniqueFilters();

function initializeEarlyFaqToggle() {
  const toggleButton = document.querySelector('.early-faq-toggle-all');
  const questions = [...document.querySelectorAll('#early-faq-list details')];
  if (!toggleButton || !questions.length) return;

  const updateToggle = () => {
    const allExpanded = questions.every((question) => question.open);
    toggleButton.setAttribute('aria-expanded', String(allExpanded));
    toggleButton.textContent = t(allExpanded ? 'earlyFaqCollapseAll' : 'earlyFaqExpandAll');
  };

  toggleButton.addEventListener('click', () => {
    const expandAll = !questions.every((question) => question.open);
    questions.forEach((question) => { question.open = expandAll; });
    updateToggle();
  });
  questions.forEach((question) => question.addEventListener('toggle', updateToggle));
  window.addEventListener('raheeq:languagechange', updateToggle);
  updateToggle();
}

initializeEarlyFaqToggle();


function initializeHeroSlideshow() {
  const slides = [...document.querySelectorAll('[data-hero-slide]')];
  const images = [...document.querySelectorAll('[data-hero-image]')];
  const dots = [...document.querySelectorAll('[data-hero-go]')];
  const root = document.querySelector('.hero-slideshow');
  const current = document.querySelector('[data-hero-current]');
  const imageCurrent = document.querySelector('[data-hero-image-current]');
  if (!root || slides.length < 2 || images.length !== slides.length) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let active = 0;
  let timer;
  let paused = false;
  const warmed = new Set([0]);

  // Decode the upcoming slide's image before it is shown so the crossfade never
  // reveals an empty frame on slow connections.
  const warm = (index) => {
    const position = (index + images.length) % images.length;
    if (warmed.has(position)) return;
    warmed.add(position);
    const image = images[position];
    if (!image) return;
    image.loading = 'eager';
    if (typeof image.decode === 'function') image.decode().catch(() => {});
  };

  const show = (index) => {
    active = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => {
      const selected = i === active;
      slide.classList.toggle('is-active', selected);
      slide.setAttribute('aria-hidden', String(!selected));
    });
    images.forEach((image, i) => image.classList.toggle('is-active', i === active));
    dots.forEach((dot, i) => dot.setAttribute('aria-current', String(i === active)));
    const number = String(active + 1).padStart(2, '0');
    if (current) current.textContent = number;
    if (imageCurrent) imageCurrent.textContent = number;
    warm(active + 1);
  };

  const stop = () => { window.clearInterval(timer); timer = undefined; };
  const start = () => {
    stop();
    if (paused || reducedMotion.matches || document.hidden) return;
    timer = window.setInterval(() => show(active + 1), 7000);
  };
  root.querySelector('[data-hero-prev]')?.addEventListener('click', () => { show(active - 1); start(); });
  root.querySelector('[data-hero-next]')?.addEventListener('click', () => { show(active + 1); start(); });
  dots.forEach((dot) => dot.addEventListener('click', () => { show(Number(dot.dataset.heroGo)); start(); }));
  root.addEventListener('pointerenter', () => { paused = true; stop(); });
  root.addEventListener('pointerleave', () => { paused = false; start(); });
  root.addEventListener('focusin', () => { paused = true; stop(); });
  root.addEventListener('focusout', (event) => {
    if (!root.contains(event.relatedTarget)) { paused = false; start(); }
  });
  document.addEventListener('visibilitychange', start);
  reducedMotion.addEventListener?.('change', start);
  root.querySelectorAll('[data-hero-prev],[data-hero-next],[data-hero-go]').forEach((control) => {
    control.addEventListener('pointerenter', () => warm(active + 1), { passive: true });
  });
  show(0);
  start();
}

// Image-first slideshow is initialized by hero-image-first.js.
