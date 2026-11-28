import { describeMercadoPagoError } from './mercadopago-error.ts'

const equal = (actual: string, expected: string) => {
  if (actual !== expected) throw new Error(`esperado "${expected}", recebido "${actual}"`)
}

Deno.test('mostra erro, mensagem e causas', () => {
  equal(
    describeMercadoPagoError({ error: 'bad_request', message: 'Invalid user identification number', cause: [{ code: 2067, description: 'Invalid user identification number', data: 'x' }] }),
    'error=bad_request message=Invalid user identification number causes=2067 Invalid user identification number',
  )
})

Deno.test('mascara CPF, CNPJ e e-mail repetidos pelo Mercado Pago', () => {
  const result = describeMercadoPagoError({
    message: 'payer pessoa.teste+1@exemplo.com.br with 12345678909 or 123.456.789-09',
    cause: [{ code: 13253, description: 'CNPJ 12.345.678/0001-95 / 12345678000195' }],
  })
  equal(result, 'error= message=payer [email] with [numero] or [numero] causes=13253 CNPJ [numero] / [numero]')
})

for (const [name, body] of Object.entries({
  'corpo nulo': null,
  'corpo em texto': 'falhou',
  'causa que não é lista': { cause: 'x' },
  'campos que não são texto': { error: { toString: 'x' }, message: ['a'], cause: [null, 3, { code: {}, description: { toString: 'x' } }] },
})) {
  Deno.test(`não lança erro com ${name}`, () => equal(describeMercadoPagoError(body), 'error= message= causes='))
}

Deno.test('limita o tamanho e não deixa parte de um documento no corte', () => {
  const result = describeMercadoPagoError({ message: `${'a'.repeat(480)} 12345678909` })
  if (result.length > 500 || /\d/.test(result)) throw new Error('Resumo longo ou com documento')
})
