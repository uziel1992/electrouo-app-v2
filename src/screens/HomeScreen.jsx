import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export default function HomeScreen({ customer, onLogout }) {
  const [payments, setPayments] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadPayments()
  }, [customer])

  const loadPayments = async () => {
    setLoading(true)
    try {
      const keys = customer.records.map(r => r.key).filter(Boolean)
      if (keys.length === 0) { setLoading(false); return }

      const { data } = await supabase
        .from('log_payments')
        .select('key, amount')
        .in('key', keys)

      const totals = {}
      for (const p of (data || [])) {
        totals[p.key] = (totals[p.key] || 0) + parseFloat(p.amount || 0)
      }
      setPayments(totals)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const activeRecords = customer.records.filter(r => r.status === 'In progress')
  const totalPrice = activeRecords.reduce((s, r) => s + parseFloat(r.sell_price || 0), 0)
  const totalPaid = activeRecords.reduce((s, r) => s + (payments[r.key] || 0), 0)
  const totalPending = Math.max(0, totalPrice - totalPaid)
  const pct = totalPrice > 0 ? Math.min(100, (totalPaid / totalPrice) * 100) : 0

  const firstName = customer.name.split(' ')[0]

  return (
    <div className="px-4 pt-12 pb-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <p className="text-gray-400 text-sm">Bienvenido/a</p>
          <h1 className="text-2xl font-bold text-white">{firstName} 👋</h1>
        </div>
        <button
          onClick={onLogout}
          className="text-gray-500 text-xs border border-brand-border rounded-lg px-3 py-2 active:bg-brand-border transition-colors"
        >
          Salir
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => (
            <div key={i} className="h-24 bg-brand-card rounded-2xl animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Overall progress card */}
          <div className="bg-brand-card border border-brand-border rounded-2xl p-5 mb-4">
            <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Total de tu cuenta</p>
            <div className="flex items-end justify-between mb-3">
              <span className="text-3xl font-bold text-white">{pct.toFixed(0)}%</span>
              <span className="text-sm text-gray-400">cancelado</span>
            </div>
            {/* Progress bar */}
            <div className="h-2 bg-brand-dark rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${pct}%`,
                  background: pct >= 100 ? '#00C853' : 'linear-gradient(90deg, #2C7A7B, #D4AF37)'
                }}
              />
            </div>
            <div className="flex justify-between mt-3">
              <div>
                <p className="text-xs text-gray-500">Pagado</p>
                <p className="text-sm font-semibold text-green-400">₡{totalPaid.toLocaleString('es-CR', {maximumFractionDigits:0})}</p>
              </div>
              <div className="text-right">
                <p className="text-xs text-gray-500">Pendiente</p>
                <p className="text-sm font-semibold text-brand-gold">₡{totalPending.toLocaleString('es-CR', {maximumFractionDigits:0})}</p>
              </div>
            </div>
          </div>

          {/* Active products summary */}
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3 px-1">
            Productos activos
          </h2>
          <div className="space-y-3">
            {activeRecords.map((rec, i) => {
              const paid = payments[rec.key] || 0
              const price = parseFloat(rec.sell_price || 0)
              const pending = Math.max(0, price - paid)
              const p = price > 0 ? Math.min(100, (paid / price) * 100) : 0
              return (
                <div key={i} className="bg-brand-card border border-brand-border rounded-2xl p-4">
                  <div className="flex justify-between items-start mb-2">
                    <p className="text-white font-medium text-sm leading-tight flex-1 pr-2">{rec.item_dec}</p>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${
                      p >= 100 ? 'bg-green-500/20 text-green-400' : 'bg-brand-teal/20 text-brand-teal'
                    }`}>
                      {p.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-brand-dark rounded-full overflow-hidden mb-2">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${p}%`,
                        background: p >= 100 ? '#00C853' : '#2C7A7B'
                      }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>Pendiente: <span className="text-brand-gold font-medium">₡{pending.toLocaleString('es-CR', {maximumFractionDigits:0})}</span></span>
                    <span>{rec.pay_type}</span>
                  </div>
                </div>
              )
            })}
          </div>

          {activeRecords.length === 0 && (
            <div className="text-center py-12">
              <p className="text-4xl mb-3">🎉</p>
              <p className="text-white font-semibold">¡Todo al día!</p>
              <p className="text-gray-400 text-sm mt-1">No tienes pagos pendientes</p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
