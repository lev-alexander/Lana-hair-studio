const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const worlds = document.querySelector('.worlds');
const observer = new IntersectionObserver(entries => {
  for (const entry of entries) if (entry.isIntersecting) {
    entry.target.classList.add('is-visible'); observer.unobserve(entry.target);
  }
}, { threshold: .23 });
observer.observe(worlds);
const toggle = document.querySelector('.motion-toggle');
const stir = document.querySelector('.stir-hair');
const stage = document.querySelector('#stage');
stage.addEventListener('garden-ready',()=>{stir.hidden=false;document.querySelector('#status').textContent='Move nearby, or stir the hair.';});
stir.addEventListener('click',()=>{setPaused(false);window.dispatchEvent(new Event('garden-stir'));});
let paused = reduced.matches;
function setPaused(value) {
  paused = value; toggle.setAttribute('aria-pressed', String(value));
  toggle.textContent = value ? 'Play movement' : 'Pause movement';
  window.dispatchEvent(new CustomEvent('garden-motion', {detail:{paused:value}}));
  window.gardenPaused = value;
}
document.querySelector('#stage').addEventListener('garden-error', () => { toggle.hidden=true;stir.hidden=true;document.querySelector('#status').textContent='Still preview · 3D unavailable in this browser'; });
setPaused(paused);
toggle.addEventListener('click', () => setPaused(!paused));
reduced.addEventListener('change', e => setPaused(e.matches));
import('./garden-scene.js?v=github-preview-3').catch(error => {
  console.error('Garden scene could not start', error);
  document.querySelector('#status').textContent='The hair garden';
  toggle.hidden=true;
});
