// One page load is one visit. Attribute visible seconds to its start date.
const {createHash}=require('node:crypto')
const script=`
local key='atlas:s:'..ARGV[1]
local uid=ARGV[2]
local elapsed=tonumber(ARGV[3])
local today=ARGV[4]
local day=redis.call('HGET',key,'date')
if not day then
  day=today
  redis.call('HSET',key,'date',day,'seconds',0,'start',ARGV[5])
  redis.call('EXPIRE',key,172800)
  for _,k in ipairs({'atlas:all','atlas:'..day}) do
    redis.call('HINCRBY',k,'visits',1)
    redis.call('SADD',k..':users',uid)
  end
end
local prev=tonumber(redis.call('HGET',key,'seconds'))
local delta=math.min(elapsed,tonumber(ARGV[5])-tonumber(redis.call('HGET',key,'start'))+2)-prev
if delta>0 then
  redis.call('HINCRBY',key,'seconds',delta)
  redis.call('HINCRBY','atlas:all','seconds',delta)
  redis.call('HINCRBY','atlas:'..day,'seconds',delta)
end
return 1`
const day=t=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei'}).format(t)
module.exports=async function visits(req,res){
  res.setHeader('Cache-Control','no-store')
  const url=process.env.UPSTASH_REDIS_REST_URL||process.env.KV_REST_API_URL
  const token=process.env.UPSTASH_REDIS_REST_TOKEN||process.env.KV_REST_API_TOKEN
  if(!url||!token)return res.status(503).json({error:'unconfigured'})
  const now=Date.now()
  async function redis(path,data){
    const r=await fetch(url+path,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data),signal:AbortSignal.timeout(5000)})
    const v=await r.json()
    if(!r.ok||v.error||Array.isArray(v)&&v.some(x=>x.error))throw Error('Redis unavailable')
    return v
  }
  try{
    if(req.method==='POST'){
      if(req.headers['sec-fetch-site']==='cross-site'||!req.headers['content-type']?.startsWith('application/json'))return res.status(403).end()
      const {sid,uid,seconds}=req.body||{},valid=x=>typeof x==='string'&&/^[a-f0-9-]{36}$/i.test(x)
      if(!valid(uid)||!valid(sid)||!Number.isInteger(seconds)||seconds<0||seconds>86400)return res.status(400).end()
      await redis('', ['EVAL',script,0,sid,createHash('sha256').update(uid).digest('hex'),seconds,day(now),Math.floor(now/1000)])
      return res.status(204).end()
    }
    if(req.method!=='GET')return res.status(405).end()
    const dates=['all',...Array.from({length:30},(_,i)=>day(now-i*86400000))]
    const rows=await redis('/pipeline',dates.flatMap(d=>[['HMGET','atlas:'+d,'visits','seconds'],['SCARD','atlas:'+d+':users']]))
    return res.json(dates.map((date,i)=>{
      const [visits,seconds]=rows[2*i].result
      return {date,visits:+visits,unique:+rows[2*i+1].result,avg:visits?Math.round(seconds/visits):0}
    }))
  }catch{return res.status(502).json({error:'storage'})}
}
