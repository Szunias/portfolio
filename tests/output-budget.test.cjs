const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { enforceDistBudget } = require('../scripts/build/output-budget.cjs');

const MB = 1024 * 1024;

function measure(t, sizes) {
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-budget-'));
  t.after(() => fs.rmSync(dist, { recursive: true, force: true }));
  // Empty files with a declared length take no space on the disk.
  sizes.forEach((size, index) => {
    fs.writeFileSync(path.join(dist, `${index}.mp4`), '');
    fs.truncateSync(path.join(dist, `${index}.mp4`), size);
  });
  const warnings = [];
  enforceDistBudget(dist, { log() {}, warn: text => warnings.push(text) });
  return warnings;
}

test('a site within the budget passes quietly', t => {
  assert.deepEqual(measure(t, [60 * MB, 60 * MB]), []);
});

test('a site above 700 MB is refused, and one close to it is announced', t => {
  assert.throws(() => measure(t, [...Array(10).fill(70 * MB), 1]), /above the 700\.00 MB deploy budget/);
  assert.match(measure(t, Array(10).fill(64 * MB)).join('\n'), /above 90% of the 700\.00 MB deploy budget/);
});

test('a single file above 80 MB is refused, and one close to it is announced', t => {
  assert.throws(() => measure(t, [80 * MB + 1]), /0\.mp4 is 80\.00 MB, above the 80\.00 MB single-file budget/);
  assert.match(measure(t, [75 * MB]).join('\n'), /0\.mp4 75\.00 MB is above 90%/);
});
