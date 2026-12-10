/* dkvb.dev ad and analytics tags: the Google tag (GA4 + Google Ads) and the Meta Pixel.
   Fill in the IDs below once the accounts exist. Until an ID is filled in, its tag never loads.
   Tags load only after the visitor picks "Accept" in the consent banner, and never in capture mode
   (?capture in the URL), so screen recordings for ads don't count as visits. */
(function () {
  'use strict';

  var GA4_ID = 'G-HY8HTLE85W';                 // GA4 measurement ID, like G-XXXXXXXXXX
  var GOOGLE_ADS_ID = 'AW-964342035';          // Google Ads tag ID, like AW-XXXXXXXXX
  var LEAD_CONVERSION_LABEL = 'MFxPCL2iuMkdEJPi6ssD';  // the label from the Ads "Lead" conversion action
  var META_PIXEL_ID = '2141864846450966';          // Meta Pixel ID, digits only

  var hasGoogle = !!(GA4_ID || GOOGLE_ADS_ID);
  var hasMeta = !!META_PIXEL_ID;
  var capture = /[?&]capture\b/.test(location.search);
  var loaded = false;

  // site.js reads this to decide what the consent banner says and whether to ask again.
  window.dkvbTags = { active: (hasGoogle || hasMeta) && !capture };

  function addScript(src) {
    var s = document.createElement('script');
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  function load() {
    if (loaded || !window.dkvbTags.active) return;
    loaded = true;
    if (hasGoogle) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      if (GA4_ID) window.gtag('config', GA4_ID);
      if (GOOGLE_ADS_ID) window.gtag('config', GOOGLE_ADS_ID);
      addScript('https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA4_ID || GOOGLE_ADS_ID));
    }
    if (hasMeta) {
      // Meta's base code, unrolled so it runs from this file and needs no inline script.
      var fbq = window.fbq = function () {
        if (fbq.callMethod) fbq.callMethod.apply(fbq, arguments); else fbq.queue.push(arguments);
      };
      if (!window._fbq) window._fbq = fbq;
      fbq.push = fbq; fbq.loaded = true; fbq.version = '2.0'; fbq.queue = [];
      addScript('https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', META_PIXEL_ID);
      fbq('track', 'PageView');
    }
  }

  // Choosing "Essential only" after accepting stops future loads; this clears what the tags already set.
  function clearTagCookies() {
    document.cookie.split(';').forEach(function (c) {
      var name = c.split('=')[0].trim();
      if (!/^(_ga|_gid|_gcl_|_fbp|_fbc)/.test(name)) return;
      var host = location.hostname;
      [host, '.' + host, '.' + host.replace(/^www\./, '')].forEach(function (d) {
        document.cookie = name + '=; Max-Age=0; path=/; domain=' + d;
      });
      document.cookie = name + '=; Max-Age=0; path=/';
    });
  }

  window.dkvbTrack = {
    // Called by leads.js only after Formspree confirms the enquiry arrived.
    lead: function () {
      if (!loaded) return;
      if (window.gtag) {
        if (GOOGLE_ADS_ID && LEAD_CONVERSION_LABEL) window.gtag('event', 'conversion', { send_to: GOOGLE_ADS_ID + '/' + LEAD_CONVERSION_LABEL, value: 1.0, currency: 'AUD' });
        if (GA4_ID) window.gtag('event', 'generate_lead');
      }
      if (window.fbq) window.fbq('track', 'Lead');
    }
  };

  document.addEventListener('dkvb:consent', function (e) {
    if (e.detail === 'all') load(); else clearTagCookies();
  });
  document.addEventListener('DOMContentLoaded', function () {
    if (window.dkvbConsent && window.dkvbConsent.get() === 'all') load();
  });
})();
