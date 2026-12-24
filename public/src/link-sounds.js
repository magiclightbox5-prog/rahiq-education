const SETTINGS_KEY = 'raheeq-link-sounds-enabled';
const NAVIGATION_KEY = 'raheeq-link-sounds-navigating';

function storedPreference() {
  try {
    return localStorage.getItem(SETTINGS_KEY) !== 'off';
  } catch {
    return true;
  }
}

let enabled = storedPreference();
let audioContext;
let openTimer;

function contextForGesture() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  audioContext ||= new AudioContextClass();
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  return audioContext;
}

function tone({ frequency, endFrequency = frequency, start, duration, volume, type = 'sine' }) {
  const context = contextForGesture();
  if (!enabled || !context || context.state !== 'running') return;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function playClick() {
  const context = contextForGesture();
  if (!enabled || !context || context.state !== 'running') return;
  tone({ frequency: 560, endFrequency: 440, start: context.currentTime, duration: 0.065, volume: 0.045, type: 'triangle' });
}

function playButtonSound() {
  const context = contextForGesture();
  if (!enabled || !context || context.state !== 'running') return;
  const start = context.currentTime;
  tone({ frequency: 420, endFrequency: 520, start, duration: 0.075, volume: 0.04, type: 'triangle' });
  tone({ frequency: 660, start: start + 0.055, duration: 0.105, volume: 0.035 });
}

function playOpen() {
  const context = contextForGesture();
  if (!enabled || !context || context.state !== 'running') return;
  const start = context.currentTime;
  tone({ frequency: 740, start, duration: 0.11, volume: 0.045 });
  tone({ frequency: 988, start: start + 0.065, duration: 0.16, volume: 0.035 });
}

function playEarlyChildhoodSound(kind = 'link') {
  const context = contextForGesture();
  if (!enabled || !context || context.state !== 'running') return;
  const patterns = {
    link: [587.33, 783.99],
    action: [523.25, 659.25, 783.99],
    disclosureOpen: [659.25, 783.99],
    disclosureClose: [783.99, 659.25],
    open: [783.99, 987.77, 1174.66],
  };
  const notes = patterns[kind] || patterns.link;
  const start = context.currentTime;
  notes.forEach((frequency, index) => {
    tone({ frequency, start: start + index * 0.055, duration: 0.085, volume: 0.027, type: 'sine' });
  });
}

function updateButton(button) {
  const isArabic = document.documentElement.lang?.toLowerCase().startsWith('ar');
  const action = enabled
    ? (isArabic ? 'كتم أصوات الروابط' : 'Mute link sounds')
    : (isArabic ? 'تفعيل أصوات الروابط' : 'Enable link sounds');
  button.setAttribute('aria-label', action);
  button.setAttribute('aria-pressed', String(enabled));
  button.title = action;
  const status = button.querySelector('#link-sounds-status');
  button.innerHTML = enabled
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6l-5 4H4Z"/><path d="M16 9a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12"/></svg><span></span>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10v4h4l5 4V6l-5 4H4Z"/><path d="m17 9 5 6m0-6-5 6"/></svg>';
  if (status) button.append(status);
}

function addSoundControl() {
  if (document.querySelector('.link-sound-toggle')) return document.querySelector('.link-sound-toggle');
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'link-sound-toggle';
  button.setAttribute('aria-pressed', String(enabled));
  button.setAttribute('aria-controls', 'link-sounds-status');
  button.setAttribute('aria-describedby', 'link-sounds-status');
  const status = document.createElement('span');
  status.id = 'link-sounds-status';
  status.className = 'visually-hidden';
  status.setAttribute('role', 'status');
  button.append(status);
  updateButton(button);
  button.addEventListener('click', () => {
    enabled = !enabled;
    try { localStorage.setItem(SETTINGS_KEY, enabled ? 'on' : 'off'); } catch { /* storage can be unavailable */ }
    if (enabled) playClick();
    updateButton(button);
    const isArabic = document.documentElement.lang?.toLowerCase().startsWith('ar');
    status.textContent = enabled
      ? (isArabic ? 'تم تفعيل أصوات الروابط' : 'Link sounds enabled')
      : (isArabic ? 'تم كتم أصوات الروابط' : 'Link sounds muted');
  });
  document.body.append(button);
  return button;
}

function isPlainNavigation(event, link) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  if (link.target && link.target.toLowerCase() !== '_self') return false;
  if (link.hasAttribute('download')) return false;
  const url = new URL(link.href, location.href);
  if (url.origin === location.origin && url.pathname === location.pathname && url.search === location.search && url.hash) return false;
  return ['http:', 'https:'].includes(url.protocol);
}

function initializeLinkSounds() {
  const button = addSoundControl();
  window.addEventListener('raheeq:languagechange', () => updateButton(button));

  // A real pointer or keyboard gesture unlocks Web Audio on browsers that require it.
  document.addEventListener('pointerdown', () => contextForGesture(), { once: true, passive: true });
  document.addEventListener('keydown', () => contextForGesture(), { once: true });

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const interactive = event.target.closest('a[href], button:not(.link-sound-toggle), summary');
    if (!interactive) return;

    const isButtonLike = interactive instanceof HTMLButtonElement
      || interactive.matches('a.button, a.nav-cta, a.contact-back, a.contact-card');
    const earlyChildhoodSection = interactive.closest('#early-childhood');
    const isDisclosure = interactive instanceof HTMLElement && interactive.matches('summary');
    if (earlyChildhoodSection) {
      if (isDisclosure) {
        const details = interactive.closest('details');
        playEarlyChildhoodSound(details && !details.open ? 'disclosureOpen' : 'disclosureClose');
      } else {
        playEarlyChildhoodSound(isButtonLike ? 'action' : 'link');
      }
    } else if (isButtonLike) playButtonSound();
    else playClick();

    if (!(interactive instanceof HTMLAnchorElement)) return;
    const link = interactive;
    if (isPlainNavigation(event, link)) {
      event.preventDefault();
      try { sessionStorage.setItem(NAVIGATION_KEY, '1'); } catch { /* optional transition sound */ }
      clearTimeout(openTimer);
      openTimer = window.setTimeout(() => location.assign(link.href), 125);
      if (earlyChildhoodSection) window.setTimeout(() => playEarlyChildhoodSound('open'), 35);
      else playOpen();
      return;
    }

    // New tabs and non-HTTP links keep their native behavior.
    if (earlyChildhoodSection) window.setTimeout(() => playEarlyChildhoodSound('open'), 75);
    else window.setTimeout(playOpen, 75);
  }, true);

  let arrivingFromLink = false;
  try {
    arrivingFromLink = sessionStorage.getItem(NAVIGATION_KEY) === '1';
    if (arrivingFromLink) sessionStorage.removeItem(NAVIGATION_KEY);
  } catch { /* optional transition sound */ }
  if (arrivingFromLink && enabled) {
    window.setTimeout(() => {
      if (enabled) playOpen();
    }, 100);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeLinkSounds, { once: true });
} else {
  initializeLinkSounds();
}
