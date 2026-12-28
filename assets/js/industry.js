/* ============================================================
   industry.js — окно «Отрасль → страны»: ТОП-10 поставщиков (импорт) или покупателей (экспорт)
   выбранной отрасли и строка «Остальные страны». Открывается по клику на отрасль.
   IndustryView.open({ ind, list, mode, where, year, years, get, note, sel })
     list  — [[ключ отрасли, название]] для переключателя; ind — ключ открытой отрасли
     mode  — 'm' импорт (поставщики) или 'x' экспорт (покупатели); where — «Казахстан», «Европейский союз» …
     get(ключ) → данные или Promise: { t: [$ по годам], n: [число стран], u: [$ — страна не раскрыта], r: [[страна, $ по годам]] }
     sel   — страна, которую подсветить
   ============================================================ */
(function () {
  'use strict';
  var U = window.Util, el = U.el;
  var HIDDEN = /^Прочие|nes$/i;                      // «Прочие партнёры», «Other Europe, nes» — страна не раскрыта
  var ALIAS = { 'Киргизия': 'Кыргызстан' };
  var dlg = null, turn = 0;

  function th(t, c, h) { return el('th', { class: c || null, text: t, 'data-hint': h || null }); }
  function td(c, k) { return el('td', k ? { class: k } : null, [c]); }
  function mln(v) { return v > 0 ? U.mln(v) : '—'; }
  function cap(s) { return s.charAt(0) + s.slice(1).toLowerCase(); }

  function box() {
    if (dlg) return dlg;
    dlg = el('dialog', { class: 'indv', 'aria-labelledby': 'indvTitle' });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });   // клик мимо окна
    dlg.addEventListener('close', function () { turn++; });
    document.body.appendChild(dlg);
    return dlg;
  }

  /* D — данные отрасли, k — номер года */
  function table(D, o, k) {
    var x = o.mode === 'x', yy = o.years, p = k - 1, t = D.t[k];
    var top = D.r.filter(function (r) { return r[k + 1] > 0; }).sort(function (a, b) { return b[k + 1] - a[k + 1]; }).slice(0, 10);
    if (!(t > 0) || !top.length) return el('p', { class: 'empty', text: 'По этой отрасли нет данных за ' + yy[k] + ' год.' });
    function rest(j) { return j < 0 ? 0 : Math.max(0, D.t[j] - (D.u[j] || 0) - top.reduce(function (s, r) { return s + r[j + 1]; }, 0)); }
    var mx = top[0][k + 1], b = el('tbody');
    function row(n, name, prev, cur, cls, bar) {
      return el('tr', cls ? { class: cls } : null, [td(n, 'indv__n'), td(name, 'name'),
        td(bar ? el('i', { class: 'indv__bar', style: 'width:' + Math.max(1, cur / mx * 100) + '%' }) : '', 'indv__barcell'),
        p >= 0 ? td(mln(prev), 'num indv__prev') : null, td(el('b', { text: mln(cur) }), 'num'),
        p >= 0 ? td(prev > 0 && cur > 0 ? U.deltaEl(prev, cur) : '—', 'num') : null,
        td(cur / t < 0.0005 && cur > 0 ? '<0,1%' : U.pct(cur / t), 'num')].filter(Boolean));
    }
    top.forEach(function (r, i) {
      b.appendChild(row(String(i + 1), r[0], r[k], r[k + 1], r[0] === 'Казахстан' ? 'is-kz' : r[0] === o.sel ? 'is-sel' : null, true));
    });
    var more = Math.max(0, D.n[k] - top.length), rs = rest(k);
    if (more && rs > 0) b.appendChild(row('', 'Остальные страны (' + more + ')', rest(p), rs, 'indv__rest'));
    if (D.u[k] > 0) {
      var ur = row('', 'Страна не раскрыта', p >= 0 ? D.u[p] : 0, D.u[k], 'indv__rest');
      ur.setAttribute('data-hint', 'Торговля, по которой статистика не называет страну-партнёра («Прочие партнёры»)');
      b.appendChild(ur);
    }
    b.appendChild(row('', 'Всего по отрасли', p >= 0 ? D.t[p] : 0, t, 'indv__total'));
    return el('table', { class: 'table' }, [
      el('thead', null, [el('tr', null, [th('#', 'indv__n'), th('Страна'), th('', 'indv__barcell'),
        p >= 0 ? th(yy[p] + ', млн $', 'num indv__prev') : null, th(yy[k] + ', млн $', 'num'),
        p >= 0 ? th('Δ ' + yy[k] + ' к ' + yy[p], 'num') : null,
        th('Доля', 'num', 'Доля страны в ' + (x ? 'экспорте' : 'импорте') + ' этой отрасли за ' + yy[k] + ' год')].filter(Boolean))]), b]);
  }

  function open(o) {
    var d = box(), x = o.mode === 'x', k = o.years.indexOf(o.year), key = String(o.ind);
    var body = el('div', { class: 'indv__body' }), title = el('h2', { class: 'indv__title', id: 'indvTitle' });
    var pick = el('select', { 'aria-label': 'Отрасль', onchange: function () { key = this.value; show(); } },
      o.list.map(function (i) { return el('option', { value: String(i[0]), text: i[1], selected: String(i[0]) === key }); }));
    function show() {
      var my = ++turn, name = o.list.filter(function (i) { return String(i[0]) === key; })[0][1];
      title.textContent = name + ': ' + (x ? 'куда везут' : 'откуда везут');
      body.replaceChildren(el('p', { class: 'empty', text: 'Загрузка…' }));
      Promise.resolve().then(function () { return o.get(key); }).then(function (D) {
        if (my === turn) body.replaceChildren(D ? table(D, o, k) : el('p', { class: 'empty', text: 'По этой отрасли нет данных.' }));
      }).catch(function (e) { if (my === turn) body.replaceChildren(el('p', { class: 'empty', text: e.message || 'Не удалось загрузить данные.' })); });
    }
    d.replaceChildren(el('div', { class: 'indv__head' }, [
      el('div', null, [title, el('p', { class: 'indv__sub', text: (x ? 'Экспорт' : 'Импорт') + ' · ' + o.where + ' · ' + o.year + ' год · ТОП-10 ' + (x ? 'покупателей' : 'поставщиков') + ' и остальные страны' })]),
      el('button', { type: 'button', class: 'indv__close', 'aria-label': 'Закрыть', text: '×', onclick: function () { d.close(); } })]),
      el('label', { class: 'indv__pick' }, ['Отрасль', pick]), body,
      o.note ? el('p', { class: 'indv__note', text: o.note }) : '');
    show();
    if (!d.open) d.showModal();
    d.scrollTop = 0;
  }

  /* список отраслей СВОД для переключателя: idx — номера отраслей в COMMON.IND */
  function names(idx) { return idx.map(function (i) { return [i, cap(COMMON.IND[i])]; }); }

  /* упакованная запись [n, u, [[№ страны, тыс. $ …]]] → данные окна; t — итоги отрасли, $ */
  function unpack(P, a, t) {
    return a && { t: t, n: a[0], u: a[1].map(function (v) { return v * 1e3; }),
      r: a[2].map(function (r) { return [P[r[0]]].concat(r.slice(1).map(function (v) { return v * 1e3; })); }) };
  }
  /* полный список [[страна, $ …]] → данные окна */
  function pack(rows, t) {
    var D = { t: t, n: t.map(function () { return 0; }), u: t.map(function () { return 0; }), r: [] };
    rows.forEach(function (r) {
      var hid = HIDDEN.test(r[0]);
      t.forEach(function (_, j) { if (r[j + 1] > 0) { if (hid) D.u[j] += r[j + 1]; else D.n[j]++; } });
      if (!hid) D.r.push([ALIAS[r[0]] || r[0]].concat(r.slice(1)));
    });
    return D;
  }

  var V = (document.currentScript && document.currentScript.src.split('v=')[1]) || '', wait = {};
  function load(src) {
    return wait[src] = wait[src] || new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = src + (V ? '?v=' + V : '');
      s.onload = ok; s.onerror = function () { delete wait[src]; no(new Error('Не удалось загрузить данные. Обновите страницу и попробуйте ещё раз.')); };
      document.head.appendChild(s);
    });
  }

  window.IndustryView = { open: open, names: names, unpack: unpack, pack: pack, load: load };
})();
