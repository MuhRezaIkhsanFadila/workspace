const navLinks = document.querySelector('.nav-links');
const menuToggle = document.querySelector('.menu-toggle');
const yearSpan = document.getElementById('year');

if (menuToggle && navLinks) {
  menuToggle.addEventListener('click', () => {
    navLinks.classList.toggle('open');
  });
}

if (yearSpan) {
  yearSpan.textContent = new Date().getFullYear();
}

const form = document.querySelector('.contact-form');
if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    alert('Terima kasih! Form ini masih dummy. Silakan hubungi lewat email.');
    form.reset();
  });
}
