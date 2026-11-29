/* ==========================================================================
   HiMovie — Camada de Renderização (Tabela, Estados, Modais, Toasts)
   ========================================================================== */

import { GENRES, DEFAULT_POSTER } from './data.js';
import { state, getPaginatedResult, hasActiveFilters } from './state.js';

/**
 * Mapeia o nome do gênero para a classe CSS correspondente.
 */
export function getGenreClass(genre) {
  const normalized = (genre || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  if (normalized.includes('animac')) return 'genre-pill--animacao';
  if (normalized.includes('comed')) return 'genre-pill--comedia';
  if (normalized.includes('roman')) return 'genre-pill--romance';
  if (normalized.includes('terror') || normalized.includes('suspense')) return 'genre-pill--terror';
  if (normalized.includes('acao')) return 'genre-pill--acao';
  if (normalized.includes('drama')) return 'genre-pill--drama';
  if (normalized.includes('ficc')) return 'genre-pill--ficcao';
  if (normalized.includes('infantil')) return 'genre-pill--infantil';
  return '';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Alterna entre a Tela de Login e o Dashboard conforme a sessão.
 */
export function renderAuthView() {
  const loginScreen = document.getElementById('login-screen');
  const dashboardScreen = document.getElementById('dashboard-screen');
  const userNameEl = document.getElementById('user-display-name');

  if (state.user) {
    loginScreen.classList.add('hidden');
    dashboardScreen.classList.remove('hidden');
    userNameEl.textContent = state.user.name || 'Eduarda';
    renderDashboard();
  } else {
    dashboardScreen.classList.add('hidden');
    loginScreen.classList.remove('hidden');
  }
}

/**
 * Renderiza toda a tela principal: filtros, tabela/estados e paginação.
 */
export function renderDashboard() {
  renderSortHeader();
  renderActiveFilters();
  renderOfflineToggle();

  const tbody = document.getElementById('movies-tbody');
  const emptyState = document.getElementById('empty-state');
  const emptyStateDesc = document.getElementById('empty-state-desc');
  const errorState = document.getElementById('error-state');

  // Estado Crítico / Baixa Conectividade
  if (state.isOfflineSimulated) {
    tbody.innerHTML = '';
    emptyState.classList.add('hidden');
    errorState.classList.remove('hidden');
    renderPagination({ totalItems: 0, totalPages: 1, startItem: 0, endItem: 0, currentPage: 1 });
    return;
  }

  errorState.classList.add('hidden');
  const pageData = getPaginatedResult();

  // Estado Vazio (Sem Cadastros ou Sem Resultados)
  if (pageData.totalItems === 0) {
    tbody.innerHTML = '';
    emptyState.classList.remove('hidden');
    emptyStateDesc.textContent =
      state.movies.length === 0
        ? 'Cadastre o primeiro filme clicando no botão "Adicionar Filme"'
        : 'Nenhum resultado corresponde à busca ou aos filtros ativos. Tente limpar os filtros ou cadastrar um novo filme.';
    renderPagination(pageData);
    return;
  }

  emptyState.classList.add('hidden');

  tbody.innerHTML = pageData.items
    .map((movie) => {
      const checked = state.selectedIds.has(movie.id) ? 'checked' : '';
      const statusDotClass =
        movie.status === 'Publicado' ? 'status-dot--publicado' : 'status-dot--rascunho';
      const genreClass = getGenreClass(movie.genero);
      const posterSrc = escapeHtml(movie.poster || DEFAULT_POSTER);

      return `
        <tr data-movie-id="${escapeHtml(movie.id)}">
          <td>
            <div class="movie-cell">
              <input
                type="checkbox"
                class="checkbox-input"
                data-select-movie="${escapeHtml(movie.id)}"
                aria-label="Selecionar ${escapeHtml(movie.titulo)}"
                ${checked}
              />
              <img
                src="${posterSrc}"
                alt="Pôster de ${escapeHtml(movie.titulo)}"
                class="movie-poster-thumb"
                onerror="this.src='${DEFAULT_POSTER}'"
              />
              <div class="movie-meta">
                <span class="movie-meta__title">${escapeHtml(movie.titulo)}</span>
                <span class="movie-meta__sub">
                  ID: ${escapeHtml(movie.id)} - Adicionado em<br />${escapeHtml(movie.adicionadoEm)}
                </span>
              </div>
            </div>
          </td>
          <td>
            <span class="genre-pill ${genreClass}">${escapeHtml(movie.genero)}</span>
          </td>
          <td>
            <span class="cell-text-bold">${escapeHtml(movie.anoLancamento)}</span>
          </td>
          <td>
            <span class="cell-text-bold">${escapeHtml(movie.duracao)}</span>
          </td>
          <td>
            <span class="status-badge">
              <span class="status-dot ${statusDotClass}" aria-hidden="true"></span>
              ${escapeHtml(movie.status)}
            </span>
          </td>
          <td>
            <div class="actions-cell">
              <button
                type="button"
                class="btn-icon btn-icon--delete"
                data-action="delete"
                data-id="${escapeHtml(movie.id)}"
                title="Excluir ${escapeHtml(movie.titulo)}"
                aria-label="Excluir ${escapeHtml(movie.titulo)}"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M3 6h18" />
                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                  <line x1="10" y1="11" x2="10" y2="17" />
                  <line x1="14" y1="11" x2="14" y2="17" />
                </svg>
              </button>
              <button
                type="button"
                class="btn-icon btn-icon--edit"
                data-action="edit"
                data-id="${escapeHtml(movie.id)}"
                title="Editar ${escapeHtml(movie.titulo)}"
                aria-label="Editar ${escapeHtml(movie.titulo)}"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                  <path d="m15 5 4 4" />
                </svg>
              </button>
            </div>
          </td>
        </tr>
      `;
    })
    .join('');

  renderPagination(pageData);
}

function renderSortHeader() {
  const label = document.getElementById('sort-title-label');
  label.textContent = state.sortDirection === 'asc' ? 'TÍTULO (A-Z)' : 'TÍTULO (Z-A)';
}

function renderOfflineToggle() {
  const btn = document.getElementById('btn-toggle-offline');
  if (!btn) return;
  btn.classList.toggle('is-offline', state.isOfflineSimulated);
  btn.setAttribute('aria-pressed', String(state.isOfflineSimulated));
  const span = btn.querySelector('span');
  if (span) {
    span.textContent = state.isOfflineSimulated ? 'Modo Offline Ativo' : 'Simular Offline';
  }
}

/**
 * Renderiza o popover de filtros (lista de gêneros).
 */
export function renderFilterPopoverOptions() {
  const container = document.getElementById('filter-genres-list');
  container.innerHTML = GENRES.map((genre) => {
    const checked = state.selectedGenres.includes(genre) ? 'checked' : '';
    const genreClass = getGenreClass(genre);
    return `
      <label class="filter-popover__item">
        <input type="checkbox" class="checkbox-input" data-filter-genre="${escapeHtml(genre)}" ${checked} />
        <span class="genre-pill ${genreClass}">${escapeHtml(genre)}</span>
      </label>
    `;
  }).join('');

  document.querySelectorAll('[data-filter-status]').forEach((checkbox) => {
    checkbox.checked = state.selectedStatuses.includes(checkbox.dataset.filterStatus);
  });
}

/**
 * Renderiza a barra de filtros ativos com tags removíveis.
 */
export function renderActiveFilters() {
  const bar = document.getElementById('active-filters-bar');
  if (!hasActiveFilters()) {
    bar.innerHTML = `<span class="active-filters-bar__label">Filtros ativos:</span> <span>Nenhum</span>`;
    return;
  }

  const chips = [];
  if (state.searchQuery.trim()) {
    chips.push(`
      <span class="filter-chip">
        Busca: "${escapeHtml(state.searchQuery.trim())}"
        <button type="button" class="filter-chip__remove" data-remove-filter="search" aria-label="Remover busca">&times;</button>
      </span>
    `);
  }
  state.selectedGenres.forEach((g) => {
    chips.push(`
      <span class="filter-chip">
        ${escapeHtml(g)}
        <button type="button" class="filter-chip__remove" data-remove-filter="genre" data-value="${escapeHtml(g)}" aria-label="Remover filtro ${escapeHtml(g)}">&times;</button>
      </span>
    `);
  });
  state.selectedStatuses.forEach((s) => {
    chips.push(`
      <span class="filter-chip">
        Status: ${escapeHtml(s)}
        <button type="button" class="filter-chip__remove" data-remove-filter="status" data-value="${escapeHtml(s)}" aria-label="Remover filtro ${escapeHtml(s)}">&times;</button>
      </span>
    `);
  });

  bar.innerHTML = `
    <span class="active-filters-bar__label">Filtros ativos:</span>
    ${chips.join('')}
    <button type="button" class="btn-clear-filters" id="btn-clear-all-filters">Limpar filtros</button>
  `;
}

/**
 * Renderiza a barra de paginação dinâmica.
 */
function renderPagination({ totalItems, totalPages, startItem, endItem, currentPage }) {
  const summary = document.getElementById('pagination-summary');
  const pagesNav = document.getElementById('pagination-pages');
  const jumpInput = document.getElementById('page-jump-input');

  summary.textContent =
    totalItems === 0
      ? '0 de 0 filmes'
      : `${startItem}-${endItem} de ${totalItems} ${totalItems === 1 ? 'filme' : 'filmes'}`;

  jumpInput.max = String(totalPages);
  jumpInput.value = '';
  jumpInput.placeholder = String(currentPage);

  const buttons = [];

  // Botão anterior
  buttons.push(`
    <button type="button" class="page-btn" data-page="${currentPage - 1}" ${currentPage <= 1 ? 'disabled' : ''} aria-label="Página anterior">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
    </button>
  `);

  // Páginas numeradas com reticências quando necessário
  const pagesToShow = buildPageNumbers(currentPage, totalPages);
  pagesToShow.forEach((p) => {
    if (p === '...') {
      buttons.push(`<span class="page-btn" aria-hidden="true">···</span>`);
    } else {
      const activeClass = p === currentPage ? 'is-active' : '';
      buttons.push(`
        <button type="button" class="page-btn ${activeClass}" data-page="${p}" ${p === currentPage ? 'aria-current="page"' : ''}>
          ${p}
        </button>
      `);
    }
  });

  // Botão próximo
  buttons.push(`
    <button type="button" class="page-btn" data-page="${currentPage + 1}" ${currentPage >= totalPages ? 'disabled' : ''} aria-label="Próxima página">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
    </button>
  `);

  pagesNav.innerHTML = buttons.join('');
}

function buildPageNumbers(current, total) {
  if (total <= 6) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages = [1];
  if (current > 3) pages.push('...');
  for (let p = Math.max(2, current - 1); p <= Math.min(total - 1, current + 1); p++) {
    pages.push(p);
  }
  if (current < total - 2) pages.push('...');
  pages.push(total);
  return pages;
}

/**
 * Renderiza a lista pesquisável de gêneros no Modal Adicionar.
 */
export function renderAddGenrePicker(filterText = '') {
  const list = document.getElementById('add-genre-picker');
  const selectedGenre = document.getElementById('add-genero').value;
  const query = filterText.trim().toLowerCase();

  const matches = GENRES.filter((g) => g.toLowerCase().includes(query));
  if (matches.length === 0) {
    list.innerHTML = `<div style="padding: 10px 14px; font-size: 13px; color: var(--color-text-subtle);">Nenhum gênero encontrado</div>`;
    return;
  }

  list.innerHTML = matches
    .map((genre) => {
      const isSelected = genre === selectedGenre;
      return `
        <button
          type="button"
          class="genre-picker-item ${isSelected ? 'is-selected' : ''}"
          role="option"
          aria-selected="${isSelected}"
          data-pick-genre="${escapeHtml(genre)}"
        >
          ${
            isSelected
              ? `<span class="genre-picker-item__check" aria-hidden="true">
                   <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                 </span>`
              : ''
          }
          <span>${escapeHtml(genre)}</span>
        </button>
      `;
    })
    .join('');
}

/**
 * Atualiza a visualização do Wizard de 3 etapas no Modal Adicionar.
 */
export function renderAddWizardStep() {
  const step = state.addWizard.step;

  [1, 2, 3].forEach((n) => {
    const panel = document.getElementById(`add-step-${n}`);
    panel.classList.toggle('hidden', n !== step);

    const indicator = document.querySelector(`[data-step-indicator="${n}"]`);
    const circle = indicator.querySelector('.stepper-item__circle');
    indicator.classList.remove('is-active', 'is-done');

    if (n < step) {
      indicator.classList.add('is-done');
      circle.innerHTML = `
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M18 6 7 17l-5-5" />
          <path d="m22 10-7.5 7.5L13 16" />
        </svg>
      `;
    } else if (n === step) {
      indicator.classList.add('is-active');
      circle.textContent = String(n);
    } else {
      circle.textContent = String(n);
    }
  });

  const prevBtn = document.getElementById('btn-add-prev');
  const nextLabel = document.getElementById('btn-add-next-label');
  prevBtn.classList.toggle('hidden', step === 1);
  nextLabel.textContent = step === 3 ? 'Finalizar e Adicionar' : 'Próximo';

  if (step === 3) {
    renderAddReviewPreview();
  }
}

/**
 * Popula a prévia "Visão do Assinante" na Etapa 3 do Modal Adicionar.
 */
export function renderAddReviewPreview() {
  const titulo = document.getElementById('add-titulo').value.trim() || 'Sem título';
  const genero = document.getElementById('add-genero').value || 'Animação';
  const ano = document.getElementById('add-ano').value.trim() || '2026';
  const duracao = document.getElementById('add-duracao').value.trim() || '1h 45min';
  const poster =
    state.addWizard.posterDataUrl ||
    document.getElementById('add-poster-url').value.trim() ||
    DEFAULT_POSTER;

  const posterEl = document.getElementById('review-poster');
  posterEl.src = poster;
  posterEl.onerror = () => {
    posterEl.src = DEFAULT_POSTER;
  };

  document.getElementById('review-title').textContent = titulo;
  const genreEl = document.getElementById('review-genre');
  genreEl.textContent = genero;
  genreEl.className = `genre-pill genre-pill--sm ${getGenreClass(genero)}`;
  document.getElementById('review-year').textContent = ano;
  document.getElementById('review-duration').textContent = duracao;

  document.querySelectorAll('[data-add-status]').forEach((card) => {
    const selected = card.dataset.addStatus === state.addWizard.status;
    card.classList.toggle('is-selected', selected);
    card.setAttribute('aria-pressed', String(selected));
  });
}

/**
 * Atualiza o Card de Resumo do Modal Editar em tempo real.
 */
export function renderEditSummary() {
  const titulo = document.getElementById('edit-titulo').value.trim() || 'Sem título';
  const genero = document.getElementById('edit-genero').value || 'Animação';
  const ano = document.getElementById('edit-ano').value.trim() || '—';
  const status = state.editingStatus;
  const poster = state.editingPosterDataUrl || DEFAULT_POSTER;

  const posterEl = document.getElementById('edit-summary-poster');
  posterEl.src = poster;
  posterEl.onerror = () => {
    posterEl.src = DEFAULT_POSTER;
  };

  document.getElementById('edit-summary-title').textContent = titulo;
  document.getElementById('edit-summary-status-text').textContent = `Status: ${status}`;
  document.getElementById('edit-summary-genre').textContent = `Gênero: ${genero}`;
  document.getElementById('edit-summary-year').textContent = `Ano de Lançamento: ${ano}`;

  const dotClass = status === 'Publicado' ? 'status-dot--publicado' : 'status-dot--rascunho';
  document.getElementById('edit-summary-badge').innerHTML = `
    <span class="status-dot ${dotClass}" aria-hidden="true"></span>
    ${escapeHtml(status)}
  `;

  document.querySelectorAll('[data-edit-status]').forEach((btn) => {
    const active = btn.dataset.editStatus === status;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

/**
 * Popula o select de gêneros no Modal Editar.
 */
export function populateEditGenres() {
  const select = document.getElementById('edit-genero');
  select.innerHTML = GENRES.map(
    (g) => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`
  ).join('');
}

/**
 * Popula os dados do Modal Confirmar Exclusão.
 */
export function renderDeleteModal(movie) {
  const posterEl = document.getElementById('delete-summary-poster');
  posterEl.src = movie.poster || DEFAULT_POSTER;
  posterEl.onerror = () => {
    posterEl.src = DEFAULT_POSTER;
  };

  document.getElementById('delete-summary-title').textContent = movie.titulo;
  document.getElementById('delete-summary-status-text').textContent = `Status: ${movie.status}`;
  document.getElementById('delete-summary-genre').textContent = `Gênero: ${movie.genero}`;
  document.getElementById('delete-summary-year').textContent = `Ano de Lançamento: ${movie.anoLancamento}`;

  const dotClass = movie.status === 'Publicado' ? 'status-dot--publicado' : 'status-dot--rascunho';
  document.getElementById('delete-summary-badge').innerHTML = `
    <span class="status-dot ${dotClass}" aria-hidden="true"></span>
    ${escapeHtml(movie.status)}
  `;

  const confirmInput = document.getElementById('delete-confirm-input');
  const deleteBtn = document.getElementById('btn-confirm-delete');
  confirmInput.value = '';
  deleteBtn.disabled = true;
}

/**
 * Exibe um toast empilhável no canto superior direito (auto-fecha em 4.5s).
 */
export function showToast(title, message, variant = 'success') {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${variant !== 'success' ? `toast--${variant}` : ''}`;
  toast.setAttribute('role', 'status');

  toast.innerHTML = `
    <div class="toast__head">
      <strong class="toast__title">${escapeHtml(title)}</strong>
      <button type="button" class="toast__close" aria-label="Fechar notificação">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
    </div>
    <p class="toast__message">${escapeHtml(message)}</p>
  `;

  const dismiss = () => {
    if (toast.classList.contains('is-leaving')) return;
    toast.classList.add('is-leaving');
    setTimeout(() => toast.remove(), 200);
  };

  toast.querySelector('.toast__close').addEventListener('click', dismiss);
  container.appendChild(toast);

  setTimeout(dismiss, 4500);
}
