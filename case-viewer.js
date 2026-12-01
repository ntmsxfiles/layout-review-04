import { splitDescription } from './project-description.js';

document.body.insertAdjacentHTML('beforeend', `<dialog id="detail" class="case-viewer" aria-labelledby="detailtitle">
    <div class="case-shell">
      <header class="case-bar">
        <button type="button" class="case-back" autofocus><span aria-hidden="true">←</span> К объектам</button>
        <div class="case-modes" role="group" aria-label="Содержание проекта">
          <button type="button" data-mode="photos" aria-pressed="true">Фотографии</button>
          <button type="button" data-mode="story" aria-pressed="false">О проекте</button>
        </div>
      </header>
      <div class="case-spread">
        <div class="case-intro">
          <p class="case-category"></p>
          <h2 id="detailtitle"></h2>
          <p class="case-location"></p>
          <dl class="case-numbers"></dl>
        </div>
        <section class="case-page" aria-label="Материалы проекта">
          <div class="case-photo">
            <div class="case-image-status" role="status" hidden>
              <span></span>
              <button type="button" class="case-retry" hidden>Повторить загрузку</button>
            </div>
          </div>
          <div class="case-paper" hidden>
            <div class="case-reading-window"><div class="case-reading"></div></div>
            <div class="case-actions">
              <button type="button" id="discuss-project">Обсудить похожий объект</button>
              <a class="case-video" target="_blank" rel="noopener noreferrer" hidden>Посмотреть видео</a>
            </div>
          </div>
          <footer class="case-legend">
            <p class="case-caption"></p>
            <div class="case-paging">
              <button type="button" class="case-prev" aria-label="Назад">‹</button>
              <span class="case-count" aria-live="polite" aria-atomic="true"></span>
              <button type="button" class="case-next" aria-label="Дальше">›</button>
            </div>
          </footer>
        </section>
      </div>
    </div>
  </dialog>`);
export const viewer = document.getElementById('detail');
const find = (selector) => viewer.querySelector(selector);
const photoPanel = find('.case-photo');
const paper = find('.case-paper');
const readingWindow = find('.case-reading-window');
const reading = find('.case-reading');
const count = find('.case-count');
const caption = find('.case-caption');
const previous = find('.case-prev');
const next = find('.case-next');
const status = find('.case-image-status');
const retry = find('.case-retry');

let photos = [];
let photoIndex = 0;
let storyPage = 0;
let storyPages = 1;
let mode = 'photos';
let trigger;
let activeImage;
let loadingTimer;

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function projectPhotos(project) {
  const gallery = project.gallery || [];
  const coverPhoto = gallery.find((photo) => photo.url === project.cover);
  const cover = { url: project.cover, alt: project.coverAlt || coverPhoto?.alt || project.title };
  return [cover, ...gallery.filter((photo) => photo.url !== project.cover)].filter((photo) => photo.url);
}

function pageControls() {
  const isPhoto = mode === 'photos';
  const index = isPhoto ? photoIndex : storyPage;
  const total = isPhoto ? photos.length : storyPages;
  previous.setAttribute('aria-disabled', String(index <= 0));
  next.setAttribute('aria-disabled', String(index >= total - 1));
  find('.case-paging').hidden = total < 2;
  count.textContent = total > 0 ? (index + 1) + ' / ' + total : '';
  count.setAttribute('aria-label', (isPhoto ? 'Фотография ' : 'Страница ') + (index + 1) + ' из ' + total);
}

function imageStatus(message = '', failed = false) {
  status.hidden = !message;
  status.querySelector('span').textContent = message;
  retry.hidden = !failed;
}

function loadPhoto() {
  clearTimeout(loadingTimer);
  activeImage?.remove();
  activeImage = null;
  const photo = photos[photoIndex];
  caption.textContent = photo?.alt || '';
  caption.classList.toggle('case-long-caption', caption.textContent.length > 90);
  pageControls();
  imageStatus();
  if (!photo) {
    imageStatus('Фотографий пока нет.');
    return;
  }

  const image = new Image();
  photoPanel.style.removeProperty('--photo-ratio');
  activeImage = image;
  image.alt = photo.alt || '';
  image.hidden = true;
  image.loading = 'eager';
  image.fetchPriority = 'high';
  loadingTimer = setTimeout(() => imageStatus('Загрузка фотографии…'), 400);
  image.onload = () => {
    if (image !== activeImage) return;
    clearTimeout(loadingTimer);
    photoPanel.style.setProperty('--photo-ratio', image.naturalWidth + ' / ' + image.naturalHeight);
    image.hidden = false;
    imageStatus();
  };
  image.onerror = () => {
    if (image !== activeImage) return;
    if (image.hasAttribute('srcset')) {
      image.removeAttribute('srcset');
      image.src = photo.url;
      return;
    }
    clearTimeout(loadingTimer);
    imageStatus('Не удалось загрузить фотографию.', true);
  };
  photoPanel.prepend(image);
  // Use the responsive copy of the demo cover already cached by the homepage.
  if (photo.url === 'assets/learning-commons.jpg') {
    image.sizes = '(max-width: 720px) 100vw, 70vw';
    image.srcset = 'assets/learning-commons-768.webp 768w, assets/learning-commons-1536.webp 1536w';
  }
  image.src = photo.url;
}

function layoutStory() {
  if (!viewer.open || mode !== 'story' || !readingWindow.clientWidth) return;
  const width = readingWindow.clientWidth;
  storyPages = Math.max(1, Math.ceil((readingWindow.scrollWidth - 1) / width));
  storyPage = Math.min(storyPage, storyPages - 1);
  readingWindow.scrollLeft = storyPage * width;
  pageControls();
}

function showMode(value) {
  mode = value;
  viewer.dataset.view = value;
  const isPhoto = mode === 'photos';
  for (const button of viewer.querySelectorAll('[data-mode]')) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === value));
  }
  photoPanel.hidden = !isPhoto;
  paper.hidden = isPhoto;
  if (isPhoto) {
    caption.textContent = photos[photoIndex]?.alt || '';
    pageControls();
  } else {
    caption.textContent = '';
    layoutStory();
  }
}

function move(step) {
  if (mode === 'photos') {
    const index = photoIndex + step;
    if (index < 0 || index >= photos.length) return;
    photoIndex = index;
    loadPhoto();
  } else {
    storyPage = Math.max(0, Math.min(storyPages - 1, storyPage + step));
    layoutStory();
  }
}

function fillProject(project) {
  find('.case-intro').classList.toggle('case-long-title', project.title.length > 65);
  find('.case-intro').classList.toggle('case-long-location', (project.location || '').length > 85);
  find('#detailtitle').textContent = project.title;
  const category = find('.case-category');
  category.textContent = project.category || '';
  category.hidden = !project.category;
  find('.case-location').textContent = project.location || '';
  const numbers = find('.case-numbers');
  numbers.replaceChildren();
  const facts = [
    ['Мест', project.places], ['Помещений', project.rooms], ['Дней монтажа', project.days],
  ].filter(([, value]) => value);
  for (const [label, value] of facts) {
    const row = element('div', '');
    row.append(element('dt', label), element('dd', value));
    numbers.append(row);
  }

  reading.replaceChildren();
  if (project.title.length > 65 || (project.location || '').length > 85) {
    reading.append(element('h3', project.title), element('p', project.location || ''));
  }
  const { intro, items } = splitDescription(project.description);
  for (const [heading, text, bullets = []] of [
    ['Задача заказчика', project.task],
    ['Выполненные работы', intro, items],
    ['Результат', project.result],
  ]) {
    if (!text && !bullets.length) continue;
    reading.append(element('h3', heading));
    if (text) reading.append(element('p', text));
    if (bullets.length) {
      const list = document.createElement('ul');
      for (const bullet of bullets) list.append(element('li', bullet));
      reading.append(list);
    }
  }
  if (facts.length) {
    const summary = element('p', facts.map(([label, value]) => label + ' — ' + value).join(' · '));
    summary.className = 'case-story-facts';
    reading.append(summary);
  }
  const longCaptions = photos.filter((photo) => photo.alt?.length > 90);
  if (longCaptions.length) {
    reading.append(element('h3', 'Подписи к фотографиям'));
    for (const photo of longCaptions) reading.append(element('p', photo.alt));
  }
  const video = find('.case-video');
  const hasVideo = /^https:\/\//i.test(project.videoUrl || '');
  video.hidden = !hasVideo;
  if (hasVideo) video.href = project.videoUrl;
  else video.removeAttribute('href');
}

export function openProject(project, opener) {
  viewer.returnValue = '';
  trigger = opener;
  photos = projectPhotos(project);
  photoIndex = storyPage = 0;
  fillProject(project);
  viewer.showModal();
  showMode(photos.length ? 'photos' : 'story');
  if (photos.length) loadPhoto();
}

find('.case-back').onclick = () => viewer.close('projects');
find('#discuss-project').onclick = () => viewer.close('contact');
viewer.onclose = () => {
  if (viewer.open) return;
  clearTimeout(loadingTimer);
  activeImage?.remove();
  activeImage = null;
  trigger?.focus({ preventScroll: true });

};
for (const button of viewer.querySelectorAll('[data-mode]')) {
  button.onclick = () => showMode(button.dataset.mode);
}
previous.onclick = () => move(-1);
next.onclick = () => move(1);
retry.onclick = loadPhoto;
viewer.addEventListener('keydown', (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    move(event.key === 'ArrowLeft' ? -1 : 1);
  }
});
let start;
photoPanel.addEventListener('touchstart', (event) => {
  start = event.touches.length === 1 ? event.touches[0] : null;
}, { passive: true });
photoPanel.addEventListener('touchcancel', () => { start = null; });
photoPanel.addEventListener('touchend', (event) => {
  if (!start || event.touches.length) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - start.clientX;
  if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(end.clientY - start.clientY) * 1.5) {
    move(dx < 0 ? 1 : -1);
  }
  start = null;
}, { passive: true });
new ResizeObserver(layoutStory).observe(readingWindow);
document.fonts.ready.then(layoutStory);
