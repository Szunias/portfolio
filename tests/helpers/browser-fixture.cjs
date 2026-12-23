/* A small stand-in for a browser: enough of the DOM to run the unmodified
   scripts of src/js/ in their own VM context. It parses simple authored markup,
   bubbles events and matches simple selectors. It has no layout and no media:
   scripts/check-site.cjs covers those in a real browser. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { decodeHtmlAttr } = require('../../scripts/build/html-utils.cjs');

const VOID = new Set(['img', 'input', 'track', 'br', 'wbr', 'source', 'meta', 'link']);

class Target {
  constructor() { this.listeners = {}; }
  addEventListener(type, listener) { (this.listeners[type] ||= []).push(listener); }
  /** Calls the listeners of this node and its ancestors and returns the event. */
  emit(type, detail = {}) {
    const event = { type, target: this, defaultPrevented: false, button: 0, preventDefault() { this.defaultPrevented = true; }, ...detail };
    for (let node = this; node; node = node.parentNode) for (const listener of node.listeners[type] || []) listener(event);
    return event;
  }
  dispatchEvent(event) { this.emit(event.type, event); }
}

class Element extends Target {
  constructor(tag, window) {
    super();
    const element = this;
    Object.assign(this, { tagName: tag.toUpperCase(), window, attributes: {}, childNodes: [], parentNode: null, clientWidth: 0,
      box: { left: 0, top: 0, width: 100, height: 100 } });
    this.style = { setProperty(name, value) { this[name] = value; } };
    this.dataset = new Proxy({}, {
      get: (_, key) => element.attributes[`data-${key.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)}`],
      set: (_, key, value) => { element.attributes[`data-${key}`] = String(value); return true; },
      deleteProperty: (_, key) => delete element.attributes[`data-${key}`] || true,
    });
    this.classList = {
      contains: name => element.className.split(/\s+/).includes(name),
      add: name => element.classList.toggle(name, true),
      remove: name => element.classList.toggle(name, false),
      toggle(name, on = !this.contains(name)) {
        element.className = element.className.split(/\s+/).filter(entry => entry && entry !== name).concat(on ? name : []).join(' ');
      },
    };
    // Attributes that scripts read and write as properties.
    for (const name of ['src', 'href', 'poster', 'title', 'type', 'allow']) {
      Object.defineProperty(this, name, {
        get: () => (name === 'title' || !element.attributes[name] ? element.attributes[name] || '' : new URL(element.attributes[name], window.location.href).href),
        set: value => { element.attributes[name] = String(value); if (name === 'src') element.error = null; },
      });
    }
  }
  get className() { return this.attributes.class || ''; }
  set className(value) { this.attributes.class = value; }
  get hidden() { return 'hidden' in this.attributes; }
  set hidden(value) { if (value) this.attributes.hidden = ''; else delete this.attributes.hidden; }
  getAttribute(name) { return this.attributes[name] ?? null; }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  removeAttribute(name) { delete this.attributes[name]; }
  get children() { return this.childNodes.filter(node => node instanceof Element); }
  get isConnected() { return this.window.document.contains(this); }
  get firstElementChild() { return this.children[0] || null; }
  get textContent() { return this.childNodes.map(node => (typeof node === 'string' ? node : node.textContent)).join(''); }
  set textContent(value) { this.childNodes = [String(value)]; }
  set innerHTML(html) { this.childNodes = []; parse(html, this); }
  append(...nodes) { for (const node of nodes) { node.remove?.(); if (node instanceof Element) node.parentNode = this; this.childNodes.push(node); } }
  after(node) {
    node.remove();
    node.parentNode = this.parentNode;
    this.parentNode.childNodes.splice(this.parentNode.childNodes.indexOf(this) + 1, 0, node);
  }
  remove() {
    if (this.parentNode) this.parentNode.childNodes = this.parentNode.childNodes.filter(node => node !== this);
    this.parentNode = null;
  }
  contains(node) { for (; node; node = node.parentNode) if (node === this) return true; return false; }
  matches(selector) {
    return selector.split(',').some(part => {
      const rules = part.trim().match(/^[a-z][\w-]*|[.#:][\w-]+|\[[^\]]+\]/g) || [];
      return rules.every(rule => {
        if (rule[0] === '.') return this.classList.contains(rule.slice(1));
        if (rule[0] === '#') return this.attributes.id === rule.slice(1);
        if (rule[0] === ':') return Boolean(this[rule.slice(1)]); // a test sets element.hover or element.focused
        if (rule[0] !== '[') return this.tagName === rule.toUpperCase();
        const [, name, value] = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(rule);
        return name in this.attributes && (value === undefined || this.attributes[name] === value);
      });
    });
  }
  closest(selector) { for (let node = this; node instanceof Element; node = node.parentNode) if (node.matches(selector)) return node; return null; }
  querySelectorAll(selector) { return this.children.flatMap(child => [...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)]); }
  querySelector(selector) { return this.querySelectorAll(selector)[0] || null; }
  getBoundingClientRect() { return this.box || { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
  focus() { this.window.document.activeElement = this; }
  click(detail) { return this.emit('click', detail); }
  // <dialog>
  showModal() { this.open = true; }
  close() { this.open = false; this.emit('close'); }
  // <video>
  play() { this.playing = true; return Promise.resolve(); }
  pause() { this.playing = false; }
  load() { this.loads = (this.loads || 0) + 1; }
}

function parse(html, root) {
  let parent = root;
  for (const [, text, closing, tag, attributes] of html.matchAll(/([^<]+)|<(\/?)([a-z][\w-]*)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*\/?>/gi)) {
    if (text) { if (text.trim()) parent.childNodes.push(decodeHtmlAttr(text)); continue; }
    if (closing) { while (parent !== root && parent.tagName !== tag.toUpperCase()) parent = parent.parentNode; if (parent !== root) parent = parent.parentNode; continue; }
    const element = new Element(tag, root.window);
    for (const [, name, value = ''] of attributes.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) element.attributes[name] = decodeHtmlAttr(value);
    parent.append(element);
    if (!VOID.has(tag.toLowerCase())) parent = element;
  }
}

/** The one Audio object of the player. A test drives it through emit(). */
class Audio extends Element {
  constructor(window) {
    super('audio', window);
    Object.assign(this, { paused: true, ended: false, duration: NaN, currentTime: 0, error: null, plays: 0 });
  }
  play() { this.paused = false; this.ended = false; this.plays += 1; this.emit('play'); return Promise.resolve(); }
  pause() { if (this.paused) return; this.paused = true; this.emit('pause'); }
  /** What a browser does when a file has loaded its length. */
  loaded(duration) { this.duration = duration; this.emit('loadedmetadata'); }
  finish() { this.paused = true; this.ended = true; this.emit('ended'); }
}

function browser(body, { url = 'https://example.test/', globals = {} } = {}) {
  const window = new Target();
  const timers = [];
  const storage = new Map();
  Object.assign(window, {
    location: new URL(url), console, URL, atob, Intl, Date, navigator: {}, HTMLDialogElement: Element, innerWidth: 1440, innerHeight: 900,
    matchMedia: () => ({ matches: false }),
    getComputedStyle: element => element.computed || {},
    setTimeout: callback => timers.push(callback),
    sessionStorage: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: key => storage.delete(key) },
    history: { state: null, replaceState(_, __, address) { window.location = new URL(address, window.location.href); }, pushState(state) { this.state = state; }, back() { this.state = null; } },
    CustomEvent: class { constructor(type) { this.type = type; } },
    ResizeObserver: class { constructor(callback) { window.resized = callback; } observe() {} },
    addEventListener: Target.prototype.addEventListener.bind(window),
    ...globals,
  });
  window.window = window;
  window.globalThis = window;
  const document = new Element('html', window);
  document.parentNode = window;
  Object.assign(document, { documentElement: document, body: new Element('body', window), activeElement: null,
    createElement: tag => new Element(tag, window) });
  document.append(document.body);
  window.document = document;
  window.audios = [];
  window.Audio = function () { const audio = new Audio(window); window.audios.push(audio); return audio; };
  parse(body, document.body);
  return {
    window, document,
    $: selector => document.querySelector(selector),
    $$: selector => document.querySelectorAll(selector),
    run(file) {
      vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../../src/js', file), 'utf8'), window, { filename: file });
      return this;
    },
    later() { for (const callback of timers.splice(0)) callback(); },
  };
}

module.exports = { browser };
