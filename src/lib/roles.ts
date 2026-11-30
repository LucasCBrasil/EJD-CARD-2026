
export type UserRole = 
  | 'admin'
  | 'lojinha'
  | 'lanchonete'
  | 'comunicacao'
  | 'servico'
  | 'encontrista'
  | 'coordLojinha'
  | 'coordLanchonete'

export interface RolePermissions {
  // Contas e saldos
  canViewAccounts: boolean
  
  // Saldo
  canAddBalance: boolean
  canViewOwnBalance: boolean
  canViewAllBalances: boolean
  
  // Produtos
  canManageProductsLojinha: boolean
  canManageProductsLanchonete: boolean
  canViewLojinhaCatalog: boolean
  
  // Vendas (realizar vendas)
  canSellLojinha: boolean
  canSellLanchonete: boolean
  
  // Histórico de vendas (ver relatórios)
  canViewSalesHistoryLojinha: boolean
  canViewSalesHistoryLanchonete: boolean
  canViewSalesSummaryLojinha: boolean
  canViewSalesSummaryLanchonete: boolean
  
  // Pedidos
  canViewOpenOrders: boolean
  canMarkAsDelivered: boolean      // Marcar pedidos como entregue
  canSelfOrderLanchonete: boolean  // Fazer o próprio pedido na Lanchonete
  canManageLanchoneteOrders: boolean  // Fila de pedidos da Lanchonete

  // Food trucks parceiros (cadastro de cardápios; visualização é para todos)
  canManageFoodTrucks: boolean
  
  // Admin
  canManageUsers: boolean
  canViewAdmin: boolean
  canViewReports: boolean
}

// Definição de permissões por role
export const ROLE_PERMISSIONS: Record<UserRole, RolePermissions> = {
  // Admin - Acesso total
  admin: {
    canViewAccounts: true,
    canAddBalance: true,
    canViewOwnBalance: true,
    canViewAllBalances: true,
    canManageProductsLojinha: true,
    canManageProductsLanchonete: true,
    canViewLojinhaCatalog: true,
    canSellLojinha: true,
    canSellLanchonete: true,
    canViewSalesHistoryLojinha: true,
    canViewSalesHistoryLanchonete: true,
    canViewSalesSummaryLojinha: true,
    canViewSalesSummaryLanchonete: true,
    canViewOpenOrders: true,
    canMarkAsDelivered: true,
    canSelfOrderLanchonete: true,
    canManageLanchoneteOrders: true,
    canManageFoodTrucks: true,
    canManageUsers: true,
    canViewAdmin: true,
    canViewReports: true,
  },
  
  // Lojinha
  lojinha: {
    canViewAccounts: true,
    canAddBalance: false,
    canViewOwnBalance: true,
    canViewAllBalances: true,
    canManageProductsLojinha: false,
    canManageProductsLanchonete: false,
    canViewLojinhaCatalog: true,
    canSellLojinha: true,
    canSellLanchonete: false,
    canViewSalesHistoryLojinha: true,
    canViewSalesHistoryLanchonete: false,
    canViewSalesSummaryLojinha: false,
    canViewSalesSummaryLanchonete: false,
    canViewOpenOrders: true,
    canMarkAsDelivered: true,
    canSelfOrderLanchonete: true,
    canManageLanchoneteOrders: false,
    canManageFoodTrucks: false,
    canManageUsers: false,
    canViewAdmin: false,
    canViewReports: false,
  },

  // Coordenador de Lojinha
  coordLojinha: {
    canViewAccounts: true,
    canAddBalance: false,
    canViewOwnBalance: true,
    canViewAllBalances: true,
    canManageProductsLojinha: true,
    canManageProductsLanchonete: false,
    canViewLojinhaCatalog: true,
    canSellLojinha: true,
    canSellLanchonete: false,
    canViewSalesHistoryLojinha: true,
    canViewSalesHistoryLanchonete: false,
    canViewSalesSummaryLojinha: true,
    canViewSalesSummaryLanchonete: false,
    canViewOpenOrders: true,
    canMarkAsDelivered: true,
    canSelfOrderLanchonete: true,
    canManageLanchoneteOrders: false,
    canManageFoodTrucks: false,
    canManageUsers: false,
    canViewAdmin: false,
    canViewReports: false,
  },
  
  // Lanchonete
  lanchonete: {
    canViewAccounts: true,
    canAddBalance: false,
    canViewOwnBalance: true,
    canViewAllBalances: true,
    canManageProductsLojinha: false,
    canManageProductsLanchonete: false,
    canViewLojinhaCatalog: true,
    canSellLojinha: false,
    canSellLanchonete: true,
    canViewSalesHistoryLojinha: false,
    canViewSalesHistoryLanchonete: true,
    canViewSalesSummaryLojinha: false,
    canViewSalesSummaryLanchonete: false,
    canViewOpenOrders: false,
    canMarkAsDelivered: false,
    canSelfOrderLanchonete: true,
    canManageLanchoneteOrders: true,
    canManageFoodTrucks: false,
    canManageUsers: false,
    canViewAdmin: false,
    canViewReports: false,
  },

  // Coordenador de Lanchonete
  coordLanchonete: {
    canViewAccounts: true,
    canAddBalance: false,
    canViewOwnBalance: true,
    canViewAllBalances: true,
    canManageProductsLojinha: false,
    canManageProductsLanchonete: true,
    canViewLojinhaCatalog: true,
    canSellLojinha: false,
    canSellLanchonete: true,
    canViewSalesHistoryLojinha: false,
    canViewSalesHistoryLanchonete: true,
    canViewSalesSummaryLojinha: false,
    canViewSalesSummaryLanchonete: true,
    canViewOpenOrders: false,
    canMarkAsDelivered: false,
    canSelfOrderLanchonete: true,
    canManageLanchoneteOrders: true,
    canManageFoodTrucks: false,
    canManageUsers: false,
    canViewAdmin: false,
    canViewReports: false,
  },
  
  // Comunicação - gestão de saldo
  comunicacao: {
    canViewAccounts: true,
    canAddBalance: true,
    canViewOwnBalance: true,
    canViewAllBalances: true,
    canManageProductsLojinha: false,
    canManageProductsLanchonete: false,
    canViewLojinhaCatalog: true,
    canSellLojinha: false,
    canSellLanchonete: false,
    canViewSalesHistoryLojinha: false,
    canViewSalesHistoryLanchonete: false,
    canViewSalesSummaryLojinha: false,
    canViewSalesSummaryLanchonete: false,
    canViewOpenOrders: false,
    canMarkAsDelivered: false,
    canSelfOrderLanchonete: true,
    canManageLanchoneteOrders: false,
    canManageFoodTrucks: false,
    canManageUsers: false,
    canViewAdmin: false,
    canViewReports: false,
  },
  
  // Serviço - ver o próprio saldo
  servico: {
    canViewAccounts: true,
    canAddBalance: false,
    canViewOwnBalance: true,
    canViewAllBalances: false,
    canManageProductsLojinha: false,
    canManageProductsLanchonete: false,
    canViewLojinhaCatalog: true,
    canSellLojinha: false,
    canSellLanchonete: false,
    canViewSalesHistoryLojinha: false,
    canViewSalesHistoryLanchonete: false,
    canViewSalesSummaryLojinha: false,
    canViewSalesSummaryLanchonete: false,
    canViewOpenOrders: false,
    canMarkAsDelivered: false,
    canSelfOrderLanchonete: true,
    canManageLanchoneteOrders: false,
    canManageFoodTrucks: false,
    canManageUsers: false,
    canViewAdmin: false,
    canViewReports: false,
  },
  
  // Encontrista - ver o próprio saldo
  encontrista: {
    canViewAccounts: true,
    canAddBalance: false,
    canViewOwnBalance: true,
    canViewAllBalances: false,
    canManageProductsLojinha: false,
    canManageProductsLanchonete: false,
    canViewLojinhaCatalog: true,
    canSellLojinha: false,
    canSellLanchonete: false,
    canViewSalesHistoryLojinha: false,
    canViewSalesHistoryLanchonete: false,
    canViewSalesSummaryLojinha: false,
    canViewSalesSummaryLanchonete: false,
    canViewOpenOrders: false,
    canMarkAsDelivered: false,
    canSelfOrderLanchonete: true,
    canManageLanchoneteOrders: false,
    canManageFoodTrucks: false,
    canManageUsers: false,
    canViewAdmin: false,
    canViewReports: false,
  },
}

// Função para obter permissões de um role
export const getUserPermissions = (role: UserRole): RolePermissions => {
  return ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.encontrista
}

// Função para verificar se um usuário tem uma permissão específica
export const hasPermission = (userRole: UserRole, permission: keyof RolePermissions): boolean => {
  const permissions = getUserPermissions(userRole)
  return permissions[permission]
}

// Função para verificar múltiplas permissões
export const hasAnyPermission = (userRole: UserRole, permissions: (keyof RolePermissions)[]): boolean => {
  return permissions.some(permission => hasPermission(userRole, permission))
}

// Função para verificar se tem todas as permissões
export const hasAllPermissions = (userRole: UserRole, permissions: (keyof RolePermissions)[]): boolean => {
  return permissions.every(permission => hasPermission(userRole, permission))
}