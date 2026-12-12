'use strict';

const menu = document.querySelector('.menu');
const header = document.querySelector('.masthead');
const navLinks = [...document.querySelectorAll('#nav a')];
const sections = navLinks.map(a => document.querySelector(a.hash));

function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
}

menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
});
document.addEventListener('click', e => {
  if (!menu.contains(e.target)) closeMenu();
});
header.addEventListener('focusout', e => {
  if (e.relatedTarget && !header.contains(e.relatedTarget)) closeMenu();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});
matchMedia('(min-width: 801px)').addEventListener('change', closeMenu);

function updateLocation() {
  const marker = header.offsetHeight + window.innerHeight * .18;
  let active = 0;
  sections.forEach((section, i) => {
    if (section.getBoundingClientRect().top <= marker) active = i;
  });
  if (navLinks[active].hasAttribute('aria-current')) return;
  navLinks.forEach(link => link.removeAttribute('aria-current'));
  navLinks[active].setAttribute('aria-current', 'location');
}
window.addEventListener('scroll', updateLocation, {passive: true});
window.addEventListener('resize', updateLocation);
updateLocation();

const looks = [...document.querySelectorAll('.options button')];
const player = document.querySelector('.player');
looks.forEach(button => button.addEventListener('click', () => {
  if (button.getAttribute('aria-pressed') === 'true') return;
  looks.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  document.querySelector('.landscape').src = button.dataset.scene;
  player.classList.remove('enter');
  player.alt = button.dataset.description;
  player.onload = () => player.classList.add('enter');
  player.src = button.querySelector('img').src;
  document.getElementById('look-caption').textContent = player.alt;
}));

// The main gallery and quick previews share one set of screenshots and descriptions.
// Opening a game from the four cards never resets the visitor's gallery filter.
const gallery = document.querySelector('.showcase');
const viewer = document.querySelector('#viewer');
const viewport = viewer.querySelector('.viewport');
const zoom = viewer.querySelector('#zoom');
const expand = document.querySelector('#expand-view');
const movie = document.querySelector('#movie');
const video = movie.querySelector('video');
const thumbs = [...gallery.querySelectorAll('[data-id]')];
const filters = [...document.querySelectorAll('[data-filter]')];
const featured = gallery.querySelector('.featured');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let filtered = thumbs;
let current = thumbs[0];
let preview = null;
let previewList = [];
let returnTo;

function render(container, list, item) {
  if (container === viewer) setZoom(false);
  const title = item.getAttribute('aria-label');
  const img = container.querySelector('img');
  img.src = item.dataset.full;
  img.alt = title + ' in Baqla';
  container.querySelector('h2,h3').textContent = title;
  container.querySelector('.caption p').textContent = item.dataset.caption;
  container.querySelector('.position').textContent = (list.indexOf(item) + 1) + ' / ' + list.length;
}

function showSlide(item) {
  current = item;
  thumbs.forEach(thumb => thumb.setAttribute('aria-pressed', String(thumb === item)));
  featured.setAttribute('aria-label', 'Enlarge ' + item.getAttribute('aria-label'));
  render(gallery, filtered, item);
}

filters.forEach(button => button.addEventListener('click', () => {
  filters.forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  const filter = button.dataset.filter;
  thumbs.forEach(item => { item.hidden = filter !== 'all' && item.dataset.group !== filter; });
  filtered = thumbs.filter(item => !item.hidden);
  showSlide(filtered.includes(current) ? current : filtered[0]);
}));
thumbs.forEach(item => item.addEventListener('click', () => {
  showSlide(item);
  if (featured.getBoundingClientRect().top < header.offsetHeight) {
    featured.focus({preventScroll: true});
    featured.scrollIntoView({block:'start'});
  }
}));

function openDialog(dialog, trigger) {
  returnTo = trigger;
  dialog.showModal();
}

function showPreview(item, list, trigger) {
  preview = item;
  previewList = list;
  render(viewer, list, item);
  openDialog(viewer, trigger);
}
[featured, expand].forEach(button => {
  button.addEventListener('click', () => showPreview(current, filtered, button));
});

function setZoom(enabled) {
  zoom.setAttribute('aria-label', enabled ? 'Fit image to screen' : 'Zoom image to 2×');
  viewport.classList.toggle('zoomed', enabled);
  zoom.setAttribute('aria-pressed', String(enabled));
  viewport.tabIndex = enabled ? 0 : -1;
  zoom.textContent = enabled ? 'Fit' : '2×';
  viewport.scrollLeft = enabled ? (viewport.scrollWidth - viewport.clientWidth) / 2 : 0;
  viewport.scrollTop = enabled ? (viewport.scrollHeight - viewport.clientHeight) / 2 : 0;
}
[zoom, viewport].forEach(button => button.addEventListener('click', () => {
  setZoom(!viewport.classList.contains('zoomed'));
}));
document.querySelectorAll('[data-preview]').forEach(link => link.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || !viewer.showModal) return;
  event.preventDefault();
  const item = thumbs.find(thumb => thumb.dataset.id === link.dataset.preview);
  showPreview(item, thumbs.filter(other => other.dataset.group === item.dataset.group), link);
}));

function step(container, direction) {
  const inDialog = container === viewer;
  const list = inDialog ? previewList : filtered;
  const index = list.indexOf(inDialog ? preview : current);
  const next = list[(index + direction + list.length) % list.length];
  if (inDialog) {
    preview = next;
    render(viewer, list, preview);
    if (returnTo === featured || returnTo === expand) showSlide(preview);
  } else {
    showSlide(next);
  }
}
[gallery, viewer].forEach(container => {
  container.querySelectorAll('[data-step]').forEach(button => {
    button.addEventListener('click', () => step(container, Number(button.dataset.step)));
  });
  container.addEventListener('keydown', e => {
    if (container === viewer && viewport.classList.contains('zoomed') && e.target === viewport) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    step(container, e.key === 'ArrowRight' ? 1 : -1);
  });
  const surface = container.querySelector('img');
  let touch;
  surface.addEventListener('touchstart', e => {
    const panning = container === viewer && viewport.classList.contains('zoomed');
    touch = !panning && e.touches.length === 1 ? e.touches[0] : null;
  }, {passive: true});
  surface.addEventListener('touchend', e => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.clientX;
    const dy = e.changedTouches[0].clientY - touch.clientY;
    touch = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > 2 * Math.abs(dy)) step(container, dx < 0 ? 1 : -1);
  });
});

function openTrailer(trigger, autoplay) {
  openDialog(movie, trigger);
  if (autoplay) video.play().catch(() => video.focus());
}
document.querySelectorAll('[data-trailer]').forEach(button => {
  button.addEventListener('click', () => openTrailer(button, true));
});
[viewer, movie].forEach(dialog => {
  dialog.querySelector('[data-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    if (dialog === movie) {
      video.pause();
      if (video.readyState) video.currentTime = 0;
    }
    returnTo?.focus({preventScroll:true});
  });
});

// Keep old links to the trailer usable without autoplaying on page load.
function followTrailerLink() {
  if (location.hash === '#trailer' && !document.querySelector('dialog[open]')) {
    openTrailer(document.getElementById('trailer'), false);
  }
}
window.addEventListener('hashchange', followTrailerLink);
followTrailerLink();

const mascot = document.querySelector('.mascot');
if ('IntersectionObserver' in window) {
  const still = mascot.src;
  const observer = new IntersectionObserver(entries => {
    if (reducedMotion.matches || !entries.some(entry => entry.intersectionRatio >= .25)) return;
    observer.disconnect();
    mascot.onerror = () => { mascot.onerror = null; mascot.src = still; };
    mascot.src = 'images/current/mascot-card-flourish.gif';
  }, {threshold:.25});
  observer.observe(mascot);
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) mascot.src = still;
    else observer.observe(mascot);
  });
}
document.querySelector('#year').textContent = new Date().getFullYear();
