import assert from 'node:assert';
import pro from './pro.js';
const run = async (cid, url = '/api/dossiers') => {
  const db = { from: t => { const q = { select: () => q, eq: () => q, single: async () => ({ data: { pro_character_id: 'pro' } }), maybeSingle: async () => ({ data: cid && { id: cid } }) }; return q; } };
  const req = { session: { uid: 'u', cid }, originalUrl: url }, out = {};
  await pro({ db, must: x => x.data, wrap: f => f, auth: (a, b, n) => n() }).guard(req, { status: s => ({ json: () => { out.status = s; } }) }, () => {});
  return { ...out, pro: req.pro };
};
assert.equal((await run()).status, 409);
assert.equal((await run(undefined, '/api/travail/me')).status, undefined);
assert.equal((await run('pro')).pro, true);
assert.equal((await run('civil')).pro, false);
console.log('Personnage professionnel OK');
// Verrou : un second choix est refusé, et la libération est refusée à un non-membre de la direction.
{
  const db = { from: t => { let upd = false; const q = { select: () => q, eq: () => q, is: () => q, update: () => (upd = true, q),
    single: async () => ({ data: { pro_character_id: 'a', is_ceo: false, discord_id: '1' } }), maybeSingle: async () => ({ data: t === 'characters' ? { id: 'b' } : { id: 'e', employee_roles: [] } }), then: f => f({ data: [] }) }; return q; } };
  const { default: express } = await import('express');
  const app = express(); app.use(express.json()); app.use((req, res, next) => { req.session = { uid: 'u', cid: 'b' }; next(); });
  app.use(pro({ db, must: x => x.data, log: async () => {}, wrap: f => (a, b, n) => f(a, b, n).catch(n), auth: (a, b, n) => n() }).routes);
  const s = app.listen(0), url = `http://localhost:${s.address().port}`;
  const post = async p => (await fetch(url + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"character_id":"b"}' })).status;
  assert.equal(await post('/'), 403); assert.equal(await post('/reset/e'), 403);
  s.close(); console.log('Verrou OK');
}
