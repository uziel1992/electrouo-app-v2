import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

function formatDate(dateStr) {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return d.toLocaleDateString('es-CR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

export default function AdminSinpe() {
  const [pending, setPending] = useState([])
  const [customers, setCustomers] = useState([])
  const [loading, setLoading] = useState(true)
  const [selected, setSelected] = useState(null) // sinpe row being matched
  const [matchSearch, setMatchSearch] = useState('')
  const [matchKey, setMatchKey] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [toast, setToast] = useState('')

  useEffect(() => { loadAll() }, [])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [{ data: sinpes }, { data: custs }] = await Promise.all([
        supabase.from('sinpe_pending').select('*').eq('validation', 'To register').order('date', { ascending: false }),
        supabase.from('customers').select('key, customer, telefono, item_dec, item_cat, pay_type, status').neq('status', 'Loss').neq('status', 'Done').order('customer')
      ])
      setPending(sinpes || [])
      setCustomers(custs || [])
    } catch (err) { console.error(err) }
    finally { setLoading(false) }
  }

  const showToast = (msg) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3000)
  }

  const handleConfirm = async () => {
    if (!selected || !matchKey) return
    setConfirming(true)
    try {
      const rec = customers.find(c => c.key === matchKey)
      if (!rec) throw new Error('Producto no encontrado')

      // Insert into log_payments
      const { error: payError } = await supabase.from('log_payments').insert({
        key: matchKey,
        date: selected.date,
        amount: selected.amount,
        pay_type: 'SINPE',
        details: `SINPE ${selected.reference || ''} - ${selected.sender || ''}`,
        customer: rec.customer,
        item_cat: rec.item_cat || '',
        item_dec: rec.item_dec || '',
      })
      if (payError) throw payError

      // Mark sinpe as Checked
      const { error: sinpeError } = await supabase
        .from('sinpe_pending')
        .update({ validation: 'Checked' })
        .eq('id', selected.id)
      if (sinpeError) throw sinpeError

      showToast('✅ Pago registrado')
      setSelected(null)
      setMatchKey('')
      setMatchSearch('')
      loadAll()
    } catch (err) {
      console.error(err)
      showToast('❌ Error al registrar')
    } finally {
      setConfirming(false)
    }
  }

  const handleSkip = async (sinpe) => {
    try {
      await supabase.from('sinpe_pending').update({ validation: 'Skipped' }).eq('id', sinpe.id)
      showToast('⏭️ SINPE omitido')
      loadAll()
    } catch (err) { console.error(err) }
  }

  const filteredCustomers = customers.filter(c =>
    c.customer.toLowerCase().includes(matchSearch.toLowerCase()) ||
    (c.telefono || '').includes(matchSearch) ||
    c.item_dec.toLowerCase().includes(matchSearch.toLowerCase())
  )

  return (
    <div className="px-4 pt-12 pb-6">
      {/* Toast */}
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 bg-brand-card border border-brand-border rounded-xl px-5 py-3 text-white text-sm font-medium shadow-xl z-50">
          {toast}
        </div>
      )}

      {/* Match modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/80 z-40 flex items-end justify-center px-4 pb-4">
          <div className="w-full max-w-md bg-brand-card border border-brand-border rounded-2xl p-5 shadow-2xl max-h-[80vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-white font-bold">Asignar SINPE</h3>
              <button onClick={() => { setSelected(null); setMatchKey(''); setMatchSearch('') }} className="text-gray-500 text-2xl">&times;</button>
            </div>

            {/* SINPE summary */}
            <div className="bg-brand-dark rounded-xl p-3 mb-4 text-sm">
              <div className="flex justify-between mb-1">
                <span className="text-gray-400">De:</span>
                <span className="text-white font-medium">{selected.sender}</span>
              </div>
              <div className="flex justify-between mb-1">
                <span className="text-gray-400">Monto:</span>
                <span className="text-green-400 font-bold">₡{parseFloat(selected.amount).toLocaleString('es-CR', {maximumFractionDigits:0})}</span>
              </div>
              <div className="flex justify-between mb-1">
                <span className="text-gray-400">Fecha:</span>
                <span className="text-white">{formatDate(selected.date)}</span>
              </div>
              {selected.reference && (
                <div className="flex justify-between">
                  <span className="text-gray-400">Ref:</span>
                  <span className="text-gray-300 text-xs">{selected.reference}</span>
                </div>
              )}
            </div>

            {/* Search customer/product */}
            <input
              type="text"
              value={matchSearch}
              onChange={e => { setMatchSearch(e.target.value); setMatchKey('') }}
              placeholder="Buscar cliente o producto..."
              className="w-full bg-brand-dark border border-brand-border rounded-xl px-4 py-2.5 text-white text-sm placeholder-gray-600 focus:outline-none focus:border-brand-teal mb-3"
              autoFocus
            />

            <div className="space-y-1.5 max-h-48 overflow-y-auto mb-4">
              {filteredCustomers.slice(0, 20).map(c => (
                <button
                  key={c.key}
                  onClick={() => setMatchKey(c.key)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all ${
                    matchKey === c.key
                      ? 'bg-brand-teal text-white'
                      : 'bg-brand-dark border border-brand-border text-gray-300'
                  }`}
                >
                  <p className="font-medium">{c.customer}</p>
                  <p className={`text-xs mt-0.5 ${matchKey === c.key ? 'text-teal-100' : 'text-gray-500'}`}>{c.item_dec}</p>
                </button>
              ))}
              {filteredCustomers.length === 0 && (
                <p className="text-gray-500 text-sm text-center py-4">No se encontraron resultados</p>
              )}
            </div>

            <button
              onClick={handleConfirm}
              disabled={!matchKey || confirming}
              className="w-full bg-brand-teal text-white font-bold py-3 rounded-xl disabled:opacity-40 active:scale-95 transition-transform"
            >
              {confirming ? 'Registrando...' : '✓ Confirmar y registrar pago'}
            </button>
          </div>
        </div>
      )}

      <h1 className="text-2xl font-bold text-white mb-1">SINPE Pendientes</h1>
      <p className="text-gray-500 text-sm mb-5">
        {loading ? '...' : `${pending.length} sin asignar`}
      </p>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-24 bg-brand-card rounded-2xl animate-pulse" />)}
        </div>
      ) : pending.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-4xl mb-3">🎉</p>
          <p className="text-white font-semibold">¡Todo asignado!</p>
          <p className="text-gray-400 text-sm mt-1">No hay SINPEs pendientes</p>
        </div>
      ) : (
        <div className="space-y-3">
          {pending.map(s => (
            <div key={s.id} className="bg-brand-card border border-brand-border rounded-2xl p-4">
              <div className="flex justify-between items-start mb-2">
                <div className="flex-1 pr-3">
                  <p className="text-white font-semibold text-sm">{s.sender || 'Sin nombre'}</p>
                  <p className="text-gray-500 text-xs mt-0.5">{s.entidad || ''} · {formatDate(s.date)}</p>
                  {s.motivo && <p className="text-gray-500 text-xs mt-0.5 italic">"{s.motivo}"</p>}
                </div>
                <span className="text-green-400 font-bold text-lg whitespace-nowrap">
                  ₡{parseFloat(s.amount).toLocaleString('es-CR', {maximumFractionDigits:0})}
                </span>
              </div>
              <div className="flex gap-2 mt-3">
                <button
                  onClick={() => { setSelected(s); setMatchSearch('') }}
                  className="flex-1 bg-brand-teal text-white text-sm font-semibold py-2 rounded-xl active:scale-95 transition-transform"
                >
                  📱 Asignar
                </button>
                <button
                  onClick={() => handleSkip(s)}
                  className="px-4 bg-brand-dark border border-brand-border text-gray-400 text-sm py-2 rounded-xl active:scale-95 transition-transform"
                >
                  Omitir
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
