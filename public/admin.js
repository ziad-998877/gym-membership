async function loadAdmin() {
  const stats = await (await fetch('/api/contact/stats')).json();
  document.getElementById('stats').textContent = 'Total messages: ' + stats.messages;

  const msgs = await (await fetch('/api/contact')).json();
  const box = document.getElementById('messages');
  box.innerHTML = '';
  msgs.forEach(m => {
    const card = document.createElement('div');
    card.className = 'card';
    const h = document.createElement('h3');
    h.textContent = m.name;
    const e = document.createElement('p');
    e.textContent = m.email;
    const t = document.createElement('p');
    t.textContent = m.message;
    card.append(h, e, t);
    box.appendChild(card);
  });
}
loadAdmin();