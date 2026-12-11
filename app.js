document.documentElement.classList.add('js');

const menu = document.querySelector('.nav-toggle');
const nav = document.querySelector('#main-nav');

function closeMenu() {
  menu.setAttribute('aria-expanded', 'false');
  nav.removeAttribute('data-open');
}

menu.addEventListener('click', () => {
  const open = menu.getAttribute('aria-expanded') === 'true';
  if (open) {
    closeMenu();
    return;
  }
  menu.setAttribute('aria-expanded', 'true');
  nav.setAttribute('data-open', '');
});
nav.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || !nav.hasAttribute('data-open')) return;
  closeMenu();
  const destination = document.querySelector(link.hash);
  destination?.setAttribute('tabindex', '-1');
  destination?.focus({ preventScroll: true });
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.hasAttribute('data-open')) {
    closeMenu();
    menu.focus();
  }
});
matchMedia('(max-width: 760px)').addEventListener('change', closeMenu);

const specimen = document.querySelector('#specimen');
const lensControl = document.querySelector('.lens-control');
const glass = document.querySelector('#glass-window');
const displacement = document.querySelector('#glass-displacement');
const zoomImage = document.querySelector('#glass-image');
const rim = document.querySelector('#glass-rim');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const lensHome = { x: 259, y: 343 };
let lensX = lensHome.x;
let lensY = lensHome.y;
let frame;

function positionLens(x, y) {
  lensX = Math.min(480, Math.max(120, x));
  lensY = Math.min(620, Math.max(120, y));
  glass.setAttribute('cx', lensX);
  glass.setAttribute('cy', lensY);
  zoomImage.setAttribute('transform', `translate(${-0.8 * lensX} ${-0.8 * lensY}) scale(1.8)`);
  rim.setAttribute('transform', `translate(${lensX} ${lensY})`);
}

function openLens() {
  cancelAnimationFrame(frame);
  if (reducedMotion.matches) {
    glass.setAttribute('r', '105');
    displacement.setAttribute('scale', '0');
    return;
  }
  const start = performance.now();
  function animate(now) {
    const elapsed = Math.max(0, Math.min(1, (now - start) / 800));
    const progress = 1 - (1 - elapsed) ** 3;
    glass.setAttribute('r', 21 + 84 * progress);
    displacement.setAttribute('scale', 44 * Math.sin(Math.PI * elapsed) * (1 - elapsed));
    if (elapsed < 1) frame = requestAnimationFrame(animate);
  }
  animate(start);
}

lensControl.hidden = false;
lensControl.addEventListener('click', () => {
  positionLens(lensHome.x, lensHome.y);
  openLens();
});
lensControl.addEventListener('keydown', event => {
  const offsets = { ArrowLeft: [-28, 0], ArrowRight: [28, 0], ArrowUp: [0, -28], ArrowDown: [0, 28] };
  const direction = offsets[event.key];
  if (!direction) return;
  event.preventDefault();
  positionLens(lensX + direction[0], lensY + direction[1]);
});
specimen.addEventListener('click', event => {
  const bounds = specimen.getBoundingClientRect();
  positionLens((event.clientX - bounds.left) * 600 / bounds.width, (event.clientY - bounds.top) * 740 / bounds.height);
  openLens();
});
reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches) openLens();
});
const lensObserver = new IntersectionObserver(([entry], observer) => {
  if (!entry.isIntersecting) return;
  observer.disconnect();
  openLens();
}, { threshold: .25 });
lensObserver.observe(specimen);

const filters = document.querySelector('.filters');
const tiles = Array.from(document.querySelectorAll('.tile'));
const workCount = document.querySelector('.work-count');

function filterWork(subject) {
  for (const button of filters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button.dataset.filter === subject));
  }
  for (const tile of tiles) {
    tile.hidden = subject !== 'all' && !tile.dataset.subject.split(' ').includes(subject);
  }
  const count = tiles.filter(tile => !tile.hidden).length;
  workCount.textContent = count === 1 ? '1 piece' : count + ' pieces';
}

document.querySelector('.work-tools').hidden = false;
filters.addEventListener('click', event => {
  const control = event.target.closest('[data-filter]');
  if (control) filterWork(control.dataset.filter);
});
document.querySelector('.side-photo[href="#cicada"]').addEventListener('click', () => {
  if (document.querySelector('#cicada').hidden) filterWork('all');
});

const dialog = document.querySelector('#photo-dialog');
const dialogImage = document.querySelector('#dialog-image');
const dialogTitle = document.querySelector('#photo-title');
const previous = document.querySelector('#photo-prev');
const next = document.querySelector('#photo-next');
let album = [];
let currentPhoto = 0;
let galleryOpener;

function showPhoto(index) {
  if (index < 0 || index >= album.length) return;
  currentPhoto = index;
  const tile = album[index];
  const link = tile.querySelector('.tile-art');
  dialogImage.src = link.href;
  dialogImage.alt = link.querySelector('img').alt;
  dialogTitle.textContent = tile.querySelector('h3').textContent;
  previous.disabled = index === 0;
  next.disabled = index === album.length - 1;
}

document.querySelector('.gallery').addEventListener('click', event => {
  const link = event.target.closest('.tile-art');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  galleryOpener = link;
  album = tiles.filter(tile => !tile.hidden);
  showPhoto(album.indexOf(link.closest('.tile')));
  dialog.showModal();
  document.querySelector('.dialog-close').focus();
});
document.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => galleryOpener?.focus({ preventScroll: true }));
dialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showPhoto(currentPhoto - 1);
  if (event.key === 'ArrowRight') showPhoto(currentPhoto + 1);
});
previous.addEventListener('click', () => showPhoto(currentPhoto - 1));
next.addEventListener('click', () => showPhoto(currentPhoto + 1));

const noteForm = document.querySelector('#notes-form');
const notePreview = document.querySelector('#notes-preview');
const note = document.querySelector('#note-result');
const copyStatus = document.querySelector('#copy-status');
const motifField = noteForm.elements.motif;

document.querySelector('#notebook').hidden = false;
noteForm.addEventListener('input', event => event.target.setCustomValidity(''));
noteForm.addEventListener('submit', event => {
  event.preventDefault();
  const fields = new FormData(noteForm);
  const motif = fields.get('motif').trim();
  const size = fields.get('size').trim();
  const placement = fields.get('position').trim();
  const location = fields.get('location');
  motifField.setCustomValidity(motif.length < 8 ? 'Add at least 8 characters about your idea.' : '');
  noteForm.elements.size.setCustomValidity(size ? '' : 'Enter a rough size.');
  noteForm.elements.position.setCustomValidity(placement ? '' : 'Enter a placement.');
  if (!noteForm.reportValidity()) return;
  note.value = [
    'Hi Kate, I’d like to ask about a tattoo.',
    '',
    'Idea: ' + motif,
    'Rough size: ' + size,
    'Placement: ' + placement,
    'Preferred location: ' + location,
  ].join('\n');
  copyStatus.textContent = '';
  noteForm.hidden = true;
  notePreview.hidden = false;
  document.querySelector('#notes-heading').focus();
});
document.querySelector('.edit-note').addEventListener('click', () => {
  notePreview.hidden = true;
  noteForm.hidden = false;
  motifField.focus();
});
document.querySelector('#copy-note').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(note.value);
    copyStatus.textContent = 'Copied. Nothing has been sent.';
  } catch {
    note.focus();
    note.select();
    copyStatus.textContent = 'The note is selected. Use your device’s copy command.';
  }
});
