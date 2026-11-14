'use strict';
// REPLAY mode: recomputes every number from results/run-N/raw.jsonl. No API key, no cost.
const fs = require('fs');
const path = require('path');
const { config, prompts, cost, readJsonl, mean, median, stdev, percentile, codeScore, parseJsonLoose, judgeScore, quality, ROOT } = require('./lib');

const LEVELS = ['simple', 'medium', 'complex'];
const listRuns = (dir) => fs.readdirSync(dir).filter((d) => /^run-\d+$/.test(d)).sort((a, b) => +a.slice(4) - +b.slice(4));

function analyzeRun(cfg, P, recs) {
  const idx = new Map();
  for (const r of recs) idx.set(`${r.prompt_id}|${r.kind}|${r.role}|${r.target || ''}`, r);
  let spendAll = 0, spendJudge = 0;
  for (const r of recs) {
    const c = cost(cfg, r.model, r.input_tokens, r.output_tokens);
    spendAll += c;
    if (r.kind === 'judge') spendJudge += c;
  }
  const rows = []; let skipped = 0, routerInvalid = 0;
  for (const p of P) {
    const route = idx.get(`${p.id}|route|router|`);
    const side = {}; let ok = !!route;
    for (const role of ['small', 'large']) {
      if (!ok) break;
      const g = idx.get(`${p.id}|gen|${role}|`);
      const j = idx.get(`${p.id}|judge|judge|${role}`);
      if (!g || !j) { ok = false; break; }
      const js = judgeScore(parseJsonLoose(j.text));
      if (js === null) { ok = false; break; }
      side[role] = { cost: cost(cfg, g.model, g.input_tokens, g.output_tokens), lat: g.latency_ms, q: quality(codeScore(g.text, p.checks), js) };
    }
    if (!ok) { skipped++; continue; }
    let pred = (parseJsonLoose(route.text) || {}).level;
    if (!LEVELS.includes(pred)) { routerInvalid++; pred = 'complex'; } // safe fallback: send to the large model
    rows.push({ id: p.id, level: p.level, pred, route: { cost: cost(cfg, route.model, route.input_tokens, route.output_tokens), lat: route.latency_ms }, ...side });
  }
  return { rows, skipped, routerInvalid, spendAll, spendJudge };
}

function policies(cfg, rows) {
  const routed = (pol) => rows.map((r) => { const c = r[pol[r.pred]]; return { id: r.id, level: r.level, cost: r.route.cost + c.cost, lat: r.route.lat + c.lat, q: c.q }; });
  const fixed = (role) => rows.map((r) => ({ id: r.id, level: r.level, cost: r[role].cost, lat: r[role].lat, q: r[role].q }));
  return {
    A_large_only: fixed('large'),
    S_small_only: fixed('small'),
    B_routing: routed(cfg.policy),
    B_medium_to_large: routed({ ...cfg.policy, medium: 'large' }),
    Oracle_perfect_router: rows.map((r) => { const c = r[cfg.policy[r.level]]; return { id: r.id, level: r.level, cost: c.cost, lat: c.lat, q: c.q }; }),
  };
}

function metrics(list, cfg) {
  const m = {
    cost_usd_per_request: mean(list.map((x) => x.cost)),
    eval_score_pass_rate_pct: 100 * mean(list.map((x) => (x.q >= cfg.pass_threshold ? 1 : 0))),
    quality_out_of_10: mean(list.map((x) => x.q)),
    latency_mean_ms: mean(list.map((x) => x.lat)),
    latency_p50_ms: percentile(list.map((x) => x.lat), 0.5),
    latency_p95_ms: percentile(list.map((x) => x.lat), 0.95),
  };
  for (const lv of LEVELS) {
    const sub = list.filter((x) => x.level === lv);
    m[`cost_${lv}`] = sub.length ? mean(sub.map((x) => x.cost)) : NaN;
    m[`quality_${lv}`] = sub.length ? mean(sub.map((x) => x.q)) : NaN;
  }
  return m;
}

const spread = (vals) => ({ median: median(vals), min: Math.min(...vals), max: Math.max(...vals), n: vals.length });

function analyze({ dir = path.join(ROOT, 'results'), out } = {}) {
  out = out || dir;
  const cfg = config(); const P = prompts();
  if (!fs.existsSync(dir)) throw new Error('No results directory: ' + dir);
  const runs = listRuns(dir);
  if (!runs.length) throw new Error('No run-N folders in ' + dir + '. Run `npm run measure:live` first (needs an API key), or use the committed results/.');

  const perRun = []; const warnings = [];
  for (const r of runs) {
    const a = analyzeRun(cfg, P, readJsonl(path.join(dir, r, 'raw.jsonl')));
    if (a.skipped) warnings.push(`${r}: ${a.skipped} prompt(s) skipped (missing or invalid records)`);
    if (a.routerInvalid) warnings.push(`${r}: ${a.routerInvalid} invalid router output(s), sent to large model`);
    const pol = policies(cfg, a.rows);
    const M = {}; for (const k of Object.keys(pol)) M[k] = metrics(pol[k], cfg);
    perRun.push({ run: r, n_prompts: a.rows.length, router_accuracy: mean(a.rows.map((x) => (x.pred === x.level ? 1 : 0))), spend_usd_all_calls: a.spendAll, spend_usd_judge: a.spendJudge, policies: M, _pol: pol });
  }

  const polNames = Object.keys(perRun[0].policies);
  const summary = { config: cfg, runs: runs.length, warnings, policies: {}, comparisons: {}, router_accuracy: spread(perRun.map((r) => r.router_accuracy)), total_spend_usd_all_calls: perRun.reduce((s, r) => s + r.spend_usd_all_calls, 0), total_spend_usd_judge: perRun.reduce((s, r) => s + r.spend_usd_judge, 0) };
  for (const p of polNames) {
    summary.policies[p] = {};
    for (const k of Object.keys(perRun[0].policies[p])) summary.policies[p][k] = spread(perRun.map((r) => r.policies[p][k]));
  }
  for (const p of polNames.filter((x) => x !== 'A_large_only')) {
    summary.comparisons[p + '_vs_A'] = {
      cost_saving_pct: spread(perRun.map((r) => 100 * (1 - r.policies[p].cost_usd_per_request / r.policies.A_large_only.cost_usd_per_request))),
      pass_rate_delta_pp: spread(perRun.map((r) => r.policies[p].eval_score_pass_rate_pct - r.policies.A_large_only.eval_score_pass_rate_pct)),
      latency_mean_delta_ms: spread(perRun.map((r) => r.policies[p].latency_mean_ms - r.policies.A_large_only.latency_mean_ms)),
      quality_delta_points: spread(perRun.map((r) => r.policies[p].quality_out_of_10 - r.policies.A_large_only.quality_out_of_10)),
      latency_p50_delta_ms: spread(perRun.map((r) => r.policies[p].latency_p50_ms - r.policies.A_large_only.latency_p50_ms)),
    };
  }
  // consistency: stdev of the per-prompt quality across runs, averaged over prompts
  summary.consistency_mean_per_prompt_stdev_of_quality = {};
  for (const p of polNames) {
    const byId = new Map();
    for (const r of perRun) for (const x of r._pol[p]) { if (!byId.has(x.id)) byId.set(x.id, []); byId.get(x.id).push(x.q); }
    summary.consistency_mean_per_prompt_stdev_of_quality[p] = mean([...byId.values()].map(stdev));
  }
  summary.per_run = perRun.map(({ _pol, ...rest }) => rest);

  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(summary, null, 2));
  const md = render(summary);
  fs.writeFileSync(path.join(out, 'summary.md'), md);
  console.log(md);
  return summary;
}

const f = (x, d) => (Number.isFinite(x) ? x.toFixed(d) : 'n/a');
const cell = (s, d, scale = 1) => `${f(s.median * scale, d)} [${f(s.min * scale, d)}–${f(s.max * scale, d)}]`;

function render(S) {
  const L = [];
  L.push(`# Results (${S.runs} runs; each cell = median [min–max] across runs)`, '');
  L.push(`Models: small=${S.config.models.small}, large=${S.config.models.large}, router=${S.config.models.router}, judge=${S.config.models.judge}`);
  L.push(`Prices read on ${S.config.prices_source.read_on} from ${S.config.prices_source.url}`, '');
  if (S.warnings.length) L.push('**Warnings:**', ...S.warnings.map((w) => '- ' + w), '');
  L.push(`Evaluation score = % of responses with quality >= ${S.config.pass_threshold}/10 (threshold fixed in config.json before any run).`, '');
  L.push('| Policy | Cost per request (USD) | Evaluation score (% pass) | Quality (/10) | Latency mean (ms) | Latency p50 (ms) | Latency p95 (ms) |', '|---|---|---|---|---|---|---|');
  for (const [p, m] of Object.entries(S.policies)) L.push(`| ${p} | ${cell(m.cost_usd_per_request, 6)} | ${cell(m.eval_score_pass_rate_pct, 1)} | ${cell(m.quality_out_of_10, 2)} | ${cell(m.latency_mean_ms, 0)} | ${cell(m.latency_p50_ms, 0)} | ${cell(m.latency_p95_ms, 0)} |`);
  L.push('', '## Against A_large_only (per run, then median [min–max])', '', '| Policy | Cost saving (%) | Eval score delta (pp) | Quality delta (points) | Latency mean delta (ms) | Latency p50 delta (ms) |', '|---|---|---|---|---|---|');
  for (const [p, c] of Object.entries(S.comparisons)) L.push(`| ${p.replace('_vs_A', '')} | ${cell(c.cost_saving_pct, 1)} | ${cell(c.pass_rate_delta_pp, 1)} | ${cell(c.quality_delta_points, 2)} | ${cell(c.latency_mean_delta_ms, 0)} | ${cell(c.latency_p50_delta_ms, 0)} |`);
  L.push('', `Quality counts as maintained when the median eval-score delta is no worse than -${S.config.non_inferiority_margin_pp} percentage points (margin fixed in config.json before any run):`);
  for (const [p, c] of Object.entries(S.comparisons)) L.push(`- ${p.replace('_vs_A', '')}: ${c.pass_rate_delta_pp.median >= -S.config.non_inferiority_margin_pp ? 'maintained' : 'NOT maintained'} (median delta ${f(c.pass_rate_delta_pp.median, 1)} pp)`);
  L.push('', '## By complexity level (mean cost USD / mean quality)', '', '| Policy | simple | medium | complex |', '|---|---|---|---|');
  for (const [p, m] of Object.entries(S.policies)) L.push(`| ${p} | ${LEVELS.map((lv) => `${f(m['cost_' + lv].median, 6)} / ${f(m['quality_' + lv].median, 2)}`).join(' | ')} |`);
  L.push('', `Router accuracy vs hand labels: ${cell(S.router_accuracy, 3)}`);
  L.push('', 'Consistency (mean over prompts of the stdev of quality across runs; lower = steadier):');
  for (const [p, v] of Object.entries(S.consistency_mean_per_prompt_stdev_of_quality)) L.push(`- ${p}: ${f(v, 3)}`);
  L.push('', `Total spend of the recorded runs, all calls: $${f(S.total_spend_usd_all_calls, 4)} (of which judge: $${f(S.total_spend_usd_judge, 4)}). Judge cost is NOT part of any policy's cost per request.`);
  return L.join('\n');
}

module.exports = { analyze };
