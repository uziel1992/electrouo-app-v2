import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export default function AdminCustomerList({ onSelect, onLogout }) {
  const [customers, setCustomers] = useState([])
  const [payments, setPayments] = useState({})
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadAll()
  }, [])

  const loadAll = async () => {
    setLoading(true)
    try {
      // Load all customers
      const { data: custs } = await supabase
        .from('customers')
        .select('key, customer, telefono, status, sell_price, item_dec, pay_type')
        .neq('status', 'Loss')
        .order('customer')

      // Load all payment totals
      const { data: pays } = await supabase
        .from('log_payments')
        .select('key, amount, date')
        .order('date', { ascending: false })

      // Group payments by key
      const totals = {}
      const lastDate = {}
      for (const p of (pays || [])) {
        totals[p.key] = (totals[p.key] || 0) + parseFloat(p.amount || 0)
        if (!lastDate[p.key]) lastDate[p.key] = p.date
      }

      // Group customers by name
      const grouped = {}
      for (const c of (custs || [])) {
        if (!grouped[c.customer]) {
          grouped[c.customer] = { name: c.customer, telefono: c.telefono, records: [] }
        }
        grouped[c.customer].records.push(c)
      }

      const list = Object.values(grouped).map(g => {
        const active = g.records.filter(r => r.status === 'In progress')
        const totalPrice = active.reduce((s, r) => s + parseFloat(r.sell_price || 0), 0)
        const totalPaid = active.reduce((s, r) => s + (totals[r.key] || 0), 0)
        const pending = Math.max(0, totalPrice - totalPaid)
        const pct = totalPrice > 0 ? Math.min(100, (totalPaid / totalPrice) * 100) : 0

        // Check if any active product is overdue
        const thresholds = { Semanal: 9, Quincenal: 18, Mensual: 35 }
        const hasOverdue = active.some(r => {
          const last = lastDate[r.key]
          if (!last) return true
          const days = Math.floor((new Date() - new Date(last)) / 86400000)
          return days > (thresholds[r.pay_type] || 18)
        })

        return { ...g, totalPrice, totalPaid, pending, pct, hasOverdue, activeCount: active.length }
      })

      setCustomers(list)
      setPayments(totals)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const filtered = customers.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.telefono || '').includes(search)
  )

  const overdue = filtered.filter(c => c.hasOverdue && c.activeCount > 0)
  const ok = filtered.filter(c => !c.hasOverdue && c.activeCount > 0)
  const done = filtered.filter(c => c.activeCount === 0)

  const renderCard = (c) => (
    <button
      key={c.name}
      onClick={() => onSelect(c)}
      className="w-full bg-brand-card border border-brand-border rounded-2xl p-4 mb-2 text-left active:scale-[0.98] transition-transform"
    >
      <div className="flex justify-between items-start mb-2">
        <div>
          <p className="text-white font-semibold text-sm">{c.name}</p>
          <p className="text-gray-500 text-xs mt-0.5">{c.telefono || 'Sin teléfono'}</p>
        </div>
        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${
          c.activeCount === 0 ? 'bg-gray-500/20 text-gray-400' :
          c.hasOverdue ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'
        }`}>
          {c.activeCount === 0 ? '✓ Cancelado' : c.hasOverdue ? '🙁 Atrasado' : '😃 Al día'}
        </span>
      </div>
      {c.activeCount > 0 && (
        <>
          <div className="h-1.5 bg-brand-dark rounded-full overflow-hidden mb-2">
            <div className="h-full rounded-full" style={{
              width: `${c.pct}%`,
              background: c.pct >= 100 ? '#00C853' : c.hasOverdue ? '#ef4444' : 'linear-gradient(90deg, #2C7A7B, #D4AF37)'
            }} />
          </div>
          <div className="flex justify-between text-xs text-gray-500">
            <span>Pendiente: <span className="text-brand-gold font-medium">₡{c.pending.toLocaleString('es-CR', {maximumFractionDigits:0})}</span></span>
            <span>{c.pct.toFixed(0)}% pagado</span>
          </div>
        </>
      )}
    </button>
  )

  return (
    <div className="px-4 pt-12 pb-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-brand-gold text-xs font-medium uppercase tracking-wider">Admin</p>
          <h1 className="text-2xl font-bold text-white">Clientes</h1>
        </div>
        <button onClick={onLogout} className="text-gray-500 text-xs border border-brand-border rounded-lg px-3 py-2">
          Salir
        </button>
      </div>

      {/* Search */}
      <input
        type="text"
        value={search}
        onChange={e => setSearch(e.target.value)}
        placeholder="Buscar por nombre o teléfono..."
        className="w-full bg-brand-card border border-brand-border rounded-xl px-4 py-3 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-brand-teal mb-4"
      />

      {loading ? (
        <div className="space-y-2">
          {[1,2,3,4,5].map(i => <div key={i} className="h-20 bg-brand-card rounded-2xl animate-pulse" />)}
        </div>
      ) : (
        <>
          {overdue.length > 0 && (
            <>
              <p className="text-xs text-red-400 uppercase tracking-wider mb-2 px-1">⚠️ Atrasados ({overdue.length})</p>
              {overdue.map(renderCard)}
            </>
          )}
          {ok.length > 0 && (
            <>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-2 mt-4 px-1">Al día ({ok.length})</p>
              {ok.map(renderCard)}
            </>
          )}
          {done.length > 0 && (
            <>
              <p className="text-xs text-gray-500 uppercase tracking-wider mb-2 mt-4 px-1">Cancelados ({done.length})</p>
              {done.map(renderCard)}
            </>
          )}
          {filtered.length === 0 && (
            <p className="text-gray-500 text-center py-12">No se encontraron clientes</p>
          )}
        </>
      )}
    </div>
  )
}
