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


  // «Програма курсу»: позначки «Пройдено», загальний прогрес і «Продовжити з місця,
  // де зупинилися» (ТЗ п. 8). Пройдені заняття ставить lesson.js у localStorage (rp-done).
  function initCourseProgress() {
    var text = document.querySelector('[data-course-progress-text]');
    if (!text) return;
    var done;
    try { done = JSON.parse(load('rp-done') || '[]'); } catch (e) { done = []; }
    if (!Array.isArray(done)) done = [];
    var items = document.querySelectorAll('.lessons li[id]');
    var total = items.length, count = 0, next = null;
    items.forEach(function (li) {
      var isDone = done.indexOf(li.id) !== -1;
      if (isDone) {
        count++;
        var h = li.querySelector('h4');
        if (h && !h.querySelector('.done-badge')) {
          var badge = document.createElement('span');
          badge.className = 'done-badge';
          badge.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Пройдено';
          h.appendChild(badge);
        }
      } else if (!next) {
        next = li;
      }
    });
    var label = 'Пройдено ' + count + ' з ' + total + ' занять';
    text.textContent = 'Ваш прогрес: ' + label.charAt(0).toLowerCase() + label.slice(1);
    var bar = document.querySelector('[data-course-progress-bar]');
    if (bar) {
      bar.setAttribute('aria-label', label);
      bar.setAttribute('aria-valuenow', String(count));
      bar.setAttribute('aria-valuemax', String(total));
      var fill = bar.querySelector('span');
      if (fill) fill.style.width = (total ? Math.round(count / total * 100) : 0) + '%';
    }
    var btn = document.querySelector('[data-course-continue]');
    if (btn && count > 0) {
      if (next) {
        // Сторінка заняття, якщо вона вже є; інакше — опис заняття в програмі.
        var page = next.querySelector('.lesson-open a');
        btn.setAttribute('href', page ? page.getAttribute('href') : '#' + next.id);
        btn.textContent = 'Продовжити з місця, де зупинилися';
      } else {
        btn.setAttribute('href', '#modules-title');
        btn.textContent = 'Курс пройдено! Повторити заняття';
      }
    }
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

    initCourseProgress();
    syncControls();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
