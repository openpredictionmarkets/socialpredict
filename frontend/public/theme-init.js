(function () {
  var stored = null;
  try { stored = localStorage.getItem('sp-theme'); } catch (e) {}
  var pref = stored === 'light' || stored === 'dark' || stored === 'system' ? stored : 'dark';
  var theme = pref === 'system'
    ? (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
    : pref;
  var root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.style.colorScheme = theme;
})();
