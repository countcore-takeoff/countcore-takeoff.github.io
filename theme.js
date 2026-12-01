// Runs before the page paints, so it opens in the right theme and language with no flash.
(function () {
  var theme = null, lang = null;
  try { theme = localStorage.getItem('cc-theme'); lang = localStorage.getItem('cc-lang'); } catch (e) { /* storage blocked */ }
  if (theme !== 'light' && theme !== 'dark') {
    theme = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  if (lang !== 'en' && lang !== 'ar') {
    lang = (navigator.language || '').toLowerCase().indexOf('ar') === 0 ? 'ar' : 'en';
  }
  var html = document.documentElement;
  html.setAttribute('data-theme', theme);
  html.lang = lang;
  html.dir = lang === 'ar' ? 'rtl' : 'ltr';

  // The site never runs inside another page's frame, where a hidden page could trick a click.
  // The host cannot send a frame header, so the page hides itself and tries to take the whole window.
  if (window.top !== window.self) {
    html.setAttribute('data-framed', '');
    try { window.top.location = window.self.location.href; } catch (e) { /* the framing page blocked it; the page stays hidden */ }
  }
})();
