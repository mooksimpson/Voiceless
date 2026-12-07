// Receives anonymous usage pings from the walk and stores one record per visit.
// Everything happens in one Redis script call per ping, to stay well inside the free plan.
const { pipeline } = require('./_redis');
const clip = (v, n = 40) => String(v == null ? '' : v).slice(0, n);

const SCRIPT = `
local k=KEYS[1]
local f={'start','vid','os','br','mob','screen','ref','lang','country','city'}
for i,name in ipairs(f) do redis.call('HSETNX',k,name,ARGV[i]) end
redis.call('HSET',k,'last',ARGV[11],'found',ARGV[12],'total',ARGV[13],'land',ARGV[14],'land_'..ARGV[14],1)
local c=tonumber(redis.call('HGET',k,'active') or '0')
if tonumber(ARGV[15])>c then redis.call('HSET',k,'active',ARGV[15]) end
if ARGV[16]=='start' then redis.call('HSET',k,'started',1) end
if ARGV[16]=='finished' then redis.call('HSET',k,'finished',1) end
if ARGV[17]=='1' then redis.call('HSET',k,'birds',1) end
redis.call('ZADD','sessions','NX',ARGV[11],ARGV[18])
redis.call('SADD','visitors',ARGV[2])
redis.call('EXPIRE',k,31536000)
return 1`;

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).end(); return; }
  let b = req.body;
  if (Buffer.isBuffer(b)) b = b.toString();
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  if (!b || !/^[a-z0-9]{6,40}$/.test(b.sid || '') || !/^[a-z0-9]{6,40}$/.test(b.vid || '')) { res.status(400).end(); return; }
  const now = Date.now(), h = req.headers;
  let city = '';
  try { city = decodeURIComponent(h['x-vercel-ip-city'] || ''); } catch (e) {}
  const args = [
    now, clip(b.vid), clip(b.os, 12), clip(b.br, 12), b.mob ? 1 : 0, clip(b.w, 6) + 'x' + clip(b.h, 6), clip(b.ref, 120),
    clip(b.lang, 12), clip(h['x-vercel-ip-country'], 4), clip(city, 40),
    now, Math.min(99, b.found | 0), b.total | 0, clip(b.land, 16) || 'none', Math.min(86400, b.active | 0),
    clip(b.ev, 12), b.birds ? 1 : 0, b.sid
  ].map(String);
  try { await pipeline([['EVAL', SCRIPT, 1, 's:' + b.sid, ...args]]); res.status(204).end(); }
  catch (e) { res.status(500).end(); }
};
