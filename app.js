import { projectCard } from './project-card.js';
import { openProject, viewer } from './case-viewer.js';

const select = (s) => document.querySelector(s);
let cards = [];
let projectsLoaded = false;
let activeProject = null;
let leadProject = null;
const heroLink = select('.hero-project');
const projectHash = (id) => '#project/' + id;

function syncCase(opener) {
  const project = cards.find(item => projectHash(item.id) === location.hash);
  if (project) {
    if (viewer.open && activeProject?.id === project.id) return;
    activeProject = project;
    projectStatus.hidden = true;
    openProject(project, opener || select('#projects a[href="' + projectHash(project.id) + '"]'));
    return;
  }
  if (viewer.open) viewer.close('navigation');
  if (projectsLoaded && location.hash.startsWith('#project/')) {
    history.replaceState(null, '', '#projects');
    projectStatus.hidden = false;
    projectStatus.textContent = 'Этот проект сейчас недоступен.';
    select('#projects').scrollIntoView();
  }
}
window.addEventListener('hashchange', () => syncCase());
document.addEventListener('click', event => {
  const link = event.target.closest('a[href^="#project/"]');
  if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  history.pushState({ caseEntry: true }, '', link.hash);
  syncCase(link);
});
viewer.addEventListener('close', () => {
  if (viewer.open) return;
  const reason = viewer.returnValue;
  if (reason === 'contact') {
    leadProject = activeProject;
    leadForm.elements.purpose.value = 'project';
    updateLeadContext();
    history.replaceState(null, '', '#contact');
    select('#contact').scrollIntoView();
    leadForm.elements.name.focus({ preventScroll: true });
  } else if (reason === 'projects') {
    history.replaceState(null, '', '#projects');
    const cardLink = select('#projects a[href="' + projectHash(activeProject.id) + '"]');
    cardLink?.focus({ preventScroll: true });
    (cardLink?.closest('article') || select('#projects')).scrollIntoView({ block: 'end' });
  } else if (reason !== 'navigation') {
    if (history.state?.caseEntry) history.back();
    else {
      history.replaceState(null, '', '#projects');
      select('#projects').scrollIntoView();
    }
  }
  activeProject = null;
});
function renderProjects(items) {
  const container = select('#projects');
  container.querySelectorAll('.project').forEach((x) => x.remove());
  for (const p of items) {
    const article = projectCard(p);
    container.append(article);
  }
}
const projectStatus = select('#project-status');
const retryProjects = select('#projects-retry');
async function loadProjects() {
  projectStatus.hidden = false;
  projectStatus.textContent = 'Загрузка объектов…';
  retryProjects.hidden = true;
  try {
    const response = await fetch('./projects.json', { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw Error();
    const projects = await response.json();
    if (!Array.isArray(projects)) throw Error();
    cards = projects;
    projectsLoaded = true;
    renderProjects(cards);
    const featured = cards[0];
    if (featured) {
      heroLink.href = projectHash(featured.id);
      heroLink.firstElementChild.textContent = /школ/i.test(featured.title) ? 'Посмотреть пример оснащения школы' : 'Посмотреть проект';
      heroLink.lastElementChild.textContent = '→';
    }
    projectStatus.hidden = cards.length > 0;
    projectStatus.textContent = cards.length ? '' : 'Опубликованных объектов пока нет.';
    syncCase();
  } catch {
    projectStatus.textContent = 'Не удалось загрузить объекты.';
    retryProjects.hidden = false;
  }
}
retryProjects.addEventListener('click', loadProjects);
void loadProjects();
const leadForm = select('#lead');
const leadStatus = select('#leadstatus');
const contactField = leadForm.elements.contact;
const contactError = select('#contact-error');
function updateLeadContext() {
  const context = select('#lead-project');
  context.hidden = !leadProject || leadForm.elements.purpose.value !== 'project';
  context.textContent = context.hidden ? '' : 'По примеру объекта «' + leadProject.title + '»';
}
function contactMessage() {
  const value = contactField.value.trim();
  if (!value) return 'Укажите телефон или электронную почту.';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return '';
  if (/^[+\d(). -]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ''))) return '';
  return 'Проверьте контакт. Введите номер с кодом города или страны либо адрес электронной почты.';
}
function showContactError(message) {
  contactError.textContent = message;
  contactError.hidden = !message;
  contactField.setAttribute('aria-invalid', String(Boolean(message)));
}
contactField.addEventListener('invalid', () => showContactError(contactMessage()));
contactField.addEventListener('input', () => showContactError(''));
leadForm.addEventListener('change', updateLeadContext);
leadForm.addEventListener('input', () => { leadStatus.textContent = ''; });
leadForm.addEventListener('submit', event => {
  event.preventDefault();
  if (!leadForm.elements.name.value.trim()) {
    leadForm.elements.name.focus();
    leadStatus.textContent = 'Укажите ваше имя.';
    return;
  }
  const message = contactMessage();
  if (message) {
    showContactError(message);
    contactField.focus();
    return;
  }
  leadStatus.textContent = 'Пример заполнен. В режиме просмотра запрос не отправляется.';
});
const menuToggle = select('.menu-toggle');
const mainNav = select('#main-nav');
function closeMenu() {
  mainNav.classList.remove('is-open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.querySelector('span').textContent = '+';
}
menuToggle.onclick = () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') !== 'true';
  mainNav.classList.toggle('is-open', isOpen);
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.querySelector('span').textContent = isOpen ? '−' : '+';
};
mainNav.addEventListener('click', (event) => {
  if (event.target.closest('a')) closeMenu();
});
select('.header').addEventListener('keydown', event => {
  if (event.key !== 'Escape' || menuToggle.getAttribute('aria-expanded') !== 'true') return;
  closeMenu();
  menuToggle.focus();
});
matchMedia('(min-width: 761px)').addEventListener('change', closeMenu);
