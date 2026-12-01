import { splitDescription } from './project-description.js';

const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

export function projectCard(p) {
  const article = document.createElement('article');
  article.className = 'project';
  const { intro, items } = splitDescription(p.description);
  const summary = intro || items[0];
  const coverSources = p.cover === 'assets/learning-commons.jpg'
    ? 'srcset="assets/learning-commons-768.webp 768w, assets/learning-commons-1536.webp 1536w" sizes="(max-width: 760px) 100vw, 55vw"'
    : '';
  article.innerHTML = `<div class="project-image">${p.cover ? `<img ${coverSources} src="${esc(p.cover)}" alt="${esc(p.coverAlt || p.title)}" loading="lazy">` : '<p>Добавьте обложку объекта</p>'}<span class="project-label">${esc(p.category)}</span></div><div class="project-copy"><p class="eyebrow">${p.id === 'example' ? 'Пример проекта' : 'Реализованный объект'}</p><h3>${esc(p.title)}</h3><p class="location">${esc(p.location)}</p><p class="project-summary">${esc(summary)}</p><dl class="project-facts">${[
    ['Мест', p.places],
    ['Помещений', p.rooms],
  ]
    .filter((x) => x[1])
    .map((x) => `<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`)
    .join(
      '',
    )}</dl><a class="project-button" href="#project/${encodeURIComponent(p.id)}">Открыть проект <span aria-hidden="true">→</span></a></div>`;
  return article;
}
