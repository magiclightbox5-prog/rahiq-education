import { getLanguage, t } from './i18n.js';

const productSection = document.querySelector('#products');

if (productSection) {
  const searchInput = productSection.querySelector('#product-search');
  const subjectSelect = productSection.querySelector('#product-subject');
  const levelSelect = productSection.querySelector('#product-level');
  const typeSelect = productSection.querySelector('#product-type');
  const sortSelect = productSection.querySelector('#product-sort');
  const clearButton = productSection.querySelector('#clear-product-filters');
  const resultCount = productSection.querySelector('#product-result-count');
  const noResults = productSection.querySelector('#no-products-found');
  const exportButton = productSection.querySelector('#export-feedback-backup');
  const importButton = productSection.querySelector('#import-feedback-trigger');
  const importInput = productSection.querySelector('#feedback-backup-file');
  const backupStatus = productSection.querySelector('#feedback-backup-status');
  const cards = [...productSection.querySelectorAll('.stage-card')];
  const stageLinks = [...productSection.querySelectorAll('.stage-nav a')];
  const originalOrder = new Map(cards.map((card, index) => [card.id, index]));
  const arabicSearchTerms = new Map(cards.map((card) => [card.id, card.dataset.search || '']));
  const englishSearchTerms = {
    'stage-early': 'early childhood matching shapes short story languages math art observation light box shadow theatre',
    'stage-foundation': 'kindergarten early primary letters sounds numbers counting shapes science math languages activity strip grid workbook videos',
    'stage-extended': 'grades 4 to 8 proposed science math history geography art language stories content design exercises movement imagination',
  };
  const ratingStorageKey = 'raheeq-stage-ratings-v1';
  const reviewStorageKey = 'raheeq-stage-reviews-v1';
  let ratings = {};
  let reviews = {};
  const ratingUi = new Map();
  const reviewUi = new Map();
  let backupState = { key: 'productBackupDefault', parameters: {} };

  try {
    const savedRatings = JSON.parse(localStorage.getItem(ratingStorageKey) || '{}');
    if (savedRatings && typeof savedRatings === 'object' && !Array.isArray(savedRatings)) {
      ratings = Object.fromEntries(Object.entries(savedRatings).filter(([id, value]) =>
        originalOrder.has(id) && Number.isInteger(value) && value >= 1 && value <= 5));
    }
  } catch {
    ratings = {};
  }

  try {
    const savedReviews = JSON.parse(localStorage.getItem(reviewStorageKey) || '{}');
    if (savedReviews && typeof savedReviews === 'object' && !Array.isArray(savedReviews)) {
      reviews = Object.fromEntries(Object.entries(savedReviews).filter(([id, text]) =>
        originalOrder.has(id) && typeof text === 'string' && text.trim().length > 0)
        .map(([id, text]) => [id, text.trim().slice(0, 280)]));
    }
  } catch {
    reviews = {};
  }

  const normalize = (value) => String(value || '')
    .normalize('NFKC')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .toLocaleLowerCase(getLanguage() === 'ar' ? 'ar' : 'en')
    .trim();

  const renderRating = (card, value, status, starButtons) => {
    const stage = card.querySelector('h3')?.textContent || 'stage';
    starButtons.forEach((button, index) => {
      const selected = index < value;
      button.classList.toggle('is-selected', selected);
      button.setAttribute('aria-pressed', String(selected && index === value - 1));
      button.setAttribute('aria-label', t('productRatingStar', { stage, value: index + 1 }));
    });
    const group = ratingUi.get(card.id)?.group;
    group?.setAttribute('aria-label', t('productRatingGroup'));
    status.textContent = value ? t('productRatingSaved', { value }) : t('productRatingEmpty');
    card.dataset.userRating = String(value || '');
  };

  const sortCards = () => {
    const mode = sortSelect?.value || 'default';
    const sortedCards = [...cards];
    if (mode !== 'default') {
      sortedCards.sort((a, b) => {
        const aRating = Number(ratings[a.id]) || 0;
        const bRating = Number(ratings[b.id]) || 0;
        if (!aRating && bRating) return 1;
        if (aRating && !bRating) return -1;
        if (aRating !== bRating) return mode === 'rating-asc' ? aRating - bRating : bRating - aRating;
        return originalOrder.get(a.id) - originalOrder.get(b.id);
      });
    } else {
      sortedCards.sort((a, b) => originalOrder.get(a.id) - originalOrder.get(b.id));
    }

    const grid = cards[0]?.parentElement;
    sortedCards.forEach((card) => grid?.append(card));
    const linksByTarget = new Map(stageLinks.map((link) => [link.getAttribute('href')?.slice(1), link]));
    const nav = stageLinks[0]?.parentElement;
    sortedCards.forEach((card) => {
      const link = linksByTarget.get(card.id);
      if (link) nav?.append(link);
    });
  };

  const persistFeedback = (nextRatings, nextReviews) => {
    let oldRatings;
    let oldReviews;
    try {
      oldRatings = localStorage.getItem(ratingStorageKey);
      oldReviews = localStorage.getItem(reviewStorageKey);
      localStorage.setItem(ratingStorageKey, JSON.stringify(nextRatings));
      localStorage.setItem(reviewStorageKey, JSON.stringify(nextReviews));
      return true;
    } catch {
      try {
        if (oldRatings === null) localStorage.removeItem(ratingStorageKey);
        else if (oldRatings !== undefined) localStorage.setItem(ratingStorageKey, oldRatings);
        if (oldReviews === null) localStorage.removeItem(reviewStorageKey);
        else if (oldReviews !== undefined) localStorage.setItem(reviewStorageKey, oldReviews);
      } catch {
        // A browser that blocks all storage cannot roll back failed writes.
      }
      return false;
    }
  };

  const localizedError = (key, parameters = {}) => {
    const error = new Error(t(key, parameters));
    error.translationKey = key;
    error.translationParameters = parameters;
    return error;
  };

  const validateBackup = (data) => {
    if (!data || typeof data !== 'object' || Array.isArray(data)
      || data.schema !== 'raheeq-feedback-backup' || data.version !== 1) {
      throw localizedError('productBackupFormat');
    }

    const validateEntries = (entries, validateValue, label) => {
      if (!entries || typeof entries !== 'object' || Array.isArray(entries)) {
        throw localizedError('productBackupSectionInvalid', { label });
      }
      const clean = {};
      for (const [id, value] of Object.entries(entries)) {
        if (!originalOrder.has(id) || !validateValue(value)) {
          throw localizedError('productBackupEntryInvalid', { label });
        }
        clean[id] = value;
      }
      return clean;
    };

    return {
      ratings: validateEntries(data.ratings, (value) => Number.isInteger(value) && value >= 1 && value <= 5, 'productBackupRatings'),
      reviews: validateEntries(data.reviews, (value) => typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 280, 'productBackupReviews'),
    };
  };

  for (const card of cards) {
    const rating = document.createElement('div');
    rating.className = 'stage-rating';
    rating.innerHTML = `<span class="stage-rating-title">${t('productRatingTitle')}</span><div class="rating-stars" role="group" aria-label="${t('productRatingGroup')}"></div><span class="rating-status" aria-live="polite"></span><form class="stage-review-form"><label class="stage-review-label" for="review-${card.id}">${t('productReviewLabel')}</label><textarea class="stage-review-input" id="review-${card.id}" maxlength="280" rows="2" placeholder="${t('productReviewPlaceholder')}" required></textarea><div class="review-actions"><span class="review-privacy">${t('productReviewPrivacy')}</span><button class="review-submit" type="submit">${t('productReviewSubmit')}</button></div><span class="review-status" aria-live="polite"></span><blockquote class="stage-review-display" data-no-translate hidden></blockquote></form>`;
    const starGroup = rating.querySelector('.rating-stars');
    const ratingTitle = rating.querySelector('.stage-rating-title');
    const status = rating.querySelector('.rating-status');
    const reviewForm = rating.querySelector('.stage-review-form');
    const reviewLabel = rating.querySelector('.stage-review-label');
    const reviewInput = rating.querySelector('.stage-review-input');
    const reviewPrivacy = rating.querySelector('.review-privacy');
    const reviewSubmit = rating.querySelector('.review-submit');
    const reviewStatus = rating.querySelector('.review-status');
    const reviewDisplay = rating.querySelector('.stage-review-display');
    const starButtons = [];

    for (let value = 1; value <= 5; value += 1) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'rating-star';
      button.textContent = '★';
      button.setAttribute('aria-label', t('productRatingStar', { stage: card.querySelector('h3')?.textContent || 'stage', value }));
      button.addEventListener('click', () => {
        ratings[card.id] = value;
        try {
          localStorage.setItem(ratingStorageKey, JSON.stringify(ratings));
        } catch {
          // Rating remains active for this page view if browser storage is unavailable.
        }
        renderRating(card, value, status, starButtons);
        sortCards();
      });
      starGroup.append(button);
      starButtons.push(button);
    }

    reviewInput.value = reviews[card.id] || '';
    reviewDisplay.textContent = reviews[card.id] || '';
    reviewDisplay.hidden = !reviews[card.id];
    reviewForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const text = reviewInput.value.trim().slice(0, 280);
      if (!text) {
        reviewUi.get(card.id).statusKey = 'productReviewEmpty';
        reviewStatus.textContent = t('productReviewEmpty');
        return;
      }
      reviews[card.id] = text;
      try {
        localStorage.setItem(reviewStorageKey, JSON.stringify(reviews));
        reviewUi.get(card.id).statusKey = 'productReviewSaved';
        reviewStatus.textContent = t('productReviewSaved');
      } catch {
        reviewUi.get(card.id).statusKey = 'productReviewStorageError';
        reviewStatus.textContent = t('productReviewStorageError');
      }
      reviewDisplay.textContent = text;
      reviewDisplay.hidden = false;
    });

    ratingUi.set(card.id, { status, starButtons, group: starGroup, title: ratingTitle });
    reviewUi.set(card.id, {
      label: reviewLabel,
      input: reviewInput,
      privacy: reviewPrivacy,
      submit: reviewSubmit,
      status: reviewStatus,
      display: reviewDisplay,
      statusKey: '',
    });
    card.querySelector('.stage-copy')?.append(rating);
    renderRating(card, Number(ratings[card.id]) || 0, status, starButtons);
  }

  const filterProducts = () => {
    const query = normalize(searchInput?.value);
    const subject = subjectSelect?.value || 'all';
    const level = levelSelect?.value || 'all';
    const type = typeSelect?.value || 'all';
    let visibleCount = 0;

    for (const card of cards) {
      const searchableText = normalize(`${card.textContent} ${card.dataset.search || ''}`);
      const subjects = (card.dataset.subjects || '').split(/\s+/);
      const matchesText = !query || searchableText.includes(query);
      const matchesSubject = subject === 'all' || subjects.includes(subject);
      const matchesLevel = level === 'all' || card.dataset.level === level;
      const types = (card.dataset.types || '').split(/\s+/);
      const matchesType = type === 'all' || types.includes(type);
      const isVisible = matchesText && matchesSubject && matchesLevel && matchesType;
      card.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    }

    for (const link of stageLinks) {
      const target = productSection.querySelector(link.getAttribute('href'));
      link.hidden = Boolean(target?.hidden);
    }

    if (resultCount) {
      resultCount.textContent = visibleCount
        ? t('productResults', { visible: visibleCount, total: cards.length })
        : t('productNoResults');
    }
    if (noResults) noResults.hidden = visibleCount !== 0;
  };

  const renderBackupStatus = () => {
    if (backupStatus) backupStatus.textContent = t(backupState.key, backupState.parameters);
  };

  const renderLanguageSpecificContent = () => {
    const language = getLanguage();
    cards.forEach((card) => {
      card.dataset.search = language === 'en'
        ? (englishSearchTerms[card.id] || '')
        : (arabicSearchTerms.get(card.id) || '');
      const rating = ratingUi.get(card.id);
      if (rating) {
        rating.title.textContent = t('productRatingTitle');
        renderRating(card, Number(ratings[card.id]) || 0, rating.status, rating.starButtons);
      }
      const review = reviewUi.get(card.id);
      if (review) {
        review.label.textContent = t('productReviewLabel');
        review.input.placeholder = t('productReviewPlaceholder');
        review.privacy.textContent = t('productReviewPrivacy');
        review.submit.textContent = t('productReviewSubmit');
        if (review.statusKey) review.status.textContent = t(review.statusKey);
      }
    });
    renderBackupStatus();
    filterProducts();
  };

  importButton?.addEventListener('click', () => importInput?.click());

  exportButton?.addEventListener('click', () => {
    const backup = {
      schema: 'raheeq-feedback-backup',
      version: 1,
      exportedAt: new Date().toISOString(),
      ratings,
      reviews,
    };
    const file = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(file);
    const downloadLink = document.createElement('a');
    downloadLink.href = url;
    downloadLink.download = `raheeq-feedback-${new Date().toISOString().slice(0, 10)}.json`;
    downloadLink.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    backupState = { key: 'productBackupExported', parameters: {} };
    renderBackupStatus();
  });

  importInput?.addEventListener('change', async () => {
    const file = importInput.files?.[0];
    if (!file) return;
    try {
      if (file.size > 1024 * 1024) throw localizedError('productBackupTooLarge');
      const imported = validateBackup(JSON.parse(await file.text()));
      const nextRatings = { ...ratings, ...imported.ratings };
      const nextReviews = { ...reviews, ...imported.reviews };
      if (!persistFeedback(nextRatings, nextReviews)) {
        throw localizedError('productBackupStorageError');
      }
      ratings = nextRatings;
      reviews = nextReviews;
      for (const card of cards) {
        const rating = ratingUi.get(card.id);
        if (rating) renderRating(card, Number(ratings[card.id]) || 0, rating.status, rating.starButtons);
        const review = reviewUi.get(card.id);
        if (review) {
          const text = reviews[card.id] || '';
          review.input.value = text;
          review.display.textContent = text;
          review.display.hidden = !text;
          review.statusKey = text ? 'productReviewImported' : '';
          review.status.textContent = text ? t('productReviewImported') : '';
        }
      }
      sortCards();
      filterProducts();
      backupState = {
        key: 'productBackupImported',
        parameters: { reviews: Object.keys(imported.reviews).length, ratings: Object.keys(imported.ratings).length },
      };
      renderBackupStatus();
    } catch (error) {
      backupState = { key: error.translationKey || 'productBackupInvalid', parameters: error.translationParameters || {} };
      renderBackupStatus();
    } finally {
      importInput.value = '';
    }
  });

  searchInput?.addEventListener('input', filterProducts);
  subjectSelect?.addEventListener('change', filterProducts);
  levelSelect?.addEventListener('change', filterProducts);
  typeSelect?.addEventListener('change', filterProducts);
  sortSelect?.addEventListener('change', sortCards);
  clearButton?.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    if (subjectSelect) subjectSelect.value = 'all';
    if (levelSelect) levelSelect.value = 'all';
    if (typeSelect) typeSelect.value = 'all';
    if (sortSelect) sortSelect.value = 'default';
    filterProducts();
    sortCards();
    searchInput?.focus();
  });

  window.addEventListener('raheeq:languagechange', renderLanguageSpecificContent);
  renderLanguageSpecificContent();
  sortCards();
}
