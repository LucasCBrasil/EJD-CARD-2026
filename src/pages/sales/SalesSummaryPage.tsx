import React, { useEffect, useState } from 'react'
import { useLocation } from '@tanstack/react-router'
import { api } from '../../lib/api-client'
import type { ProductCategory } from '../../types'

type SalesSummary = {
  totalAmount: number
  salesCount: number
  itemsCount: number
  consignmentTotals: {
    exclusive: { totalAmount: number; salesCount: number; itemsCount: number }
    consigned: { totalAmount: number; salesCount: number; itemsCount: number }
  }
  products: Array<{
    key: string
    name: string
    isConsigned: boolean
    totalAmount: number
    salesCount: number
    itemsCount: number
  }>
}

const EMPTY_SUMMARY: SalesSummary = {
  totalAmount: 0,
  salesCount: 0,
  itemsCount: 0,
  consignmentTotals: {
    exclusive: { totalAmount: 0, salesCount: 0, itemsCount: 0 },
    consigned: { totalAmount: 0, salesCount: 0, itemsCount: 0 },
  },
  products: [],
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value)

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[character] || character)

const SalesSummaryPage: React.FC = () => {
  const location = useLocation()
  const category: ProductCategory = location.pathname.endsWith('/lojinha') ? 'lojinha' : 'lanchonete'
  const title = category === 'lojinha' ? 'Lojinha' : 'Lanchonete'
  const [selectedProduct, setSelectedProduct] = useState('')
  const [summary, setSummary] = useState<SalesSummary>(EMPTY_SUMMARY)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [pdfError, setPdfError] = useState('')
  const [requestVersion, setRequestVersion] = useState(0)

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setError('')

    api.getSalesSummary(category)
      .then((response) => {
        if (!active) return
        if (!response.success || !response.data) {
          throw new Error(response.error || 'Não foi possível carregar o resumo de vendas.')
        }
        setSummary(response.data)
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setError(requestError instanceof Error ? requestError.message : 'Erro ao carregar resumo de vendas.')
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })

    return () => { active = false }
  }, [category, requestVersion])

  const displayedSummary = selectedProduct
    ? summary.products.find((product) => product.key === selectedProduct) || {
      totalAmount: 0,
      salesCount: 0,
      itemsCount: 0,
    }
    : summary

  const metrics = [
    { label: 'Valor total de vendas', value: formatCurrency(displayedSummary.totalAmount), icon: '💰' },
    { label: 'Número total de vendas', value: displayedSummary.salesCount.toLocaleString('pt-BR'), icon: '🧾' },
    { label: 'Número de itens vendidos', value: displayedSummary.itemsCount.toLocaleString('pt-BR'), icon: '📦' },
  ]

  const downloadPdf = () => {
    setPdfError('')
    const printWindow = window.open('', '_blank')
    if (!printWindow) {
      setPdfError('O navegador bloqueou a janela do PDF. Permita pop-ups para baixar o resumo.')
      return
    }

    const renderTable = (
      heading: string,
      products: SalesSummary['products'],
      totals: { totalAmount: number; salesCount: number; itemsCount: number },
      includeTotal: boolean,
    ) => `
      <section>
        <h2>${heading}</h2>
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Valor total</th>
              <th>Número de vendas</th>
              <th>Itens vendidos</th>
            </tr>
          </thead>
          <tbody>
            ${products.map((product) => `
              <tr>
                <td>${escapeHtml(product.name)}</td>
                <td>${formatCurrency(product.totalAmount)}</td>
                <td>${product.salesCount.toLocaleString('pt-BR')}</td>
                <td>${product.itemsCount.toLocaleString('pt-BR')}</td>
              </tr>
            `).join('')}
            <tr class="total">
              <th>${includeTotal ? 'Total geral' : `Subtotal ${heading.toLocaleLowerCase('pt-BR')}`}</th>
              <th>${formatCurrency(totals.totalAmount)}</th>
              <th>${totals.salesCount.toLocaleString('pt-BR')}</th>
              <th>${totals.itemsCount.toLocaleString('pt-BR')}</th>
            </tr>
          </tbody>
        </table>
      </section>
    `
    const tables = category === 'lojinha'
      ? [
        renderTable(
          'Itens exclusivos da lojinha',
          summary.products.filter((product) => !product.isConsigned),
          summary.consignmentTotals.exclusive,
          false,
        ),
        renderTable(
          'Itens consignados',
          summary.products.filter((product) => product.isConsigned),
          summary.consignmentTotals.consigned,
          false,
        ),
        renderTable('Total combinado', [], summary, true),
      ].join('')
      : renderTable('Resumo de vendas', summary.products, summary, true)

    printWindow.document.open()
    printWindow.document.write(`<!doctype html>
      <html lang="pt-BR">
        <head>
          <meta charset="utf-8">
          <title>Resumo de vendas - ${escapeHtml(title)}</title>
          <style>
            @page { size: landscape; margin: 12mm; }
            * { box-sizing: border-box; }
            body { color: #111; font: 10pt Arial, sans-serif; }
            h1 { margin: 0 0 4px; font-size: 18pt; }
            p { margin: 0 0 16px; color: #444; }
            h2 { margin: 18px 0 8px; font-size: 13pt; break-after: avoid-page; }
            table { width: 100%; border-collapse: collapse; table-layout: fixed; }
            thead { display: table-header-group; }
            tfoot { display: table-footer-group; }
            th, td {
              border: 1px solid #999;
              padding: 7px 9px;
              text-align: left;
              overflow-wrap: anywhere;
            }
            th:first-child, td:first-child { width: 46%; }
            thead { background: #eee; }
            tr { break-inside: avoid; page-break-inside: avoid; }
            .total { border-top: 2px solid #222; font-weight: 700; }
            section { break-inside: auto; }
          </style>
        </head>
        <body>
          <h1>Resumo de vendas - ${escapeHtml(title)}</h1>
          <p>Gerado em ${new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' }).format(new Date())}</p>
          ${tables}
        </body>
      </html>`)
    printWindow.document.close()
    printWindow.focus()
    printWindow.addEventListener('afterprint', () => printWindow.close(), { once: true })
    printWindow.setTimeout(() => printWindow.print(), 250)
  }

  return (
    <div className="space-y-6">
      <header className="text-center flex flex-col items-center">
        <span className="carimbo text-anil-600 text-xs">📊 Resumo de vendas</span>
        <h1 className="mt-3 text-3xl md:text-4xl font-display font-semibold uppercase tracking-wide text-ferro-900">
          {title}
        </h1>
        <p className="mt-1 text-ferro-700">Acompanhe os resultados das vendas</p>
        <div className="trilho w-full max-w-xs mt-4" />
      </header>

      <div className="flex justify-end print:hidden">
        <button
          type="button"
          onClick={downloadPdf}
          disabled={isLoading || Boolean(error)}
          className="rounded-xl bg-ferro-800 px-5 py-3 font-display font-semibold uppercase tracking-wide text-creme-50 shadow-sm transition hover:bg-ferro-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Baixar resumo em PDF
        </button>
      </div>
      {pdfError && <p role="alert" className="text-right text-sm text-red-700">{pdfError}</p>}

      <section className="painel p-4 md:p-6">
        <label htmlFor="sales-summary-product" className="block text-sm font-semibold text-ferro-800 mb-2">
          Filtrar por item
        </label>
        <select
          id="sales-summary-product"
          value={selectedProduct}
          onChange={(event) => setSelectedProduct(event.target.value)}
          className="w-full"
          disabled={isLoading && summary.products.length === 0}
        >
          <option value="">Todos os itens</option>
          {summary.products.map((product) => (
            <option key={product.key} value={product.key}>{product.name}</option>
          ))}
        </select>
      </section>

      {error && (
        <div role="alert" className="painel border border-red-300 bg-red-50 p-4 text-red-800">
          <p>{error}</p>
          <button
            type="button"
            className="mt-2 font-semibold underline"
            onClick={() => setRequestVersion((version) => version + 1)}
          >
            Tentar novamente
          </button>
        </div>
      )}

      <section aria-live="polite" className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {metrics.map((metric) => (
          <article key={metric.label} className="bilhete p-5 text-center">
            <div className="text-3xl mb-2" aria-hidden="true">{metric.icon}</div>
            <h2 className="text-xs sm:text-sm uppercase tracking-wide font-semibold text-ferro-600">
              {metric.label}
            </h2>
            <p className="mt-2 font-slab text-2xl md:text-3xl text-vagao-700">
              {error ? '—' : isLoading ? '…' : metric.value}
            </p>
          </article>
        ))}
      </section>

    </div>
  )
}

export default SalesSummaryPage
