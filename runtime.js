// Minimal renderer for the prototype template.
// Supports the subset of the design-canvas format the prototype uses:
//   {{path}} holes in text and attributes, <sc-if value>, <sc-for list as>,
//   on<Event>="{{fn}}" handlers, and a DCLogic base class with state/setState/renderVals.
(function () {
  var HOLE = /\{\{\s*([\s\S]+?)\s*\}\}/g;
  var ONLY_HOLE = /^\{\{\s*([\s\S]+?)\s*\}\}$/;

  function lookup(expr, scope) {
    expr = expr.trim();
    if (expr === 'true') return true;
    if (expr === 'false') return false;
    if (expr === 'null') return null;
    if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
    var parts = expr.split('.');
    var v = scope[parts[0]];
    for (var i = 1; i < parts.length; i++) {
      if (v == null) return undefined;
      v = v[parts[i]];
    }
    return v;
  }

  function interp(str, scope) {
    var m = str.match(ONLY_HOLE);
    if (m) return lookup(m[1], scope);
    if (str.indexOf('{{') < 0) return str;
    return str.replace(HOLE, function (_, e) {
      var v = lookup(e, scope);
      return v == null ? '' : String(v);
    });
  }

  function build(node, scope, out) {
    if (node.nodeType === 3) {
      var t = interp(node.nodeValue, scope);
      out.push({ t: t == null ? '' : String(t) });
      return;
    }
    if (node.nodeType !== 1) return;
    var tag = node.localName;
    var kids = node.childNodes;
    if (tag === 'sc-if') {
      if (interp(node.getAttribute('value') || '', scope)) {
        for (var a = 0; a < kids.length; a++) build(kids[a], scope, out);
      }
      return;
    }
    if (tag === 'sc-for') {
      var list = interp(node.getAttribute('list') || '', scope) || [];
      var as = node.getAttribute('as');
      for (var i = 0; i < list.length; i++) {
        var s = Object.create(scope);
        s[as] = list[i];
        for (var b = 0; b < kids.length; b++) build(kids[b], s, out);
      }
      return;
    }
    var v = { tag: tag, ns: node.namespaceURI, attrs: [], children: [] };
    for (var k = 0; k < node.attributes.length; k++) {
      var at = node.attributes[k];
      if (at.name.indexOf('hint-') === 0) continue;
      v.attrs.push([at.name, interp(at.value, scope)]);
    }
    for (var c = 0; c < kids.length; c++) build(kids[c], scope, v.children);
    out.push(v);
  }

  function eventName(el, name) {
    var ev = name.slice(2).toLowerCase();
    if (ev === 'change' && el.localName === 'input') {
      var type = (el.getAttribute('type') || 'text').toLowerCase();
      if (type !== 'checkbox' && type !== 'radio') ev = 'input';
    }
    return ev;
  }

  function setAttr(el, name, val) {
    if (name.indexOf('on') === 0) {
      el['on' + eventName(el, name)] = typeof val === 'function' ? val : null;
      return;
    }
    if (name === 'disabled' || name === 'checked') {
      el[name] = !!val;
      return;
    }
    if (name === 'value' && 'value' in el) {
      var sv = val == null ? '' : String(val);
      if (el.value !== sv) el.value = sv;
      return;
    }
    if (val == null || (val === false && name.indexOf('aria-') !== 0)) {
      el.removeAttribute(name);
      return;
    }
    var str = String(val);
    if (el.getAttribute(name) !== str) el.setAttribute(name, str);
  }

  function unsetAttr(el, name) {
    if (name.indexOf('on') === 0) { el['on' + eventName(el, name)] = null; return; }
    if (name === 'disabled' || name === 'checked') { el[name] = false; return; }
    el.removeAttribute(name);
  }

  function sameKind(el, v) {
    if (v.t !== undefined) return el.nodeType === 3;
    return el.nodeType === 1 && el.localName === v.tag && el.namespaceURI === v.ns;
  }

  function create(v) {
    if (v.t !== undefined) return document.createTextNode(v.t);
    var el = document.createElementNS(v.ns, v.tag);
    patchEl(el, v);
    return el;
  }

  function patchEl(el, v) {
    var prev = el.__attrs || {};
    var next = {};
    for (var i = 0; i < v.attrs.length; i++) {
      next[v.attrs[i][0]] = true;
      setAttr(el, v.attrs[i][0], v.attrs[i][1]);
    }
    for (var n in prev) if (!next[n]) unsetAttr(el, n);
    el.__attrs = next;
    patchChildren(el, v.children);
  }

  function patchChildren(parent, vs) {
    for (var i = 0; i < vs.length; i++) {
      var v = vs[i];
      var el = parent.childNodes[i];
      if (el && sameKind(el, v)) {
        if (v.t !== undefined) { if (el.nodeValue !== v.t) el.nodeValue = v.t; }
        else patchEl(el, v);
      } else {
        var fresh = create(v);
        if (el) parent.replaceChild(fresh, el);
        else parent.appendChild(fresh);
      }
    }
    while (parent.childNodes.length > vs.length) parent.removeChild(parent.lastChild);
  }

  var current = null;
  var queued = false;

  function render() {
    queued = false;
    var vals = current.comp.renderVals();
    var out = [];
    var nodes = current.tpl.content.childNodes;
    for (var i = 0; i < nodes.length; i++) build(nodes[i], vals, out);
    patchChildren(current.root, out);
  }

  function schedule() {
    if (queued || !current) return;
    queued = true;
    Promise.resolve().then(render);
  }

  window.DCLogic = class DCLogic {
    constructor(props) { this.props = props || {}; this.state = {}; }
    setState(update) {
      var patch = typeof update === 'function' ? update(this.state, this.props) : update;
      if (patch) this.state = Object.assign({}, this.state, patch);
      schedule();
    }
    renderVals() { return {}; }
  };

  window.mountPrototype = function (Component, tplId, rootId) {
    current = {
      comp: new Component({}),
      tpl: document.getElementById(tplId),
      root: document.getElementById(rootId)
    };
    render();
  };
})();
