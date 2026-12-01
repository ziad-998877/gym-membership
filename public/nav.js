// Not logged in? Back to the login page.
if (!localStorage.getItem('loggedIn')) {
  window.location.href = '/';
}

function logout() {
  localStorage.removeItem('loggedIn');
  localStorage.removeItem('token');
  window.location.href = '/';
}

document.getElementById('nav').innerHTML =
  '<header><h1>FitZone Gym</h1><nav>' +
  '<a href="/index.html">Home</a>' +
  '<a href="/classes.html">Classes</a>' +
  '<a href="/plans.html">Plans</a>' +
  '<a href="/trainers.html">Trainers</a>' +
  '<a href="/index.html#contact">Contact</a>' +
  '<a href="#" onclick="logout(); return false;">Logout</a>' +
  '</nav></header>';