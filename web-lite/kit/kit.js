/* kit — the behaviour CSS cannot give. ES3, no dependencies; load it in
   <head> (it marks <html> before the first paint) and it wires the page once
   the DOM is there.

   Marks on <html>:
     kit-noflex    no flexbox syntax at all (IE8, IE9): noflex.css + layout();
                   ?kit-noflex=1 in the address forces it, to try the fallback
     kit-keyboard  the last press was Tab: focus rings show
     kit-mouse     a real mouse is moving: hover styles apply (off on touch)
     kit-dnd       files can be dragged into a .kit-dropzone

   Declarative:
     [data-kit-toggle="sidebar"]   shows / hides the sidebar of its .kit-app
     [data-kit-popover="id"]       opens / closes popover #id under itself
     [data-kit-close]              closes the modal it is in (Escape does too;
                                   a press on the backdrop does not)
     [data-kit-tint="#rrggbb"]     tints a button, banner or menu item

   Script:
     kit.init(root)          wire what was added later (selects, tints, cards,
                             code blocks, noflex)
     kit.layout()            re-measure for kit-noflex (after a footer grows)
     kit.accent(hex)         recolour every accent rule
     kit.accentRules(fn)     the page's own accent rules: fn(hex, shades) returns
                             CSS for a colour (shades: fill, on, soft, text);
                             kit.accent() writes it with the kit's
     kit.hex(value)          'RRGGBB' / '#RRGGBB' as '#rrggbb', anything else ''
     kit.tint(el, hex)       tint one element; returns its tint class
     kit.textOn(hex)         '#ffffff' or '#1a1a1a': the text colour for a fill
     kit.modal.open(id) / kit.modal.close(id)
     kit.popover.open(anchor, id) / kit.popover.close()
     kit.toast.show(text or options) / kit.toast.close()   see toast.css
     kit.sidebar.show(el, shown) / kit.sidebar.shown(el)   the sidebar of el's .kit-app
     kit.sidebar.onChange(fn)    fn(shown) after every show / hide / toggle
     kit.selectSync(select)  refresh a .kit-select label after setting .value
     kit.autosize(textarea)  refit a .kit-autosize after setting .value
     kit.onFiles(box, fn)    fn(files) when the files of a .kit-file / .kit-dropzone change
     kit.files(box)          its files now (to send); kit.clearFiles(box) empties it
     kit.removeFile(box, i)  takes the i-th file out (as its × does)
     kit.card.toggle(card[, open])   open / close a .kit-collapsible card
     kit.copy(text[, button[, done]])  to the clipboard; the button says so for
                             1.5 s, then done(); where the browser cannot copy,
                             a modal holds the text selected
     kit.code.view(block, 'code' | 'preview')   a .kit-code's listing or its HTML preview

   Also wired from markup: .kit-collapsible card headers (press, Enter,
   Space), textarea.kit-autosize, th.kit-sortable (sorts its table),
   .kit-code-copy and the Код / Превью segments of a .kit-code. */
var kit = (function () {
  var doc = document, root = doc.documentElement;
  var NARROW = 768, GAP = 4, EDGE = 8;

  /* ── helpers ────────────────────────────────────────────────────────── */

  function on(el, type, fn) {
    if (el.addEventListener) el.addEventListener(type, fn, false);
    else el.attachEvent('on' + type, function () { fn.call(el, window.event); });
  }
  function target(e) { return e.target || e.srcElement; }
  function hasClass(el, name) { return el && el.className && (' ' + el.className + ' ').indexOf(' ' + name + ' ') >= 0; }
  function addClass(el, name) { if (!hasClass(el, name)) el.className = el.className ? el.className + ' ' + name : name; }
  function removeClass(el, name) {
    if (!el.className) return;
    el.className = (' ' + el.className + ' ').replace(' ' + name + ' ', ' ').replace(/^\s+|\s+$/g, '');
  }
  function toggleClass(el, name, state) { if (state) addClass(el, name); else removeClass(el, name); }
  /* el or its nearest ancestor that passes test */
  function closest(el, test) {
    while (el && el.nodeType === 1) { if (test(el)) return el; el = el.parentNode; }
    return null;
  }
  function withClass(name) { return function (el) { return hasClass(el, name); }; }
  function withAttr(name) { return function (el) { return el.getAttribute(name) !== null; }; }
  function byClass(scope, name) {
    var all = scope.getElementsByTagName('*'), out = [], i;
    for (i = 0; i < all.length; i++) if (hasClass(all[i], name)) out.push(all[i]);
    return out;
  }
  function viewportWidth() { return root.clientWidth || doc.body.clientWidth; }
  function viewportHeight() { return root.clientHeight || doc.body.clientHeight; }

  /* ── colours ────────────────────────────────────────────────────────── */

  function normalize(value) {
    var v = String(value || '').replace(/^\s+|\s+$/g, '').replace(/^#/, '');
    return /^[0-9a-fA-F]{6}$/.test(v) ? '#' + v.toLowerCase() : '';
  }
  function channels(hex) { return [parseInt(hex.substr(1, 2), 16), parseInt(hex.substr(3, 2), 16), parseInt(hex.substr(5, 2), 16)]; }
  /* hex a moved towards hex b by t (0..1) */
  function mix(a, b, t) {
    var x = channels(a), y = channels(b), out = '#', i, c;
    for (i = 0; i < 3; i++) { c = Math.round(x[i] + (y[i] - x[i]) * t).toString(16); out += c.length < 2 ? '0' + c : c; }
    return out;
  }
  /* WCAG relative luminance and contrast ratio */
  function luminance(hex) {
    var c = channels(hex), out = 0, w = [0.2126, 0.7152, 0.0722], i, v;
    for (i = 0; i < 3; i++) {
      v = c[i] / 255;
      out += w[i] * (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
    }
    return out;
  }
  function contrast(a, b) {
    var x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  /* Text on a fill of colour hex: white while it keeps 3:1 (WCAG for large
     text and UI), else the app's dark. */
  function textOn(value) {
    var hex = normalize(value);
    if (!hex) return '#ffffff';
    return contrast(hex, '#ffffff') >= 3 ? '#ffffff' : '#1a1a1a';
  }

  /* The shades every tint uses; base.css lists the default accent's. Hover
     and press need none: button.css lays a white film over any fill. */
  function shades(c) {
    return {
      fill: c,
      on: textOn(c),
      soft: mix(c, '#1a1a1a', 0.75),
      text: mix(c, '#ffffff', 0.35)
    };
  }

  /* the page's own accent rules (kit.accentRules) */
  var accentFns = [];

  /* Every rule marked "accent" in the kit's CSS, for colour a, then the page's. */
  function accentCss(a) {
    var s = shades(a), page = '', i;
    for (i = 0; i < accentFns.length; i++) page += accentFns[i](a, s);
    return 'a{color:' + a + '}' +
      '.kit-keyboard .kit-btn:focus,.kit-keyboard .kit-segment-native:focus + .kit-segment-face,' +
      '.kit-keyboard .kit-check-native:focus + .kit-check-face,.kit-keyboard .kit-select-native:focus + .kit-select-face{outline-color:' + a + '}' +
      '.kit-btn.kit-prominent{background:' + a + ';color:' + s.on + '}' +
      '.kit-segment-native:checked + .kit-segment-face{background:' + a + ';color:' + s.on + '}' +
      '.kit-field-input:focus{border-color:' + a + '}' +
      '.kit-check-face:after{background:' + a + '}' +
      '.kit-switch .kit-check-native:checked + .kit-check-face{background:' + a + '}' +
      '.kit-banner.kit-tint-accent{background:' + s.soft + ';color:' + s.text + '}' +
      '.kit-dropzone.kit-dragover{border-color:' + a + ';background:' + s.soft + '}' +
      '.kit-table tbody tr.kit-highlight,.kit-table.kit-striped tbody tr.kit-highlight{background:' + s.soft + '}' +
      page;
  }

  /* The rules of one tint class (the same set .kit-tint-danger has in CSS). */
  function tintCss(name, c) {
    var s = shades(c), k = '.' + name;
    return '.kit-btn' + k + '{background:' + s.soft + ';color:' + s.text + '}' +
      '.kit-btn.kit-prominent' + k + '{background:' + s.fill + ';color:' + s.on + '}' +
      '.kit-btn.kit-borderless' + k + '{background:transparent;color:' + s.text + '}' +
      '.kit-banner' + k + '{background:' + s.soft + ';color:' + s.text + '}' +
      '.kit-menu-item' + k + ',.kit-menu-item' + k + ' svg{color:' + s.text + '}';
  }

  /* One <style> for everything generated: IE up to 9 allows 31 sheets. */
  var dynamic = { hex: '', accent: '', tints: {}, count: 0, node: null };
  function writeDynamic() {
    var css = dynamic.accent, key, head;
    for (key in dynamic.tints) if (dynamic.tints.hasOwnProperty(key)) css += dynamic.tints[key].css;
    if (!dynamic.node) {
      head = doc.getElementsByTagName('head')[0];
      dynamic.node = doc.createElement('style');
      dynamic.node.setAttribute('type', 'text/css');
      head.appendChild(dynamic.node);
    }
    if (dynamic.node.styleSheet) dynamic.node.styleSheet.cssText = css; /* IE8 */
    else {
      while (dynamic.node.firstChild) dynamic.node.removeChild(dynamic.node.firstChild);
      dynamic.node.appendChild(doc.createTextNode(css));
    }
  }

  /* the default accent is the CSS as written: nothing to add */
  function accent(value) {
    var hex = normalize(value);
    dynamic.hex = hex && hex !== '#6a8fa0' ? hex : '';
    dynamic.accent = dynamic.hex ? accentCss(dynamic.hex) : '';
    writeDynamic();
  }

  function accentRules(fn) {
    accentFns.push(fn);
    if (dynamic.hex) accent(dynamic.hex);
  }

  function tint(el, value) {
    var hex = normalize(value), entry;
    if (!hex) return '';
    entry = dynamic.tints[hex];
    if (!entry) {
      dynamic.count += 1;
      entry = { name: 'kit-tint-' + dynamic.count };
      entry.css = tintCss(entry.name, hex);
      dynamic.tints[hex] = entry;
      writeDynamic();
    }
    if (el) addClass(el, entry.name);
    return entry.name;
  }

  /* ── select ─────────────────────────────────────────────────────────── */

  function selectSync(select) {
    var box = closest(select, withClass('kit-select')), label, option;
    if (!box) return;
    label = byClass(box, 'kit-select-label')[0];
    option = select.options[select.selectedIndex];
    if (label) label.innerHTML = '';
    if (label) label.appendChild(doc.createTextNode(option ? option.text : ''));
  }

  /* ── sidebar ────────────────────────────────────────────────────────── */

  /* From 768px the sidebar stands beside the main pane unless collapsed;
     below it, it is hidden unless open. Each width keeps its own class. */
  var sidebarFns = [];

  function sidebarShown(from) {
    var app = closest(from, withClass('kit-app'));
    if (!app) return false;
    return viewportWidth() < NARROW ? hasClass(app, 'kit-sidebar-open') : !hasClass(app, 'kit-sidebar-collapsed');
  }

  function showSidebar(from, shown) {
    var app = closest(from, withClass('kit-app')), i;
    if (!app) return;
    if (viewportWidth() < NARROW) toggleClass(app, 'kit-sidebar-open', shown);
    else toggleClass(app, 'kit-sidebar-collapsed', !shown);
    for (i = 0; i < sidebarFns.length; i++) sidebarFns[i](!!shown);
    if (toastBox) setTimeout(fitToast, 300);
  }

  function toggleSidebar(from) { showSidebar(from, !sidebarShown(from)); }

  /* ── popover ────────────────────────────────────────────────────────── */

  var openPopover = null;

  function closePopover() {
    if (!openPopover) return;
    removeClass(openPopover.box, 'kit-open');
    openPopover = null;
  }

  /* Under the anchor, 4px away, left edges lined up; flipped above or
     right-aligned when it would leave the screen; 8px from screen edges. */
  function openPopoverAt(anchor, id) {
    var box = doc.getElementById(id), a, width, height, left, top, vw, vh;
    if (!box) return;
    closePopover();
    if (box.parentNode !== doc.body) doc.body.appendChild(box); /* coordinates from the page's corner */
    box.style.left = '0px';
    box.style.top = '0px';
    addClass(box, 'kit-open');
    a = anchor.getBoundingClientRect();
    width = box.offsetWidth;
    height = box.offsetHeight;
    vw = viewportWidth();
    vh = viewportHeight();
    left = a.left;
    if (left + width > vw - EDGE) left = a.right - width;
    if (left < EDGE) left = EDGE;
    top = a.bottom + GAP;
    if (top + height > vh - EDGE && a.top - GAP - height >= EDGE) top = a.top - GAP - height;
    box.style.left = Math.round(left) + 'px';
    box.style.top = Math.round(top) + 'px';
    openPopover = { box: box, anchor: anchor };
  }

  /* ── modal ──────────────────────────────────────────────────────────── */

  var modals = [];

  function openModal(id) {
    var box = doc.getElementById(id);
    if (!box || hasClass(box, 'kit-open')) return;
    closePopover();
    if (box.parentNode !== doc.body) doc.body.appendChild(box); /* above the whole app */
    addClass(box, 'kit-open');
    modals.push(box);
  }

  function closeModal(id) {
    var box = typeof id === 'string' ? doc.getElementById(id) : id, i;
    if (!box) return;
    removeClass(box, 'kit-open');
    for (i = modals.length - 1; i >= 0; i--) if (modals[i] === box) modals.splice(i, 1);
  }

  /* ── toast ──────────────────────────────────────────────────────────── */

  var toastBox = null, toastTimer = null;

  /* any colour the browser knows -> '#rrggbb' (a canvas parses it), else '' */
  function cssHex(value) {
    var hex = normalize(value), canvas, ctx, first, parts, i;
    if (hex || !value) return hex;
    canvas = doc.createElement('canvas');
    if (!canvas.getContext) return '';
    ctx = canvas.getContext('2d');
    ctx.fillStyle = '#000000';
    ctx.fillStyle = value;
    first = ctx.fillStyle;
    ctx.fillStyle = '#ffffff';
    ctx.fillStyle = value;
    if (ctx.fillStyle !== first) return '';
    if (first.charAt(0) === '#') return first;
    parts = first.match(/[\d.]+/g);
    hex = '#';
    for (i = 0; i < 3; i++) hex += (+parts[i] < 16 ? '0' : '') + (+parts[i]).toString(16);
    return hex;
  }

  function toastFace(button, asIcon) {
    var action = button.kitAction, icon = action.icon, span;
    button.className = 'kit-btn kit-small kit-borderless' + (asIcon ? ' kit-icon' : '');
    button.innerHTML = '';
    if (!asIcon) {
      span = doc.createElement('span');
      span.appendChild(doc.createTextNode(action.label || ''));
      button.appendChild(span);
    } else if (icon.nodeType) button.appendChild(icon.cloneNode(true));
    else button.innerHTML = icon;
  }

  function toastButton(action) {
    var button = doc.createElement('button');
    button.setAttribute('type', 'button');
    if (action.label) {
      button.setAttribute('title', action.label);
      button.setAttribute('aria-label', action.label);
    }
    button.kitAction = action;
    on(button, 'click', function () {
      closeToast();
      if (action.run) action.run();
    });
    return button;
  }

  /* labels, then icons, then "…", then the actions on their own lines */
  function fitToast() {
    var box = toastBox, text, actions, list, row, need, i;
    if (!box) return;
    text = box.lastChild;
    if (!hasClass(text, 'kit-toast-text')) text = box.firstChild;
    actions = text === box.firstChild ? box.lastChild : box.firstChild;
    if (actions === text) return;
    removeClass(box, 'kit-toast-stacked');
    box.insertBefore(actions, text);
    list = actions.childNodes;
    for (i = 0; i < list.length; i++) toastFace(list[i], !list[i].kitAction.label);
    row = box.clientWidth - 8;
    need = text.firstChild.offsetWidth + 17;
    if (need + actions.offsetWidth > row) {
      for (i = 0; i < list.length; i++) if (list[i].kitAction.icon) toastFace(list[i], true);
    }
    if (Math.min(need, 96) + actions.offsetWidth > row) {
      addClass(box, 'kit-toast-stacked');
      box.appendChild(actions);
    }
  }

  function closeToast() {
    if (toastTimer) clearTimeout(toastTimer);
    if (toastBox && toastBox.parentNode) toastBox.parentNode.removeChild(toastBox);
    toastBox = toastTimer = null;
  }

  function showToast(options) {
    var o = typeof options === 'string' ? { text: options } : options || {};
    var list = o.actions || [], host = o.host, box, actions, text, span, hex, time, child, i;
    closeToast();
    if (!host) host = byClass(doc, 'kit-main')[0] || byClass(doc, 'kit-app')[0] || doc.body;
    box = doc.createElement('div');
    box.className = 'kit-banner kit-toast';
    box.setAttribute('role', 'status');
    if (o.tint === 'accent') addClass(box, 'kit-tint-accent');
    else {
      hex = cssHex(o.tint);
      if (hex) tint(box, hex);
    }
    if (list.length) {
      actions = doc.createElement('span');
      actions.className = 'kit-toast-actions';
      for (i = 0; i < list.length; i++) actions.appendChild(toastButton(list[i]));
      box.appendChild(actions);
    }
    text = doc.createElement('div');
    text.className = 'kit-toast-text';
    span = doc.createElement('span');
    span.appendChild(doc.createTextNode(o.text || ''));
    text.appendChild(span);
    text.setAttribute('title', o.text || '');
    box.appendChild(text);
    if (host === doc.body) box.style.position = 'fixed';
    else if ((host.currentStyle || window.getComputedStyle(host, null)).position === 'static') host.style.position = 'relative';
    for (child = host.firstChild; child; child = child.nextSibling) {
      if (hasClass(child, 'kit-footer')) box.style.bottom = child.offsetHeight + 12 + 'px';
    }
    host.appendChild(box);
    toastBox = box;
    fitToast();
    time = o.time === undefined ? (list.length ? 0 : 3000) : o.time;
    if (time) toastTimer = setTimeout(closeToast, time);
    return { close: function () { if (toastBox === box) closeToast(); } };
  }

  /* ── no flexbox: what the CSS cannot measure ───────────────────────── */

  /* Children after a spacer go into a right-floated wrapper, in order. */
  function wrapSpacerTail(stack) {
    var spacer = null, end, child, next, i;
    for (i = 0; i < stack.childNodes.length; i++) {
      child = stack.childNodes[i];
      if (child.nodeType === 1 && hasClass(child, 'kit-spacer')) { spacer = child; break; }
    }
    if (!spacer || hasClass(spacer.nextSibling, 'kit-hstack-end')) return;
    end = doc.createElement('div');
    end.className = 'kit-hstack-end';
    child = spacer.nextSibling;
    while (child) { next = child.nextSibling; end.appendChild(child); child = next; }
    stack.appendChild(end);
  }

  function margins(el) {
    var style = el.currentStyle || window.getComputedStyle(el, null);
    return (parseInt(style.marginLeft, 10) || 0) + (parseInt(style.marginRight, 10) || 0);
  }
  /* fractional where the browser knows it (IE8's rect has no width); a
     hidden child takes no room, its margins neither */
  function outerWidth(el) {
    var style = el.currentStyle || window.getComputedStyle(el, null), rect;
    if (style.display === 'none') return 0;
    rect = el.getBoundingClientRect();
    return (rect.width !== undefined ? rect.width : el.offsetWidth) + margins(el);
  }

  /* the pane's own children with that class (a pane may hold several contents,
     one shown at a time) */
  function partsOf(pane, name) {
    var out = [], i, child;
    for (i = 0; i < pane.childNodes.length; i++) {
      child = pane.childNodes[i];
      if (child.nodeType === 1 && hasClass(child, name)) out.push(child);
    }
    return out;
  }

  function layout() {
    var panes, stacks, i, j, contents, footer, bottom, grow, used, child;
    if (!hasClass(root, 'kit-noflex')) return;
    panes = byClass(doc, 'kit-pane');
    for (i = 0; i < panes.length; i++) {
      footer = partsOf(panes[i], 'kit-footer')[0];
      bottom = (footer ? footer.offsetHeight : 0) + 'px'; /* a hidden footer is 0 */
      contents = partsOf(panes[i], 'kit-content');
      for (j = 0; j < contents.length; j++) contents[j].style.bottom = bottom;
    }
    stacks = byClass(doc, 'kit-hstack');
    for (i = 0; i < stacks.length; i++) {
      grow = null;
      used = 0;
      for (j = 0; j < stacks[i].childNodes.length; j++) {
        child = stacks[i].childNodes[j];
        if (child.nodeType !== 1) continue;
        if (hasClass(child, 'kit-grow')) grow = child;
        else used += outerWidth(child);
      }
      /* border-box: the width set is the whole box; rounded down so the floats never wrap */
      if (grow) grow.style.width = Math.max(0, Math.floor(stacks[i].clientWidth - used - margins(grow))) + 'px';
    }
  }

  /* ── collapsible card ───────────────────────────────────────────────── */

  function isControl(el) { return /^(A|BUTTON|INPUT|SELECT|TEXTAREA|LABEL)$/.test(el.nodeName); }

  function cardHeader(card) {
    var i, child;
    for (i = 0; i < card.childNodes.length; i++) {
      child = card.childNodes[i];
      if (child.nodeType === 1 && hasClass(child, 'kit-card-header')) return child;
    }
    return null;
  }

  /* open: true / false, or leave it out to flip */
  function toggleCard(card, open) {
    var header = cardHeader(card);
    if (open === undefined) open = hasClass(card, 'kit-collapsed');
    toggleClass(card, 'kit-collapsed', !open);
    if (header) header.setAttribute('aria-expanded', open ? 'true' : 'false');
    layout();
  }

  /* the collapsible card whose header el is in, unless el is a control in it */
  function headerHit(el) {
    while (el && el.nodeType === 1) {
      if (hasClass(el, 'kit-card-header')) return hasClass(el.parentNode, 'kit-collapsible') ? el.parentNode : null;
      if (isControl(el)) return null;
      el = el.parentNode;
    }
    return null;
  }

  /* ── autosize textarea ──────────────────────────────────────────────── */

  function px(style, name) { return parseFloat(style[name]) || 0; }

  /* As tall as its text, up to data-kit-max-rows lines (8), then it scrolls. */
  function autosize(area) {
    var style = area.currentStyle || window.getComputedStyle(area, null);
    var rows = parseInt(area.getAttribute('data-kit-max-rows'), 10) || 8;
    var line = px(style, 'lineHeight') || 20;
    var padding = px(style, 'paddingTop') + px(style, 'paddingBottom');
    var border = px(style, 'borderTopWidth') + px(style, 'borderBottomWidth');
    var limit = line * rows + padding + border, before = area.offsetHeight, height;
    area.style.height = '0px'; /* min-height holds it at one line; scrollHeight is the text's */
    height = Math.min(area.scrollHeight + border, limit);
    area.style.height = height + 'px';
    area.style.overflowY = area.scrollHeight + border > limit ? 'auto' : 'hidden';
    if (area.offsetHeight !== before) layout();
  }

  function wireAutosize(area) {
    var later = function () { setTimeout(function () { autosize(area); }, 0); };
    if (area.kitAutosize) return;
    area.kitAutosize = true;
    on(area, 'input', function () { autosize(area); });
    on(area, 'keyup', function () { autosize(area); });
    on(area, 'change', function () { autosize(area); });
    on(area, 'cut', later);
    on(area, 'paste', later);
    autosize(area);
  }

  /* ── files ──────────────────────────────────────────────────────────── */

  /* A picker (.kit-file / .kit-dropzone) keeps its chosen files in
     box.kitChosen: File objects, or — where there is no File API (IE9 and
     older) — { name } read off the input, which then holds the file itself. */

  function nativeOf(box) { return byClass(box, 'kit-file-native')[0] || null; }

  function stop(e) {
    if (e.preventDefault) e.preventDefault(); else e.returnValue = false;
  }

  /* 312 Б, 12 КБ, 3,4 МБ */
  function fileSize(bytes) {
    var units = ['Б', 'КБ', 'МБ', 'ГБ'], i = 0;
    if (typeof bytes !== 'number') return '';
    while (bytes >= 1024 && i < units.length - 1) { bytes /= 1024; i++; }
    return (i && bytes < 10 ? (Math.round(bytes * 10) / 10).toString().replace('.', ',') : Math.round(bytes)) + ' ' + units[i];
  }

  function sameFile(a, b) { return a.name === b.name && a.size === b.size && a.lastModified === b.lastModified; }

  function listOf(box) {
    var id = box.getAttribute('data-kit-files');
    return id ? doc.getElementById(id) : null;
  }

  /* every fn registered with onFiles gets the current files */
  function emitFiles(box) {
    var i, fns = box.kitFiles || [];
    for (i = 0; i < fns.length; i++) fns[i](box.kitChosen.slice(0));
  }

  /* An input without a File API cannot be emptied by value: swap in a fresh copy. */
  function resetInput(box) {
    var input = nativeOf(box), fresh;
    if (!input) return;
    try { input.value = ''; } catch (readOnly) { /* IE: value of a file input is read-only, the copy below clears it */ }
    if (input.value) {
      fresh = input.cloneNode(false);
      input.parentNode.replaceChild(fresh, input);
      wireInput(box, fresh);
    }
  }

  function removeFile(box, index) {
    box.kitChosen.splice(index, 1);
    if (!box.kitChosen.length || !window.FileReader) resetInput(box);
    renderFiles(box);
    emitFiles(box);
  }

  function renderFiles(box) {
    var list = listOf(box), i, row, size, name, button;
    if (!list) return;
    while (list.firstChild) list.removeChild(list.firstChild);
    for (i = 0; i < box.kitChosen.length; i++) {
      row = doc.createElement('div');
      row.className = 'kit-list-item kit-has-trailing kit-file-item';
      size = doc.createElement('span');
      size.className = 'kit-file-size';
      size.appendChild(doc.createTextNode(fileSize(box.kitChosen[i].size)));
      name = doc.createElement('span');
      name.className = 'kit-ellipsis';
      name.appendChild(doc.createTextNode(box.kitChosen[i].name));
      button = doc.createElement('button');
      button.setAttribute('type', 'button');
      button.setAttribute('title', 'Убрать');
      button.className = 'kit-list-trailing kit-btn kit-borderless kit-small kit-icon';
      button.innerHTML = '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
      button.onclick = (function (at) { return function () { removeFile(box, at); }; })(i);
      row.appendChild(size);
      row.appendChild(name);
      row.appendChild(button);
      list.appendChild(row);
    }
    toggleClass(list, 'kit-hidden', !box.kitChosen.length);
    layout(); /* the list may stand in a footer */
  }

  /* new files from the input or a drop: added to the list, or replacing the
     last choice where the picker has no list */
  function takeFiles(box, files) {
    var keep = !!listOf(box), i, j, seen;
    if (!keep) box.kitChosen = [];
    for (i = 0; i < files.length; i++) {
      seen = false;
      for (j = 0; j < box.kitChosen.length; j++) if (sameFile(box.kitChosen[j], files[i])) seen = true;
      if (!seen) box.kitChosen.push(files[i]);
    }
    /* the list holds them now; an emptied input lets the same file be picked again */
    if (keep && window.FileReader) resetInput(box);
    renderFiles(box);
    emitFiles(box);
  }

  function wireInput(box, input) {
    on(input, 'change', function () {
      if (input.files) takeFiles(box, input.files);
      else if (input.value) takeFiles(box, [{ name: input.value.replace(/^.*[\\\/]/, '') }]);
    });
  }

  function wireFiles(box) {
    var input = nativeOf(box), depth = 0;
    if (box.kitFilesWired) return;
    box.kitFilesWired = true;
    box.kitFiles = box.kitFiles || [];
    box.kitChosen = [];
    if (input) wireInput(box, input);
    renderFiles(box);
    if (!hasClass(box, 'kit-dropzone') || !hasClass(root, 'kit-dnd')) return;
    /* enter / leave fire for every child too: count them */
    on(box, 'dragenter', function (e) { stop(e); depth++; addClass(box, 'kit-dragover'); });
    on(box, 'dragover', function (e) { stop(e); });
    on(box, 'dragleave', function () { depth = Math.max(0, depth - 1); if (!depth) removeClass(box, 'kit-dragover'); });
    on(box, 'drop', function (e) {
      var files = e.dataTransfer && e.dataTransfer.files;
      stop(e);
      depth = 0;
      removeClass(box, 'kit-dragover');
      if (files && files.length) takeFiles(box, files);
    });
  }

  /* fn(files) whenever the files of a .kit-file / .kit-dropzone change: an
     array of File objects ({ name } without a File API) */
  function onFiles(box, fn) {
    wireFiles(box);
    box.kitFiles.push(fn);
  }

  /* the files to send, e.g. one by one into a FormData */
  function files(box) {
    wireFiles(box);
    return box.kitChosen.slice(0);
  }

  function clearFiles(box) {
    wireFiles(box);
    box.kitChosen = [];
    resetInput(box);
    renderFiles(box);
    emitFiles(box);
  }

  /* ── copy ───────────────────────────────────────────────────────────── */

  var copyModal = null;

  /* The browser would not copy: the text in a modal, selected, to copy by hand. */
  function copyByHand(text) {
    var area;
    if (!copyModal) {
      copyModal = doc.createElement('div');
      copyModal.className = 'kit-modal';
      copyModal.id = 'kit-copy-modal';
      copyModal.innerHTML = '<div class="kit-modal-cell"><div class="kit-modal-box">' +
        '<div class="kit-title">Скопируйте вручную</div>' +
        '<div class="kit-modal-body"><textarea class="kit-field-input" rows="10" readonly="readonly"></textarea></div>' +
        '<div class="kit-modal-actions"><button class="kit-btn" type="button" data-kit-close="">Закрыть</button></div>' +
        '</div></div>';
      doc.body.appendChild(copyModal);
    }
    area = copyModal.getElementsByTagName('textarea')[0];
    area.value = text;
    openModal(copyModal.id);
    setTimeout(function () {
      area.focus();
      area.select();
      if (area.setSelectionRange) area.setSelectionRange(0, text.length);
    }, 0);
  }

  /* the button reads «Скопировано» (an icon button shows a tick) for 1.5 s,
     then its own label again */
  function copied(button, done) {
    if (button) {
      if (button.kitCopyTimer) clearTimeout(button.kitCopyTimer);
      else button.kitCopyLabel = button.innerHTML;
      button.innerHTML = hasClass(button, 'kit-icon') ? '<svg viewBox="0 0 24 24"><polyline points="5 12 10 17 19 7"/></svg>' : 'Скопировано';
      button.kitCopyTimer = setTimeout(function () {
        button.innerHTML = button.kitCopyLabel;
        button.kitCopyTimer = null;
      }, 1500);
    }
    if (done) done();
  }

  /* The Clipboard API where there is one; else a selected off-screen
     textarea and execCommand('copy'); else the modal. */
  function copy(text, button, done) {
    var clip = window.navigator.clipboard, area, ok = false;
    text = String(text);
    if (clip && clip.writeText) {
      clip.writeText(text).then(function () { copied(button, done); }, function () { copyByHand(text); });
      return;
    }
    area = doc.createElement('textarea');
    area.value = text;
    area.style.position = 'absolute';
    area.style.left = '-9999px';
    area.style.top = '0';
    area.style.fontSize = '16px'; /* iOS zooms into a smaller font */
    doc.body.appendChild(area);
    try {
      area.focus();
      area.select();
      if (area.setSelectionRange) area.setSelectionRange(0, text.length);
      ok = doc.execCommand('copy');
    } catch (refused) {
      ok = false; /* old browsers throw instead of returning false: the modal below */
    }
    doc.body.removeChild(area);
    if (ok) copied(button, done);
    else copyByHand(text);
  }

  /* ── code block ─────────────────────────────────────────────────────── */

  function codeText(block) {
    var pre = block.getElementsByTagName('pre')[0];
    if (!pre) return '';
    return pre.textContent !== undefined ? pre.textContent : pre.innerText;
  }

  /* A preview runs the model's HTML only in a sandboxed frame filled through
     srcdoc (an opaque origin: no access to the page). A browser without
     either (IE, Safari before 6) never runs it: a note under the listing
     says so instead. */
  function codePreview(block) {
    var box = byClass(block, 'kit-code-preview')[0], frame;
    if (box) return box;
    box = doc.createElement('div');
    frame = doc.createElement('iframe');
    if ('sandbox' in frame && 'srcdoc' in frame) {
      box.className = 'kit-code-preview';
      frame.setAttribute('sandbox', 'allow-scripts');
      frame.setAttribute('frameborder', '0');
      frame.setAttribute('srcdoc', codeText(block));
      box.appendChild(frame);
    } else {
      box.className = 'kit-code-preview kit-code-note';
      box.appendChild(doc.createTextNode('HTML-превью недоступно в этом браузере.'));
    }
    block.appendChild(box);
    return box;
  }

  /* Each block's Код / Превью radios get a name of their own, so markup
     made elsewhere (the server's) needs none and blocks never share a group. */
  var codeBlocks = 0;
  function nameCodeRadios(block) {
    var inputs = block.getElementsByTagName('input'), i;
    if (block.kitNamed) return;
    block.kitNamed = true;
    codeBlocks += 1;
    for (i = 0; i < inputs.length; i++) if (inputs[i].type === 'radio') inputs[i].name = 'kit-code-' + codeBlocks;
  }

  function codeView(block, view) {
    var pre = block.getElementsByTagName('pre')[0], inputs, box, preview = view === 'preview', i;
    if (!pre) return;
    inputs = block.getElementsByTagName('input');
    for (i = 0; i < inputs.length; i++) if (inputs[i].type === 'radio') inputs[i].checked = inputs[i].value === view;
    box = preview ? codePreview(block) : byClass(block, 'kit-code-preview')[0];
    if (box) toggleClass(box, 'kit-hidden', !preview);
    toggleClass(pre, 'kit-hidden', preview && box && !hasClass(box, 'kit-code-note'));
    layout();
  }

  /* ── table sort ─────────────────────────────────────────────────────── */

  function cellText(row, index) {
    var cell = row.cells[index], text = cell ? (cell.textContent || cell.innerText || '') : '';
    return text.replace(/^\s+|\s+$/g, '');
  }

  var NUMBER = /^-?\d+(?:[.,]\d+)?$/;

  /* by the header cell's column; again on the same column: the other way */
  function sortTable(th) {
    var table = closest(th, function (n) { return n.nodeName === 'TABLE'; });
    var body = table && table.tBodies[0], index = th.cellIndex, dir, rows = [], cells, i;
    if (!body) return;
    dir = hasClass(th, 'kit-sort-asc') ? -1 : 1;
    cells = th.parentNode.cells;
    for (i = 0; i < cells.length; i++) { removeClass(cells[i], 'kit-sort-asc'); removeClass(cells[i], 'kit-sort-desc'); }
    addClass(th, dir === 1 ? 'kit-sort-asc' : 'kit-sort-desc');
    for (i = 0; i < body.rows.length; i++) rows.push({ row: body.rows[i], key: cellText(body.rows[i], index), at: i });
    rows.sort(function (a, b) {
      var x = a.key, y = b.key, out;
      if (NUMBER.test(x) && NUMBER.test(y)) out = parseFloat(x.replace(',', '.')) - parseFloat(y.replace(',', '.'));
      else out = x.localeCompare(y);
      return out ? out * dir : a.at - b.at; /* old sorts are not stable */
    });
    for (i = 0; i < rows.length; i++) body.appendChild(rows[i].row);
  }

  /* ── wiring ─────────────────────────────────────────────────────────── */

  function init(scope) {
    var selects, tinted, stacks, cards, header, areas, boxes, codes, i;
    scope = scope || doc;
    codes = byClass(scope, 'kit-code');
    for (i = 0; i < codes.length; i++) nameCodeRadios(codes[i]);
    cards = byClass(scope, 'kit-collapsible');
    for (i = 0; i < cards.length; i++) {
      header = cardHeader(cards[i]);
      if (!header) continue;
      header.setAttribute('tabindex', '0');
      header.setAttribute('role', 'button');
      header.setAttribute('aria-expanded', hasClass(cards[i], 'kit-collapsed') ? 'false' : 'true');
    }
    areas = byClass(scope, 'kit-autosize');
    for (i = 0; i < areas.length; i++) wireAutosize(areas[i]);
    boxes = byClass(scope, 'kit-file').concat(byClass(scope, 'kit-dropzone'));
    for (i = 0; i < boxes.length; i++) wireFiles(boxes[i]);
    selects = byClass(scope, 'kit-select-native');
    for (i = 0; i < selects.length; i++) {
      if (!selects[i].kitWired) {
        selects[i].kitWired = true;
        on(selects[i], 'change', (function (s) { return function () { selectSync(s); }; })(selects[i]));
      }
      selectSync(selects[i]);
    }
    tinted = scope.getElementsByTagName('*');
    for (i = 0; i < tinted.length; i++) if (tinted[i].getAttribute('data-kit-tint')) tint(tinted[i], tinted[i].getAttribute('data-kit-tint'));
    if (hasClass(root, 'kit-noflex')) {
      stacks = byClass(scope, 'kit-hstack');
      for (i = 0; i < stacks.length; i++) wrapSpacerTail(stacks[i]);
      layout();
    }
  }

  /* Hover styles need a real mouse: a touch browser fakes mouse events after a
     tap (and iOS then keeps :hover on the tapped element), so a mousemove
     counts only when no touch came within the last second. */
  var lastTouch = 0;
  function now() { return new Date().getTime(); }
  function onTouch() {
    lastTouch = now();
    removeClass(root, 'kit-mouse');
  }
  function onMouseMove() {
    if (now() - lastTouch > 1000) addClass(root, 'kit-mouse');
  }

  /* A disabled control takes no clicks. pointer-events: none covers modern
     browsers; this catches the rest, before handlers on the element itself
     where capture exists. */
  function isDisabled(el) { return hasClass(el, 'kit-disabled') || (el.disabled === true && hasClass(el, 'kit-btn')); }
  function onClickCapture(e) {
    if (!closest(target(e), isDisabled)) return;
    if (e.preventDefault) e.preventDefault(); else e.returnValue = false;
    if (e.stopPropagation) e.stopPropagation(); else e.cancelBubble = true;
  }

  /* mousedown and touchstart: a touch fires both, so nothing here toggles */
  function onPress(e) {
    var el = target(e);
    removeClass(root, 'kit-keyboard');
    if (openPopover && !closest(el, function (n) { return n === openPopover.box || n === openPopover.anchor; })) closePopover();
  }

  function onClick(e) {
    var el = target(e), hit, box;
    hit = closest(el, withClass('kit-code-copy'));
    if (hit && (box = closest(hit, withClass('kit-code')))) { copy(codeText(box), hit); return; }
    /* a press on a Код / Превью label clicks its radio too: that click is the one */
    if (el.nodeName === 'INPUT' && hasClass(el, 'kit-segment-native') && (box = closest(el, withClass('kit-code')))) {
      codeView(box, el.value);
      return;
    }
    box = headerHit(el);
    if (box) { toggleCard(box); return; }
    hit = closest(el, function (n) { return n.nodeName === 'TH' && hasClass(n, 'kit-sortable'); });
    if (hit) { sortTable(hit); return; }
    hit = closest(el, withAttr('data-kit-toggle'));
    if (hit && hit.getAttribute('data-kit-toggle') === 'sidebar') { toggleSidebar(hit); return; }
    hit = closest(el, withAttr('data-kit-popover'));
    if (hit) {
      if (openPopover && openPopover.anchor === hit) closePopover();
      else openPopoverAt(hit, hit.getAttribute('data-kit-popover'));
      return;
    }
    if (openPopover && closest(el, withClass('kit-menu-item'))) closePopover();
    /* a modal closes only on purpose: a [data-kit-close] button or Escape,
       never on a stray press on the backdrop */
    hit = closest(el, withAttr('data-kit-close'));
    if (hit) { box = closest(hit, withClass('kit-modal')); if (box) closeModal(box); }
  }

  function onKey(e) {
    var code = e.keyCode, el = target(e), card;
    if (code === 9) addClass(root, 'kit-keyboard');
    /* Enter / Space on a collapsible card's header (it is the focused element itself) */
    if ((code === 13 || code === 32) && hasClass(el, 'kit-card-header') && (card = headerHit(el))) {
      stop(e);
      toggleCard(card);
      return;
    }
    if (code === 27) {
      if (openPopover) closePopover();
      else if (modals.length) closeModal(modals[modals.length - 1]);
    }
  }

  /* before the first paint */
  (function () {
    var s = root.style;
    /* the syntaxes the kit writes: standard, -webkit-box, -ms-flexbox */
    var forced = /[?&]kit-noflex=1(&|$)/.test(window.location.search); /* to try the fallback anywhere */
    if (forced || (!('flexBasis' in s) && !('WebkitBoxFlex' in s) && !('msFlexAlign' in s))) addClass(root, 'kit-noflex');
    /* files can be dropped in: drag events and a File API to read them, on a
       device with a pointer (mobile Safari reports drag events but a touch
       screen has nothing to drag files from) */
    var probe = doc.createElement('div');
    if (('draggable' in probe || ('ondragstart' in probe && 'ondrop' in probe)) && window.FileReader && !('ontouchstart' in window)) addClass(root, 'kit-dnd');
  })();

  var ready = false;
  function start() {
    if (ready) return;
    ready = true;
    init(doc);
    on(doc, 'mousedown', onPress);
    on(doc, 'touchstart', onPress);
    on(doc, 'touchstart', onTouch);
    on(doc, 'mousemove', onMouseMove);
    if (doc.addEventListener) doc.addEventListener('click', onClickCapture, true);
    else on(doc, 'click', onClickCapture);
    on(doc, 'click', onClick);
    on(doc, 'keydown', onKey);
    on(window, 'resize', function () { closePopover(); layout(); fitToast(); });
  }
  if (doc.addEventListener) doc.addEventListener('DOMContentLoaded', start, false);
  on(window, 'load', start);

  return {
    init: init,
    layout: layout,
    accent: accent,
    accentRules: accentRules,
    hex: normalize,
    tint: tint,
    textOn: textOn,
    selectSync: selectSync,
    autosize: autosize,
    onFiles: onFiles,
    files: files,
    clearFiles: clearFiles,
    removeFile: function (box, index) { wireFiles(box); removeFile(box, index); },
    copy: copy,
    card: { toggle: toggleCard },
    code: { view: codeView },
    modal: { open: openModal, close: closeModal },
    toast: { show: showToast, close: closeToast },
    popover: { open: openPopoverAt, close: closePopover },
    sidebar: {
      show: showSidebar,
      shown: sidebarShown,
      onChange: function (fn) { sidebarFns.push(fn); }
    }
  };
})();
