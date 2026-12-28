import express from 'express';

// Droits professionnels (employé, direction, CEO) : valables sur un seul personnage par compte.
export default function pro({ db, must, log, wrap, auth }) {
  const user = async uid => must(await db.from('users').select('pro_character_id,is_ceo,discord_id').eq('id', uid).single());
  const owner = u => !!process.env.CEO_DISCORD_ID && u.discord_id === process.env.CEO_DISCORD_ID;
  const own = async (uid, id) => id ? must(await db.from('characters').select('id').eq('id', id).eq('user_id', uid).eq('status', 'active').maybeSingle()) : null;
  const eligible = async (uid, u) => !!u.is_ceo || !!must(await db.from('employees').select('id').eq('user_id', uid).eq('active', true).maybeSingle());

  const guard = wrap(async (req, res, next) => {
    req.pro = false;
    const { uid, cid } = req.session;
    if (!uid) return next(); // chaque module exige ensuite la connexion
    const ch = await own(uid, cid);
    req.pro = !!ch && (await user(uid)).pro_character_id === ch.id;
    const [, , module] = req.originalUrl.split('?')[0].split('/');
    const libre = module === 'site' || /^\/api\/travail\/me\/?$/i.test(req.originalUrl.split('?')[0]);
    if (!ch && !libre) return res.status(409).json({ error: 'Choisissez d’abord un personnage.' });
    next();
  });

  const routes = express.Router(); routes.use(auth);
  routes.get('/', wrap(async (req, res) => {
    const u = await user(req.session.uid);
    res.json({ eligible: await eligible(req.session.uid, u), character: u.pro_character_id, canChange: !u.pro_character_id || owner(u) });
  }));
  // Premier choix libre, puis verrouillé. Seul le compte du CEO (CEO_DISCORD_ID) peut changer le sien.
  routes.post('/', wrap(async (req, res) => {
    const uid = req.session.uid, ch = await own(uid, req.body.character_id), u = await user(uid);
    if (!ch || !await eligible(uid, u)) return res.status(403).json({ error: 'Action refusée.' });
    let q = db.from('users').update({ pro_character_id: ch.id }).eq('id', uid);
    if (!owner(u)) q = q.is('pro_character_id', null);
    if (!must(await q.select('id')).length) return res.status(403).json({ error: 'Personnage verrouillé : demandez à la direction.' });
    await log(uid, 'personnage_professionnel', ch.id);
    res.json({ ok: true });
  }));
  const EMP = 'id,user_id,employee_roles(roles(level,active,role_permissions(permission_code)))';
  routes.post('/reset/:id', wrap(async (req, res) => {
    const { uid, cid } = req.session, u = await user(uid), ch = await own(uid, cid);
    const actif = !!ch && u.pro_character_id === ch.id, ceo = actif && u.is_ceo;
    const me = actif ? must(await db.from('employees').select(EMP).eq('user_id', uid).eq('active', true).maybeSingle()) : null;
    const roles = me?.employee_roles.map(x => x.roles).filter(x => x.active) ?? [];
    const refuse = () => res.status(403).json({ error: 'Action réservée à la direction.' });
    if (!ceo && !roles.some(r => r.role_permissions.some(p => p.permission_code === 'manage_employees'))) return refuse();
    const target = must(await db.from('employees').select(EMP).eq('id', req.params.id).maybeSingle());
    if (!target || target.user_id === uid) return refuse();
    const level = Math.max(-1, ...roles.map(r => r.level));
    if (!ceo && ((await user(target.user_id)).is_ceo || target.employee_roles.some(x => x.roles.level >= level))) return refuse();
    must(await db.from('users').update({ pro_character_id: null }).eq('id', target.user_id));
    await log(uid, 'personnage_professionnel_libere', target.id);
    res.json({ ok: true });
  }));
  return { guard, routes };
}
