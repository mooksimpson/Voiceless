// Returns the visit records and a summary. Needs ?key= matching the STATS_KEY you set in Vercel.
const { pipeline } = require('./_redis');
module.exports = async (req, res) => {
  const key = (req.query && req.query.key) || '';
  if (!process.env.STATS_KEY || key !== process.env.STATS_KEY) { res.status(401).json({ error: 'Wrong or missing key' }); return; }
  try {
    const [ids, visitors, total] = await pipeline([['ZREVRANGE', 'sessions', 0, 1999], ['SCARD', 'visitors'], ['ZCARD', 'sessions']]);
    const rows = ids.length ? await pipeline(ids.map(id => ['HGETALL', 's:' + id])) : [];
    const sessions = rows.map((a, i) => { const o = { sid: ids[i] }; for (let j = 0; j < (a || []).length; j += 2) o[a[j]] = a[j + 1]; return o; }).filter(o => o.start);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ visitors, total, sessions });
  } catch (e) { res.status(500).json({ error: e.message }); }
};
