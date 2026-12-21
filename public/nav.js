// Not logged in? Back to the login page.
if (!sessionStorage.getItem('loggedIn')) {
  window.location.href = '/';
}

function logout() {
  sessionStorage.removeItem('loggedIn');
  sessionStorage.removeItem('token');
  window.location.href = '/';
}

document.getElementById('nav').innerHTML =
  '<header><h1>FitZone Gym</h1><nav>' +
  '<a href="/index.html">Home</a>' +
  '<a href="/classes.html">Classes</a>' +
  '<a href="/my-bookings.html">My Bookings</a>' + 
  '<a href="/plans.html">Plans</a>' +
  '<a href="/trainers.html">Trainers</a>' +
  '<a href="/progress.html">Progress</a>' +
  '<a href="/contact.html">Contact</a>' +
  '<a href="/attendance.html">Attendance</a>' +
  '<a href="/profile.html">Profile</a>' +
  '<a href="#" onclick="logout(); return false;">Logout</a>' +
  '</nav></header>';