'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const loadJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const config = () => loadJson(path.join(ROOT, 'config.json'));
const prompts = () => loadJson(path.join(ROOT, 'data', 'prompts.json'));

function cost(cfg, model, inTok, outTok) {
  const p = cfg.prices_usd_per_mtok[model];
  if (!p) throw new Error('No price configured for model ' + model);
  return (inTok * p.in + outTok * p.out) / 1e6;
}

function readJsonl(file) {
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
}

const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const median = (a) => {
  const s = [...a].sort((x, y) => x - y);
  const n = s.length;
  if (!n) return NaN;
  return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
};
const stdev = (a) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1));
};
function percentile(a, p) {
  const s = [...a].sort((x, y) => x - y);
  if (!s.length) return NaN;
  const i = (s.length - 1) * p;
  const lo = Math.floor(i), hi = Math.ceil(i);
  return s[lo] + (s[hi] - s[lo]) * (i - lo);
}

// ---- scoring -------------------------------------------------------------
function extractPlanJson(text) {
  const m = [...String(text).matchAll(/```json\s*([\s\S]*?)```/g)];
  if (!m.length) return null;
  try { return JSON.parse(m[m.length - 1][1]); } catch { return null; }
}

// Code-checked part. Returns {earned, max}; max depends on which checks apply.
function codeScore(text, checks) {
  const j = extractPlanJson(text);
  let earned = 0, max = 1;
  const okFormat = !!j && Number.isFinite(j.days) && Number.isFinite(j.total_cost_vnd) && Array.isArray(j.places);
  if (okFormat) earned += 1;
  if (checks.days != null || checks.min_places != null) {
    max += 1;
    let ok = okFormat;
    if (ok && checks.days != null) ok = j.days === checks.days;
    if (ok && checks.min_places != null) ok = j.places.length >= checks.min_places;
    if (ok) earned += 1;
  }
  if (checks.budget_vnd != null) {
    max += 2;
    if (okFormat && j.total_cost_vnd <= checks.budget_vnd) earned += 2;
  }
  return { earned, max };
}

function parseJsonLoose(text) {
  const m = String(text).match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}

// Judge part: 3 criteria x 0..2 = 0..6. Returns null if the judge output is invalid.
function judgeScore(j) {
  let s = 0;
  for (const k of ['constraints', 'feasibility', 'completeness']) {
    const v = j && j[k];
    if (!Number.isFinite(v) || v < 0 || v > 2) return null;
    s += v;
  }
  return s;
}

// Normalised to /10 so prompts with fewer applicable code checks stay comparable.
const quality = (code, judge) => (10 * (code.earned + judge)) / (code.max + 6);

module.exports = {
  ROOT, config, prompts, cost, readJsonl, mean, median, stdev, percentile,
  extractPlanJson, codeScore, parseJsonLoose, judgeScore, quality,
};
