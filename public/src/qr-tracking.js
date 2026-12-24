(() => {
  const params = new URLSearchParams(window.location.search);
  const source = params.get('utm_source') || params.get('source');
  const medium = params.get('utm_medium') || (source === 'qr' ? 'print' : 'unknown');
  const campaign = params.get('utm_campaign') || 'unattributed';
  if (!source) return;

  const attribution = {
    source,
    medium,
    campaign,
    landing_page: window.location.pathname,
    captured_at: new Date().toISOString(),
  };

  // First-touch attribution is preserved; last-touch is refreshed on every tagged visit.
  const firstKey = 'raheeq_attribution_first';
  const lastKey = 'raheeq_attribution_last';
  if (!localStorage.getItem(firstKey)) localStorage.setItem(firstKey, JSON.stringify(attribution));
  localStorage.setItem(lastKey, JSON.stringify(attribution));
  window.raheeqAttribution = { first: firstKey, last: lastKey };

  if (source === 'qr') {
    const countKey = 'raheeq_qr_open_count';
    const current = Number.parseInt(localStorage.getItem(countKey) || '0', 10);
    localStorage.setItem(countKey, String(Number.isFinite(current) ? current + 1 : 1));
  }

  // If a gtag-compatible analytics provider is configured, send durable source data.
  if (typeof window.gtag === 'function') {
    window.gtag('event', 'traffic_attribution', {
      source,
      medium,
      campaign,
      landing_page: window.location.pathname,
    });
    if (source === 'qr') window.gtag('event', 'qr_open', { source, medium, campaign });
  }
})();
