export const GENRE_MAP_PT = {
  Action: 'Ação',
  Adventure: 'Aventura',
  'Avant Garde': 'Vanguarda',
  'Award Winning': 'Premiado',
  'Boys Love': 'Boys Love',
  Childcare: 'Cuidado Infantil',
  Comedy: 'Comédia',
  'Combat Sports': 'Esportes de Combate',
  CombatSports: 'Esportes de Combate',
  Delinquents: 'Delinquentes',
  Detective: 'Detetive',
  Drama: 'Drama',
  Ecchi: 'Ecchi',
  Educational: 'Educativo',
  Fantasy: 'Fantasia',
  'Gag Humor': 'Comédia Pastelão',
  GagHumor: 'Comédia Pastelão',
  'Girls Love': 'Girls Love',
  Gore: 'Gore',
  Gourmet: 'Culinária',
  Hentai: 'Hentai',
  'High Stakes Game': 'Jogos de Alto Risco',
  Historical: 'Histórico',
  Horror: 'Terror',
  'Idols (Female)': 'Ídolos (Feminino)',
  'Idols (Male)': 'Ídolos (Masculino)',
  Isekai: 'Isekai',
  Josei: 'Josei',
  'Love Polygon': 'Polígono Amoroso',
  'Mahou Shoujo': 'Garotas Mágicas',
  MahouShoujo: 'Garotas Mágicas',
  'Martial Arts': 'Artes Marciais',
  MartialArts: 'Artes Marciais',
  Mecha: 'Mecha',
  Medical: 'Médico',
  Military: 'Militar',
  Music: 'Música',
  Mystery: 'Mistério',
  Mythology: 'Mitologia',
  'Organized Crime': 'Crime Organizado',
  'Otaku Culture': 'Cultura Otaku',
  Parody: 'Paródia',
  Police: 'Policial',
  Psychological: 'Psicológico',
  Racing: 'Corrida',
  Reincarnation: 'Reencarnação',
  Romance: 'Romance',
  'Romantic Subtext': 'Subtexto Romântico',
  Samurai: 'Samurai',
  School: 'Escolar',
  'Sci-Fi': 'Sci-Fi',
  SciFi: 'Sci-Fi',
  Seinen: 'Seinen',
  'Showbiz': 'Showbusiness',
  Shoujo: 'Shoujo',
  Shounen: 'Shounen',
  'Slice of Life': 'Slice of Life',
  SliceOfLife: 'Slice of Life',
  Space: 'Espacial',
  Sports: 'Esportes',
  'Strategy Game': 'Jogos de Estratégia',
  'Super Power': 'Superpoderes',
  SuperPower: 'Superpoderes',
  Supernatural: 'Sobrenatural',
  Survival: 'Sobrevivência',
  Suspense: 'Suspense',
  Thriller: 'Suspense',
  'Time Travel': 'Viagem no Tempo',
  'Urban Fantasy': 'Fantasia Urbana',
  Vampire: 'Vampiro',
  'Video Game': 'Videogame',
  'Visual Arts': 'Artes Visuais',
  Workplace: 'Ambiente de Trabalho',
}

/**
 * Tabela global e determinística de especificidade/raridade dos gêneros.
 * Menor valor = gênero mais específico/raro na indústria (tem precedência visual).
 * Maior valor = gênero generalista (ex: Comedy, Action, Fantasy, Drama).
 */
export const GENRE_SPECIFICITY_WEIGHTS = {
  // Ultra-específicos e subgêneros de nicho (raridade máxima)
  'Combat Sports': 2,
  CombatSports: 2,
  'Martial Arts': 3,
  MartialArts: 3,
  Racing: 3,
  Gourmet: 4,
  'Visual Arts': 4,
  Vampire: 4,
  Samurai: 4,
  'Mahou Shoujo': 5,
  MahouShoujo: 5,
  'High Stakes Game': 5,
  Sports: 6,
  Mecha: 6,
  Horror: 7,
  Psychological: 7,
  Music: 8,
  Thriller: 8,
  Suspense: 8,
  Mystery: 9,
  Ecchi: 10,
  Supernatural: 12,
  'Sci-Fi': 13,
  SciFi: 13,
  Romance: 14,
  'Slice of Life': 15,
  SliceOfLife: 15,
  Adventure: 16,
  Drama: 18,
  Fantasy: 20,
  Action: 22,
  Comedy: 25,
}

/**
 * Ordena gêneros do mais específico (raro no catálogo) para o mais genérico de forma determinística e estável.
 * @param {string[]} genres
 * @returns {string[]}
 */
export function sortGenresBySpecificity(genres) {
  if (!Array.isArray(genres) || genres.length <= 1) return Array.isArray(genres) ? [...genres] : []
  return [...genres].sort((a, b) => {
    const weightA = GENRE_SPECIFICITY_WEIGHTS[a] ?? 50
    const weightB = GENRE_SPECIFICITY_WEIGHTS[b] ?? 50
    if (weightA !== weightB) {
      return weightA - weightB
    }
    return String(a).localeCompare(String(b))
  })
}

/**
 * Traduz nome de gênero para o idioma ativo (com fallback seguro).
 * @param {string} genre
 * @param {Function} [t]
 * @returns {string}
 */
export function translateGenre(genre, t) {
  if (!genre || typeof genre !== 'string') return ''
  if (t) {
    const fromI18n = t(`genres.${genre}`, { defaultValue: '' })
    if (fromI18n && fromI18n !== `genres.${genre}`) return fromI18n
  }
  return GENRE_MAP_PT[genre] || genre
}
