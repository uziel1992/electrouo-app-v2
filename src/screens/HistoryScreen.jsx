import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

function formatDate(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return d.toLocaleDateString('es-CR', { day: '2-digit', month: 'short', year: 'numeric' })
}

const payTypeIcon = {
  Sinpe: '📱',
  Efectivo: '💵',
  Transferencia: '🏦',
  Tarjeta: '💳',
}

export default function HistoryScreen({ customer }) {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedKey, setSelectedKey] = useState('all')

  useEffect(() => {
    loadHistory()
  }, [customer])

  const loadHistory = async () => {
    setLoading(true)
    try {
      const keys = customer.records.map(r => r.key).filter(Boolean)
      if (keys.length === 0) { setLoading(false); return }

      const { data } = await supabase
        .from('log_payments')
        .select('key, amount, date, pay_type, details, item_dec')
        .in('key', keys)
        .order('date', { ascending: false })

      setPayments(data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const products = [
    { key: 'all', label: 'Todos' },
    ...customer.records.map(r => ({ key: r.key, label: r.item_dec }))
  ]

  const filtered = selectedKey === 'all'
    ? payments
    : payments.filter(p => p.key === selectedKey)

  const totalFiltered = filtered.reduce((s, p) => s + parseFloat(p.amount || 0), 0)

  return (
    <div className="px-4 pt-12 pb-6">
      <h1 className="text-2xl font-bold text-white mb-4">Historial</h1>

      {/* Product filter tabs */}
      {customer.records.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-3 mb-4 scrollbar-hide">
          {products.map(p => (
            <button
              key={p.key}
              onClick={() => setSelectedKey(p.key)}
              className={`whitespace-nowrap px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                selectedKey === p.key
                  ? 'bg-brand-teal text-white'
                  : 'bg-brand-card border border-brand-border text-gray-400'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      )}

      {/* Total */}
      {!loading && filtered.length > 0 && (
        <div className="bg-brand-card border border-brand-border rounded-xl px-4 py-3 mb-4 flex justify-between items-center">
          <span className="text-sm text-gray-400">{filtered.length} pagos</span>
          <span className="text-sm font-bold text-green-400">
            ₡{totalFiltered.toLocaleString('es-CR', { maximumFractionDigits: 0 })} total
          </span>
        </div>
      )}

      {loading ? (
        <div className="space-y-2">
          {[1,2,3,4,5].map(i => <div key={i} className="h-16 bg-brand-card rounded-xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-4xl mb-3">📭</p>
          <p className="text-gray-400">Sin pagos registrados</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((p, i) => (
            <div key={i} className="bg-brand-card border border-brand-border rounded-xl px-4 py-3 flex items-center gap-3">
              <span className="text-xl">{payTypeIcon[p.pay_type] || '💰'}</span>
              <div className="flex-1 min-w-0">
                <p className="text-white text-sm font-medium truncate">{p.item_dec || '-'}</p>
                <p className="text-gray-500 text-xs">{formatDate(p.date)} · {p.pay_type}</p>
                {p.details && <p className="text-gray-600 text-xs truncate">{p.details}</p>}
              </div>
              <span className="text-green-400 font-bold text-sm whitespace-nowrap">
                ₡{parseFloat(p.amount || 0).toLocaleString('es-CR', { maximumFractionDigits: 0 })}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
