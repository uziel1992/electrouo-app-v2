import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function AdminRegisterPayment({ customer, onClose, onSuccess }) {
  const [selectedKey, setSelectedKey] = useState(customer.records[0]?.key || '')
  const [amount, setAmount] = useState('')
  const [payType, setPayType] = useState('SINPE')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [details, setDetails] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const activeRecords = customer.records.filter(r => r.status === 'In progress')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    const amt = parseFloat(amount.replace(/,/g, ''))
    if (!amt || amt <= 0) { setError('Monto inválido'); return }
    if (!selectedKey) { setError('Selecciona un producto'); return }

    const rec = customer.records.find(r => r.key === selectedKey)
    if (!rec) { setError('Producto no encontrado'); return }

    setLoading(true)
    try {
      const { error: sbError } = await supabase
        .from('log_payments')
        .insert({
          key: selectedKey,
          date: date,
          amount: amt,
          pay_type: payType,
          details: details || `Pago ${payType}`,
          customer: customer.name,
          item_cat: rec.item_cat || '',
          item_dec: rec.item_dec || '',
        })

      if (sbError) throw sbError
      onSuccess()
    } catch (err) {
      console.error(err)
      setError('Error al registrar. Intenta de nuevo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-end justify-center px-4 pb-4">
      <div className="w-full max-w-md bg-brand-card border border-brand-border rounded-2xl p-5 shadow-2xl">
        <div className="flex justify-between items-center mb-5">
          <h2 className="text-white font-bold text-lg">Registrar Pago</h2>
          <button onClick={onClose} className="text-gray-500 text-2xl leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Product selector */}
          <div>
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-1.5 block">Producto</label>
            <select
              value={selectedKey}
              onChange={e => setSelectedKey(e.target.value)}
              className="w-full bg-brand-dark border border-brand-border rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-brand-teal"
            >
              {activeRecords.map(r => (
                <option key={r.key} value={r.key}>{r.item_dec}</option>
              ))}
            </select>
          </div>

          {/* Amount */}
          <div>
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-1.5 block">Monto (₡)</label>
            <input
              type="number"
              inputMode="numeric"
              value={amount}
              onChange={e => setAmount(e.target.value)}
              placeholder="50000"
              className="w-full bg-brand-dark border border-brand-border rounded-xl px-4 py-3 text-white text-lg focus:outline-none focus:border-brand-teal"
            />
          </div>

          {/* Pay type */}
          <div>
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-1.5 block">Tipo de pago</label>
            <div className="grid grid-cols-3 gap-2">
              {['SINPE', 'Efectivo', 'Transferencia'].map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setPayType(t)}
                  className={`py-2.5 rounded-xl text-sm font-medium transition-all ${
                    payType === t
                      ? 'bg-brand-teal text-white'
                      : 'bg-brand-dark border border-brand-border text-gray-400'
                  }`}
                >
                  {t === 'SINPE' ? '📱' : t === 'Efectivo' ? '💵' : '🏦'} {t}
                </button>
              ))}
            </div>
          </div>

          {/* Date */}
          <div>
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-1.5 block">Fecha</label>
            <input
              type="date"
              value={date}
              onChange={e => setDate(e.target.value)}
              className="w-full bg-brand-dark border border-brand-border rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-brand-teal"
            />
          </div>

          {/* Details (optional) */}
          <div>
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-1.5 block">Referencia (opcional)</label>
            <input
              type="text"
              value={details}
              onChange={e => setDetails(e.target.value)}
              placeholder="Número de SINPE, nota..."
              className="w-full bg-brand-dark border border-brand-border rounded-xl px-4 py-3 text-white text-sm focus:outline-none focus:border-brand-teal"
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-brand-teal text-white font-bold py-3.5 rounded-xl transition-all active:scale-95 disabled:opacity-50"
          >
            {loading ? 'Registrando...' : '✓ Registrar Pago'}
          </button>
        </form>
      </div>
    </div>
  )
}
