// O corpo de erro do Mercado Pago pode repetir dados do pagador, e o log não pode guardar CPF, CNPJ nem e-mail.
// Os códigos de causa têm poucos dígitos e continuam legíveis.
const mask = (text: string) => text
  .replace(/[^\s"'<>]+@[^\s"'<>]+/g, '[email]')
  .replace(/\d(?:[ .\-/]?\d){10,}/g, '[numero]')

// Só strings e números entram. Converter um objeto vindo de fora pode lançar erro e esconder a falha original.
const text = (value: unknown) => typeof value === 'string' || typeof value === 'number' ? String(value) : ''

const record = (value: unknown) => (value && typeof value === 'object' ? value : {}) as Record<string, unknown>

export function describeMercadoPagoError(body: unknown): string {
  const data = record(body)
  const causes = (Array.isArray(data.cause) ? data.cause : []).map((item) => {
    const cause = record(item)
    return `${text(cause.code)} ${text(cause.description)}`.trim()
  })
  const summary = `error=${text(data.error)} message=${text(data.message)} causes=${causes.filter(Boolean).join('; ')}`
  // Mascara antes de cortar, para o corte não deixar parte de um documento visível.
  return mask(summary).slice(0, 500)
}
