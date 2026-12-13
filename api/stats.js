// GET /api/stats → { total:{pv,uv,avg}, days:[{d,pv,uv,avg}] }（近 30 天，台北時間；avg 單位：秒）
import { pipeline, taipeiDay, PREFIX as P } from './_redis.js';

const DAYS = 30;

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'GET only' }); }
  const days = [];
  for (let i = DAYS - 1; i >= 0; i--) days.push(taipeiDay(new Date(Date.now() - i * 86400000)));
  const cmds = [['GET', P + 'pv'], ['PFCOUNT', P + 'uv'], ['GET', P + 'dur'], ['GET', P + 'first']];
  for (const d of days) cmds.push(['GET', P + 'pv:' + d], ['PFCOUNT', P + 'uv:' + d], ['GET', P + 'dur:' + d]);
  try {
    const r = await pipeline(cmds);
    const n = v => Number(v) || 0;
    const pv = n(r[0]), uv = n(r[1]), dur = n(r[2]);
    const out = {
      since: r[3] || null,
      total: { pv, uv, avg: pv ? dur / pv / 1000 : 0 },
      days: days.map((d, i) => {
        const dpv = n(r[4 + i * 3]), duv = n(r[5 + i * 3]), ddur = n(r[6 + i * 3]);
        return { d, pv: dpv, uv: duv, avg: dpv ? ddur / dpv / 1000 : 0 };
      })
    };
    return res.status(200).json(out);
  } catch (e) {
    return res.status(503).json({ error: String(e.message || e) });
  }
}
