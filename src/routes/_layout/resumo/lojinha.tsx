// @ts-nocheck
import { createFileRoute } from '@tanstack/react-router'
import { ProtectedRoute } from '../../../components/auth/ProtectedRoute'
import SalesSummaryPage from '../../../pages/sales/SalesSummaryPage'

const ProtectedLojinhaSalesSummary = () => (
  <ProtectedRoute requiredPermission="canViewSalesSummaryLojinha" fallbackPath="/lojinha">
    <SalesSummaryPage />
  </ProtectedRoute>
)

export const Route = createFileRoute('/_layout/resumo/lojinha')({
  component: ProtectedLojinhaSalesSummary,
})
