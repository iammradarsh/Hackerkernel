/* Light-only lock.

   The design has no dark theme. Chrome's Auto Dark Mode is stopped by
   <meta name="color-scheme" content="only light"> and Dark Reader by
   <meta name="darkreader-lock">, but the "Dark Mode" extension
   (dmghijelimhndkbmpgbldicpogfkceaj) honours neither: it injects its own
   stylesheets and flags <html> with attributes its CSS keys off. This takes
   those back out, and keeps doing so, because the extension re-adds them.

   Load it in <head>, before style.css, on every page. It only removes nodes
   and attributes the extension created; the site's own styles are never
   touched. */
(function () {
  var html = document.documentElement;

  // <link>/<style> elements the extension appends to <head> or <html>
  var IDS = [
    'dark-mode-general-link', 'dark-mode-custom-link', 'dark-mode-custom-style',
    'dark-mode-native-style', 'dark-mode-native-sheet'
  ];
  // attributes on <html> that switch its CSS on
  var ATTRS = [
    'temporarily-dark-start', 'temporarily-dark-display', 'temporarily-dark-simple',
    'temporarily-dark-brightness', 'native-dark-active', 'color-temperature'
  ];
  // copies of our stylesheets it makes in native mode, and its tint overlay
  var EXTRA = 'style.native-dark-class-cloned, .colortemperature-overlay';

  function clean() {
    for (var i = 0; i < IDS.length; i++) {
      var el = document.getElementById(IDS[i]);
      if (el) el.remove();
    }
    var extra = document.querySelectorAll(EXTRA);
    for (var j = 0; j < extra.length; j++) extra[j].remove();
    for (var k = 0; k < ATTRS.length; k++) {
      if (html.hasAttribute(ATTRS[k])) html.removeAttribute(ATTRS[k]);
    }
  }

  clean();
  new MutationObserver(clean).observe(html, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ATTRS
  });
})();
