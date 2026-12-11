const worlds = document.querySelector('.worlds');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let startTimer;
let started = false;

function startTools() {
  started = true;
  worlds.classList.remove('tools-pending');
  worlds.classList.add('is-visible');
  removeEventListener('scroll', scheduleTools);
  removeEventListener('resize', scheduleTools);
  document.removeEventListener('visibilitychange', scheduleTools);
}

function scheduleTools() {
  clearTimeout(startTimer);
  if (started || document.hidden) return;

  const bounds = worlds.getBoundingClientRect();
  const visibleHeight = Math.min(bounds.bottom, innerHeight) - Math.max(bounds.top, 0);
  if (visibleHeight < Math.min(bounds.height, innerHeight) * .9) return;

  // Wait for the scroll or snap to settle before starting the entrance and cut.
  startTimer = setTimeout(startTools, 450);
}

if (reducedMotion.matches) {
  startTools();
} else {
  worlds.classList.add('tools-pending');
  addEventListener('scroll', scheduleTools, { passive: true });
  addEventListener('resize', scheduleTools, { passive: true });
  document.addEventListener('visibilitychange', scheduleTools);
  scheduleTools();
}

import('./garden-scene.js?v=pastel-flight-6').catch(console.error);
