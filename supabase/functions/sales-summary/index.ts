import { createSupabaseClient } from '../_shared/supabase.ts'
import { requireAuth, getUserRole } from '../_shared/auth.ts'
import type { ApiResponse } from '../_shared/types.ts'
import { getCorsHeaders } from '../_shared/cors.ts'

type SummarySaleItem = {
  product_id: string | null
  product_name: string | null
  quantity: number
  price: number
}

type SummarySale = {
  id: string
  total: number
  status: string | null
  sale_items: SummarySaleItem[] | null
}

type ProductSummary = {
  key: string
  name: string
  isConsigned: boolean
  totalAmountCents: number
  salesCount: number
  itemsCount: number
}

type GroupSummary = {
  totalAmountCents: number
  salesCount: number
  itemsCount: number
}

Deno.serve(async (req) => {
  const origin = req.headers.get('origin')

  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(origin) })
  }

  try {
    const authResult = await requireAuth(req)
    if (authResult instanceof Response) {
      return new Response(authResult.body, {
        status: authResult.status,
        headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
      })
    }

    if (req.method !== 'GET') {
      return new Response(JSON.stringify({
        success: false,
        error: 'Método não permitido',
      } as ApiResponse), {
        status: 405,
        headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
      })
    }

    const userRole = await getUserRole(authResult.id)
    const url = new URL(req.url)
    const category = url.searchParams.get('category')
    const productKey = url.searchParams.get('productKey')
    const canViewSummary =
      userRole === 'admin' ||
      (category === 'lojinha' && userRole === 'coordLojinha') ||
      (category === 'lanchonete' && userRole === 'coordLanchonete')

    if (!canViewSummary || (category !== 'lojinha' && category !== 'lanchonete')) {
      return new Response(JSON.stringify({
        success: false,
        error: 'Você não tem permissão para visualizar este resumo de vendas',
      } as ApiResponse), {
        status: 403,
        headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
      })
    }

    const supabase = createSupabaseClient()
    const pageSize = 1000
    const { count, error: countError } = await supabase
      .from('sales')
      .select('*', { count: 'exact', head: true })
      .eq('category', category)

    if (countError) throw countError

    const { data: catalogItems, error: catalogError } = await supabase
      .from('products')
      .select('id, name, is_consigned')
      .eq('category', category)

    if (catalogError) throw catalogError

    const productsById = new Map(
      (catalogItems || []).map((item) => [item.id, {
        name: item.name || 'Produto sem nome',
        isConsigned: category === 'lojinha' && item.is_consigned === true,
      }]),
    )

    const sales: SummarySale[] = []
    for (let offset = 0; offset < (count || 0); offset += pageSize) {
      const { data, error } = await supabase
        .from('sales')
        .select('id, total, status, sale_items(product_id, product_name, quantity, price)')
        .eq('category', category)
        .order('created_at', { ascending: true })
        .range(offset, offset + pageSize - 1)

      if (error) throw error
      sales.push(...((data || []) as SummarySale[]))
    }

    const products = new Map<string, ProductSummary>()
    for (const item of catalogItems || []) {
      const key = `id:${item.id}`
      products.set(key, {
        key,
        name: item.name || 'Produto sem nome',
        isConsigned: category === 'lojinha' && item.is_consigned === true,
        totalAmountCents: 0,
        salesCount: 0,
        itemsCount: 0,
      })
    }

    let totalAmountCents = 0
    let salesCount = 0
    let itemsCount = 0
    const consignmentTotals: Record<'exclusive' | 'consigned', GroupSummary> = {
      exclusive: { totalAmountCents: 0, salesCount: 0, itemsCount: 0 },
      consigned: { totalAmountCents: 0, salesCount: 0, itemsCount: 0 },
    }

    for (const sale of sales) {
      if (sale.status === 'cancelled') continue

      const items = sale.sale_items || []
      const saleProducts = new Map<string, {
        name: string
        isConsigned: boolean
        totalAmountCents: number
        itemsCount: number
      }>()

      for (const item of items) {
        const product = item.product_id ? productsById.get(item.product_id) : undefined
        const name = product?.name || item.product_name?.trim() || 'Produto sem nome'
        const key = item.product_id ? `id:${item.product_id}` : `name:${name}`
        const quantity = Number(item.quantity)
        const saleProduct = saleProducts.get(key) || {
          name,
          isConsigned: product?.isConsigned === true,
          totalAmountCents: 0,
          itemsCount: 0,
        }
        saleProduct.totalAmountCents += Math.round(Number(item.price) * 100) * quantity
        saleProduct.itemsCount += quantity
        saleProducts.set(key, saleProduct)
      }

      const saleAmountCents = Math.round(Number(sale.total) * 100)
      const groupsInSale = new Set<'exclusive' | 'consigned'>()
      for (const [key, saleProduct] of saleProducts) {
        const group = saleProduct.isConsigned ? 'consigned' : 'exclusive'
        groupsInSale.add(group)
        const product = products.get(key) || {
          key,
          name: saleProduct.name,
          isConsigned: saleProduct.isConsigned,
          totalAmountCents: 0,
          salesCount: 0,
          itemsCount: 0,
        }
        product.isConsigned = saleProduct.isConsigned
        product.totalAmountCents += saleProduct.totalAmountCents
        product.salesCount += 1
        product.itemsCount += saleProduct.itemsCount
        products.set(key, product)
      }

      for (const group of groupsInSale) {
        consignmentTotals[group].salesCount += 1
      }
      for (const saleProduct of saleProducts.values()) {
        const group = saleProduct.isConsigned ? 'consigned' : 'exclusive'
        consignmentTotals[group].totalAmountCents += saleProduct.totalAmountCents
        consignmentTotals[group].itemsCount += saleProduct.itemsCount
      }

      salesCount += 1
      totalAmountCents += saleAmountCents
      itemsCount += items.reduce((sum, item) => sum + Number(item.quantity), 0)
    }

    const filteredProduct = productKey ? products.get(productKey) : undefined
    return new Response(JSON.stringify({
      success: true,
      data: {
        totalAmount: (filteredProduct?.totalAmountCents ?? totalAmountCents) / 100,
        salesCount: filteredProduct?.salesCount ?? salesCount,
        itemsCount: filteredProduct?.itemsCount ?? itemsCount,
        consignmentTotals: {
          exclusive: {
            totalAmount: consignmentTotals.exclusive.totalAmountCents / 100,
            salesCount: consignmentTotals.exclusive.salesCount,
            itemsCount: consignmentTotals.exclusive.itemsCount,
          },
          consigned: {
            totalAmount: consignmentTotals.consigned.totalAmountCents / 100,
            salesCount: consignmentTotals.consigned.salesCount,
            itemsCount: consignmentTotals.consigned.itemsCount,
          },
        },
        products: Array.from(products.values())
          .map(({ key, name, isConsigned, totalAmountCents: amountCents, salesCount: productSalesCount, itemsCount: productItemsCount }) => ({
            key,
            name,
            isConsigned,
            totalAmount: amountCents / 100,
            salesCount: productSalesCount,
            itemsCount: productItemsCount,
          }))
          .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')),
      },
    } as ApiResponse), {
      status: 200,
      headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
    })
  } catch (error) {
    console.error('Error in sales-summary:', error)
    return new Response(JSON.stringify({
      success: false,
      error: 'Erro ao carregar resumo de vendas',
    } as ApiResponse), {
      status: 500,
      headers: { ...getCorsHeaders(origin), 'Content-Type': 'application/json' },
    })
  }
})
