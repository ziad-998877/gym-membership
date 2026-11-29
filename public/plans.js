// MEMBER 2: Plans page logic
const plansDiv = document.getElementById('plans');
const msg = document.getElementById('msg');
const emailInput = document.getElementById('email');

function showMessage(text, isError) {
  msg.textContent = text;
  msg.style.color = isError ? 'red' : 'green';
}

async function subscribe(planId) {
  const email = emailInput.value.trim();
  try {
    const res = await fetch('/api/plans/subscribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, planId })
    });
    const data = await res.json();
    showMessage(res.ok ? data.message : data.error, !res.ok);
  } catch (err) {
    showMessage('Network error. Please try again.', true);
  }
}

async function loadPlans() {
  try {
    const res = await fetch('/api/plans');
    if (!res.ok) throw new Error('Request failed');
    const plans = await res.json();

    plans.forEach(plan => {
      const card = document.createElement('div');
      card.className = 'card';

      const title = document.createElement('h3');
      title.textContent = plan.name;

      const price = document.createElement('p');
      price.textContent = `Price: $${plan.price}`;

      const duration = document.createElement('p');
      duration.textContent = `Duration: ${plan.months} month(s)`;

      const btn = document.createElement('button');
      btn.textContent = 'Choose plan';
      btn.addEventListener('click', () => subscribe(plan.id));

      card.append(title, price, duration, btn);
      plansDiv.appendChild(card);
    });
  } catch (err) {
    showMessage('Could not load plans.', true);
  }
}

loadPlans();