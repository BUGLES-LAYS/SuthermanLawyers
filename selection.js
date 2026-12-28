const $ = s => document.querySelector(s);
const el = (tag, text, cls) => Object.assign(document.createElement(tag), { textContent: text ?? '', className: cls ?? '' });
async function api(url, body) {
  const r = await fetch(url, body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (r.status === 401) location.href = '/';
  const d = await r.json(); if (!r.ok) throw new Error(d.error); return d;
}
const fail = e => { $('#msg').textContent = e.message; };
const enter = id => api(`/api/characters/${id}/select`, {}).then(() => { location.href = 'tableau.html'; }).catch(fail);
const open = () => { $('#new').hidden = false; $('#new').scrollIntoView({ behavior: 'smooth' }); };
async function load() {
  const list = await api('/api/characters');
  $('#msg').textContent = list.length ? 'Choisissez un personnage pour accéder à votre espace.' : 'Vous n’avez pas encore de personnage. Créez le premier.';
  $('#slots').replaceChildren(...[0, 1, 2, 3].map(i => {
    const c = list[i], b = el('button', '', c ? 'slot' : 'slot empty'); b.style.animationDelay = `${i * 90}ms`;
    b.append(el('span', c ? c.first_name[0] + c.last_name[0] : '+', 'mono'), el('strong', c ? `${c.first_name} ${c.last_name}` : 'Créer un personnage'),
      el('small', c ? `Né(e) le ${c.birth_date.split('-').reverse().join('/')}` : 'Emplacement libre'));
    b.onclick = () => c ? enter(c.id) : open(); return b;
  }));
  if (!list.length) $('#new').hidden = false;
  const p = await api('/api/pro'); $('#skip').hidden = true; $('#pro')?.remove();
  if (!p.eligible || !list.length) return;
  const select = el('select'), ok = el('button', 'Valider'), box = el('p');
  box.id = 'pro'; ok.type = 'button';
  if (!p.canChange) { box.textContent = `Personnage professionnel verrouillé : ${list.find(c => c.id === p.character)?.first_name ?? 'inconnu'}. Seule la direction peut le libérer.`; $('#slots').after(box); return; }
  select.append(...list.map(c => new Option(`${c.first_name} ${c.last_name}`, c.id, false, c.id === p.character)));
  ok.onclick = () => confirm('Ce choix sera verrouillé. Seule la direction pourra le libérer. Continuer ?') && api('/api/pro', { character_id: select.value }).then(load).then(() => { $('#msg').textContent = 'Personnage professionnel enregistré.'; }).catch(fail);
  box.append(p.character ? 'Personnage professionnel : ' : 'Choisissez votre personnage professionnel : ', select, ' ', ok);
  $('#slots').after(box);
}
$('#new').onsubmit = e => { e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true;
  api('/api/characters', Object.fromEntries(new FormData(e.target))).then(c => enter(c.id)).catch(x => { fail(x); b.disabled = false; }); };
load().catch(fail);
