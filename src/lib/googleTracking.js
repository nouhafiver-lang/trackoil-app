// Intégration Google Analytics 4 + Google Tag Manager
// Remplacez GTM-XXXXXXX et G-XXXXXXXXXX dans index.html par vos IDs réels.

/**
 * Pousse un événement vers GA4 (gtag) et GTM (dataLayer).
 * @param {string} name - nom de l'événement (ex: add_lot, upload_document, export_action)
 * @param {object} params - paramètres additionnels
 */
export function trackEvent(name, params = {}) {
  try {
    if (typeof window !== 'undefined') {
      // dataLayer pour GTM + GA4
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ event: name, ...params });

      // gtag direct (GA4)
      if (typeof window.gtag === 'function') {
        window.gtag('event', name, params);
      }
    }
  } catch (_) {
    // tracking ne doit jamais casser l'app
  }
}

/**
 * Suit une page vue (SPA) — utile si GTM n'est pas configuré pour History changes.
 */
export function trackPageView(path) {
  try {
    if (typeof window !== 'undefined' && typeof window.gtag === 'function') {
      window.gtag('event', 'page_view', { page_path: path });
    }
  } catch (_) {}
}