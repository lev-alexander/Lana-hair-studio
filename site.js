const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const observer=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.add('is-visible');observer.unobserve(e.target);}},{threshold:.23});
observer.observe(document.querySelector('.worlds'));
const stage=document.querySelector('#stage'),status=document.querySelector('#status');
stage.addEventListener('garden-ready',()=>{status.textContent='Brush through the hair.';});
stage.addEventListener('garden-error',()=>{status.textContent='Still preview · 3D unavailable in this browser';});
import('./garden-scene.js?v=lock-flight-4').catch(error=>{console.error(error);status.textContent='The hair garden';});
