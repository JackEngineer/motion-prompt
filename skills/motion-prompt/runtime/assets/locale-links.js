/* Keep navigation and guide links in the locale the visitor is actually reading. */
(function () {
  'use strict';
  var publicSite = 'https://jackengineer.github.io/motion-prompt/';
  var repoDocs = 'https://github.com/JackEngineer/motion-prompt/blob/main/';

  function apply(lang) {
    var keepLocale = lang === 'en' || new URLSearchParams(location.search).has('lang');
    document.querySelectorAll('a[data-cross-page]').forEach(function (link) {
      var route = link.getAttribute('data-cross-page');
      link.setAttribute('href', route + (keepLocale ? '?lang=' + encodeURIComponent(lang) : ''));
    });
    // GitHub Pages serves tracked Markdown as a raw file. Use GitHub's rendered guide
    // on the public gallery, but keep the offline skill's bundled relative links.
    if (location.href.indexOf(publicSite) !== 0) return;
    document.querySelectorAll('a[data-readable-doc]').forEach(function (link) {
      var relative = link.getAttribute('data-href-' + lang);
      if (relative && /^[\w.-]+(?:\/[\w.-]+)*\.md(?:#[^\s]+)?$/.test(relative)) {
        link.href = new URL(relative, repoDocs).href;
      }
    });
  }

  window.MP_LOCALE_LINKS = { apply: apply };
})();
