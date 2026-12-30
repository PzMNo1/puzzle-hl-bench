'use strict';

// Loads the original main-site logic puzzle solvers (copied verbatim under
// vendor/site-logic/js) inside a minimal browser-like VM context. Only
// `window.solve*` functions are used by the benchmark; we never call the
// site's UI code.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

let cachedWindow = null;

function load() {
  if (cachedWindow) return cachedWindow;
  const dir = path.join(__dirname, '..', 'vendor', 'site-logic', 'js');
  const sandbox = {
    window: {},
    console,
    performance,
    Math,
    Date,
    JSON,
    Array,
    Object,
    String,
    Number,
    Boolean,
    RegExp,
    Error,
    TypeError,
    RangeError,
    Set,
    Map,
    Int8Array,
    Uint8Array,
    Int16Array,
    Uint16Array,
    Int32Array,
    Uint32Array,
    Float32Array,
    Float64Array,
    BigInt,
  };
  sandbox.globalThis = sandbox;
  const context = vm.createContext(sandbox);
  const files = fs.readdirSync(dir).filter((f) => f.endsWith('.js')).sort();
  for (const f of files) {
    try {
      vm.runInContext(fs.readFileSync(path.join(dir, f), 'utf8'), context, { filename: f });
    } catch (e) {
      throw new Error(`failed to load site solver ${f}: ${e.message}`);
    }
  }
  cachedWindow = sandbox.window;
  return cachedWindow;
}

function solver(name) {
  const w = load();
  const fn = w[name];
  if (typeof fn !== 'function') {
    throw new Error(`site solver ${name} not found`);
  }
  return fn;
}

module.exports = { load, solver };
