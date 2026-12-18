// M1: attendance section of the admin dashboard
(async () => {
  const summary = document.getElementById('attendance-summary');
  const rows = document.getElementById('attendance-rows');
  try {
    const { inside, visits } = await api('/api/attendance');
    summary.textContent = 'In the gym now: ' + inside;
    visits.forEach(v => {
      const row = rows.insertRow();
      row.insertCell().textContent = v.user ? `${v.user.name} (${v.user.email})` : 'Deleted user';
      row.insertCell().textContent = new Date(v.checkIn).toLocaleString();
      row.insertCell().textContent = v.checkOut ? new Date(v.checkOut).toLocaleString() : '-';
    });
  } catch (err) {
    summary.textContent = err.message;
  }
})();
