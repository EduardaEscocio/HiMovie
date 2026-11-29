/* ==========================================================================
   HiMovie — Gerenciamento de Estado da Aplicação
   ========================================================================== */

import { loadMovies, loadSession } from './data.js';

export const state = {
  user: loadSession(),
  movies: loadMovies(),
  searchQuery: '',
  selectedGenres: [],
  selectedStatuses: [],
  sortDirection: 'asc', // 'asc' (A-Z) | 'desc' (Z-A)
  currentPage: 1,
  pageSize: 10,
  selectedIds: new Set(),
  isOfflineSimulated: !navigator.onLine,

  // Estado do Modal Adicionar (Wizard 3 etapas)
  addWizard: {
    step: 1,
    posterDataUrl: '',
    status: 'Publicado',
  },

  // Estado do Modal Editar
  editingMovieId: null,
  editingPosterDataUrl: '',
  editingStatus: 'Publicado',

  // Estado do Modal Excluir
  deletingMovieId: null,
};

/**
 * Retorna os filmes filtrados e ordenados conforme o estado atual.
 */
export function getFilteredMovies() {
  const query = state.searchQuery.trim().toLowerCase();

  const filtered = state.movies.filter((movie) => {
    const matchesSearch =
      !query ||
      movie.titulo.toLowerCase().includes(query) ||
      movie.id.toLowerCase().includes(query);

    const matchesGenre =
      state.selectedGenres.length === 0 ||
      state.selectedGenres.includes(movie.genero);

    const matchesStatus =
      state.selectedStatuses.length === 0 ||
      state.selectedStatuses.includes(movie.status);

    return matchesSearch && matchesGenre && matchesStatus;
  });

  return filtered.sort((a, b) => {
    const cmp = a.titulo.localeCompare(b.titulo, 'pt-BR', { sensitivity: 'base' });
    return state.sortDirection === 'asc' ? cmp : -cmp;
  });
}

/**
 * Retorna a fatia paginada e metadados de paginação.
 */
export function getPaginatedResult() {
  const filtered = getFilteredMovies();
  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / state.pageSize));

  if (state.currentPage > totalPages) {
    state.currentPage = totalPages;
  }
  if (state.currentPage < 1) {
    state.currentPage = 1;
  }

  const startIndex = (state.currentPage - 1) * state.pageSize;
  const endIndex = Math.min(startIndex + state.pageSize, totalItems);
  const items = filtered.slice(startIndex, endIndex);

  return {
    items,
    totalItems,
    totalPages,
    startItem: totalItems === 0 ? 0 : startIndex + 1,
    endItem: endIndex,
    currentPage: state.currentPage,
  };
}

export function hasActiveFilters() {
  return (
    state.selectedGenres.length > 0 ||
    state.selectedStatuses.length > 0 ||
    state.searchQuery.trim().length > 0
  );
}
