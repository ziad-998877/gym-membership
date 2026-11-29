
// MEMBER 3: Classes page logic

const classesDiv = document.getElementById('classes');
const msg = document.getElementById('msg');
const emailInput = document.getElementById('email');

// Display messages
function showMessage(text, isError) {
  msg.textContent = text;
  msg.style.color = isError ? 'red' : 'green';
}

// Book a class
async function book(classId) {
  const email = emailInput.value.trim();

  if (!email) {
    showMessage('Please enter your email first.', true);
    return;
  }

  try {
    const res = await fetch('/api/classes/book', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ email, classId })
    });

    const data = await res.json();

    showMessage(
      res.ok ? data.message : data.error,
      !res.ok
    );

    if (res.ok) {
      loadClasses();
    }

  } catch (err) {
    showMessage('Network error. Please try again.', true);
  }
}

// Load available classes
async function loadClasses() {
  try {
    const res = await fetch('/api/classes');

    if (!res.ok) {
      throw new Error('Request failed');
    }

    const classes = await res.json();

    classesDiv.innerHTML = '';

    classes.forEach(gymClass => {
      const card = document.createElement('div');
      card.className = 'card';

      const title = document.createElement('h3');
      title.textContent = gymClass.name;

      const time = document.createElement('p');
      time.textContent = gymClass.time;

      const spots = document.createElement('p');
      spots.textContent =
        `${gymClass.spotsLeft} of ${gymClass.capacity} spots left`;

      const button = document.createElement('button');
      button.textContent = gymClass.spotsLeft > 0
        ? 'Book'
        : 'Fully Booked';

      button.disabled = gymClass.spotsLeft <= 0;

      button.addEventListener('click', () => {
        book(gymClass.id);
      });

      card.append(title, time, spots, button);
      classesDiv.appendChild(card);
    });

  } catch (err) {
    showMessage('Could not load classes.', true);
  }
}

// Start loading classes
loadClasses();
