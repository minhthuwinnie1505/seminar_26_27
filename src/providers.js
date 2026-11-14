'use strict';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Real call to the Anthropic Messages API. Latency is the wall-clock time of the
// successful attempt only (retries after 429/5xx are not included).
async function anthropicCall(cfg, req) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error('ANTHROPIC_API_KEY is not set (live mode only; replay needs no key).');
  const body = {
    model: req.model,
    max_tokens: req.max_tokens,
    system: req.system,
    messages: [{ role: 'user', content: req.user }],
  };
  if (cfg.temperature != null) body.temperature = cfg.temperature;
  for (let attempt = 0; attempt < 5; attempt++) {
    const t0 = performance.now();
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify(body),
    });
    const latency = performance.now() - t0;
    if (res.ok) {
      const d = await res.json();
      const text = (d.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
      return {
        text,
        input_tokens: d.usage.input_tokens,
        output_tokens: d.usage.output_tokens,
        latency_ms: Math.round(latency),
        stop_reason: d.stop_reason || null,
      };
    }
    if (res.status === 429 || res.status >= 500) { await sleep(1000 * 2 ** attempt); continue; }
    throw new Error(`API ${res.status}: ${await res.text()}`);
  }
  throw new Error('API retries exhausted');
}

// ---- deterministic fake provider, used ONLY by `npm test` and --mock ---------
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

async function mockCall(cfg, req, meta) {
  const r = rng(hash(JSON.stringify([req.model, meta.kind, meta.role, meta.promptId, meta.run, meta.target || ''])));
  const inTok = Math.round(req.user.length / 3) + 150;
  if (meta.kind === 'route') {
    const levels = ['simple', 'medium', 'complex'];
    let i = levels.indexOf(meta.level);
    if (r() > 0.85) i = Math.max(0, Math.min(2, i + (r() < 0.5 ? -1 : 1)));
    return { text: JSON.stringify({ level: levels[i] }), input_tokens: inTok, output_tokens: 10, latency_ms: Math.round(400 + r() * 200), stop_reason: 'end_turn' };
  }
  const skill = (role, level) => (role === 'large' ? 0.93 : { simple: 0.92, medium: 0.72, complex: 0.42 }[level]);
  if (meta.kind === 'gen') {
    const good = r() < skill(meta.role, meta.level);
    const c = meta.checks;
    const days = c.days != null ? (good ? c.days : c.days - 1) : 1;
    const total = c.budget_vnd != null ? Math.round(c.budget_vnd * (good ? 0.9 : 1.25)) : 0;
    const n = c.min_places != null ? (good ? c.min_places : c.min_places - 1) : 4;
    const places = Array.from({ length: n }, (_, i) => 'Địa điểm ' + (i + 1));
    const text = 'Kế hoạch (dữ liệu giả lập).\n```json\n' + JSON.stringify({ days, total_cost_vnd: total, places }) + '\n```';
    const out = meta.role === 'large' ? 900 + r() * 300 : 700 + r() * 300;
    const lat = meta.role === 'large' ? 4000 + r() * 1500 : 1300 + r() * 500;
    return { text, input_tokens: inTok, output_tokens: Math.round(out), latency_ms: Math.round(lat), stop_reason: 'end_turn' };
  }
  // judge
  const good = r() < skill(meta.target, meta.level) + 0.05;
  const s = () => (good ? (r() < 0.8 ? 2 : 1) : (r() < 0.5 ? 1 : 0));
  return { text: JSON.stringify({ constraints: s(), feasibility: s(), completeness: s() }), input_tokens: inTok + 800, output_tokens: 20, latency_ms: Math.round(900 + r() * 300), stop_reason: 'end_turn' };
}

module.exports = { anthropicCall, mockCall };
