{
  const box = document.createElement('p'), label = document.createElement('span'), button = document.createElement('button');
  button.type = 'button'; box.append(label, ' ', button);
  const say = t => { document.querySelector('#msg').textContent = t; };
  const load = async () => {
    const r = await fetch('/api/agence'); if (!r.ok) return;
    const { is_open } = await r.json();
    label.textContent = is_open ? 'L’agence est ouverte.' : 'L’agence est fermée.';
    button.textContent = is_open ? 'Fermer l’agence' : 'Ouvrir l’agence';
    button.onclick = async () => {
      if (!confirm(`${button.textContent} et l’annoncer sur Discord ?`)) return;
      button.disabled = true;
      const res = await fetch('/api/agence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ open: !is_open }) });
      say(res.ok ? 'Annonce envoyée.' : (await res.json()).error);
      button.disabled = false; load();
    };
    if (!box.isConnected) document.querySelector('#msg').after(box);
  };
  load();
}
