'use strict';
// Pipeline self-test with the FAKE provider. Never writes into results/.
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { collect } = require('../src/collect');
const { analyze } = require('../src/analyze');
const { codeScore, judgeScore, quality } = require('../src/lib');

(async () => {
  // scoring unit checks
  const good = 'x\n```json\n{"days":3,"total_cost_vnd":2800000,"places":["a","b"]}\n```';
  const over = 'x\n```json\n{"days":3,"total_cost_vnd":3500000,"places":["a"]}\n```';
  assert.deepStrictEqual(codeScore(good, { days: 3, budget_vnd: 3000000, min_places: null }), { earned: 4, max: 4 });
  assert.deepStrictEqual(codeScore(over, { days: 3, budget_vnd: 3000000, min_places: null }), { earned: 2, max: 4 });
  assert.deepStrictEqual(codeScore('no json', { days: null, budget_vnd: null, min_places: 5 }), { earned: 0, max: 2 });
  assert.strictEqual(judgeScore({ constraints: 2, feasibility: 1, completeness: 2 }), 5);
  assert.strictEqual(judgeScore({ constraints: 3, feasibility: 1, completeness: 2 }), null);
  assert.strictEqual(quality({ earned: 4, max: 4 }, 6), 10);

  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'b5-mock-'));
  await collect({ out: dir, mock: true, runs: 5 });
  const s1 = analyze({ dir });
  const before = fs.readFileSync(path.join(dir, 'summary.json'), 'utf8');
  const s2 = analyze({ dir }); // replay must be deterministic
  assert.strictEqual(before, fs.readFileSync(path.join(dir, 'summary.json'), 'utf8'));
  assert.strictEqual(s1.runs, 5);
  assert.ok(s1.policies.B_routing.cost_usd_per_request.median < s1.policies.A_large_only.cost_usd_per_request.median);

  // resume: a second collect must not append duplicates
  const lines = () => fs.readFileSync(path.join(dir, 'run-1', 'raw.jsonl'), 'utf8').split('\n').filter(Boolean).length;
  const n = lines(); await collect({ out: dir, mock: true, runs: 5 });
  assert.strictEqual(lines(), n);
  assert.strictEqual(n, 30 * 5);
  console.log('\nALL TESTS PASSED (fake provider; these numbers mean nothing about real models).');
})().catch((e) => { console.error(e); process.exit(1); });
