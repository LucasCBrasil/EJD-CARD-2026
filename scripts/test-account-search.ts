/**
 * Testes da busca de contas por nome ou e-mail (Edge Function list-accounts).
 *
 * Execução: npx tsx scripts/test-account-search.ts
 */

import assert from 'node:assert/strict'
import { buildAccountSearchFilter } from '../supabase/functions/_shared/account-search'

const nameRegex = (search: string) => {
  const match = buildAccountSearchFilter(search)?.match(/^name\.imatch\."([^"]*)",/)
  assert.ok(match, `filtro de nome ausente para ${JSON.stringify(search)}`)
  return new RegExp(match[1], 'i')
}

for (const search of ['joao', 'João', 'JOÃO', 'joâo', 'joa\u0303o']) {
  for (const name of ['João Silva', 'Joao Silva', 'JOÃO SILVA']) {
    assert.match(name, nameRegex(search), `"${search}" deveria encontrar "${name}"`)
  }
}
assert.match('Conceição Nuñez', nameRegex('conceicao nunez'))
assert.doesNotMatch('Maria Souza', nameRegex('joao'))

// E-mail segue por ILIKE, com o termo já sem acento
assert.match(buildAccountSearchFilter('João') ?? '', /,email\.ilike\."%joao%"$/)

// Metacaracteres são buscados como texto
assert.match('a.b+c@x', nameRegex('a.b+c@x'))
assert.doesNotMatch('aXbbc@x', nameRegex('a.b+c@x'))
for (const search of ['*', '+a', 'a{2', 'a|b', 'a?$']) assert.match(search, nameRegex(search))

// Caracteres que quebrariam o filtro são descartados
assert.equal(buildAccountSearchFilter('jo"a,o(\\)[^]%'), buildAccountSearchFilter('joao'))
for (const search of ['', '   ', '()', '[', '\\']) assert.equal(buildAccountSearchFilter(search), null)

console.log('✅ Busca de contas sem acento')
