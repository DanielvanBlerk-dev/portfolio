/* dkvb.dev enquiry forms. Every form marked data-lead-form posts to its Formspree action with fetch,
   shows its own sent or error message, and records a lead with the ad tags only once Formspree says OK.
   It also carries ad attribution (UTM tags, gclid, fbclid) from the landing URL into hidden fields,
   so each enquiry shows which ad it came from. */
(function () {
  'use strict';

  var ATTRIBUTION_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'gclid', 'fbclid'];
  var params = new URLSearchParams(location.search);

  function attribution() {
    var found = {};
    ATTRIBUTION_KEYS.forEach(function (k) {
      var v = params.get(k);
      if (v) found[k] = v.slice(0, 200);
    });
    return found;
  }

  function addAttribution(form, values) {
    ATTRIBUTION_KEYS.forEach(function (k) {
      var input = form.querySelector('input[name="' + k + '"]');
      if (!input) {
        input = document.createElement('input');
        input.type = 'hidden';
        input.name = k;
        form.appendChild(input);
      }
      // set the attribute too, so form.reset() after a send keeps the values
      input.value = values[k] || '';
      input.setAttribute('value', values[k] || '');
    });
  }

  // Links from an ad landing page to the offer form keep the ad's tags, so the lead is still attributed.
  function carryAttribution(values) {
    if (!Object.keys(values).length) return;
    document.querySelectorAll('a[data-keep-attribution]').forEach(function (a) {
      var url = new URL(a.getAttribute('href'), location.href);
      Object.keys(values).forEach(function (k) { url.searchParams.set(k, values[k]); });
      a.setAttribute('href', url.pathname.replace(/^\//, '') + url.search + url.hash);
    });
  }

  // ?type=sugar (from the sugar page) preselects the matching business type.
  function preselectType(form) {
    var type = params.get('type');
    var select = form.querySelector('select[name="business_type"]');
    if (!type || !select) return;
    var match = select.querySelector('option[data-type="' + type.replace(/[^a-z-]/g, '') + '"]');
    if (match) select.value = match.value;
  }

  // One field that takes either an email address or an Australian mobile number.
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var MOBILE = /^(\+?61|0)4\d{8}$/;
  function checkContactField(input) {
    var v = input.value.trim();
    var ok = EMAIL.test(v) || MOBILE.test(v.replace(/[\s()-]/g, ''));
    input.setCustomValidity(v && !ok ? 'Enter an email address, or a mobile number like 0412 345 678.' : '');
    input.setAttribute('aria-invalid', v && !ok ? 'true' : 'false');
  }

  function wire(form) {
    var sent = form.querySelector('.form-success');
    var failed = form.querySelector('.form-error');
    var button = form.querySelector('[type="submit"]');
    var label = button ? button.textContent : '';
    var contact = form.querySelector('[data-contact-field]');
    if (contact) {
      contact.addEventListener('input', function () { checkContactField(contact); });
      contact.addEventListener('blur', function () { checkContactField(contact); });
    }

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (contact) {
        checkContactField(contact);
        if (!form.reportValidity()) return;
      }
      if (sent) sent.classList.remove('visible');
      if (failed) failed.hidden = true;
      if (button) { button.textContent = 'Sending…'; button.disabled = true; }
      var ok = false;
      try {
        var res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        ok = res.ok;
      } catch (err) { ok = false; }
      if (button) { button.textContent = label; button.disabled = false; }
      if (!ok) {
        if (failed) failed.hidden = false;
        return;
      }
      form.reset();
      if (sent) sent.classList.add('visible');
      if (window.dkvbTrack) window.dkvbTrack.lead();
    });
  }

  function init() {
    var values = attribution();
    carryAttribution(values);
    document.querySelectorAll('form[data-lead-form]').forEach(function (form) {
      addAttribution(form, values);
      preselectType(form);
      wire(form);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
