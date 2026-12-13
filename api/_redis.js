// Upstash Redis REST 小工具（Vercel Serverless Function 共用；底線開頭的檔案不會被當成 API 路由）
// 環境變數：在 Vercel 的 Storage → Upstash for Redis 連結後會自動注入
//   KV_REST_API_URL / KV_REST_API_TOKEN（Marketplace 整合）或
//   UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN（手動設定）
const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

export const PREFIX = 'csie-isles:';
export const configured = () => Boolean(URL_ && TOKEN);

/** 一次送多個指令；回傳每個指令的 result 陣列 */
export async function pipeline(cmds) {
  if (!configured()) throw new Error('Upstash Redis is not configured (missing REST URL / TOKEN env vars)');
  const r = await fetch(URL_.replace(/\/$/, '') + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds)
  });
  if (!r.ok) throw new Error('Upstash HTTP ' + r.status);
  const out = await r.json();
  return out.map(x => {
    if (x.error) throw new Error(x.error);
    return x.result;
  });
}

/** 台北時間的 YYYY-MM-DD */
export function taipeiDay(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
