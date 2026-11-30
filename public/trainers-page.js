
const trainersDiv = document.getElementById('trainers');
const weight = document.getElementById('weight');
const height = document.getElementById('height');
const bmiBtn = document.getElementById('bmiBtn');
const msg = document.getElementById('msg');

// Display trainers
(async () => {
  try {
    const res = await fetch('/api/trainers');

    if (!res.ok) {
      throw new Error('Failed to load trainers');
    }

    const list = await res.json();

    trainersDiv.innerHTML = list.map(t => `
      <div class="card">
        <h3>${t.name}</h3>
        <p>${t.speciality}</p>
      </div>
    `).join('');

  } catch (error) {
    trainersDiv.textContent = error.message;
  }
})();

// Calculate BMI
bmiBtn.onclick = async () => {
  try {
    const res = await fetch('/api/trainers/bmi', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        weightKg: weight.value,
        heightCm: height.value
      })
    });

    const data = await res.json();

    msg.textContent = data.error ||
      `BMI: ${data.bmi} (${data.category})`;

  } catch (error) {
    msg.textContent = 'Something went wrong';
  }
  alert("JavaScript is working!");
};
