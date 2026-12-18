// M2: plans and subscriptions section of the admin dashboard
(() => {
  const el = id => document.getElementById(id);
  let editingId = null;

  function showMessage(text, isError) {
    el('plans-msg').textContent = text;
    el('plans-msg').style.color = isError ? 'red' : 'green';
  }

  function resetForm() {
    editingId = null;
    el('plan-form').reset();
    el('plan-save').textContent = 'Add plan';
  }

  async function loadPlans() {
    const plans = await api('/api/plans');
    el('plan-rows').innerHTML = '';
    plans.forEach(plan => {
      const row = el('plan-rows').insertRow();
      row.insertCell().textContent = plan.name;
      row.insertCell().textContent = `$${plan.price}`;
      row.insertCell().textContent = plan.months;

      const edit = document.createElement('button');
      edit.textContent = 'Edit';
      edit.addEventListener('click', () => {
        editingId = plan._id;
        el('plan-name').value = plan.name;
        el('plan-price').value = plan.price;
        el('plan-months').value = plan.months;
        el('plan-save').textContent = 'Save changes';
      });

      const remove = document.createElement('button');
      remove.textContent = 'Remove';
      remove.addEventListener('click', async () => {
        if (!confirm(`Remove ${plan.name}?`)) return;
        try {
          showMessage((await api('/api/plans/' + plan._id, { method: 'DELETE' })).message);
          await loadPlans();
        } catch (err) {
          showMessage(err.message, true);
        }
      });

      row.insertCell().append(edit, ' ', remove);
    });
  }

  el('plan-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      name: el('plan-name').value,
      price: Number(el('plan-price').value),
      months: Number(el('plan-months').value)
    };
    try {
      if (editingId) await api('/api/plans/' + editingId, { method: 'PUT', body });
      else await api('/api/plans', { method: 'POST', body });
      showMessage(editingId ? 'Plan saved' : 'Plan added');
      resetForm();
      await loadPlans();
    } catch (err) {
      showMessage(err.message, true);
    }
  });

  el('plan-cancel').addEventListener('click', resetForm);

  loadPlans().catch(err => showMessage(err.message, true));
})();
