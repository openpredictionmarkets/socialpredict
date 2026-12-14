// Apply the tour preference before paint. Storage can be unavailable in private mode.
(() => {
  let theme = 'dark';
  try { if (localStorage.getItem('sp-tour-theme') === 'light') theme = 'light'; } catch {}
  document.documentElement.dataset.theme = theme;
})();
