import React, { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useAccountByUserId } from '../../hooks/useAccounts'
import { useTransactions } from '../../hooks/useTransactions'

interface AccountTransaction {
  id: string
  amount: string
  type: 'credit' | 'debit'
  description: string | null
  created_at: string
}

interface AccountDetailsModalProps {
  userId: string
  showValues: boolean
  formatValue: (value: number) => string
  onToggleValues: () => void
  onClose: () => void
}

const formatDateTime = (value: string) =>
  new Date(value).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

const AccountDetailsModal: React.FC<AccountDetailsModalProps> = ({
  userId,
  showValues,
  formatValue,
  onToggleValues,
  onClose,
}) => {
  const account = useAccountByUserId(userId)
  const history = useTransactions(userId)
  const transactions = (history.data || []) as AccountTransaction[]
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  // A página redesenha a cada 100 ms por causa da contagem regressiva, e onClose muda junto.
  // O ref evita que o efeito de foco rode de novo e puxe o foco o tempo todo.
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null
    closeButtonRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [])

  // Portal: dentro do container com space-y a camada fixa ganharia margem no topo.
  return createPortal(
    <div
      className="modal-overlay fixed inset-0 flex items-center justify-center z-50 p-4"
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-details-title"
        className="modal-confirmation rounded-2xl shadow-bilhete border-2 border-ferro-800 max-w-lg w-full max-h-[90vh] overflow-y-auto"
      >
        <div className="bg-caldeira rounded-t-xl px-4 py-3 flex items-center justify-between gap-3">
          <span className="font-display text-xs tracking-[0.25em] uppercase text-creme-200">Cartão</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleValues}
              className="!px-3 !py-1 !text-sm rounded-lg"
            >
              {showValues ? '🙈 Esconder valores' : '👁️ Mostrar valores'}
            </button>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="!px-3 !py-1 !text-sm rounded-lg"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-5 space-y-4">
          {account.data ? (
            <div>
              <h3 id="account-details-title" className="text-xl font-semibold text-ferro-900 break-words">
                {account.data.name || 'Sem nome'}
              </h3>
              <p className="text-sm text-ferro-600 break-all">{account.data.email}</p>
              {account.data.created_at && (
                <p className="text-xs text-ferro-500">Cadastrado em {formatDateTime(account.data.created_at)}</p>
              )}
              <div className="picote-horizontal mt-3 pt-3 text-center">
                <p className="font-display text-[11px] tracking-[0.25em] uppercase text-ferro-500">Saldo disponível</p>
                <p className={`font-slab text-3xl ${showValues && Number(account.data.balance) < 0 ? 'text-vagao-600' : 'text-ferro-900'}`}>
                  {account.data.balance == null ? 'Indisponível' : formatValue(Number(account.data.balance))}
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-4">
              <h3 id="account-details-title" className="text-base text-ferro-700">
                {account.isPending ? 'Carregando conta…' : account.isError ? 'Não foi possível carregar a conta' : 'Conta não encontrada'}
              </h3>
              {account.isError && (
                <button type="button" onClick={() => void account.refetch()} className="mt-3 !px-3 !py-1 !text-sm rounded-lg">
                  Tentar de novo
                </button>
              )}
            </div>
          )}

          {(account.isError && account.data) || (history.isError && history.data) ? (
            <p role="alert" className="text-sm text-center text-vagao-700">
              Falha ao atualizar. Os dados abaixo podem estar antigos.
            </p>
          ) : null}

          <div>
            <h4 className="font-display text-sm uppercase tracking-wider text-ferro-700 mb-2">Lançamentos</h4>
            {!history.data ? (
              <p className="text-sm text-ferro-500">
                {history.isError ? 'Não foi possível carregar os lançamentos.' : 'Carregando lançamentos…'}
              </p>
            ) : transactions.length === 0 ? (
              <p className="text-sm text-ferro-500">Nenhum lançamento.</p>
            ) : (
              <ul className="divide-y divide-ferro-200 rounded-xl border border-ferro-200">
                {transactions.map((transaction) => {
                  const isCredit = transaction.type === 'credit'
                  return (
                    <li key={transaction.id} className="flex items-start justify-between gap-3 px-3 py-2 text-sm">
                      <div className="min-w-0">
                        <p className="text-ferro-900 break-words">{transaction.description || (isCredit ? 'Crédito' : 'Débito')}</p>
                        <p className="text-xs text-ferro-500">{formatDateTime(transaction.created_at)}</p>
                      </div>
                      <span className={`font-bold tabular-nums whitespace-nowrap ${isCredit ? 'text-green-700' : 'text-vagao-600'}`}>
                        {isCredit ? '+' : '−'} {formatValue(Math.abs(Number(transaction.amount)))}
                      </span>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}

export default AccountDetailsModal
