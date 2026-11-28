const ACCENT_CLASSES: Record<string, string> = {
  a: '[aáàâãä]',
  c: '[cç]',
  e: '[eéèêë]',
  i: '[iíìîï]',
  n: '[nñ]',
  o: '[oóòôõö]',
  u: '[uúùûü]',
}

/**
 * Monta o filtro `or` do PostgREST para a busca de contas por nome ou e-mail.
 * O nome é comparado por regex para "joao" encontrar "João" sem extensão no banco.
 * Retorna null quando não sobra nada para buscar.
 */
export const buildAccountSearchFilter = (search: string): string | null => {
  const term = search
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    // Estes caracteres quebram o valor entre aspas do PostgREST ou a classe da regex.
    .replace(/[,%()"\\[\]^]/g, '')
    .trim()
  if (!term) return null

  // Sem a classe em volta, um "+" ou "*" digitado vira operador e o Postgres rejeita a regex.
  const namePattern = Array.from(term, (char) =>
    ACCENT_CLASSES[char] ?? (/[.+*?$|{}]/.test(char) ? `[${char}]` : char)
  ).join('')

  return `name.imatch."${namePattern}",email.ilike."%${term}%"`
}
