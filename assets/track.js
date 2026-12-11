/* Conversion hooks for the business site and /designers/. No IDs here: they come from site.config.json at build time.
   Pushes to window.dataLayer:
     { event: 'enquiry_submit', source, page_path }   a form send that Web3Forms accepted (our forms and the designers page)
     { event: 'whatsapp_click', source, page_path }   any WhatsApp button or link
   When the build has injected a Google tag or Meta pixel (window.ABB_TRACK), the same moments are sent to them too. */
(function () {
  var cfg = window.ABB_TRACK || {};
  var dl = window.dataLayer = window.dataLayer || [];
  function source() {
    var b = document.body, f = document.querySelector('input[name="source"]');
    return (b && b.getAttribute('data-page')) || (f && f.value) || location.pathname.replace(/\/index\.html$/, '/');
  }
  function send(name, extra) {
    var o = { event: name, source: source(), page_path: location.pathname };
    for (var k in extra) o[k] = extra[k];
    dl.push(o);
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', name === 'enquiry_submit' ? 'generate_lead' : 'whatsapp_click', { source: o.source });
        var conv = (cfg.ads || {})[name];
        if (conv) window.gtag('event', 'conversion', { send_to: conv });
      }
      if (typeof window.fbq === 'function') window.fbq('track', name === 'enquiry_submit' ? 'Lead' : 'Contact', { content_name: o.source });
    } catch (e) {}
  }

  // WhatsApp: every link to wa.me or api.whatsapp.com, wherever it sits on the page
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href*="wa.me"],a[href*="api.whatsapp.com"],a[href^="whatsapp:"]');
    if (a) send('whatsapp_click', {});
  }, true);

  // Enquiries: a POST to Web3Forms that comes back with success, from any script on the page
  if (window.fetch && !window.fetch.__abb) {
    var f0 = window.fetch;
    var wrapped = function (input, init) {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      var p = f0.apply(this, arguments);
      if (/api\.web3forms\.com\/submit/.test(url)) {
        p.then(function (r) {
          if (!r || !r.ok) return;
          r.clone().json().then(function (j) { if (j && j.success !== false) send('enquiry_submit', {}); }, function () { send('enquiry_submit', {}); });
        }, function () {});
      }
      return p;
    };
    wrapped.__abb = true;
    window.fetch = wrapped;
  }
})();
