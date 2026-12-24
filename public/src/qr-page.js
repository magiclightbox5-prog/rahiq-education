const targetUrl = 'https://magiclightbox5-prog.github.io/rahiq-education/?utm_source=qr&utm_medium=print&utm_campaign=raheeq_qr_card';
const targetUrlElement = document.querySelector('[data-qr-url]');
const qrContainer = document.querySelector('[data-qr-code]');
const copyButton = document.querySelector('[data-copy-qr-url]');
const printButton = document.querySelector('[data-print-qr]');
const status = document.querySelector('[data-qr-status]');
const countElement = document.querySelector('[data-qr-count]');

if (targetUrlElement) targetUrlElement.textContent = targetUrl;

const setStatus = (message) => {
  if (status) status.textContent = message;
};

const localCount = Number.parseInt(localStorage.getItem('raheeq_qr_open_count') || '0', 10);
if (countElement) countElement.textContent = Number.isFinite(localCount) ? localCount.toLocaleString('ar-EG') : '0';

const renderFallback = () => {
  if (!qrContainer) return;
  qrContainer.innerHTML = `<div class="qr-fallback" role="img" aria-label="رابط الصفحة الرئيسية"><strong>QR</strong><span>افتح الرابط أسفل الرمز</span></div>`;
  setStatus('تعذر تحميل مولّد الرمز تلقائياً. استخدم الرابط أو أعد تحميل الصفحة.');
};

const renderQr = () => {
  if (!window.QRCodeStyling || !qrContainer) return renderFallback();
  qrContainer.innerHTML = '';
  const qr = new window.QRCodeStyling({
    width: 270,
    height: 270,
    type: 'canvas',
    data: targetUrl,
    image: new URL('../images/optimized/raheeq-logo.webp', window.location.href).href,
    dotsOptions: { color: '#174943', type: 'rounded' },
    cornersSquareOptions: { color: '#9a762e', type: 'extra-rounded' },
    cornersDotOptions: { color: '#9a762e', type: 'dot' },
    backgroundOptions: { color: '#ffffff' },
    imageOptions: { hideBackgroundDots: true, imageSize: 0.22, margin: 8, crossOrigin: 'anonymous' },
  });
  qr.append(qrContainer);
};

copyButton?.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(targetUrl);
    setStatus('تم نسخ رابط التتبع.');
  } catch {
    setStatus('يمكنك تحديد الرابط ونسخه يدوياً.');
  }
});

printButton?.addEventListener('click', () => window.print());

window.addEventListener('load', renderQr);
setTimeout(() => {
  if (!qrContainer?.querySelector('canvas, img')) renderFallback();
}, 2500);
