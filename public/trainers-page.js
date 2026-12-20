// MEMBER 4: trainers, their reviews, and the BMI calculator
const trainersDiv = document.getElementById('trainers');
const trainersMsg = document.getElementById('trainers-msg');
const weight = document.getElementById('weight');
const height = document.getElementById('height');
const bmiBtn = document.getElementById('bmiBtn');
const msg = document.getElementById('msg');
let me; // the logged-in user, to know which reviews they can delete

// Uses textContent, so a comment that contains HTML is shown as plain text
function el(tag, text = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function show(text, isError = false) {
  trainersMsg.textContent = text;
  trainersMsg.style.color = isError ? 'red' : 'green';
}
const showError = err => show(err.message, true);

async function loadReviews(trainer, box) {
  const reviews = await api('/api/reviews/trainer/' + trainer.id);
  box.innerHTML = '';
  if (!reviews.length) box.append(el('p', 'No reviews yet'));
  reviews.forEach(r => {
    const line = el('p', `${r.user ? r.user.name : 'Deleted user'}: ${r.rating}/5 ${r.comment}`);
    box.append(line);
    if (me.role === 'admin' || (r.user && r.user._id === me.id)) {
      const remove = el('button', 'Delete review');
      remove.onclick = async () => {
        try {
          await api('/api/reviews/' + r._id, { method: 'DELETE' });
          await loadTrainers();
          show('Review deleted');
        } catch (err) {
          showError(err);
        }
      };
      box.append(remove);
    }
  });
}

function reviewForm(trainer) {
  const form = el('form');
  const rating = el('select');
  rating.setAttribute('aria-label', 'Rating');
  [5, 4, 3, 2, 1].forEach(n => rating.add(new Option(n + ' / 5', n)));
  const comment = el('input');
  comment.placeholder = 'Comment (optional)';
  comment.setAttribute('aria-label', 'Comment');
  comment.maxLength = 300;
  form.append(rating, comment, el('button', 'Add review'));

  form.onsubmit = async event => {
    event.preventDefault();
    try {
      await api('/api/reviews', {
        method: 'POST',
        body: { trainerId: trainer.id, rating: Number(rating.value), comment: comment.value }
      });
      await loadTrainers();
      show('Review added');
    } catch (err) {
      showError(err);
    }
  };
  return form;
}

async function loadTrainers() {
  const trainers = await api('/api/trainers');
  trainersDiv.innerHTML = '';
  trainers.forEach(t => {
    const card = el('div');
    card.className = 'card';
    const reviews = el('div');
    const showReviews = el('button', `Show reviews (${t.reviewCount})`);
    showReviews.onclick = () => loadReviews(t, reviews).catch(showError);
    card.append(
      el('h3', t.name),
      el('p', t.speciality),
      el('p', t.bio),
      el('p', t.rating === null ? 'Not rated yet' : `Rating: ${t.rating} / 5`),
      showReviews,
      reviews,
      el('h4', 'Your review'),
      reviewForm(t)
    );
    trainersDiv.append(card);
  });
}

(async () => {
  me = await api('/api/auth/me');
  await loadTrainers();
})().catch(showError);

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
};
