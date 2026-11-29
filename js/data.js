/* ==========================================================================
   HiMovie — Seed Inicial e Camada de Persistência (localStorage)
   ========================================================================== */

export const STORAGE_KEYS = {
  MOVIES: 'himovie_catalog_v1',
  SESSION: 'himovie_session_v1',
};

export const GENRES = [
  'Animação',
  'Comédia',
  'Terror/Suspense',
  'Romance',
  'Infantil',
  'Ação',
  'Drama',
  'Ficção Científica',
];

export const INITIAL_MOVIES = [
  {
    id: 'MOV1245',
    titulo: 'A Princesa e o Sapo',
    genero: 'Animação',
    anoLancamento: 2009,
    duracao: '1h 59min',
    sinopse:
      'Em Nova Orleans, a jovem sonhadora Tiana trabalha duro para abrir seu próprio restaurante. Sua vida muda completamente ao encontrar o príncipe Naveen, transformado em sapo por um feiticeiro vodu.',
    status: 'Publicado',
    poster: 'assets/poster-princesa.png',
    adicionadoEm: '12/02/2026',
  },
  {
    id: 'MOV1246',
    titulo: 'O Diabo Veste Prada 2',
    genero: 'Comédia',
    anoLancamento: 2025,
    duracao: '1h 59min',
    sinopse:
      'Miranda Priestly enfrenta o declínio das revistas impressas tradicionais e precisa lidar com sua antiga assistente Emily, agora uma poderosa executiva de um grupo de luxo.',
    status: 'Publicado',
    poster: 'assets/poster-diabo-prada.png',
    adicionadoEm: '12/02/2026',
  },
  {
    id: 'MOV1241',
    titulo: 'Ratatouille',
    genero: 'Animação',
    anoLancamento: 2007,
    duracao: '1h 51min',
    sinopse:
      'Remy é um rato com um olfato e paladar extraordinários que sonha em se tornar um grande chef em Paris, formando uma improvável parceria com o jovem ajudante de cozinha Linguini.',
    status: 'Publicado',
    poster: 'assets/poster-ratatouille.png',
    adicionadoEm: '13/02/2026',
  },
  {
    id: 'MOV1247',
    titulo: 'Simplesmente Acontece',
    genero: 'Romance',
    anoLancamento: 2014,
    duracao: '3h 30min',
    sinopse:
      'Rosie e Alex são melhores amigos desde a infância em Dublin. Apesar de serem feitos um para o outro, escolhas, desencontros e a distância colocam seus sentimentos à prova ao longo dos anos.',
    status: 'Publicado',
    poster: 'assets/poster-simplesmente.png',
    adicionadoEm: '12/02/2026',
  },
  {
    id: 'MOV1233',
    titulo: 'Verity',
    genero: 'Terror/Suspense',
    anoLancamento: 2026,
    duracao: '3h 30min',
    sinopse:
      'Lowen Ashleigh é contratada para concluir a série de sucesso da autora best-seller Verity Crawford, mas descobre um manuscrito autobiográfico perturbador escondido na mansão da família.',
    status: 'Rascunho',
    poster: 'assets/poster-verity.png',
    adicionadoEm: '22/09/2026',
  },
  {
    id: 'MOV1248',
    titulo: 'Cinderela',
    genero: 'Animação',
    anoLancamento: 2007,
    duracao: '1h 59min',
    sinopse:
      'Cinderela, também conhecida como Gata Borralheira, é uma jovem que vive com sua madrasta cruel e suas duas irmãs invejosas. Após a morte de seu pai, ela é forçada a trabalhar como empregada em sua própria casa, realizando todas as tarefas domésticas enquanto suas irmãs se divertem. Apesar de sua situação, Cinderela mantém sua bondade e esperança de um futuro melhor.',
    status: 'Publicado',
    poster: 'assets/poster-cinderela.png',
    adicionadoEm: '14/02/2026',
  },
];

export const DEFAULT_POSTER = 'assets/poster-cinderela.png';

/**
 * Carrega os filmes salvos no localStorage ou inicializa com o seed padrão.
 */
export function loadMovies() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.MOVIES);
    if (!raw) {
      saveMovies(INITIAL_MOVIES);
      return structuredClone(INITIAL_MOVIES);
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      saveMovies(INITIAL_MOVIES);
      return structuredClone(INITIAL_MOVIES);
    }
    return parsed;
  } catch {
    return structuredClone(INITIAL_MOVIES);
  }
}

/**
 * Persiste o catálogo de filmes no localStorage.
 */
export function saveMovies(movies) {
  try {
    localStorage.setItem(STORAGE_KEYS.MOVIES, JSON.stringify(movies));
    return true;
  } catch (err) {
    console.warn('Não foi possível salvar no localStorage:', err);
    return false;
  }
}

/**
 * Sessão local do usuário (simulação de autenticação).
 */
export function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveSession(user) {
  try {
    localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(user));
  } catch {
    // Ignora falha silenciosa
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  } catch {
    // Ignora falha silenciosa
  }
}

/**
 * Gera um ID único no padrão MOVXXXX.
 */
export function generateMovieId(existingMovies) {
  const used = new Set(existingMovies.map((m) => m.id));
  let candidate;
  do {
    const num = Math.floor(1000 + Math.random() * 9000);
    candidate = `MOV${num}`;
  } while (used.has(candidate));
  return candidate;
}

/**
 * Retorna a data atual no formato DD/MM/AAAA.
 */
export function formatTodayDate() {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}
