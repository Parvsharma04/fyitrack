const fs = require('node:fs');
const path = require('node:path');

const ORDER = ['format', 'sim', 'model', 'selftest'];
const EXPORTS = ['num', 'clamp', 'inr', 'monthLabel', 'simulate', 'monthly', 'pinImpact', 'normalize', 'presetState', 'runSelfTest', 'cleanItem', 'pfParts'];

/** Evaluates src/core/*.js (plain scripts) and returns the public functions for tests. */
function loadCore() {
  const dir = path.join(__dirname, '..', 'src', 'core');
  const code = ORDER.map((f) => fs.readFileSync(path.join(dir, f + '.js'), 'utf8')).join('\n');
  return new Function(code + '\nreturn {' + EXPORTS.join(',') + '};')();
}

module.exports = { loadCore };
