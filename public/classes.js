// MEMBER 3: Classes page logic
const classesDiv = document.getElementById('classes');
const msg = document.getElementById('msg');

function showMessage(text, isError) {
  msg.textContent = text;
  msg.style.color = isError ? 'red' : 'green';
}

async function book(classId, button) {
  button.disabled = true;
  try {
    const data = await api('/api/bookings', { method: 'POST', body: { classId } });
    showMessage(data.message);
  } catch (err) {
    showMessage(err.message, true);
  }
  await loadClasses();
}

async function loadClasses() {
  try {
    const [classes, bookings] = await Promise.all([api('/api/classes'), api('/api/bookings/me')]);
    const mine = new Set(bookings.map(b => b.gymClass?._id));

    classesDiv.innerHTML = '';
    classes.forEach(gymClass => {
      const card = document.createElement('div');
      card.className = 'card';

      const title = document.createElement('h3');
      title.textContent = gymClass.name;

      const time = document.createElement('p');
      time.textContent = gymClass.time;

      const spots = document.createElement('p');
      spots.textContent = `${gymClass.spotsLeft} of ${gymClass.capacity} spots left`;

      const button = document.createElement('button');
      const booked = mine.has(gymClass.id);
      button.textContent = booked ? 'Booked' : gymClass.spotsLeft > 0 ? 'Book' : 'Fully Booked';
      button.disabled = booked || gymClass.spotsLeft <= 0;
      button.addEventListener('click', () => book(gymClass.id, button));

      card.append(title, time, spots, button);
      classesDiv.appendChild(card);
    });
    if (!classes.length) classesDiv.textContent = 'No classes yet.';
  } catch (err) {
    showMessage(err.message, true);
  }
}

loadClasses();  
