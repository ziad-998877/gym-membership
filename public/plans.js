// MEMBER 2: Plans page logic
const el = id => document.getElementById(id);
const day = date => new Date(date).toLocaleDateString();

function showMessage(text, isError) {
  el('msg').textContent = text;
  el('msg').style.color = isError ? 'red' : 'green';
}

async function load() {
  const [plans, mine] = await Promise.all([api('/api/plans'), api('/api/subscriptions/me')]);
  const active = mine.find(s => s.status === 'active');

  // My current subscription
  el('current').hidden = !active;
  if (active) {
    el('current-text').textContent = `Your plan: ${active.plan.name}, until ${day(active.endDate)}`;
  }

  // Plans on sale
  el('plans').innerHTML = '';
  plans.forEach(plan => {
    const card = document.createElement('div');
    card.className = 'card';

    const title = document.createElement('h3');
    title.textContent = plan.name;

    const price = document.createElement('p');
    price.className = 'price';
    price.textContent = `$${plan.price}`;

    const duration = document.createElement('p');
    duration.textContent = `Duration: ${plan.months} month(s)`;

    const btn = document.createElement('button');
    btn.textContent = 'Choose plan';
    btn.disabled = Boolean(active);
    if (active) {
      btn.title = 'You already have an active plan';
      btn.style.opacity = 0.5;
    }
    btn.addEventListener('click', () => {
      window.location.href = '/checkout.html?plan=' + encodeURIComponent(plan._id);
    });

    card.append(title, price, duration, btn);
    el('plans').appendChild(card);
  });

  // My subscriptions history
  el('history').innerHTML = '';
  mine.forEach(s => {
    const row = el('history').insertRow();
    row.insertCell().textContent = s.plan ? s.plan.name : '-';
    row.insertCell().textContent = `$${s.price}`;
    row.insertCell().textContent = day(s.startDate);
    row.insertCell().textContent = day(s.endDate);
    row.insertCell().textContent = s.status;
  });
}
el('cancel').addEventListener('click', async () => {
  if (!confirm('Cancel your subscription?')) return;
  try {
    await api('/api/subscriptions/cancel', { method: 'POST' });
    showMessage('Subscription cancelled');
  } catch (err) {
    showMessage(err.message, true);
  }
  await load().catch(err => showMessage(err.message, true));
});

load().catch(err => showMessage('Could not load plans: ' + err.message, true));