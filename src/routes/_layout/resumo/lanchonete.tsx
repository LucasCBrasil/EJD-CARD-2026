// @ts-nocheck
import { createFileRoute } from '@tanstack/react-router'
import { ProtectedRoute } from '../../../components/auth/ProtectedRoute'
import SalesSummaryPage from '../../../pages/sales/SalesSummaryPage'

const ProtectedLanchoneteSalesSummary = () => (
  <ProtectedRoute requiredPermission="canViewSalesSummaryLanchonete" fallbackPath="/lanchonete">
    <SalesSummaryPage />
  </ProtectedRoute>
)

export const Route = createFileRoute('/_layout/resumo/lanchonete')({
  component: ProtectedLanchoneteSalesSummary,
})
