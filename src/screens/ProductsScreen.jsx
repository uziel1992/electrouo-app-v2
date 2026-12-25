import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

function daysSince(dateStr) {
  if (!dateStr) return null
  const d = new Date(dateStr)
  const now = new Date()
  return Math.floor((now - d) / (1000 * 60 * 60 * 24))
}

function formatDate(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return d.toLocaleDateString('es-CR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function getStatus(rec, lastDate, paid) {
  const price = parseFloat(rec.sell_price || 0)
  const pending = Math.max(0, price - paid)
  if (rec.status === 'Done' || pending <= 0) return { label: '😎 Cancelado', color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20' }
  if (rec.status === 'Queue') return { label: '⏱️ En cola', color: 'text-gray-400', bg: 'bg-gray-500/10 border-gray-500/20' }

  const thresholds = { Semanal: 9, Quincenal: 18, Mensual: 35 }
  const threshold = thresholds[rec.pay_type] || 18
  const days = daysSince(lastDate)

  if (days === null || days > threshold) {
    return { label: '🙁 No al día', color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' }
  }
  return { label: '😃 Al día', color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/20' }
}

export default function ProductsScreen({ customer }) {
  const [payments, setPayments] = useState({})
  const [lastDates, setLastDates] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadData()
  }, [customer])

  const loadData = async () => {
    setLoading(true)
    try {
      const keys = customer.records.map(r => r.key).filter(Boolean)
      if (keys.length === 0) { setLoading(false); return }

      const { data } = await supabase
        .from('log_payments')
        .select('key, amount, date')
        .in('key', keys)
        .order('date', { ascending: false })

      const totals = {}
      const dates = {}
      for (const p of (data || [])) {
        totals[p.key] = (totals[p.key] || 0) + parseFloat(p.amount || 0)
        if (!dates[p.key]) dates[p.key] = p.date
      }
      setPayments(totals)
      setLastDates(dates)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const active = customer.records.filter(r => r.status === 'In progress')
  const done = customer.records.filter(r => r.status === 'Done')

  const renderCard = (rec, i) => {
    const paid = payments[rec.key] || 0
    const price = parseFloat(rec.sell_price || 0)
    const pending = Math.max(0, price - paid)
    const pct = price > 0 ? Math.min(100, (paid / price) * 100) : 0
    const lastDate = lastDates[rec.key]
    const status = getStatus(rec, lastDate, paid)

    return (
      <div key={i} className={`bg-brand-card border rounded-2xl p-5 mb-3 ${status.bg}`}>
        <div className="flex justify-between items-start mb-3">
          <h3 className="text-white font-semibold text-sm flex-1 pr-3 leading-tight">{rec.item_dec}</h3>
          <span className={`text-xs font-semibold ${status.color} whitespace-nowrap`}>{status.label}</span>
        </div>

        {/* Progress */}
        <div className="h-1.5 bg-black/40 rounded-full overflow-hidden mb-3">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${pct}%`,
              background: pct >= 100 ? '#00C853' : 'linear-gradient(90deg, #2C7A7B, #D4AF37)'
            }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div>
            <p className="text-xs text-gray-500 mb-0.5">Precio</p>
            <p className="text-xs font-semibold text-gray-300">₡{price.toLocaleString('es-CR', {maximumFractionDigits:0})}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-0.5">Pagado</p>
            <p className="text-xs font-semibold text-green-400">₡{paid.toLocaleString('es-CR', {maximumFractionDigits:0})}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500 mb-0.5">Pendiente</p>
            <p className="text-xs font-semibold text-brand-gold">₡{pending.toLocaleString('es-CR', {maximumFractionDigits:0})}</p>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-white/5 flex justify-between text-xs text-gray-500">
          <span>Último pago: <span className="text-gray-300">{formatDate(lastDate)}</span></span>
          <span>{rec.pay_type}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="px-4 pt-12 pb-6">
      <h1 className="text-2xl font-bold text-white mb-6">Mis productos</h1>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-36 bg-brand-card rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <>
          {active.length > 0 && (
            <>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-3">Activos</p>
              {active.map(renderCard)}
            </>
          )}
          {done.length > 0 && (
            <>
              <p className="text-xs text-gray-500 uppercase tracking-wider mt-6 mb-3">Cancelados</p>
              {done.map(renderCard)}
            </>
          )}
          {customer.records.length === 0 && (
            <div className="text-center py-16">
              <p className="text-gray-400">No hay productos registrados</p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
