// Dough Re Mi — Professional UI Effects (Scroll Reveal + Button Ripple)

function initScrollReveal() {
  const selectors = [
    '.white-section-container',
    '.craft-section-container',
    '.craft-step',
    '.food-card',
    '.admin-stat-card',
    '.menu-page-header',
    '.footer-container > div',
    '.filter-bar-wrapper',
    '.admin-table-container'
  ];

  document.querySelectorAll(selectors.join(', ')).forEach(el => {
    el.classList.add('reveal-on-scroll');
  });

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        const parent = entry.target.parentElement;
        const siblings = parent
          ? Array.from(parent.querySelectorAll('.reveal-on-scroll'))
          : [entry.target];
        const index = siblings.indexOf(entry.target);
        const delay = index >= 0 ? index * 80 : 0;

        setTimeout(() => entry.target.classList.add('revealed'), delay);
        observer.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
  );

  document.querySelectorAll('.reveal-on-scroll').forEach(el => observer.observe(el));
}

function initButtonRipple() {
  document.querySelectorAll('.btn-primary, .btn-secondary, .cart-btn, .white-arrow-btn, .filter-tab').forEach(btn => {
    btn.addEventListener('click', function (e) {
      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      const rect = this.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
      this.appendChild(ripple);
      setTimeout(() => ripple.remove(), 600);
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initScrollReveal();
  initButtonRipple();
});
