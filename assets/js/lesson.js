/*
 * «Розумний помічник»: кнопки сторінки заняття (ТЗ п. 4 і 8).
 * «Скопіювати», міні-тест, «Позначити як пройдене», меню занять, «Чи було заняття корисним?».
 * Прогрес гостя зберігається в браузері (localStorage, ключ rp-done).
 * На WordPress це замінить плагін із входом і синхронізацією між пристроями.
 */
(function () {
  function load(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  function save(key, value) { try { localStorage.setItem(key, value); } catch (e) {} }

  function doneList() {
    try { var v = JSON.parse(load('rp-done') || '[]'); return Array.isArray(v) ? v : []; }
    catch (e) { return []; }
  }

  var CHECK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  // ---------- «Скопіювати» → «Скопійовано!» ----------
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      document.body.removeChild(ta);
      ok ? resolve() : reject();
    });
  }

  function initCopy() {
    document.querySelectorAll('.prompt .copy').forEach(function (btn) {
      var label = btn.querySelector('.copy-label');
      var timer;
      btn.addEventListener('click', function () {
        var pre = btn.closest('.prompt').querySelector('pre');
        copyText(pre.textContent).then(function () {
          label.textContent = 'Скопійовано!';
          btn.classList.add('is-done');
        }, function () {
          label.textContent = 'Не вдалося. Виділіть текст і скопіюйте вручну';
        });
        clearTimeout(timer);
        timer = setTimeout(function () {
          label.textContent = 'Скопіювати';
          btn.classList.remove('is-done');
        }, 3000);
      });
      // Програма зачитування почує зміну напису.
      label.setAttribute('aria-live', 'polite');
    });
  }

  // ---------- Міні-тест ----------
  function initQuiz() {
    var quiz = document.querySelector('.quiz');
    if (!quiz) return;
    var result = quiz.querySelector('.quiz-result');

    function clearMarks(q) {
      q.querySelectorAll('.opt').forEach(function (o) {
        o.classList.remove('is-correct', 'is-wrong');
        var v = o.querySelector('.verdict');
        if (v) v.remove();
      });
      q.querySelector('.explain').hidden = true;
    }

    quiz.querySelectorAll('.q').forEach(function (q) {
      q.addEventListener('change', function () { clearMarks(q); result.textContent = ''; });
    });

    quiz.querySelector('.quiz-check').addEventListener('click', function () {
      var qs = quiz.querySelectorAll('.q');
      var right = 0, answered = 0;
      qs.forEach(function (q) {
        clearMarks(q);
        var chosen = q.querySelector('input:checked');
        if (!chosen) return;
        answered++;
        var opt = chosen.closest('.opt');
        var ok = chosen.value === 'ok';
        if (ok) right++;
        opt.classList.add(ok ? 'is-correct' : 'is-wrong');
        var v = document.createElement('span');
        v.className = 'verdict';
        v.innerHTML = ok ? CHECK + 'Правильно'
          : '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>Не зовсім';
        opt.appendChild(v);
        q.querySelector('.explain').hidden = false;
      });
      if (answered < qs.length) {
        result.textContent = 'Оберіть відповідь на кожне питання: відповіли на ' + answered + ' з ' + qs.length + '.';
      } else if (right === qs.length) {
        result.textContent = 'Усі ' + qs.length + ' відповіді правильні. Чудово!';
      } else {
        result.textContent = 'Правильних відповідей: ' + right + ' з ' + qs.length + '. Прочитайте пояснення й спробуйте ще раз — це нормально.';
      }
    });
  }

  // ---------- Прогрес: меню занять і «Позначити як пройдене» ----------
  function renderProgress() {
    var done = doneList();
    var items = document.querySelectorAll('.lesson-list [data-lesson]');
    var count = 0;
    items.forEach(function (li, i) {
      var isDone = done.indexOf(li.getAttribute('data-lesson')) !== -1;
      if (isDone) count++;
      li.classList.toggle('is-done', isDone);
      var n = li.querySelector('.n');
      n.innerHTML = isDone ? '<svg class="ico" viewBox="0 0 24 24" role="img" aria-label="пройдено"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : String(i + 1);
    });
    var text = document.querySelector('[data-progress-text]');
    if (text) text.textContent = 'Пройдено ' + count + ' з ' + items.length + ' занять';
    document.querySelectorAll('.lesson-aside .lesson-steps i').forEach(function (bar, i) {
      bar.classList.toggle('on', i < count);
    });
  }

  function initMark() {
    var btn = document.querySelector('.mark[data-lesson-id]');
    if (!btn) return;
    var id = btn.getAttribute('data-lesson-id');
    var note = document.querySelector('.done-note-inner');

    function sync(announce) {
      var isDone = doneList().indexOf(id) !== -1;
      btn.setAttribute('aria-pressed', String(isDone));
      if (note) note.hidden = !(isDone && announce);
      renderProgress();
    }

    btn.addEventListener('click', function () {
      var done = doneList();
      var i = done.indexOf(id);
      if (i === -1) done.push(id); else done.splice(i, 1);
      save('rp-done', JSON.stringify(done));
      sync(true);
    });
    sync(false);
  }

  // ---------- Меню занять на телефоні: висувна панель ----------
  function initDrawer() {
    var openBtn = document.querySelector('.drawer-btn');
    var panel = document.getElementById('lesson-menu');
    if (!openBtn || !panel) return;
    var closeBtn = panel.querySelector('.lesson-menu-close');

    function open() {
      panel.classList.add('is-open');
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-modal', 'true');
      openBtn.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      closeBtn.focus();
    }
    function close() {
      panel.classList.remove('is-open');
      panel.removeAttribute('role');
      panel.removeAttribute('aria-modal');
      openBtn.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      openBtn.focus();
    }
    openBtn.addEventListener('click', open);
    closeBtn.addEventListener('click', close);
    panel.addEventListener('keydown', function (e) {
      if (!panel.classList.contains('is-open')) return;
      if (e.key === 'Escape') { close(); return; }
      if (e.key !== 'Tab') return;
      var items = panel.querySelectorAll('a[href], button:not([disabled])');
      var first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    // Якщо екран розширили до комп’ютерного, панель закриваємо.
    if (window.matchMedia) {
      var mq = window.matchMedia('(min-width: 1024px)');
      var onChange = function () { if (mq.matches && panel.classList.contains('is-open')) close(); };
      if (mq.addEventListener) mq.addEventListener('change', onChange); else if (mq.addListener) mq.addListener(onChange);
    }
  }

  // ---------- «Чи було заняття корисним?» ----------
  function initFeedback() {
    var box = document.querySelector('.feedback');
    if (!box) return;
    var result = box.querySelector('.feedback-result');
    var mark = document.querySelector('[data-lesson-id]');
    var lessonId = mark ? mark.getAttribute('data-lesson-id') : location.pathname;
    box.querySelectorAll('[data-feedback]').forEach(function (b) {
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', function () {
        box.querySelectorAll('[data-feedback]').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
        var all;
        try { all = JSON.parse(load('rp-feedback') || '{}'); } catch (e) { all = {}; }
        all[lessonId] = b.getAttribute('data-feedback');
        save('rp-feedback', JSON.stringify(all));
        result.textContent = b.getAttribute('data-feedback') === 'yes'
          ? 'Дякуємо! Раді, що заняття стало в пригоді.'
          : 'Дякуємо за чесність! Ми допрацюємо це заняття, щоб воно стало зрозумілішим.';
      });
    });
  }

  // Останнє відкрите заняття: «Програма курсу» покаже кнопку повернення саме до нього.
  function rememberLesson() {
    var btn = document.querySelector('.mark[data-lesson-id]');
    if (btn) save('rp-last', btn.getAttribute('data-lesson-id'));
  }

  function init() {
    rememberLesson();
    initCopy();
    initQuiz();
    initMark();
    initDrawer();
    initFeedback();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
