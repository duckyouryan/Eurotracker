(function () {
  var KEY = 'flutter.smart_bookmarks', FRESH = 1800000;
  var API = 'https://evropochta.by/mvc/application/ops/tracking/', PROXY = 'api.php';
  var LOAD = 'Не удалось загрузить данные. Проверьте соединение';
  var LATE = 'Превышено время ожидания ответа от сайта';
  var STALE = 'Показаны сохранённые данные';
  var WRONG = 'Неправильный трек-номер';
  var DANGER = '#d64545';
  var ARRIVED = 'Почтовое отправление прибыло для выдачи', GIVEN = 'Почтовое отправление выдано';
  var WORDS = { done: 'Получено', ready: 'Можно забрать', truck: 'В пути' };
  var GLYPHS = { done: 'done', ready: 'box', truck: 'truck' };
  var ICONS = {
    info: '<path d="M235.0 149.0H277.0V192.0H235.0V149.0ZM235.0 235.0H277.0V363.0H235.0V235.0ZM256.0 43.0C138.0 43.0 43.0 138.0 43.0 256.0C43.0 374.0 138.0 469.0 256.0 469.0C374.0 469.0 469.0 374.0 469.0 256.0C469.0 138.0 374.0 43.0 256.0 43.0ZM256.0 427.0C162.0 427.0 85.0 350.0 85.0 256.0C85.0 162.0 162.0 85.0 256.0 85.0C350.0 85.0 427.0 162.0 427.0 256.0C427.0 350.0 350.0 427.0 256.0 427.0Z"/>',
    refresh: '<path d="M377.0 135.0C346.0 105.0 303.0 85.0 256.0 85.0C162.0 85.0 86.0 162.0 86.0 256.0C86.0 350.0 162.0 427.0 256.0 427.0C336.0 427.0 402.0 372.0 421.0 299.0H377.0C359.0 348.0 312.0 384.0 256.0 384.0C185.0 384.0 128.0 327.0 128.0 256.0C128.0 185.0 185.0 128.0 256.0 128.0C291.0 128.0 323.0 143.0 346.0 166.0L277.0 235.0H427.0V85.0L377.0 135.0Z"/>',
    plus: '<path d="M405.0 277.0H277.0V405.0H235.0V277.0H107.0V235.0H235.0V107.0H277.0V235.0H405.0V277.0Z"/>',
    back: '<path d="M329.0 158.0 299.0 128.0 171.0 256.0 299.0 384.0 329.0 354.0 231.0 256.0 329.0 158.0Z"/>',
    copy: '<path d="M341.0 21.0H85.0C62.0 21.0 43.0 41.0 43.0 64.0V363.0H85.0V64.0H341.0V21.0ZM405.0 107.0H171.0C147.0 107.0 128.0 126.0 128.0 149.0V448.0C128.0 471.0 147.0 491.0 171.0 491.0H405.0C429.0 491.0 448.0 471.0 448.0 448.0V149.0C448.0 126.0 429.0 107.0 405.0 107.0ZM405.0 448.0H171.0V149.0H405.0V448.0Z"/>',
    more: '<path d="M256.0 171.0C279.0 171.0 299.0 151.0 299.0 128.0C299.0 105.0 279.0 85.0 256.0 85.0C233.0 85.0 213.0 105.0 213.0 128.0C213.0 151.0 233.0 171.0 256.0 171.0ZM256.0 213.0C233.0 213.0 213.0 233.0 213.0 256.0C213.0 279.0 233.0 299.0 256.0 299.0C279.0 299.0 299.0 279.0 299.0 256.0C299.0 233.0 279.0 213.0 256.0 213.0ZM256.0 341.0C233.0 341.0 213.0 361.0 213.0 384.0C213.0 407.0 233.0 427.0 256.0 427.0C279.0 427.0 299.0 407.0 299.0 384.0C299.0 361.0 279.0 341.0 256.0 341.0Z"/>',
    trash: '<path d="M341.0 192.0V405.0H171.0V192.0H341.0ZM309.0 64.0H203.0L181.0 85.0H107.0V128.0H405.0V85.0H331.0L309.0 64.0ZM384.0 149.0H128.0V405.0C128.0 429.0 147.0 448.0 171.0 448.0H341.0C365.0 448.0 384.0 429.0 384.0 405.0V149.0Z"/>',
    search: '<path d="M331.0 299.0H314.0L308.0 293.0C329.0 269.0 341.0 237.0 341.0 203.0C341.0 126.0 279.0 64.0 203.0 64.0C126.0 64.0 64.0 126.0 64.0 203.0C64.0 279.0 126.0 341.0 203.0 341.0C237.0 341.0 269.0 329.0 293.0 308.0L299.0 314.0V331.0L405.0 437.0L437.0 405.0L331.0 299.0ZM203.0 299.0C150.0 299.0 107.0 256.0 107.0 203.0C107.0 150.0 150.0 107.0 203.0 107.0C256.0 107.0 299.0 150.0 299.0 203.0C299.0 256.0 256.0 299.0 203.0 299.0Z"/>',
    close: '<path d="M405.0 137.0 375.0 107.0 256.0 226.0 137.0 107.0 107.0 137.0 226.0 256.0 107.0 375.0 137.0 405.0 256.0 286.0 375.0 405.0 405.0 375.0 286.0 256.0 405.0 137.0Z"/>',
    star: '<path d="M469.0 197.0 316.0 184.0 256.0 43.0 196.0 184.0 43.0 197.0 159.0 298.0 124.0 448.0 256.0 368.0 388.0 448.0 353.0 298.0 469.0 197.0ZM256.0 329.0 176.0 377.0 197.0 286.0 126.0 224.0 220.0 216.0 256.0 130.0 292.0 216.0 386.0 224.0 315.0 286.0 336.0 377.0 256.0 329.0Z"/>',
    starfill: '<path d="M256.0 368.0 124.0 448.0 159.0 298.0 43.0 197.0 196.0 184.0 256.0 43.0 316.0 184.0 469.0 197.0 353.0 298.0 388.0 448.0Z"/>',
    truck: '<path d="M427.0 171.0H363.0V85.0H64.0C41.0 85.0 21.0 105.0 21.0 128.0V363.0H64.0C64.0 398.0 93.0 427.0 128.0 427.0C163.0 427.0 192.0 398.0 192.0 363.0H320.0C320.0 398.0 349.0 427.0 384.0 427.0C419.0 427.0 448.0 398.0 448.0 363.0H491.0V256.0L427.0 171.0ZM416.0 203.0 458.0 256.0H363.0V203.0H416.0ZM128.0 384.0C116.0 384.0 107.0 374.0 107.0 363.0C107.0 351.0 116.0 341.0 128.0 341.0C140.0 341.0 149.0 351.0 149.0 363.0C149.0 374.0 140.0 384.0 128.0 384.0ZM175.0 320.0C164.0 307.0 147.0 299.0 128.0 299.0C109.0 299.0 92.0 307.0 81.0 320.0H64.0V128.0H320.0V320.0H175.0ZM384.0 384.0C372.0 384.0 363.0 374.0 363.0 363.0C363.0 351.0 372.0 341.0 384.0 341.0C396.0 341.0 405.0 351.0 405.0 363.0C405.0 374.0 396.0 384.0 384.0 384.0Z"/>',
    box: '<path d="M427.0 43.0H85.0C64.0 43.0 43.0 62.0 43.0 85.0V150.0C43.0 165.0 52.0 178.0 64.0 186.0V427.0C64.0 450.0 87.0 469.0 107.0 469.0H405.0C425.0 469.0 448.0 450.0 448.0 427.0V186.0C460.0 178.0 469.0 165.0 469.0 150.0V85.0C469.0 62.0 448.0 43.0 427.0 43.0ZM405.0 427.0H107.0V192.0H405.0V427.0ZM427.0 149.0H85.0V85.0H427.0V149.0ZM192.0 256.0H320.0V299.0H192.0V256.0Z"/>',
    done: '<path d="M256.0 43.0C138.0 43.0 43.0 138.0 43.0 256.0C43.0 374.0 138.0 469.0 256.0 469.0C374.0 469.0 469.0 374.0 469.0 256.0C469.0 138.0 374.0 43.0 256.0 43.0ZM256.0 427.0C162.0 427.0 85.0 350.0 85.0 256.0C85.0 162.0 162.0 85.0 256.0 85.0C350.0 85.0 427.0 162.0 427.0 256.0C427.0 350.0 350.0 427.0 256.0 427.0ZM354.0 162.0 213.0 302.0 158.0 247.0 128.0 277.0 213.0 363.0 384.0 192.0 354.0 162.0Z"/>',
    warn: '<path d="M235.0 320.0H277.0V363.0H235.0V320.0ZM235.0 149.0H277.0V277.0H235.0V149.0ZM256.0 43.0C138.0 43.0 43.0 138.0 43.0 256.0C43.0 374.0 138.0 469.0 256.0 469.0C374.0 469.0 469.0 374.0 469.0 256.0C469.0 138.0 374.0 43.0 256.0 43.0ZM256.0 427.0C162.0 427.0 85.0 350.0 85.0 256.0C85.0 162.0 162.0 85.0 256.0 85.0C350.0 85.0 427.0 162.0 427.0 256.0C427.0 350.0 350.0 427.0 256.0 427.0Z"/>'
  };
  var marks = [], state = null, moved = false, busy = false, sticky = null;

  function byId(id) { return document.getElementById(id); }
  function trim(s) { return String(s).replace(/^\s+|\s+$/g, ''); }
  function svg(name) { return '<svg viewBox="0 0 512 512">' + ICONS[name] + '</svg>'; }
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.appendChild(document.createTextNode(text));
    return node;
  }
  function icon(name, cls) {
    var node = el('span', cls);
    node.innerHTML = svg(name);
    return node;
  }
  function flag(node, cls, on) {
    var list = (' ' + node.className + ' ').replace(' ' + cls + ' ', ' ');
    node.className = trim(on ? list + cls : list);
  }
  function unstick() {
    if (sticky) sticky.close();
    sticky = null;
  }
  function snack(text, bad, retry) {
    var options = { text: text, tint: bad ? DANGER : '', host: document.querySelector('.kit-app') }, toast;
    if (retry) {
      options.actions = [
        { run: retry, icon: svg('refresh'), label: 'Повторить' },
        { run: kit.toast.close, icon: svg('close') }
      ];
    }
    toast = kit.toast.show(options);
    if (retry) sticky = toast;
  }

  function read() {
    var raw, parcel, i;
    try {
      raw = JSON.parse(window.localStorage.getItem(KEY) || '[]');
      for (i = 0; i < raw.length; i++) {
        try {
          parcel = JSON.parse(raw[i]);
          if (parcel.trackNumber) {
            parcel.events = parcel.events || [];
            marks.push(parcel);
          }
        } catch (skip) {}
      }
    } catch (e) { snack('Не удалось прочитать закладки', true); }
  }
  function save() {
    var out = [], i;
    for (i = 0; i < marks.length; i++) out.push(JSON.stringify(marks[i]));
    try {
      window.localStorage.setItem(KEY, JSON.stringify(out));
      return true;
    } catch (e) {
      snack('Не удалось сохранить закладки', true);
      return false;
    }
  }
  function indexOf(number) {
    for (var i = 0; i < marks.length; i++) if (marks[i].trackNumber === number) return i;
    return -1;
  }
  function find(number) { return marks[indexOf(number)] || null; }
  function add(parcel) {
    remove(parcel.trackNumber, true);
    marks.unshift(parcel);
    return save();
  }
  function remove(number, keep) {
    var i = indexOf(number);
    if (i >= 0) marks.splice(i, 1);
    return keep || save();
  }

  function request(url, done) {
    var over = false, xhr;
    function finish(text, late) {
      if (over) return;
      over = true;
      clearTimeout(timer);
      done(text, late);
    }
    var timer = setTimeout(function () {
      finish(null, true);
      if (xhr) xhr.abort();
    }, 20000);
    try {
      if (/^https:/.test(url) && window.XDomainRequest && !('withCredentials' in new XMLHttpRequest())) {
        xhr = new window.XDomainRequest();
        xhr.onload = function () { finish(xhr.responseText); };
        xhr.onerror = xhr.ontimeout = function () { finish(null); };
        xhr.onprogress = function () {};
        xhr.open('GET', url);
        setTimeout(function () {
          try { xhr.send(); } catch (e) { finish(null); }
        }, 0);
      } else {
        xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.onreadystatechange = function () {
          if (xhr.readyState === 4) finish(xhr.status === 200 ? xhr.responseText : null);
        };
        xhr.send(null);
      }
    } catch (e) {
      setTimeout(function () { finish(null); }, 0);
    }
  }
  function plain(html) {
    var box = document.createElement('div');
    box.innerHTML = String(html || '').replace(/<[^>]*>/g, '').replace(/</g, '&lt;');
    return trim(box.textContent || box.innerText || '');
  }
  function parse(data, done) {
    var events = [], parts, comment, i;
    if (Object.prototype.toString.call(data) === '[object Array]') {
      for (i = 0; i < data.length; i++) {
        if (!data[i]) continue;
        parts = trim(data[i].timeX || '').split(/\s+/);
        comment = plain(data[i].client_info);
        if (comment || parts[0]) events.push({ date: parts[0], time: parts[1] || '', comment: comment });
      }
      return events.length ? done(null, events) : done(WRONG);
    }
    if (data && data.Error) {
      return done(Number(data.Error) === 100 ? data.ErrorDescription || 'Укажите номер отправления' : WRONG);
    }
    done(LOAD);
  }
  function fetchTracking(number, done) {
    var query = '?number=' + encodeURIComponent(number.replace(/\s+/g, '')) + '&_=' + new Date().getTime();
    function attempt(url, fail) {
      request(url + query, function (text, late) {
        var data = null;
        try { data = JSON.parse(text); } catch (e) {}
        if (data && (data.length !== undefined || data.Error)) parse(data, done);
        else fail(late);
      });
    }
    attempt(API, function () {
      attempt(PROXY, function (late) { done(late ? LATE : LOAD); });
    });
  }
  function load(number, force, done) {
    var saved = find(number);
    if (!force && saved && saved.events.length && new Date().getTime() - saved.lastChecked < FRESH) {
      return done(null, saved);
    }
    fetchTracking(number, function (error, events) {
      var parcel, i;
      if (error) return done(error);
      parcel = { trackNumber: number, lastStatus: events[0].comment, lastChecked: new Date().getTime(), events: events };
      i = indexOf(number);
      if (i >= 0) {
        marks[i] = parcel;
        save();
      }
      done(null, parcel);
    });
  }

  function kind(comment) {
    comment = String(comment);
    return comment.indexOf(GIVEN) >= 0 ? 'done' : comment.indexOf(ARRIVED) >= 0 ? 'ready' : 'truck';
  }
  function two(n) { return n < 10 ? '0' + n : String(n); }
  function day(d) { return two(d.getDate()) + '.' + two(d.getMonth() + 1); }
  function clock(d) { return two(d.getHours()) + ':' + two(d.getMinutes()); }
  function stamp(ms) {
    var d = new Date(ms);
    return day(d) + '.' + d.getFullYear() + ' в ' + clock(d);
  }
  function brief(ms) {
    var d = new Date(ms);
    return d.toDateString() === new Date().toDateString() ? clock(d) : day(d);
  }

  function dmy(date) { return String(date).replace(/^(\d{4})-(\d\d)-(\d\d)$/, '$3.$2.$1'); }
  function hm(time) { return String(time).replace(/^(\d\d?:\d\d):\d\d.*$/, '$1'); }

  function center(child, cls) {
    var fill = el('div', 'fill'), box = el('div', 'msg' + (cls ? ' ' + cls : ''));
    if (child) box.appendChild(child);
    fill.appendChild(box);
    return fill;
  }
  function message(name, text, cls) {
    var fill = center(icon(name, 'big'), cls);
    fill.firstChild.appendChild(el('b', '', text));
    return fill;
  }
  function spinner() {
    var ring = el('div', 'spin'), box = center(ring), angle = 0;
    box.firstChild.appendChild(el('div', '', 'Загружаем данные…'));
    var timer = setInterval(function () {
      if (!document.body.contains(box)) return clearInterval(timer);
      angle = (angle + 15) % 360;
      ring.style.webkitTransform = ring.style.msTransform = ring.style.transform = 'rotate(' + angle + 'deg)';
    }, 40);
    return box;
  }
  function details(box, parcel) {
    var events = parcel.events, type = kind(events[0].comment), i, date, group, row;
    var head = el('div', 'sum ' + type), inner = el('div', 'sum-in'), cell = el('div', 'sum-cell'), hist = el('div', 'hist');
    var title = el('div', 'sum-title');
    title.appendChild(el('span', 'kit-title', WORDS[type]));
    title.appendChild(el('small', '', 'Обновлено ' + stamp(parcel.lastChecked)));
    cell.appendChild(title);
    cell.appendChild(el('p', '', events[0].comment));
    inner.appendChild(cell);
    head.appendChild(icon(GLYPHS[type], 'st'));
    head.appendChild(inner);
    for (i = 0; i < events.length; i++) {
      if (!group || events[i].date !== date) {
        date = events[i].date;
        group = el('div', 'kit-list kit-grouped');
        if (date) group.appendChild(el('div', 'kit-list-header', dmy(date)));
        hist.appendChild(group);
      }
      row = el('div', 'ev');
      row.appendChild(el('span', 'time', hm(events[i].time)));
      row.appendChild(el('div', 'note', events[i].comment));
      group.appendChild(row);
    }
    box.appendChild(head);
    box.appendChild(hist);
  }

  function drawHome() {
    var box = byId('list'), i, p, row, top, fill, button, label;
    box.innerHTML = '';
    flag(byId('add'), 'kit-hidden', !marks.length);
    flag(byId('s-none').querySelector('.fill'), 'kit-hidden', !marks.length);
    if (!marks.length) {
      fill = message('box', 'Отправлений пока нет');
      button = el('a', 'kit-btn kit-prominent');
      button.href = '#add';
      button.innerHTML = svg('plus');
      label = el('span', '', 'Добавить');
      button.appendChild(label);
      fill.firstChild.appendChild(button);
      box.appendChild(fill);
      return;
    }
    fill = el('div', 'kit-list');
    for (i = 0; i < marks.length; i++) {
      p = marks[i];
      row = el('a', 'kit-list-item p');
      row.href = '#p/' + encodeURIComponent(p.trackNumber);
      row.title = 'Последнее обновление: ' + stamp(p.lastChecked);
      top = el('div', 'top');
      top.appendChild(el('b', '', p.trackNumber));
      top.appendChild(el('span', 'when', brief(p.lastChecked)));
      row.appendChild(top);
      row.appendChild(el('div', 'text', String(p.lastStatus).indexOf(ARRIVED) === 0 ? ARRIVED : p.lastStatus));
      fill.appendChild(row);
    }
    box.appendChild(fill);
  }
  function searched() { return !!state.number && state.number === trim(byId('number').value); }
  function drawTools() {
    var match = searched(), loaded = match && !!state.parcel && !state.loading;
    var star = byId('star'), clear = byId('clear'), go = byId('go'), marked = loaded && !!find(state.number);
    flag(star, 'kit-hidden', !loaded);
    flag(star, 'starred', marked);
    star.innerHTML = svg(marked ? 'starfill' : 'star');
    flag(clear, 'kit-hidden', !match);
    clear.disabled = state.loading;
    byId('field').className = 'kit-field-group kit-actions-' + (loaded ? 2 : match ? 1 : 0);
    go.innerHTML = svg(match ? 'refresh' : 'search');
    go.title = match ? 'Обновить' : 'Найти';
    go.disabled = state.loading;
  }
  function draw() {
    var box;
    drawHome();
    if (state.view === 'add' || state.view === 'item') {
      box = byId(state.view + '-result');
      box.innerHTML = '';
      if (state.loading) box.appendChild(spinner());
      else if (state.parcel) details(box, state.parcel);
      else if (state.error) box.appendChild(message('warn', state.error, 'bad'));
      else box.appendChild(message('search', 'Введите трек-номер'));
    }
    if (state.view === 'add') drawTools();
    kit.layout();
  }
  function run(screen, force) {
    unstick();
    screen.loading = true;
    draw();
    load(screen.number, force, function (error, parcel) {
      var saved;
      if (state !== screen) return;
      screen.loading = false;
      if (parcel) {
        screen.parcel = parcel;
        screen.error = null;
      } else {
        saved = screen.parcel || find(screen.number);
        if (saved && saved.events.length) {
          screen.parcel = saved;
          snack(STALE, true, function () { if (state === screen && !screen.loading) run(screen, true); });
        } else screen.error = error;
      }
      draw();
    });
  }

  function open(view, number) {
    var names = ['home', 'add', 'item', 'about'], i;
    for (i = 0; i < names.length; i++) flag(byId('s-' + names[i]), i ? 'kit-hidden' : 'app-off', names[i] !== view);
    flag(byId('s-none'), 'kit-hidden', view !== 'home');
    state = { view: view, number: number, parcel: null, error: null, loading: false };
    if (view === 'add') byId('number').value = '';
    if (view === 'item') {
      byId('item-title').innerHTML = '';
      byId('item-title').appendChild(document.createTextNode(number));
      run(state, false);
    } else draw();
  }
  function route() {
    var hash = location.href.split('#')[1] || '', number = '';
    kit.popover.close();
    unstick();
    if (hash.indexOf('p/') === 0) {
      try { number = decodeURIComponent(hash.slice(2)); } catch (e) {}
    }
    if (number) open('item', number);
    else open(hash === 'add' || hash === 'about' ? hash : 'home', null);
  }
  function back() {
    if (moved) history.back();
    else location.hash = '';
  }
  function search() {
    var number = trim(byId('number').value);
    if (!number || state.loading) return;
    byId('number').blur();
    state.number = number;
    state.parcel = null;
    state.error = null;
    run(state, false);
  }
  function toggleMark() {
    var screen = state, number = state.number;
    if (find(number)) {
      remove(number);
      drawHome();
      drawTools();
      return;
    }
    function keep(error, parcel) {
      if (error) return snack('Не удалось изменить закладку: ' + error, true);
      if (add(parcel)) snack('Добавлено в закладки');
      drawHome();
      if (state === screen) drawTools();
    }
    if (screen.parcel) keep(null, screen.parcel);
    else load(number, false, keep);
  }
  function refreshAll() {
    var numbers = [], left, failed = 0, i;
    if (busy || !marks.length) return;
    for (i = 0; i < marks.length; i++) numbers.push(marks[i].trackNumber);
    left = numbers.length;
    busy = byId('refresh-all').disabled = true;
    function step(error) {
      if (error) failed++;
      if (--left === 0) {
        busy = byId('refresh-all').disabled = false;
        if (failed) snack('Не удалось обновить: ' + failed + ' из ' + numbers.length, true, refreshAll);
        if (state.parcel && !state.loading && find(state.number)) {
          state.parcel = find(state.number);
          draw();
        }
      }
      drawHome();
    }
    for (i = 0; i < numbers.length; i++) load(numbers[i], true, step);
  }
  function click(id, fn) { byId(id).addEventListener('click', fn, false); }

  var nodes = document.querySelectorAll('[data-icon]'), i;
  for (i = 0; i < nodes.length; i++) nodes[i].innerHTML = svg(nodes[i].getAttribute('data-icon')) + nodes[i].innerHTML;
  nodes = document.querySelectorAll('.app-back');
  for (i = 0; i < nodes.length; i++) nodes[i].addEventListener('click', back, false);
  click('refresh-all', refreshAll);
  click('star', toggleMark);
  click('clear', function () { open('add', null); });
  click('go', function () {
    if (!searched()) search();
    else if (!state.loading) run(state, true);
  });
  click('copy', function () {
    kit.copy(state.number, this, function () { snack('Скопировано в буфер обмена'); });
  });
  click('menu-refresh', function () { if (!state.loading) run(state, true); });
  click('menu-delete', function () {
    var number = state.number;
    if (remove(number)) {
      snack('Закладка "' + number + '" удалена');
      back();
    }
  });
  byId('form').addEventListener('submit', function (e) {
    e.preventDefault();
    search();
  }, false);
  function typed() { if (state.view === 'add') drawTools(); }
  byId('number').addEventListener('input', typed, false);
  byId('number').addEventListener('keyup', typed, false);
  window.addEventListener('hashchange', function () {
    moved = true;
    route();
  }, false);

  kit.accent('#007aff');
  read();
  route();
})();
