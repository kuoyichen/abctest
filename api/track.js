// POST /api/track
//   { t: 'visit', vid }        → 來訪人次 +1、加入不重複訪客（全站與當日）
//   { t: 'dur',   vid, ms }    → 累計停留毫秒（全站與當日）
import { pipeline, taipeiDay, PREFIX as P } from './_redis.js';

const TTL = 60 * 60 * 24 * 400;   // 每日資料保留約 400 天

function parseBody(req) {
  const b = req.body;
  if (!b) return {};
  if (typeof b === 'object' && !Buffer.isBuffer(b)) return b;
  try { return JSON.parse(Buffer.isBuffer(b) ? b.toString('utf8') : b); } catch { return {}; }
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'POST only' }); }
  const body = parseBody(req);
  const vid = typeof body.vid === 'string' ? body.vid.slice(0, 64) : '';
  if (!/^[\w-]{8,64}$/.test(vid)) return res.status(400).json({ error: 'bad vid' });
  const day = taipeiDay();
  try {
    if (body.t === 'visit') {
      await pipeline([
        ['INCR', P + 'pv'],
        ['PFADD', P + 'uv', vid],
        ['INCR', P + 'pv:' + day], ['EXPIRE', P + 'pv:' + day, TTL],
        ['PFADD', P + 'uv:' + day, vid], ['EXPIRE', P + 'uv:' + day, TTL],
        ['SET', P + 'first', day, 'NX']
      ]);
    } else if (body.t === 'dur') {
      const ms = Math.round(Number(body.ms));
      if (!Number.isFinite(ms) || ms <= 0) return res.status(400).json({ error: 'bad ms' });
      const clamped = Math.min(ms, 5 * 60 * 1000);     // 單次最多計 5 分鐘（前端每 60 秒回報一次）
      await pipeline([
        ['INCRBY', P + 'dur', clamped],
        ['INCRBY', P + 'dur:' + day, clamped], ['EXPIRE', P + 'dur:' + day, TTL]
      ]);
    } else {
      return res.status(400).json({ error: 'bad type' });
    }
    return res.status(204).end();
  } catch (e) {
    return res.status(503).json({ error: String(e.message || e) });
  }
}
