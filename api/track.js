// Receives anonymous usage pings from the walk and stores one record per visit.
const { pipeline } = require('./_redis');
const clip = (v, n = 40) => String(v == null ? '' : v).slice(0, n);
module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.status(405).end(); return; }
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  if (Buffer.isBuffer(b)) { try { b = JSON.parse(b.toString()); } catch (e) { b = null; } }
  if (!b || !/^[a-z0-9]{6,40}$/.test(b.sid || '') || !/^[a-z0-9]{6,40}$/.test(b.vid || '')) { res.status(400).end(); return; }
  const now = Date.now(), k = 's:' + b.sid, h = req.headers;
  const country = clip(h['x-vercel-ip-country'], 4), city = clip(decodeURIComponent(h['x-vercel-ip-city'] || ''), 40);
  const cmds = [
    ['HSETNX', k, 'start', now], ['HSETNX', k, 'vid', clip(b.vid)], ['HSETNX', k, 'os', clip(b.os, 12)], ['HSETNX', k, 'br', clip(b.br, 12)],
    ['HSETNX', k, 'mob', b.mob ? 1 : 0], ['HSETNX', k, 'screen', clip(b.w, 6) + 'x' + clip(b.h, 6)], ['HSETNX', k, 'ref', clip(b.ref, 120)],
    ['HSETNX', k, 'lang', clip(b.lang, 12)], ['HSETNX', k, 'country', country], ['HSETNX', k, 'city', city],
    ['HSET', k, 'last', now, 'found', Math.min(99, b.found | 0), 'total', b.total | 0, 'land', clip(b.land, 16)],
    ['HSET', k, 'land_' + clip(b.land, 16), 1],
    ['ZADD', 'sessions', 'NX', now, b.sid], ['SADD', 'visitors', clip(b.vid)], ['EXPIRE', k, 60 * 60 * 24 * 365]
  ];
  // time spent only ever goes up, even if pings arrive out of order
  cmds.push(['EVAL', "local c=tonumber(redis.call('HGET',KEYS[1],'active') or '0') if tonumber(ARGV[1])>c then redis.call('HSET',KEYS[1],'active',ARGV[1]) end return 1", 1, k, Math.min(86400, b.active | 0)]);
  if (b.ev === 'start') cmds.push(['HSET', k, 'started', 1]);
  if (b.ev === 'finished') cmds.push(['HSET', k, 'finished', 1]);
  if (b.birds) cmds.push(['HSET', k, 'birds', 1]);
  try { await pipeline(cmds); res.status(204).end(); } catch (e) { res.status(500).end(); }
};
