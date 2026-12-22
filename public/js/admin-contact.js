// M5: contact messages and member progress sections of the admin dashboard
(() => {
  const stats = document.getElementById('stats');
  const box = document.getElementById('messages');

  // textContent, so a message that contains HTML is shown as plain text
  function el(tag, text = '') {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }

  function button(text, onclick) {
    const b = el('button', text);
    b.onclick = async () => {
      try {
        await onclick();
        await loadMessages();
      } catch (err) {
        stats.textContent = err.message;
      }
    };
    return b;
  }

  async function loadMessages() {
    const [count, messages] = await Promise.all([api('/api/contact/stats'), api('/api/contact')]);
    stats.textContent = `Total messages: ${count.messages} (unread: ${count.unread})`;
    box.innerHTML = '';
    if (!messages.length) box.append(el('p', 'No messages yet'));
    messages.forEach(m => {
      const card = el('div');
      card.className = 'card' + (m.isRead ? '' : ' unread');
      card.append(
        el('h3', m.name),
        el('p', m.email),
        el('p', m.message),
        el('small', new Date(m.createdAt).toLocaleString()),
        el('br'),
        button(m.isRead ? 'Mark unread' : 'Mark read', () =>
          api(`/api/contact/${m._id}/read`, { method: 'PATCH', body: { isRead: !m.isRead } })),
        ' ',
        button('Delete', async () => {
          if (confirm(`Delete the message from ${m.name}?`)) await api('/api/contact/' + m._id, { method: 'DELETE' });
        })
      );
      box.append(card);
    });
  }

  async function loadProgress() {
    const rows = document.getElementById('progress-rows');
    const entries = await api('/api/progress');
    rows.innerHTML = '';
    entries.forEach(e => {
      const row = rows.insertRow();
      row.insertCell().textContent = e.user ? `${e.user.name} (${e.user.email})` : 'Deleted user';
      row.insertCell().textContent = new Date(e.date).toLocaleDateString();
      row.insertCell().textContent = e.weightKg + ' kg';
      row.insertCell().textContent = e.bodyFat === null ? '-' : e.bodyFat + ' %';
    });
  }

  loadMessages().catch(err => { stats.textContent = err.message; });
  loadProgress().catch(err => { document.getElementById('progress-msg').textContent = err.message; });
})();
