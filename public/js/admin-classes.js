// M3: classes and bookings sections of the admin dashboard
(() => {
  const el = id => document.getElementById(id);
  const form = el('class-form');
  let editingId = null; // null = the form adds a new class

  function showMessage(text, isError) {
    el('class-msg').textContent = text;
    el('class-msg').style.color = isError ? 'red' : 'green';
  }

  function setEditing(gymClass) {
    editingId = gymClass ? gymClass.id : null;
    form.reset();
    if (gymClass) ['name', 'time', 'capacity'].forEach(k => { form.elements[k].value = gymClass[k]; });
    el('class-submit').textContent = gymClass ? 'Save changes' : 'Add class';
  }

  function addButton(cell, text, onClick) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = text;
    button.style.marginRight = '8px';
    button.addEventListener('click', onClick);
    cell.appendChild(button);
  }

  async function remove(gymClass) {
    if (!confirm(`Delete ${gymClass.name} and all its bookings?`)) return;
    try {
      showMessage((await api('/api/classes/' + gymClass.id, { method: 'DELETE' })).message);
      if (editingId === gymClass.id) setEditing(null);
      await load();
    } catch (err) {
      showMessage(err.message, true);
    }
  }

  async function load() {
    const [classes, bookings] = await Promise.all([api('/api/classes'), api('/api/bookings')]);

    el('class-rows').innerHTML = '';
    classes.forEach(c => {
      const row = el('class-rows').insertRow();
      row.insertCell().textContent = c.name;
      row.insertCell().textContent = c.time;
      row.insertCell().textContent = `${c.capacity - c.spotsLeft} / ${c.capacity}`;
      const actions = row.insertCell();
      addButton(actions, 'Edit', () => setEditing(c));
      addButton(actions, 'Delete', () => remove(c));
    });

    el('booking-rows').innerHTML = '';
    bookings.forEach(b => {
      const row = el('booking-rows').insertRow();
      row.insertCell().textContent = b.user ? `${b.user.name} (${b.user.email})` : 'Deleted user';
      row.insertCell().textContent = b.gymClass ? `${b.gymClass.name}, ${b.gymClass.time}` : 'Deleted class';
      row.insertCell().textContent = new Date(b.createdAt).toLocaleString();
    });
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const body = { ...data, capacity: Number(data.capacity) };
    try {
      if (editingId) await api('/api/classes/' + editingId, { method: 'PUT', body });
      else await api('/api/classes', { method: 'POST', body });
      setEditing(null);
      showMessage('Saved');
      await load();
    } catch (err) {
      showMessage(err.message, true);
    }
  });

  load().catch(err => showMessage(err.message, true));
})(); 