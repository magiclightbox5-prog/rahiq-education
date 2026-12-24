import { getLanguage, t } from './i18n.js';

const form = document.querySelector('#request-form');
const requestType = document.querySelector('#request-type');
const formIntro = {
  kicker: document.querySelector('#request-form-kicker'),
  title: document.querySelector('#request-form-title'),
  description: document.querySelector('#request-form-description'),
};
const submitLabel = document.querySelector('#request-submit-label');
const quantityField = document.querySelector('#quantity-field');
const quantityInput = quantityField?.querySelector('input');
const status = document.querySelector('#form-status');
const emailContact = document.querySelector('.contact-email');
const nameField = form?.querySelector('[data-request-field="name"]');
const contactField = form?.querySelector('[data-request-field="contact"]');
const productField = form?.querySelector('[data-request-field="product"]');
const messageField = form?.querySelector('[data-request-field="message"]');
const nameLabel = nameField?.querySelector('span');
const contactLabel = contactField?.querySelector('span');
const messageLabel = messageField?.querySelector('span');
const nameInput = nameField?.querySelector('input');
const contactInput = contactField?.querySelector('input');
const productSelect = form?.elements.namedItem('product');
const messageInput = messageField?.querySelector('textarea');
const familyGuidance = form?.querySelector('#family-experience-guidance');
const familyFields = [...(form?.querySelectorAll('[data-family-field]') || [])];
const adultConfirmation = form?.elements.namedItem('adultConfirmation');
const publicationConsent = form?.elements.namedItem('publicationReviewConsent');
const familyMessageHint = form?.querySelector('#family-message-hint');
let messagePrepared = false;

function updateQuantityVisibility() {
  const isPurchase = requestType?.value === 'purchase';
  if (quantityField) quantityField.hidden = !isPurchase;
  if (quantityInput) quantityInput.required = isPurchase;
}

function updateRequestMode() {
  const isFamilyExperience = requestType?.value === 'family-experience';
  const isPurchase = requestType?.value === 'purchase';
  const introPrefix = isFamilyExperience ? 'contactFamilyForm' : 'contactRequestForm';
  if (formIntro.kicker) formIntro.kicker.textContent = t(`${introPrefix}Kicker`);
  if (formIntro.title) formIntro.title.textContent = t(`${introPrefix}Title`);
  if (formIntro.description) formIntro.description.textContent = t(`${introPrefix}Description`);
  if (submitLabel) submitLabel.textContent = t(isFamilyExperience ? 'contactFamilySubmit' : 'contactRequestSubmit');
  if (nameLabel) nameLabel.textContent = t(isFamilyExperience ? 'contactFamilyNameLabel' : 'contactNameLabel');
  if (contactLabel) contactLabel.textContent = t(isFamilyExperience ? 'contactFamilyContactLabel' : 'contactContactLabel');
  if (messageLabel) messageLabel.textContent = t(isFamilyExperience ? 'contactFamilyMessageLabel' : 'contactMessageLabel');
  if (nameInput) {
    nameInput.required = !isFamilyExperience;
    nameInput.autocomplete = isFamilyExperience ? 'nickname' : 'name';
  }
  if (contactInput) contactInput.required = !isFamilyExperience;
  if (productField) productField.hidden = isFamilyExperience;
  if (productSelect) productSelect.required = !isFamilyExperience;
  if (familyGuidance) familyGuidance.hidden = !isFamilyExperience;
  familyFields.forEach((field) => { field.hidden = !isFamilyExperience; });
  if (adultConfirmation) adultConfirmation.required = isFamilyExperience;
  if (messageInput) {
    messageInput.maxLength = isFamilyExperience ? 1000 : 2000;
    messageInput.placeholder = t(isFamilyExperience ? 'contactFamilyMessagePlaceholder' : 'contactMessagePlaceholder');
  }
  if (familyMessageHint) familyMessageHint.hidden = !isFamilyExperience;
  updateQuantityVisibility();
}

function updateEmailLink() {
  if (!emailContact) return;
  const subject = getLanguage() === 'en' ? 'Enquiry about Raheeq' : 'استفسار عن رحيق';
  emailContact.href = `mailto:magiclightbox5@gmail.com?subject=${encodeURIComponent(subject)}`;
}

const preferredType = new URLSearchParams(location.search).get('type');
if (requestType && [...requestType.options].some(option => option.value === preferredType)) requestType.value = preferredType;
requestType?.addEventListener('change', updateRequestMode);
updateRequestMode();
updateEmailLink();

window.addEventListener('raheeq:languagechange', () => {
  updateRequestMode();
  updateEmailLink();
  if (messagePrepared && status) status.textContent = t('contactEmailReady');
});

form?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;

  const data = new FormData(form);
  const isFamilyExperience = data.get('requestType') === 'family-experience';
  const type = requestType?.selectedOptions[0]?.textContent?.trim() || '';
  const product = productSelect?.selectedOptions[0]?.textContent?.trim() || '';
  const name = String(data.get('name') || '').trim();
  const contact = String(data.get('contact') || '').trim();
  const message = String(data.get('message') || '').trim();
  const quantity = String(data.get('quantity') || '').trim();
  const isPurchase = data.get('requestType') === 'purchase';
  const brand = getLanguage() === 'en' ? 'Raheeq' : 'رحيق';
  const subject = isFamilyExperience
    ? `[${brand}] ${t('contactEmailFamilySubject')}`
    : `[${brand}] ${type} — ${product}`;
  const bodyLines = isFamilyExperience
    ? [
        t('contactEmailGreeting'),
        '',
        t('contactEmailFamilyPurpose'),
        t('contactEmailFamilyPrivacy'),
        data.get('publicationReviewConsent') === 'yes'
          ? t('contactEmailFamilyPublication')
          : t('contactEmailFamilyNoPublication'),
        ...(name ? [`${t('contactEmailName')}: ${name}`] : []),
        ...(contact ? [`${t('contactEmailContact')}: ${contact}`] : []),
        '',
        `${t('contactEmailDetails')}:`,
        message,
      ]
    : [
        t('contactEmailGreeting'),
        '',
        `${t('contactEmailType')}: ${type}`,
        `${t('contactEmailName')}: ${name}`,
        `${t('contactEmailContact')}: ${contact}`,
        `${t('contactEmailProduct')}: ${product}`,
        ...(isPurchase ? [`${t('contactEmailQuantity')}: ${quantity}`] : []),
        '',
        `${t('contactEmailDetails')}:`,
        message,
      ];

  if (status) status.textContent = t('contactEmailReady');
  messagePrepared = true;
  window.location.href = `mailto:magiclightbox5@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyLines.join('\n'))}`;
});
