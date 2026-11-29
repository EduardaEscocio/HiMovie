/* ==========================================================================
   HiMovie — Eventos, Validações e Integração CRUD
   ========================================================================== */

import {
  DEFAULT_POSTER,
  saveMovies,
  saveSession,
  clearSession,
  generateMovieId,
  formatTodayDate,
} from './data.js';
import { state } from './state.js';
import {
  renderAuthView,
  renderDashboard,
  renderFilterPopoverOptions,
  renderAddGenrePicker,
  renderAddWizardStep,
  renderAddReviewPreview,
  renderEditSummary,
  populateEditGenres,
  renderDeleteModal,
  showToast,
} from './ui.js';

const MAX_YEAR = 2026;
const DURATION_REGEX = /^\d{1,2}h(\s*\d{1,2}m(in)?)?$|^\d{1,2}:\d{2}$/i;

let lastFocusedElement = null;

/* ==========================================================================
   Utilitários de Modal & Acessibilidade (Esc, backdrop, foco)
   ========================================================================== */
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  lastFocusedElement = document.activeElement;
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  const firstFocusable = modal.querySelector(
    'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled), button:not(:disabled)'
  );
  if (firstFocusable) {
    requestAnimationFrame(() => firstFocusable.focus());
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (!modal) return;
  modal.classList.add('hidden');
  document.body.style.overflow = '';

  if (lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
    lastFocusedElement.focus();
  }
}

function closeAllModals() {
  ['modal-add', 'modal-edit', 'modal-delete'].forEach((id) => {
    const el = document.getElementById(id);
    if (el && !el.classList.contains('hidden')) {
      closeModal(id);
    }
  });
}

/* ==========================================================================
   Validação de Campos
   ========================================================================== */
function setFieldError(inputId, errorId, message) {
  const input = document.getElementById(inputId);
  const errorEl = document.getElementById(errorId);
  if (input) input.classList.toggle('form-control--error', Boolean(message));
  if (errorEl) {
    errorEl.textContent = message || '';
    errorEl.classList.toggle('hidden', !message);
  }
}

function validateYear(rawYear) {
  const year = Number(rawYear);
  if (!rawYear || Number.isNaN(year) || !Number.isInteger(year)) {
    return 'Informe um ano de lançamento válido.';
  }
  if (year < 1888 || year > MAX_YEAR) {
    return `O ano deve estar entre 1888 e ${MAX_YEAR}.`;
  }
  return '';
}

function validateDuration(rawDuration) {
  const value = rawDuration.trim();
  if (!value) return 'Informe a duração do filme.';
  if (!DURATION_REGEX.test(value)) {
    return 'Use o formato 1h 45min ou 01:45.';
  }
  return '';
}

function normalizeDuration(rawDuration) {
  const value = rawDuration.trim();
  const colonMatch = value.match(/^(\d{1,2}):(\d{2})$/);
  if (colonMatch) {
    return `${Number(colonMatch[1])}h ${colonMatch[2]}min`;
  }
  return value;
}

function readImageFile(file, onSuccess, onError) {
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    onError('Selecione um arquivo de imagem PNG ou JPG.');
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    onError('A imagem deve ter no máximo 5 MB.');
    return;
  }
  const reader = new FileReader();
  reader.onload = () => onSuccess(reader.result);
  reader.onerror = () => onError('Erro ao ler o arquivo de imagem.');
  reader.readAsDataURL(file);
}

/* ==========================================================================
   Fluxo de Autenticação (Login / Logout)
   ========================================================================== */
function bindAuthEvents() {
  const loginForm = document.getElementById('login-form');
  const googleBtn = document.getElementById('btn-login-google');
  const forgotLink = document.getElementById('forgot-password-link');
  const signupLink = document.getElementById('signup-link');
  const logoutBtn = document.getElementById('btn-logout');

  loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value.trim();

    if (!email || !password) {
      showToast('Campos obrigatórios', 'Preencha seu e-mail e senha para entrar.', 'error');
      return;
    }

    const derivedName = email.includes('@')
      ? email.split('@')[0].replace(/^\w/, (c) => c.toUpperCase())
      : 'Eduarda';

    state.user = { name: derivedName === 'Eduarda' ? 'Eduarda' : derivedName, email };
    saveSession(state.user);
    renderAuthView();
  });

  googleBtn.addEventListener('click', () => {
    state.user = { name: 'Eduarda', email: 'eduarda@himovie.com' };
    saveSession(state.user);
    renderAuthView();
  });

  forgotLink.addEventListener('click', (e) => {
    e.preventDefault();
    showToast('Recuperação de senha', 'Enviamos instruções de redefinição para o seu e-mail.', 'info');
  });

  signupLink.addEventListener('click', (e) => {
    e.preventDefault();
    state.user = { name: 'Eduarda', email: 'eduarda@himovie.com' };
    saveSession(state.user);
    renderAuthView();
  });

  logoutBtn.addEventListener('click', () => {
    state.user = null;
    clearSession();
    renderAuthView();
  });
}

/* ==========================================================================
   Toolbar, Busca, Filtros, Ordenação, Paginação & Offline
   ========================================================================== */
function bindDashboardEvents() {
  const searchInput = document.getElementById('search-input');
  const filtersBtn = document.getElementById('btn-filters');
  const filterPopover = document.getElementById('filter-popover');
  const popoverClearBtn = document.getElementById('btn-popover-clear');
  const popoverCloseBtn = document.getElementById('btn-popover-close');
  const activeFiltersBar = document.getElementById('active-filters-bar');
  const sortTitleBtn = document.getElementById('btn-sort-title');
  const pageSizeSelect = document.getElementById('page-size-select');
  const paginationPages = document.getElementById('pagination-pages');
  const pageJumpInput = document.getElementById('page-jump-input');
  const toggleOfflineBtn = document.getElementById('btn-toggle-offline');
  const retryBtn = document.getElementById('btn-retry');
  const tbody = document.getElementById('movies-tbody');

  // Busca em tempo real
  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    state.currentPage = 1;
    renderDashboard();
  });

  // Popover de Filtros
  filtersBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = filterPopover.classList.contains('hidden');
    if (isHidden) {
      renderFilterPopoverOptions();
      filterPopover.classList.remove('hidden');
      filtersBtn.setAttribute('aria-expanded', 'true');
    } else {
      filterPopover.classList.add('hidden');
      filtersBtn.setAttribute('aria-expanded', 'false');
    }
  });

  filterPopover.addEventListener('change', (e) => {
    const target = e.target;
    if (target.dataset.filterGenre) {
      const genre = target.dataset.filterGenre;
      if (target.checked) {
        if (!state.selectedGenres.includes(genre)) state.selectedGenres.push(genre);
      } else {
        state.selectedGenres = state.selectedGenres.filter((g) => g !== genre);
      }
      state.currentPage = 1;
      renderDashboard();
    } else if (target.dataset.filterStatus) {
      const status = target.dataset.filterStatus;
      if (target.checked) {
        if (!state.selectedStatuses.includes(status)) state.selectedStatuses.push(status);
      } else {
        state.selectedStatuses = state.selectedStatuses.filter((s) => s !== status);
      }
      state.currentPage = 1;
      renderDashboard();
    }
  });

  popoverClearBtn.addEventListener('click', () => {
    state.selectedGenres = [];
    state.selectedStatuses = [];
    state.currentPage = 1;
    renderFilterPopoverOptions();
    renderDashboard();
  });

  popoverCloseBtn.addEventListener('click', () => {
    filterPopover.classList.add('hidden');
    filtersBtn.setAttribute('aria-expanded', 'false');
  });

  document.addEventListener('click', (e) => {
    if (
      !filterPopover.classList.contains('hidden') &&
      !filterPopover.contains(e.target) &&
      !filtersBtn.contains(e.target)
    ) {
      filterPopover.classList.add('hidden');
      filtersBtn.setAttribute('aria-expanded', 'false');
    }
  });

  // Remover chips de filtros ativos
  activeFiltersBar.addEventListener('click', (e) => {
    const clearAll = e.target.closest('#btn-clear-all-filters');
    if (clearAll) {
      state.searchQuery = '';
      state.selectedGenres = [];
      state.selectedStatuses = [];
      searchInput.value = '';
      state.currentPage = 1;
      renderDashboard();
      return;
    }

    const removeBtn = e.target.closest('[data-remove-filter]');
    if (!removeBtn) return;
    const type = removeBtn.dataset.removeFilter;
    const val = removeBtn.dataset.value;

    if (type === 'search') {
      state.searchQuery = '';
      searchInput.value = '';
    } else if (type === 'genre') {
      state.selectedGenres = state.selectedGenres.filter((g) => g !== val);
    } else if (type === 'status') {
      state.selectedStatuses = state.selectedStatuses.filter((s) => s !== val);
    }
    state.currentPage = 1;
    renderDashboard();
  });

  // Ordenação A-Z / Z-A
  sortTitleBtn.addEventListener('click', () => {
    state.sortDirection = state.sortDirection === 'asc' ? 'desc' : 'asc';
    renderDashboard();
  });

  // Itens por página
  pageSizeSelect.addEventListener('change', (e) => {
    state.pageSize = Number(e.target.value) || 10;
    state.currentPage = 1;
    renderDashboard();
  });

  // Cliques na paginação
  paginationPages.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-page]');
    if (!btn || btn.disabled) return;
    const page = Number(btn.dataset.page);
    if (!Number.isNaN(page)) {
      state.currentPage = page;
      renderDashboard();
    }
  });

  // Ir para página específica
  const handleJump = () => {
    const val = Number(pageJumpInput.value);
    if (!val || Number.isNaN(val)) return;
    state.currentPage = Math.max(1, val);
    renderDashboard();
  };
  pageJumpInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleJump();
    }
  });
  pageJumpInput.addEventListener('blur', handleJump);

  // Simulação de Estado Crítico / Offline
  toggleOfflineBtn.addEventListener('click', () => {
    state.isOfflineSimulated = !state.isOfflineSimulated;
    renderDashboard();
  });

  retryBtn.addEventListener('click', () => {
    state.isOfflineSimulated = false;
    renderDashboard();
  });

  window.addEventListener('offline', () => {
    state.isOfflineSimulated = true;
    if (state.user) renderDashboard();
  });

  window.addEventListener('online', () => {
    state.isOfflineSimulated = false;
    if (state.user) renderDashboard();
  });

  // Delegação de ações na tabela (Editar, Excluir, Checkbox)
  tbody.addEventListener('click', (e) => {
    const actionBtn = e.target.closest('[data-action]');
    if (!actionBtn) return;
    const { action, id } = actionBtn.dataset;
    if (action === 'edit') openEditModal(id);
    if (action === 'delete') openDeleteModal(id);
  });

  tbody.addEventListener('change', (e) => {
    const cb = e.target.closest('[data-select-movie]');
    if (!cb) return;
    const id = cb.dataset.selectMovie;
    if (cb.checked) state.selectedIds.add(id);
    else state.selectedIds.delete(id);
  });
}

/* ==========================================================================
   Modal 1 — Adicionar Novo Filme (Wizard 3 Etapas)
   ========================================================================== */
function resetAddModal() {
  document.getElementById('form-add-movie').reset();
  document.getElementById('add-genero').value = '';
  document.getElementById('add-sinopse-count').textContent = '0/1000';
  document.getElementById('add-poster-preview').classList.add('hidden');
  document.getElementById('add-poster-preview').src = '';
  document.getElementById('add-poster-placeholder-icon').classList.remove('hidden');

  ['add-titulo', 'add-genero-search', 'add-ano', 'add-duracao', 'add-sinopse'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('form-control--error');
  });
  ['err-add-titulo', 'err-add-genero', 'err-add-ano', 'err-add-duracao', 'err-add-sinopse', 'err-add-poster'].forEach(
    (id) => {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = '';
        el.classList.add('hidden');
      }
    }
  );

  state.addWizard = {
    step: 1,
    posterDataUrl: '',
    status: 'Publicado',
  };

  renderAddGenrePicker('');
  renderAddWizardStep();
}

function validateAddStep1() {
  let valid = true;

  const titulo = document.getElementById('add-titulo').value.trim();
  if (!titulo) {
    setFieldError('add-titulo', 'err-add-titulo', 'O título é obrigatório.');
    valid = false;
  } else {
    setFieldError('add-titulo', 'err-add-titulo', '');
  }

  const genero = document.getElementById('add-genero').value.trim();
  if (!genero) {
    setFieldError('add-genero-search', 'err-add-genero', 'Selecione um gênero da lista.');
    valid = false;
  } else {
    setFieldError('add-genero-search', 'err-add-genero', '');
  }

  const anoErr = validateYear(document.getElementById('add-ano').value.trim());
  setFieldError('add-ano', 'err-add-ano', anoErr);
  if (anoErr) valid = false;

  const durErr = validateDuration(document.getElementById('add-duracao').value);
  setFieldError('add-duracao', 'err-add-duracao', durErr);
  if (durErr) valid = false;

  return valid;
}

function bindAddModalEvents() {
  const openBtn = document.getElementById('btn-open-add');
  const prevBtn = document.getElementById('btn-add-prev');
  const nextBtn = document.getElementById('btn-add-next');
  const genreSearch = document.getElementById('add-genero-search');
  const genrePicker = document.getElementById('add-genre-picker');
  const sinopseInput = document.getElementById('add-sinopse');
  const sinopseCount = document.getElementById('add-sinopse-count');
  const triggerUploadBtn = document.getElementById('btn-trigger-upload');
  const posterFileInput = document.getElementById('add-poster-file');
  const posterDropzone = document.getElementById('add-poster-dropzone');
  const posterUrlInput = document.getElementById('add-poster-url');
  const posterPreview = document.getElementById('add-poster-preview');
  const posterPlaceholderIcon = document.getElementById('add-poster-placeholder-icon');

  openBtn.addEventListener('click', () => {
    resetAddModal();
    openModal('modal-add');
  });

  genreSearch.addEventListener('input', (e) => {
    renderAddGenrePicker(e.target.value);
  });

  genrePicker.addEventListener('click', (e) => {
    const item = e.target.closest('[data-pick-genre]');
    if (!item) return;
    const genre = item.dataset.pickGenre;
    document.getElementById('add-genero').value = genre;
    genreSearch.value = genre;
    setFieldError('add-genero-search', 'err-add-genero', '');
    renderAddGenrePicker('');
  });

  sinopseInput.addEventListener('input', () => {
    sinopseCount.textContent = `${sinopseInput.value.length}/1000`;
  });

  const applyPosterPreview = (src) => {
    state.addWizard.posterDataUrl = src;
    posterPreview.src = src;
    posterPreview.classList.remove('hidden');
    posterPlaceholderIcon.classList.add('hidden');
    setFieldError('add-poster-url', 'err-add-poster', '');
  };

  triggerUploadBtn.addEventListener('click', () => posterFileInput.click());

  posterFileInput.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    readImageFile(
      file,
      (dataUrl) => applyPosterPreview(dataUrl),
      (msg) => setFieldError('add-poster-url', 'err-add-poster', msg)
    );
  });

  ['dragenter', 'dragover'].forEach((evt) => {
    posterDropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      posterDropzone.classList.add('is-dragover');
    });
  });

  ['dragleave', 'drop'].forEach((evt) => {
    posterDropzone.addEventListener(evt, (e) => {
      e.preventDefault();
      posterDropzone.classList.remove('is-dragover');
    });
  });

  posterDropzone.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    readImageFile(
      file,
      (dataUrl) => applyPosterPreview(dataUrl),
      (msg) => setFieldError('add-poster-url', 'err-add-poster', msg)
    );
  });

  posterUrlInput.addEventListener('input', (e) => {
    const url = e.target.value.trim();
    if (url) {
      applyPosterPreview(url);
    } else {
      state.addWizard.posterDataUrl = '';
      posterPreview.classList.add('hidden');
      posterPlaceholderIcon.classList.remove('hidden');
    }
  });

  // Status cards na Etapa 3
  document.querySelectorAll('[data-add-status]').forEach((card) => {
    card.addEventListener('click', () => {
      state.addWizard.status = card.dataset.addStatus;
      renderAddReviewPreview();
    });
  });

  prevBtn.addEventListener('click', () => {
    if (state.addWizard.step > 1) {
      state.addWizard.step -= 1;
      renderAddWizardStep();
    }
  });

  nextBtn.addEventListener('click', () => {
    if (state.addWizard.step === 1) {
      if (!validateAddStep1()) return;
      state.addWizard.step = 2;
      renderAddWizardStep();
      return;
    }

    if (state.addWizard.step === 2) {
      state.addWizard.step = 3;
      renderAddWizardStep();
      return;
    }

    // Etapa 3: Salvar novo filme
    const newMovie = {
      id: generateMovieId(state.movies),
      titulo: document.getElementById('add-titulo').value.trim(),
      genero: document.getElementById('add-genero').value.trim(),
      anoLancamento: Number(document.getElementById('add-ano').value.trim()),
      duracao: normalizeDuration(document.getElementById('add-duracao').value),
      sinopse: document.getElementById('add-sinopse').value.trim(),
      status: state.addWizard.status,
      poster: state.addWizard.posterDataUrl || DEFAULT_POSTER,
      adicionadoEm: formatTodayDate(),
    };

    state.movies.unshift(newMovie);
    saveMovies(state.movies);
    closeModal('modal-add');
    renderDashboard();
    showToast(
      'Filme Adicionado',
      'O filme foi adicionado com sucesso e já está na sua tabela de dados.'
    );
  });
}

/* ==========================================================================
   Modal 2 — Editar Informações do Filme
   ========================================================================== */
function openEditModal(movieId) {
  const movie = state.movies.find((m) => m.id === movieId);
  if (!movie) return;

  populateEditGenres();

  state.editingMovieId = movie.id;
  state.editingPosterDataUrl = movie.poster || DEFAULT_POSTER;
  state.editingStatus = movie.status;

  document.getElementById('edit-id').value = movie.id;
  document.getElementById('edit-titulo').value = movie.titulo;
  document.getElementById('edit-genero').value = movie.genero;
  document.getElementById('edit-ano').value = movie.anoLancamento;
  document.getElementById('edit-duracao').value = movie.duracao;
  document.getElementById('edit-sinopse').value = movie.sinopse || '';
  document.getElementById('edit-sinopse-count').textContent = `${(movie.sinopse || '').length}/1000`;

  setFieldError('edit-titulo', 'err-edit-titulo', '');
  setFieldError('edit-ano', 'err-edit-ano', '');
  setFieldError('edit-duracao', 'err-edit-duracao', '');

  renderEditSummary();
  openModal('modal-edit');
}

function bindEditModalEvents() {
  const form = document.getElementById('form-edit-movie');
  const tituloInput = document.getElementById('edit-titulo');
  const generoSelect = document.getElementById('edit-genero');
  const anoInput = document.getElementById('edit-ano');
  const sinopseInput = document.getElementById('edit-sinopse');
  const sinopseCount = document.getElementById('edit-sinopse-count');
  const editPosterBtn = document.getElementById('btn-edit-poster');
  const editPosterFile = document.getElementById('edit-poster-file');

  [tituloInput, generoSelect, anoInput].forEach((el) => {
    el.addEventListener('input', renderEditSummary);
    el.addEventListener('change', renderEditSummary);
  });

  sinopseInput.addEventListener('input', () => {
    sinopseCount.textContent = `${sinopseInput.value.length}/1000`;
  });

  editPosterBtn.addEventListener('click', () => editPosterFile.click());

  editPosterFile.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    readImageFile(
      file,
      (dataUrl) => {
        state.editingPosterDataUrl = dataUrl;
        renderEditSummary();
      },
      (msg) => showToast('Imagem inválida', msg, 'error')
    );
    e.target.value = '';
  });

  document.querySelectorAll('[data-edit-status]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.editingStatus = btn.dataset.editStatus;
      renderEditSummary();
    });
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();

    let valid = true;
    const titulo = tituloInput.value.trim();
    if (!titulo) {
      setFieldError('edit-titulo', 'err-edit-titulo', 'O título é obrigatório.');
      valid = false;
    } else {
      setFieldError('edit-titulo', 'err-edit-titulo', '');
    }

    const anoErr = validateYear(anoInput.value.trim());
    setFieldError('edit-ano', 'err-edit-ano', anoErr);
    if (anoErr) valid = false;

    const durInput = document.getElementById('edit-duracao');
    const durErr = validateDuration(durInput.value);
    setFieldError('edit-duracao', 'err-edit-duracao', durErr);
    if (durErr) valid = false;

    if (!valid) return;

    const idx = state.movies.findIndex((m) => m.id === state.editingMovieId);
    if (idx === -1) return;

    state.movies[idx] = {
      ...state.movies[idx],
      titulo,
      genero: generoSelect.value,
      anoLancamento: Number(anoInput.value.trim()),
      duracao: normalizeDuration(durInput.value),
      sinopse: sinopseInput.value.trim(),
      status: state.editingStatus,
      poster: state.editingPosterDataUrl || state.movies[idx].poster,
    };

    saveMovies(state.movies);
    closeModal('modal-edit');
    renderDashboard();
    showToast(
      'Filme Editado',
      'O filme foi editado com sucesso e já está na sua tabela de dados.'
    );
  });
}

/* ==========================================================================
   Modal 3 — Confirmar Exclusão (com trava "EXCLUIR")
   ========================================================================== */
function openDeleteModal(movieId) {
  const movie = state.movies.find((m) => m.id === movieId);
  if (!movie) return;

  state.deletingMovieId = movie.id;
  renderDeleteModal(movie);
  openModal('modal-delete');
}

function bindDeleteModalEvents() {
  const confirmInput = document.getElementById('delete-confirm-input');
  const confirmBtn = document.getElementById('btn-confirm-delete');

  confirmInput.addEventListener('input', () => {
    const isExactMatch = confirmInput.value.trim() === 'EXCLUIR';
    confirmBtn.disabled = !isExactMatch;
  });

  confirmBtn.addEventListener('click', () => {
    if (confirmInput.value.trim() !== 'EXCLUIR') return;

    state.movies = state.movies.filter((m) => m.id !== state.deletingMovieId);
    state.selectedIds.delete(state.deletingMovieId);
    saveMovies(state.movies);
    closeModal('modal-delete');
    renderDashboard();
    showToast('Filme Excluído', 'O filme foi excluído com sucesso!');
  });
}

/* ==========================================================================
   Fechamento Global de Modais (Backdrop, Botões [data-close-modal], Esc)
   ========================================================================== */
function bindGlobalModalEvents() {
  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });

  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        closeModal(backdrop.id);
      }
    });
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllModals();
    }
  });
}

/* ==========================================================================
   Inicialização
   ========================================================================== */
function init() {
  bindAuthEvents();
  bindDashboardEvents();
  bindAddModalEvents();
  bindEditModalEvents();
  bindDeleteModalEvents();
  bindGlobalModalEvents();
  renderAuthView();
}

document.addEventListener('DOMContentLoaded', init);
