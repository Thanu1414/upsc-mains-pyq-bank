const PAPER_INFO = {
  GS1: { title: 'General Studies I', description: 'Indian Heritage, History, Society & Geography', color: 'terracotta' },
  GS2: { title: 'General Studies II', description: 'Polity, Governance, Social Justice & IR', color: 'sage' },
  GS3: { title: 'General Studies III', description: 'Economy, Technology, Environment & Security', color: 'blue' },
  GS4: { title: 'General Studies IV', description: 'Ethics, Integrity & Aptitude', color: 'gold' },
  PSY1: { title: 'Psychology Optional I', description: 'Foundations, cognition, personality & more', color: 'blue' },
  PSY2: { title: 'Psychology Optional II', description: 'Measurement, mental health & applications', color: 'sage' }
};

const SUBJECTS_BY_PAPER = {
  GS1: ['Indian Heritage & Culture', 'Modern History', 'Post-Independence India', 'World History', 'Indian Society', 'Geography'],
  GS2: ['Polity & Constitution', 'Governance', 'Social Justice', 'International Relations'],
  GS3: ['Economy', 'Agriculture', 'Science & Tech', 'Environment', 'Disaster Management', 'Internal Security'],
  GS4: ['Ethics Theory', 'Attitude & Aptitude', 'Emotional Intelligence', 'Probity & Governance', 'Case Studies'],
  PSY1: ['Foundations', 'Research Methods', 'Cognitive Processes', 'Motivation & Emotion', 'Personality', 'Intelligence', 'Thinking', 'Learning'],
  PSY2: ['Psychological Measurement', 'Mental Health', 'Social Psychology', 'Applied Areas']
};

const state = {
  questions: [],
  page: 'home',
  sort: 'subject',
  paper: '',
  subject: ''
};

const $ = (selector) => document.querySelector(selector);
const pages = ['home', 'questions', 'frequency'];

function readStoredSet(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]');
    return new Set(Array.isArray(value) ? value.filter((id) => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

const bookmarks = readStoredSet('upsc-pyq-bookmarks');
const completed = readStoredSet('upsc-pyq-done');

function persistSet(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify([...value]));
  } catch {
    // The app remains usable if browser storage is unavailable.
  }
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function selectOption(select, value, label) {
  const option = document.createElement('option');
  option.value = value;
  option.textContent = label;
  select.append(option);
}

function initialiseFilters() {
  const papers = [...new Set(state.questions.map((question) => question.paper))].sort();
  const observedYears = state.questions.map((question) => question.year);
  const firstYear = Math.min(...observedYears);
  const lastYear = Math.max(...observedYears);
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => firstYear + index);
  for (const paper of papers) {
    const label = `${paper} · ${PAPER_INFO[paper].title}`;
    selectOption($('#paper-filter'), paper, label);
    selectOption($('#trend-paper-filter'), paper, paper);
  }
  for (const year of years) {
    selectOption($('#year-from'), String(year), String(year));
    selectOption($('#year-to'), String(year), String(year));
  }
  $('#year-from').value = String(years[0]);
  $('#year-to').value = String(years[years.length - 1]);
  refreshSubjectOptions();
  refreshTopicOptions();
}

function refreshSubjectOptions() {
  const select = $('#subject-filter');
  const current = select.value;
  select.replaceChildren();
  selectOption(select, '', 'All subjects');
  const papers = $('#paper-filter').value ? [$('#paper-filter').value] : Object.keys(SUBJECTS_BY_PAPER);
  const subjects = [...new Set(papers.flatMap((paper) => SUBJECTS_BY_PAPER[paper] || []))].sort();
  for (const subject of subjects) selectOption(select, subject, subject);
  if (subjects.includes(current)) select.value = current;
}

function refreshTopicOptions() {
  const select = $('#topic-filter');
  const current = select.value;
  const paper = $('#paper-filter').value;
  const subject = $('#subject-filter').value;
  select.replaceChildren();
  selectOption(select, '', 'All topics');
  const topics = [...new Set(state.questions.filter((question) => (!paper || question.paper === paper) && (!subject || question.subject === subject)).map((question) => question.topic))].sort();
  for (const topic of topics) selectOption(select, topic, topic);
  if (topics.includes(current)) select.value = current;
}

function navigate(page) {
  if (!pages.includes(page)) return;
  state.page = page;
  for (const pageName of pages) $(`#page-${pageName}`).classList.toggle('hidden', pageName !== page);
  document.querySelectorAll('.nav-link').forEach((button) => button.classList.toggle('active', button.dataset.page === page));
  $('#hero').classList.toggle('hidden', page !== 'home');
  $('#stat-papers').closest('.stats-row').classList.toggle('hidden', page !== 'home');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (page === 'questions') renderQuestions();
  if (page === 'frequency') renderTopicChart();
}

function renderPaperCards() {
  const container = $('#paper-grid');
  container.replaceChildren();
  for (const [paper, info] of Object.entries(PAPER_INFO)) {
    const questions = state.questions.filter((question) => question.paper === paper);
    const subjects = [...new Set(questions.map((question) => question.subject))];
    const card = document.createElement('button');
    card.className = 'paper-card';
    card.type = 'button';
    card.setAttribute('aria-label', `Open ${paper}: ${questions.length} questions`);
    card.innerHTML = `<div class="paper-card-top"><span class="paper-code">${escapeHTML(paper)}</span><span class="paper-title">${escapeHTML(info.title)}</span></div><div class="paper-count">${questions.length} sample ${questions.length === 1 ? 'question' : 'questions'} · ${escapeHTML(info.description)}</div><div class="subject-list">${subjects.length ? subjects.map(escapeHTML).join('  ·  ') : 'No sample questions yet'}</div>`;
    card.addEventListener('click', () => {
      state.paper = paper;
      state.subject = '';
      $('#paper-filter').value = paper;
      $('#subject-filter').value = '';
      $('#topic-filter').value = '';
      refreshSubjectOptions();
      refreshTopicOptions();
      $('#questions-title').textContent = `${paper} · ${info.title}`;
      renderSubjectPicker();
      $('#questions-description').textContent = `Explore the ${subjects.length ? subjects.join(', ') : 'available subjects'} questions in this paper.`;
      navigate('questions');
    });
    container.append(card);
  }
}

function renderSubjectPicker() {
  const picker = $('#subject-picker');
  const paper = $('#paper-filter').value;
  picker.replaceChildren();
  picker.classList.toggle('hidden', !paper);
  if (!paper) return;
  const subjects = SUBJECTS_BY_PAPER[paper] || [];
  const addButton = (label, value, count) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.classList.toggle('selected', $('#subject-filter').value === value);
    button.innerHTML = `${escapeHTML(label)} <span>${count}</span>`;
    button.addEventListener('click', () => {
      $('#subject-filter').value = value;
      refreshTopicOptions();
      renderSubjectPicker();
      renderQuestions();
    });
    picker.append(button);
  };
  addButton('All subjects', '', state.questions.filter((question) => question.paper === paper).length);
  for (const subject of subjects) {
    const count = state.questions.filter((question) => question.paper === paper && question.subject === subject).length;
    addButton(subject, subject, count);
  }
}

function selectedQuestions() {
  const query = $('#search-input').value.trim().toLowerCase();
  const paper = $('#paper-filter').value;
  const subject = $('#subject-filter').value;
  const topic = $('#topic-filter').value;
  const marks = $('#marks-filter').value;
  const from = Number($('#year-from').value);
  const to = Number($('#year-to').value);
  return state.questions.filter((question) => {
    const searchable = [question.question_text, question.subject, question.topic, ...question.subtopics, ...question.tags].join(' ').toLowerCase();
    const isBookmarked = !$('#bookmarked-filter').checked || bookmarks.has(question.id);
    const isDone = !$('#done-filter').checked || completed.has(question.id);
    const matchesMarks = !marks || (marks === '250-word' ? question.word_limit === 250 : question.marks === Number(marks));
    return (!paper || question.paper === paper) && (!subject || question.subject === subject) && (!topic || question.topic === topic) && question.year >= from && question.year <= to && matchesMarks && (!query || searchable.includes(query)) && isBookmarked && isDone;
  });
}

function questionMarkup(question, showTopic) {
  const isBookmarked = bookmarks.has(question.id);
  const isDone = completed.has(question.id);
  const tagMarkup = question.tags.map((tag) => `<span class="tag">${escapeHTML(tag)}</span>`).join('');
  return `<article class="question-card" data-id="${escapeHTML(question.id)}"><div class="question-main"><div class="question-meta"><span class="meta-tag">${escapeHTML(question.year)}</span><i class="meta-separator"></i><span class="meta-tag">${escapeHTML(question.paper)}${question.section ? ` · Section ${escapeHTML(question.section)}` : ''}</span><i class="meta-separator"></i><span class="meta-tag">${escapeHTML(question.marks)} marks</span></div><p class="question-text">${escapeHTML(question.question_text)}</p><div class="question-detail"><span>${escapeHTML(question.word_limit)} words</span>${showTopic ? `<span>·</span><span>${escapeHTML(question.topic)}</span>` : ''}<span>·</span><span>${escapeHTML(question.subtopics.join(' · '))}</span></div><div class="question-tags">${tagMarkup}</div></div><div class="question-actions"><button class="question-action ${isBookmarked ? 'bookmarked' : ''}" data-action="bookmark" aria-label="${isBookmarked ? 'Remove bookmark' : 'Bookmark question'}" aria-pressed="${isBookmarked}" title="Bookmark">${isBookmarked ? '◆' : '◇'}</button><button class="question-action ${isDone ? 'done' : ''}" data-action="done" aria-label="${isDone ? 'Mark as not done' : 'Mark as done'}" aria-pressed="${isDone}" title="Mark done">✓</button></div></article>`;
}

function renderQuestions() {
  const list = selectedQuestions();
  const container = $('#question-results');
  container.replaceChildren();
  $('#results-count').textContent = `${list.length} ${list.length === 1 ? 'question' : 'questions'} found`;
  $('#empty-state').classList.toggle('hidden', list.length !== 0);
  container.classList.toggle('hidden', list.length === 0);
  const bySubject = state.sort === 'subject';
  const groups = new Map();
  for (const question of list) {
    const key = bySubject ? question.subject : String(question.year);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(question);
  }
  const groupKeys = [...groups.keys()].sort(bySubject ? (a, b) => a.localeCompare(b) : (a, b) => Number(b) - Number(a));
  for (const groupKey of groupKeys) {
    const group = document.createElement('section');
    group.className = 'question-group';
    const questions = groups.get(groupKey).sort((a, b) => b.year - a.year || a.paper.localeCompare(b.paper));
    const heading = document.createElement('div');
    heading.className = 'group-heading';
    const groupName = bySubject ? groupKey : `${groupKey} questions`;
    heading.innerHTML = `<h3>${escapeHTML(groupName)}</h3><span>${questions.length} ${questions.length === 1 ? 'question' : 'questions'}</span>`;
    group.append(heading);
    const topicGroups = new Map();
    for (const question of questions) {
      if (!topicGroups.has(question.topic)) topicGroups.set(question.topic, []);
      topicGroups.get(question.topic).push(question);
    }
    const topics = [...topicGroups.keys()].sort((a, b) => a.localeCompare(b));
    for (const topic of topics) {
      const topicGroup = document.createElement('div');
      topicGroup.className = 'topic-group';
      const topicHeading = document.createElement('div');
      topicHeading.className = 'topic-label';
      topicHeading.textContent = topic;
      topicGroup.append(topicHeading);
      topicGroups.get(topic).sort((a, b) => b.year - a.year).forEach((question) => topicGroup.insertAdjacentHTML('beforeend', questionMarkup(question, !bySubject)));
      group.append(topicGroup);
    }
    container.append(group);
  }
}

function renderTopicChart() {
  const paper = $('#trend-paper-filter').value;
  const selected = state.questions.filter((question) => !paper || question.paper === paper);
  const counts = new Map();
  for (const question of selected) counts.set(question.topic, (counts.get(question.topic) || 0) + 1);
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 12);
  const max = Math.max(1, ...sorted.map((entry) => entry[1]));
  const chart = $('#topic-chart');
  chart.replaceChildren();
  chart.setAttribute('aria-label', `${sorted.length} most frequent topics in the sample dataset`);
  for (const [topic, count] of sorted) {
    const row = document.createElement('div');
    row.className = 'bar-row';
    const label = document.createElement('span');
    label.className = 'bar-label';
    label.textContent = topic;
    const track = document.createElement('div');
    track.className = 'bar-track';
    const fill = document.createElement('div');
    fill.className = 'bar-fill';
    fill.style.width = `${Math.max(6, count / max * 100)}%`;
    track.append(fill);
    const value = document.createElement('span');
    value.className = 'bar-count';
    value.textContent = String(count);
    row.append(label, track, value);
    chart.append(row);
  }
  $('#trend-summary-title').textContent = paper ? `${PAPER_INFO[paper].title} topic snapshot` : 'Patterns emerge with practice.';
  $('#trend-summary-text').textContent = `${selected.length} sample ${selected.length === 1 ? 'question' : 'questions'} across ${new Set(selected.map((question) => question.year)).size} years. Bars count primary topic appearances.`;
}

function resetFilters() {
  $('#search-input').value = '';
  $('#paper-filter').value = '';
  refreshSubjectOptions();
  $('#subject-filter').value = '';
  refreshTopicOptions();
  $('#topic-filter').value = '';
  $('#marks-filter').value = '';
  const years = state.questions.map((question) => question.year);
  $('#year-from').value = String(Math.min(...years));
  $('#year-to').value = String(Math.max(...years));
  $('#bookmarked-filter').checked = false;
  $('#done-filter').checked = false;
  state.paper = '';
  state.subject = '';
  renderSubjectPicker();
  $('#questions-title').textContent = 'Question bank';
  $('#questions-description').textContent = 'Filter and sort the archive to match your study plan.';
  renderQuestions();
}

function setTheme() {
  let preference = null;
  try {
    preference = localStorage.getItem('upsc-pyq-theme');
  } catch {
    preference = null;
  }
  const dark = preference ? preference === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.body.classList.toggle('dark', dark);
  $('.theme-icon').textContent = dark ? '☀' : '☾';
  $('#theme-toggle').setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
}

function bindEvents() {
  document.addEventListener('click', (event) => {
    const pageButton = event.target.closest('[data-page]');
    if (pageButton) navigate(pageButton.dataset.page);
    const actionButton = event.target.closest('.question-action');
    if (actionButton) {
      const id = actionButton.closest('.question-card').dataset.id;
      const set = actionButton.dataset.action === 'bookmark' ? bookmarks : completed;
      const storageKey = actionButton.dataset.action === 'bookmark' ? 'upsc-pyq-bookmarks' : 'upsc-pyq-done';
      if (set.has(id)) set.delete(id); else set.add(id);
      persistSet(storageKey, set);
      renderQuestions();
    }
  });
  for (const selector of ['#search-input', '#paper-filter', '#subject-filter', '#topic-filter', '#marks-filter', '#year-from', '#year-to', '#bookmarked-filter', '#done-filter']) {
    $(selector).addEventListener(selector === '#search-input' ? 'input' : 'change', () => {
      if (selector === '#paper-filter') {
        state.paper = $('#paper-filter').value;
        $('#questions-title').textContent = state.paper ? `${state.paper} · ${PAPER_INFO[state.paper].title}` : 'Question bank';
        renderSubjectPicker();
        refreshSubjectOptions();
      }
      if (selector === '#paper-filter' || selector === '#subject-filter') refreshTopicOptions();
      if (selector === '#subject-filter') renderSubjectPicker();
      renderQuestions();
    });
  }
  document.querySelectorAll('.sort-button').forEach((button) => button.addEventListener('click', () => {
    state.sort = button.dataset.sort;
    document.querySelectorAll('.sort-button').forEach((sortButton) => sortButton.classList.toggle('selected', sortButton === button));
    renderQuestions();
  }));
  $('#clear-filters').addEventListener('click', resetFilters);
  $('#empty-reset').addEventListener('click', resetFilters);
  $('#print-button').addEventListener('click', () => window.print());
  $('#trend-paper-filter').addEventListener('change', renderTopicChart);
  $('#theme-toggle').addEventListener('click', () => {
    const dark = !document.body.classList.contains('dark');
    document.body.classList.toggle('dark', dark);
    try {
      localStorage.setItem('upsc-pyq-theme', dark ? 'dark' : 'light');
    } catch {
      // Theme toggling still works for this session if storage is unavailable.
    }
    $('.theme-icon').textContent = dark ? '☀' : '☾';
    $('#theme-toggle').setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  });
  $('#back-top').addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

async function initialise() {
  setTheme();
  bindEvents();
  try {
    const response = await fetch('./questions.json');
    if (!response.ok) throw new Error(`Question archive request failed (${response.status})`);
    const questions = await response.json();
    if (!Array.isArray(questions)) throw new Error('Question archive must be a JSON array');
    state.questions = questions;
    $('#hero-count').textContent = String(questions.length);
    $('#stat-topics').textContent = String(new Set(questions.map((question) => question.topic)).size);
    $('#stat-themes').textContent = String(new Set(questions.filter((question) => question.is_repeated_theme).map((question) => question.topic)).size);
    initialiseFilters();
    renderPaperCards();
    renderSubjectPicker();
    renderQuestions();
    renderTopicChart();
  } catch (error) {
    $('#question-results').innerHTML = `<div class="empty-state"><h3>Couldn’t load the question archive</h3><p>${escapeHTML(error.message)}. Please check that questions.json is available.</p></div>`;
    $('#results-count').textContent = 'Archive unavailable';
  }
}

initialise();
