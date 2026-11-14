#!/usr/bin/env node
'use strict';
const path = require('path');
const { collect } = require('./collect');
const { analyze } = require('./analyze');
const { config, prompts, ROOT } = require('./lib');

const args = process.argv.slice(2);
const cmd = args[0];
const opt = (name) => { const i = args.indexOf('--' + name); return i >= 0 ? args[i + 1] : undefined; };
const flag = (name) => args.includes('--' + name);

(async () => {
  if (cmd === 'collect') {
    await collect({ out: path.resolve(opt('out') || path.join(ROOT, 'results')), mock: flag('mock'), runs: opt('runs') ? +opt('runs') : undefined });
  } else if (cmd === 'analyze') {
    analyze({ dir: path.resolve(opt('dir') || path.join(ROOT, 'results')) });
  } else if (cmd === 'estimate') {
    const cfg = config(); const P = prompts();
    const chars = P.reduce((s, p) => s + p.text.length, 0);
    console.log(`Prompts: ${P.length}, runs: ${cfg.runs}, spend cap: $${cfg.budget_usd_cap}`);
    console.log(`Prompt text ~${Math.round(chars / 3)} tokens in total; output tokens dominate cost. Run 1 run first (node src/cli.js collect --runs 1), read the spend line, multiply by ${cfg.runs}.`);
  } else {
    console.log('Usage:\n  node src/cli.js analyze [--dir results]            replay: recompute numbers from raw logs (no key)\n  node src/cli.js collect [--runs N] [--out dir]     live: call the API and append raw logs (needs ANTHROPIC_API_KEY)\n  node src/cli.js collect --mock --out results-mock  fake provider, for testing only');
    process.exit(cmd ? 1 : 0);
  }
})().catch((e) => { console.error('ERROR:', e.message); process.exit(1); });
