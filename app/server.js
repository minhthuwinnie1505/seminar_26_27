'use strict';
// Small working travel planner with model routing, for the live demo and as a practical illustration.
//   node app/server.js            live: needs ANTHROPIC_API_KEY, calls the real API
//   node app/server.js --demo     demo: no API calls, canned answers, rule-based router, cost = 0
// Binds to 127.0.0.1 only. The API key never leaves the server.
const http = require('http');
const { config, cost, parseJsonLoose } = require('../src/lib');
const { PLANNER_SYSTEM, ROUTER_SYSTEM } = require('../src/prompts');
const { anthropicCall } = require('../src/providers');

const cfg = config();
const DEMO = process.argv.includes('--demo') || !process.env.ANTHROPIC_API_KEY;
const PORT = Number(process.env.PORT || 3000);
const stats = { requests: 0, spent_usd: 0, est_always_large_usd: 0, routed: { small: 0, large: 0 } };

// Free rule-based router (used in demo mode; an alternative to the LLM router for production).
const CUES = [/trẻ|em bé|bé \d|người lớn tuổi|\d+ tuổi/i, /ăn chay|halal|dị ứng|không gluten|ăn kiêng/i, /xe lăn|hạn chế đi bộ|say sóng|sợ độ cao|sợ muỗi/i, /nhóm \d+|\d+ người|gia đình|cặp đôi|đoàn/i, /mưa|thời tiết/i, /wifi|làm việc từ xa/i];
function rulesLevel(t) {
  const cues = CUES.filter((r) => r.test(t)).length;
  if (cues >= 2) return 'complex';
  if (/\d+\s*ngày|ngân sách|triệu/i.test(t)) return 'medium';
  return 'simple';
}

async function plan(text) {
  const t0 = performance.now();
  if (DEMO) {
    const level = rulesLevel(text); const role = cfg.policy[level];
    return { demo: true, level, role, model: cfg.models[role], answer: '[DEMO] Không gọi API. Chạy với ANTHROPIC_API_KEY để nhận kế hoạch thật.', usage: { input_tokens: 0, output_tokens: 0 }, cost_usd: 0, router_cost_usd: 0, latency_ms: Math.round(performance.now() - t0) };
  }
  const r = await anthropicCall(cfg, { model: cfg.models.router, max_tokens: cfg.max_tokens_router, system: ROUTER_SYSTEM, user: text });
  let level = (parseJsonLoose(r.text) || {}).level;
  if (!['simple', 'medium', 'complex'].includes(level)) level = 'complex'; // safe fallback
  const role = cfg.policy[level]; const model = cfg.models[role];
  const g = await anthropicCall(cfg, { model, max_tokens: cfg.max_tokens_generation, system: PLANNER_SYSTEM, user: text });
  const routerCost = cost(cfg, cfg.models.router, r.input_tokens, r.output_tokens);
  const c = routerCost + cost(cfg, model, g.input_tokens, g.output_tokens);
  // ESTIMATE only: same token counts priced at the large model
  const est = cost(cfg, cfg.models.large, g.input_tokens, g.output_tokens);
  stats.est_always_large_usd += est; stats.spent_usd += c;
  return { demo: false, level, role, model, answer: g.text, usage: { input_tokens: g.input_tokens, output_tokens: g.output_tokens }, cost_usd: c, router_cost_usd: routerCost, latency_ms: Math.round(performance.now() - t0) };
}

const PAGE = `<!doctype html><meta charset="utf-8"><title>Travel planner with model routing</title>
<style>body{font-family:Arial,sans-serif;max-width:820px;margin:24px auto;padding:0 12px}textarea{width:100%;height:90px}pre{white-space:pre-wrap;background:#f4f4f4;padding:10px}.k{color:#555}</style>
<h2>Travel planner with model routing</h2><p class="k" id="mode"></p>
<textarea id="q">Lên lịch trình du lịch Đà Lạt 3 ngày 2 đêm cho 1 người với ngân sách 3 triệu đồng.</textarea><br><button id="go">Plan</button>
<p id="meta" class="k"></p><pre id="out"></pre><p id="stats" class="k"></p>
<script>
const $=id=>document.getElementById(id);
async function stats(){const s=await (await fetch('/api/stats')).json();$('mode').textContent=s.demo?'DEMO mode: no API calls, cost = 0':'LIVE mode';$('stats').textContent='Requests: '+s.requests+' | small: '+s.routed.small+' large: '+s.routed.large+' | spent: $'+s.spent_usd.toFixed(5)+' | estimated if always large: $'+s.est_always_large_usd.toFixed(5)+' (estimate)';}
$('go').onclick=async()=>{$('out').textContent='...';const r=await fetch('/api/plan',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({text:$('q').value})});const d=await r.json();
if(d.error){$('out').textContent=d.error;return;}
$('meta').textContent='level: '+d.level+' | model: '+d.model+' | cost: $'+d.cost_usd.toFixed(6)+' (router $'+d.router_cost_usd.toFixed(7)+') | latency: '+d.latency_ms+' ms';$('out').textContent=d.answer;stats();};
stats();
</script>`;

http.createServer(async (req, res) => {
  const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'content-type': type + '; charset=utf-8' }); res.end(type === 'application/json' ? JSON.stringify(body) : body); };
  try {
    if (req.method === 'GET' && req.url === '/') return send(200, PAGE, 'text/html');
    if (req.method === 'GET' && req.url === '/api/stats') return send(200, { demo: DEMO, ...stats });
    if (req.method === 'POST' && req.url === '/api/plan') {
      let body = ''; for await (const ch of req) { body += ch; if (body.length > 10000) return send(413, { error: 'Request too large' }); }
      const text = String((JSON.parse(body || '{}')).text || '').trim();
      if (!text || text.length > 2000) return send(400, { error: 'text must be 1-2000 characters' });
      const out = await plan(text); stats.requests++; stats.routed[out.role]++;
      return send(200, out);
    }
    send(404, { error: 'not found' });
  } catch (e) { send(500, { error: 'server error: ' + e.message }); }
}).listen(PORT, '127.0.0.1', () => console.log(`${DEMO ? 'DEMO' : 'LIVE'} server on http://127.0.0.1:${PORT}`));
