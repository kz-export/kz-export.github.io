/* home_top30.js — заметный интерактивный блок ТОП-30 товаров на главной странице */
(function () {
  'use strict';
  var U = window.Util, el = U.el;
  var P = window.PROSPECTS, C = window.COMMON, SDB = window.SANCTIONS_DB || { codes: {}, protectionism: {} };
  var root = document.getElementById('homeTop30');
  if (!root || !P || !C) return;

  var H = {}, H4 = C.H4 || {};
  (C.H || []).forEach(function (h) { H[h[0]] = h; });
  var IND_SHORT = {
    0: 'Деревообработка и мебель', 1: 'Другие отрасли', 2: 'Лёгкая промышленность',
    3: 'Машиностроение', 4: 'Металлургия', 5: 'Нефтехимия', 6: 'Пищевая промышленность',
    7: 'Строительные товары', 8: 'Транспортные средства', 9: 'Фармацевтика', 10: 'Химическая промышленность'
  };

  var state = { mkt: 'ru', ind: 'all', showAll: false };

  function ruName(c) { return H4[c.slice(0, 4)] || (H[c] ? H[c][1] : c); }
  function mln(v) { return v ? U.mln(v) : '—'; }
  function getProt(cc, code) {
    var list = (SDB.protectionism && SDB.protectionism[cc]) || [];
    for (var i = 0; i < list.length; i++) if (code.indexOf(list[i][0]) === 0) return list[i];
    return null;
  }

  function render() {
    var mkt = state.mkt;
    var rows = [];
    if (mkt === 'ru' || mkt === 'uz') {
      rows = state.ind === 'all' ? P[mkt].top30_prosp : (P[mkt].by_ind[state.ind] || []);
    } else if (mkt === 'kz_exp') {
      rows = state.ind === 'all' ? P.kz_exp.top30_overall : (P.kz_exp.by_ind[state.ind] || []);
    } else {
      rows = state.ind === 'all' ? P.eu.top30_overall : (P.eu.by_ind[state.ind] || []);
    }

    var shown = state.showAll ? rows.slice(0, 30) : rows.slice(0, 10);

    var mktBar = el('div', { class: 'pr-pills', style: 'margin:0' }, [
      ['ru', 'Россия (перспективные)'],
      ['uz', 'Узбекистан (перспективные)'],
      ['kz_exp', 'Экспорт Казахстана'],
      ['eu', 'Европейский союз']
    ].map(function (m) {
      return el('button', {
        type: 'button',
        class: 'pr-pill' + (state.mkt === m[0] ? ' is-active' : ''),
        text: m[1],
        onclick: function () { state.mkt = m[0]; state.showAll = false; render(); }
      });
    }));

    var indSel = el('select', {
      style: 'font:inherit;font-size:13px;padding:6px 10px;border-radius:9px;border:1px solid var(--line);background:#fff',
      'aria-label': 'Отрасль для ТОП-30',
      onchange: function () { state.ind = this.value; render(); }
    }, [el('option', { value: 'all', selected: state.ind === 'all', text: 'Все отрасли (ТОП-30)' })].concat(
      [6, 4, 3, 10, 5, 7, 8, 2, 0, 9, 1].map(function (i) {
        return el('option', { value: String(i), selected: state.ind === String(i), text: IND_SHORT[i] });
      })
    ));

    var tbl = el('table', { class: 'pr-table' });
    var ths = (mkt === 'ru' || mkt === 'uz')
      ? ['#', 'HS6', 'Товар', 'Отрасль', 'Кат.', 'Импорт 2025, млн $', 'Китай 2025, млн $', 'КЗ 2025, млн $', 'Статус']
      : (mkt === 'kz_exp'
        ? ['#', 'HS6', 'Товар', 'Отрасль', 'Экспорт КЗ 2024, млн $', 'Экспорт КЗ 2025, млн $', 'Δ', 'Статус']
        : ['#', 'HS6', 'Товар', 'Отрасль', 'Импорт ЕС 2025, млн $', 'Китай→ЕС, млн $', 'КЗ→ЕС, млн $', 'Статус']);

    tbl.appendChild(el('thead', null, [el('tr', null, ths.map(function (t, idx) {
      var isNum = (mkt === 'ru' || mkt === 'uz') ? (idx >= 5 && idx <= 7) : (idx >= 4 && idx <= 6);
      return el('th', { class: isNum ? 'num' : null, text: t });
    }))]));

    var tb = el('tbody');
    var cc = mkt === 'ru' ? '643' : (mkt === 'uz' ? '860' : null);
    shown.forEach(function (r, i) {
      var code = r[0];
      var sanc = SDB.codes[code];
      var prot = cc ? getProt(cc, code) : null;
      var badge = el('div', { class: 'cell-flags' });
      if (sanc && !(prot && sanc[0] === 'med')) badge.appendChild(el('span', { class: 'b-flag ' + (sanc[0] === 'high' ? 'b-flag--sanc-high' : 'b-flag--sanc-med'), 'data-hint': sanc[1] + ' · ' + sanc[2] + ' — ' + sanc[3], text: (/CHPL/.test(sanc[1] + sanc[2]) ? 'Риск вторичных санкций ЕС' : (sanc[0] === 'med' ? 'Санкции ЕС/США против РФ и РБ' : 'Резерв: ' + sanc[1])) }));
      if (prot) badge.appendChild(el('span', { class: 'b-flag b-flag--prot-high', 'data-hint': prot[2] + ' — ' + prot[3] + (sanc ? ' Также санкции ЕС/США: ' + sanc[2] + ' — ' + sanc[3] : ''), text: 'Протекционистская политика ' + ({ '643': 'России', '860': 'Узбекистана', '112': 'Беларуси' }[cc] || 'страны-импортёра') }));
      if (sanc && !prot && sanc[0] === 'med' && (cc === '643' || cc === '112')) badge.appendChild(el('span', { class: 'b-flag b-flag--prot-high', 'data-hint': 'Основание: ограничения ЕС и США на поставки в РФ и РБ. ' + sanc[2] + ' — ' + sanc[3], text: 'Протекционистская политика ' + (cc === '643' ? 'России' : 'Беларуси') }));
      if (!sanc && !prot) badge.appendChild(el('span', { class: 'b-flag b-flag--ok', text: 'Открыто' }));

      if (mkt === 'ru' || mkt === 'uz') {
        var catLbl = r[2] === 'V' ? 'C' : (r[2] === 'A' ? 'A' : (r[2] === 'B' ? 'B' : 'D'));
        tb.appendChild(el('tr', null, [
          el('td', { class: 'small', text: String(i + 1) }),
          el('td', null, [el('a', { class: 'code', href: 'markets.html?hs=' + code, text: code })]),
          el('td', { class: 'cell-name' }, [el('div', { class: 'cell-name__ru', text: ruName(code) })]),
          el('td', { class: 'small', text: IND_SHORT[r[1]] || '—' }),
          el('td', null, [el('span', { class: 'b-cat b-cat--' + r[2], text: catLbl })]),
          el('td', { class: 'num' }, [el('b', { text: mln(r[5]) })]),
          el('td', { class: 'num', text: mln(r[6]) }),
          el('td', { class: 'num', text: mln(r[7]) }),
          el('td', null, [badge])
        ]));
      } else if (mkt === 'kz_exp') {
        tb.appendChild(el('tr', null, [
          el('td', { class: 'small', text: String(i + 1) }),
          el('td', null, [el('a', { class: 'code', href: 'markets.html?hs=' + code, text: code })]),
          el('td', { class: 'cell-name' }, [el('div', { class: 'cell-name__ru', text: ruName(code) })]),
          el('td', { class: 'small', text: IND_SHORT[r[1]] || '—' }),
          el('td', { class: 'num', text: mln(r[3]) }),
          el('td', { class: 'num' }, [el('b', { text: mln(r[4]) })]),
          el('td', { class: 'num' }, [U.deltaEl(r[3], r[4])]),
          el('td', null, [badge])
        ]));
      } else {
        tb.appendChild(el('tr', null, [
          el('td', { class: 'small', text: String(i + 1) }),
          el('td', null, [el('a', { class: 'code', href: 'markets.html?hs=' + code, text: code })]),
          el('td', { class: 'cell-name' }, [el('div', { class: 'cell-name__ru', text: ruName(code) })]),
          el('td', { class: 'small', text: IND_SHORT[r[1]] || '—' }),
          el('td', { class: 'num' }, [el('b', { text: mln(r[4]) })]),
          el('td', { class: 'num', text: mln(r[5]) }),
          el('td', { class: 'num', text: mln(r[6]) }),
          el('td', null, [badge])
        ]));
      }
    });
    tbl.appendChild(tb);

    var toggleBtn = el('button', {
      type: 'button', class: 'btn btn--outline btn--sm',
      text: state.showAll ? 'Свернуть до ТОП-10' : 'Показать все ' + Math.min(30, rows.length) + ' позиций',
      onclick: function () { state.showAll = !state.showAll; render(); }
    });

    var quickLinks = el('div', { style: 'display:flex;flex-wrap:wrap;gap:8px' }, [
      el('a', { class: 'btn btn--sm', href: 'prospects.html?tab=top30&mkt=' + mkt + '&ind=' + state.ind, text: 'Открыть полный ТОП-30 по отраслям →' }),
      el('a', { class: 'btn btn--outline btn--sm', href: 'prospects.html?tab=ru', text: 'Рынок РФ' }),
      el('a', { class: 'btn btn--outline btn--sm', href: 'prospects.html?tab=uz', text: 'Рынок Узбекистана' }),
      el('a', { class: 'btn btn--outline btn--sm', href: 'prospects.html?tab=china_sub', text: 'Замещение Китая' }),
      el('a', { class: 'btn btn--outline btn--sm', href: 'prospects.html?tab=china_eu', text: 'КНР → РК → ЕС' }),
      el('a', { class: 'btn btn--outline btn--sm', href: 'prospects.html?tab=fish', text: 'Рыбное филе (0304)' })
    ]);

    root.replaceChildren(
      el('div', { class: 'top30-home__head' }, [
        el('div', null, [
          el('h2', { text: 'ТОП-30 перспективных товаров и по отраслям' }),
          el('div', { class: 'top30-home__sub', text: 'Быстрый просмотр конкретных товарных позиций HS6 по России, Узбекистану, экспорту Казахстана и ЕС-27 (с учётом Китая, санкционного резерва и протекционизма)' })
        ]),
        toggleBtn
      ]),
      el('div', { class: 'top30-home__controls' }, [mktBar, indSel]),
      el('div', { class: 'pr-table-wrap' }, [tbl]),
      el('div', { class: 'top30-home__foot' }, [
        el('span', { class: 'small', text: 'Показано ' + shown.length + ' из ' + Math.min(30, rows.length) + ' позиций ТОП-30' }),
        quickLinks
      ])
    );
  }

  render();
})();
