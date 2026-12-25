import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import AdminRegisterPayment from './AdminRegisterPayment'

function formatDate(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return d.toLocaleDateString('es-CR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function daysSince(dateStr) {
  if (!dateStr) return null
  return Math.floor((new Date() - new Date(dateStr)) / 86400000)
}

const PAY_ICONS = { SINPE: '📱', Efectivo: '💵', Transferencia: '🏦' }

export default function AdminCustomerDetail({ customer, onBack }) {
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showRegister, setShowRegister] = useState(false)

  useEffect(() => { loadPayments() }, [customer])

  const loadPayments = async () => {
    setLoading(true)
    try {
      const keys = customer.records.map(r => r.key).filter(Boolean)
      const { data } = await supabase
        .from('log_payments')
        .select('key, date, amount, pay_type, details')
        .in('key', keys)
        .order('date', { ascending: false })
      setPayments(data || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  // Build per-product stats
  const productStats = customer.records.map(rec => {
    const recs = payments.filter(p => p.key === rec.key)
    const paid = recs.reduce((s, p) => s + parseFloat(p.amount || 0), 0)
    const price = parseFloat(rec.sell_price || 0)
    const pending = Math.max(0, price - paid)
    const pct = price > 0 ? Math.min(100, (paid / price) * 100) : 0
    const lastDate = recs[0]?.date || null
    const days = daysSince(lastDate)
    const thresholds = { Semanal: 9, Quincenal: 18, Mensual: 35 }
    const threshold = thresholds[rec.pay_type] || 18
    const overdue = rec.status === 'In progress' && (days === null || days > threshold)
    return { ...rec, paid, price, pending, pct, lastDate, days, overdue, history: recs }
  })

  const totalPrice = productStats.reduce((s, r) => s + r.price, 0)
  const totalPaid = productStats.reduce((s, r) => s + r.paid, 0)
  const totalPending = Math.max(0, totalPrice - totalPaid)
  const globalPct = totalPrice > 0 ? Math.min(100, (totalPaid / totalPrice) * 100) : 0

  return (
    <div className="px-4 pt-12 pb-6">
      {showRegister && (
        <AdminRegisterPayment
          customer={customer}
          onClose={() => setShowRegister(false)}
          onSuccess={() => { setShowRegister(false); loadPayments() }}
        />
      )}

      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={onBack} className="text-gray-400 p-2 -ml-2">
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-white">{customer.name}</h1>
          <p className="text-gray-500 text-xs">{customer.telefono || 'Sin teléfono'}</p>
        </div>
        <button
          onClick={() => setShowRegister(true)}
          className="bg-brand-teal text-white text-xs font-bold px-3 py-2 rounded-xl active:scale-95 transition-transform"
        >
          + Pago
        </button>
      </div>

      {/* Global summary */}
      <div className="bg-brand-card border border-brand-border rounded-2xl p-5 mb-5">
        <p className="text-gray-400 text-xs uppercase tracking-wider mb-1">Resumen total</p>
        <div className="flex items-end justify-between mb-3">
          <span className="text-3xl font-bold text-white">{globalPct.toFixed(0)}%</span>
          <span className="text-sm text-gray-400">cancelado</span>
        </div>
        <div className="h-2 bg-brand-dark rounded-full overflow-hidden mb-3">
          <div className="h-full rounded-full" style={{
            width: `${globalPct}%`,
            background: globalPct >= 100 ? '#00C853' : 'linear-gradient(90deg, #2C7A7B, #D4AF37)'
          }} />
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-xs text-gray-500">Total</p>
            <p className="text-xs font-semibold text-gray-300">₡{totalPrice.toLocaleString('es-CR', {maximumFractionDigits:0})}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Pagado</p>
            <p className="text-xs font-semibold text-green-400">₡{totalPaid.toLocaleString('es-CR', {maximumFractionDigits:0})}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Pendiente</p>
            <p className="text-xs font-semibold text-brand-gold">₡{totalPending.toLocaleString('es-CR', {maximumFractionDigits:0})}</p>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2].map(i => <div key={i} className="h-32 bg-brand-card rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <>
          <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Productos</p>
          {productStats.map((rec, i) => (
            <div key={i} className={`bg-brand-card border rounded-2xl p-4 mb-3 ${
              rec.overdue ? 'border-red-500/30' : 'border-brand-border'
            }`}>
              <div className="flex justify-between items-start mb-2">
                <p className="text-white font-semibold text-sm flex-1 pr-2">{rec.item_dec}</p>
                <span className={`text-xs font-semibold whitespace-nowrap ${
                  rec.status === 'Done' || rec.pct >= 100 ? 'text-green-400' :
                  rec.overdue ? 'text-red-400' : 'text-green-400'
                }`}>
                  {rec.status === 'Done' || rec.pct >= 100 ? '😎 Cancelado' :
                   rec.overdue ? `🙁 ${rec.days}d sin pago` : '😃 Al día'}
                </span>
              </div>
              <div className="h-1.5 bg-brand-dark rounded-full overflow-hidden mb-2">
                <div className="h-full rounded-full" style={{
                  width: `${rec.pct}%`,
                  background: rec.pct >= 100 ? '#00C853' : rec.overdue ? '#ef4444' : 'linear-gradient(90deg, #2C7A7B, #D4AF37)'
                }} />
              </div>
              <div className="grid grid-cols-3 gap-1 text-center mb-2">
                <div>
                  <p className="text-xs text-gray-500">Precio</p>
                  <p className="text-xs font-semibold text-gray-300">₡{rec.price.toLocaleString('es-CR', {maximumFractionDigits:0})}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Pagado</p>
                  <p className="text-xs font-semibold text-green-400">₡{rec.paid.toLocaleString('es-CR', {maximumFractionDigits:0})}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Pendiente</p>
                  <p className="text-xs font-semibold text-brand-gold">₡{rec.pending.toLocaleString('es-CR', {maximumFractionDigits:0})}</p>
                </div>
              </div>
              <p className="text-xs text-gray-500 border-t border-white/5 pt-2">
                Último pago: <span className="text-gray-300">{formatDate(rec.lastDate)}</span>
                <span className="ml-2">· {rec.pay_type}</span>
              </p>

              {/* Payment history for this product */}
              {rec.history.length > 0 && (
                <div className="mt-3 border-t border-white/5 pt-3 space-y-1.5">
                  {rec.history.slice(0, 5).map((p, j) => (
                    <div key={j} className="flex justify-between items-center text-xs">
                      <span className="text-gray-500">{formatDate(p.date)}</span>
                      <span className="text-gray-400">{PAY_ICONS[p.pay_type] || '💳'} {p.pay_type}</span>
                      <span className="text-green-400 font-medium">₡{parseFloat(p.amount).toLocaleString('es-CR', {maximumFractionDigits:0})}</span>
                    </div>
                  ))}
                  {rec.history.length > 5 && (
                    <p className="text-xs text-gray-600 text-center pt-1">+{rec.history.length - 5} pagos más</p>
                  )}
                </div>
              )}
            </div>
          ))}
        </>
      )}
    </div>
  )
}
