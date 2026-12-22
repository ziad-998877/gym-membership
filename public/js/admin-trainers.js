// M4: trainers section of the admin dashboard
(() => {
  const form = document.getElementById('trainer-form');
  const submit = document.getElementById('trainer-submit');
  const msg = document.getElementById('trainer-msg');
  const rows = document.getElementById('trainer-rows');
  let editingId = null; // null = the form adds a new trainer

  function show(text, isError = false) {
    msg.textContent = text;
    msg.style.color = isError ? 'red' : 'green';
  }
  const showError = err => show(err.message, true);

  function resetForm() {
    editingId = null;
    form.reset();
    submit.textContent = 'Add trainer';
  }

  function addButton(cell, text, onclick) {
    const button = document.createElement('button');
    button.textContent = text;
    button.onclick = onclick;
    cell.append(button, ' ');
  }

  async function load() {
    const trainers = await api('/api/trainers');
    rows.innerHTML = '';
    trainers.forEach(t => {
      const row = rows.insertRow();
      row.insertCell().textContent = t.name;
      row.insertCell().textContent = t.speciality;
      row.insertCell().textContent = t.rating === null ? '-' : `${t.rating} / 5 (${t.reviewCount})`;
      const actions = row.insertCell();
      addButton(actions, 'Edit', () => {
        editingId = t.id;
        for (const key of ['name', 'speciality', 'bio']) form.elements[key].value = t[key];
        submit.textContent = 'Save changes';
        form.elements.name.focus();
      });
      addButton(actions, 'Delete', async () => {
        if (!confirm(`Delete ${t.name} and all their reviews?`)) return;
        try {
          await api('/api/trainers/' + t.id, { method: 'DELETE' });
          if (editingId === t.id) resetForm();
          await load();
          show('Trainer deleted');
        } catch (err) {
          showError(err);
        }
      });
    });
  }

  form.onsubmit = async event => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(form));
    try {
      if (editingId) await api('/api/trainers/' + editingId, { method: 'PUT', body });
      else await api('/api/trainers', { method: 'POST', body });
      resetForm();
      await load();
      show('Trainer saved');
    } catch (err) {
      showError(err);
    }
  };

  load().catch(showError);
})();
