const worlds = document.querySelector('.worlds');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let startTimer;
let started = false;

function sectionIsReady() {
  const bounds = worlds.getBoundingClientRect();
  const visibleHeight = Math.min(bounds.bottom, innerHeight) - Math.max(bounds.top, 0);
  return !document.hidden &&
    visibleHeight >= Math.min(bounds.height, innerHeight) * .9;
}

function resetTools() {
  clearTimeout(startTimer);
  started = false;
  worlds.classList.remove('is-visible');
  worlds.classList.toggle('tools-pending', !reducedMotion.matches);
}

function startTools() {
  // Visibility can change after the timer was scheduled.
  if (!sectionIsReady()) {
    resetTools();
    return;
  }

  started = true;
  worlds.classList.remove('tools-pending');
  worlds.classList.add('is-visible');
}

function scheduleTools() {
  clearTimeout(startTimer);

  if (reducedMotion.matches) {
    worlds.classList.remove('tools-pending');
    worlds.classList.add('is-visible');
    return;
  }

  if (!sectionIsReady()) {
    resetTools();
    return;
  }

  if (!started) startTimer = setTimeout(startTools, 450);
}

addEventListener('scroll', scheduleTools, { passive: true });
addEventListener('resize', scheduleTools, { passive: true });
addEventListener('pageshow', () => {
  resetTools();
  scheduleTools();
});
document.addEventListener('visibilitychange', scheduleTools);
reducedMotion.addEventListener('change', () => {
  resetTools();
  scheduleTools();
});

// Observe layout and viewport changes as well as explicit scroll events.
if ('IntersectionObserver' in window) {
  new IntersectionObserver(scheduleTools, { threshold: [0, .9, 1] }).observe(worlds);
}

resetTools();
scheduleTools();

import('./garden-scene.js?v=pastel-flight-6').catch(console.error);
