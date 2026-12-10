const worlds = document.querySelector('.worlds');

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting) {
      worlds.classList.add('is-visible');
      observer.disconnect();
    }
  }, { threshold: .55 });
  observer.observe(worlds);
} else {
  worlds.classList.add('is-visible');
}

import('./garden-scene.js?v=lock-flight-4').catch(console.error);
