'use strict';
// LIVE mode: calls the paid API and appends every raw response to results/run-N/raw.jsonl.
// Re-running is safe: records already on disk are skipped (never paid for twice).
const fs = require('fs');
const path = require('path');
const { config, prompts, cost, readJsonl, ROOT } = require('./lib');
const { PLANNER_SYSTEM, ROUTER_SYSTEM, JUDGE_SYSTEM, judgeUser } = require('./prompts');
const { anthropicCall, mockCall } = require('./providers');

const keyOf = (r) => `${r.prompt_id}|${r.kind}|${r.role}|${r.target || ''}`;

async function collect({ out = path.join(ROOT, 'results'), mock = false, runs } = {}) {
  const cfg = config();
  const P = prompts();
  const nRuns = runs || cfg.runs;
  const call = mock ? mockCall : (c, req) => anthropicCall(c, req);
  fs.mkdirSync(out, { recursive: true });

  // spend already on disk counts toward the cap
  let spent = 0;
  for (let n = 1; n <= nRuns; n++) {
    for (const r of readJsonl(path.join(out, `run-${n}`, 'raw.jsonl'))) spent += cost(cfg, r.model, r.input_tokens, r.output_tokens);
  }
  console.log(`Already spent (on disk): $${spent.toFixed(4)}  cap: $${cfg.budget_usd_cap}`);

  for (let run = 1; run <= nRuns; run++) {
    const dir = path.join(out, `run-${run}`);
    fs.mkdirSync(dir, { recursive: true });
    const file = path.join(dir, 'raw.jsonl');
    const done = new Set(readJsonl(file).map(keyOf));

    // sequential on purpose: concurrency would distort latency measurements
    for (const p of P) {
      const steps = [
        { kind: 'gen', role: 'small', model: cfg.models.small },
        { kind: 'gen', role: 'large', model: cfg.models.large },
        { kind: 'route', role: 'router', model: cfg.models.router },
      ];
      const gens = {};
      for (const s of steps) {
        const rec = { run, prompt_id: p.id, kind: s.kind, role: s.role, model: s.model };
        if (done.has(keyOf(rec))) continue;
        await step(rec, s);
      }
      for (const role of ['small', 'large']) {
        const rec = { run, prompt_id: p.id, kind: 'judge', role: 'judge', target: role, model: cfg.models.judge };
        if (done.has(keyOf(rec))) continue;
        const g = readJsonl(file).find((x) => x.prompt_id === p.id && x.kind === 'gen' && x.role === role);
        gens[role] = g;
        await step(rec, { kind: 'judge', role: 'judge', model: cfg.models.judge }, g);
      }
    }

    async function step(rec, s, g) {
      if (spent > cfg.budget_usd_cap) throw new Error(`Spend cap $${cfg.budget_usd_cap} reached ($${spent.toFixed(4)}). Raise budget_usd_cap in config.json to continue.`);
      const p = P.find((x) => x.id === rec.prompt_id);
      let req;
      if (s.kind === 'gen') req = { model: s.model, max_tokens: cfg.max_tokens_generation, system: PLANNER_SYSTEM, user: p.text };
      else if (s.kind === 'route') req = { model: s.model, max_tokens: cfg.max_tokens_router, system: ROUTER_SYSTEM, user: p.text };
      else req = { model: s.model, max_tokens: cfg.max_tokens_judge, system: JUDGE_SYSTEM, user: judgeUser(p.text, g.text) };
      const res = await call(cfg, req, { kind: s.kind, role: s.role, promptId: p.id, run: rec.run, level: p.level, checks: p.checks, target: rec.target });
      const full = { ...rec, ...res, ts: new Date().toISOString() };
      fs.appendFileSync(file, JSON.stringify(full) + '\n');
      spent += cost(cfg, full.model, full.input_tokens, full.output_tokens);
      done.add(keyOf(full));
    }
    console.log(`run-${run} complete. Spent so far: $${spent.toFixed(4)}`);
  }
}

module.exports = { collect };
