/*
 * «Розумний помічник»: розмір шрифту «А А А», перемикач теми й меню на телефоні.
 * Вибір шрифту й теми запам’ятовується (ТЗ п. 7). Без сховища сторінка теж працює.
 */
(function () {
  var root = document.documentElement;
  var SIZES = ['normal', 'large', 'xlarge'];

  function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function save(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }

  // Тема й розмір шрифту ставимо одразу, щоб сторінка не блимала.
  var savedTheme = load('rp-theme');
  if (savedTheme === 'light' || savedTheme === 'dark') root.setAttribute('data-theme', savedTheme);
  var savedSize = load('rp-font-size');
  if (SIZES.indexOf(savedSize) > 0) root.setAttribute('data-font-size', savedSize);

  function currentTheme() {
    var t = root.getAttribute('data-theme');
    if (t) return t;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function syncControls() {
    var size = root.getAttribute('data-font-size') || 'normal';
    document.querySelectorAll('[data-font-size-option]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-font-size-option') === size));
    });
    var dark = currentTheme() === 'dark';
    document.querySelectorAll('.theme-toggle').forEach(function (b) {
      b.setAttribute('aria-label', dark ? 'Світла тема: увімкнути' : 'Темна тема: увімкнути');
    });
  }

  function init() {
    document.querySelectorAll('[data-font-size-option]').forEach(function (b) {
      b.addEventListener('click', function () {
        var size = b.getAttribute('data-font-size-option');
        if (size === 'normal') root.removeAttribute('data-font-size');
        else root.setAttribute('data-font-size', size);
        save('rp-font-size', size);
        syncControls();
      });
    });

    document.querySelectorAll('.theme-toggle').forEach(function (b) {
      b.addEventListener('click', function () {
        var next = currentTheme() === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        save('rp-theme', next);
        syncControls();
      });
    });

    // Меню на телефоні: відкривається кнопкою «Меню», закривається «Закрити» або Esc,
    // фокус повертається на кнопку «Меню» (ТЗ п. 9).
    var openBtn = document.querySelector('.menu-button');
    var panel = document.getElementById('menu');
    if (openBtn && panel) {
      var closeBtn = panel.querySelector('.menu-close');
      var open = function () {
        panel.hidden = false;
        openBtn.setAttribute('aria-expanded', 'true');
        document.body.style.overflow = 'hidden';
        closeBtn.focus();
      };
      var close = function () {
        panel.hidden = true;
        openBtn.setAttribute('aria-expanded', 'false');
        document.body.style.overflow = '';
        openBtn.focus();
      };
      openBtn.addEventListener('click', open);
      closeBtn.addEventListener('click', close);
      panel.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { close(); return; }
        if (e.key !== 'Tab') return;
        var items = panel.querySelectorAll('a[href], button:not([disabled])');
        var first = items[0], last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
      panel.querySelectorAll('.menu-nav a').forEach(function (a) {
        a.addEventListener('click', function () { if (a.getAttribute('href').charAt(0) === '#') close(); });
      });
    }

    syncControls();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
