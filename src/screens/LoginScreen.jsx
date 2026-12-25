import { useState } from 'react'
import { supabase } from '../lib/supabase'

export default function LoginScreen({ onLogin }) {
  const [phone, setPhone] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    const cleaned = phone.replace(/\D/g, '').trim()
    if (!cleaned || cleaned.length < 8) {
      setError('Ingresa un número de teléfono válido')
      setLoading(false)
      return
    }

    try {
      const { data, error: sbError } = await supabase
        .from('customers')
        .select('customer, telefono, status, key, item_dec, item_cat, sell_price, pay_type')
        .eq('telefono', cleaned)
        .neq('status', 'Loss')

      if (sbError) throw sbError

      if (!data || data.length === 0) {
        setError('Número no encontrado. Contacta a ElectroUO.')
        setLoading(false)
        return
      }

      const name = data[0].customer
      onLogin({ name, phone: cleaned, records: data })
    } catch (err) {
      setError('Error al conectar. Intenta de nuevo.')
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col items-center justify-center px-6">
      {/* Logo */}
      <div className="mb-8 text-center">
        <div className="w-20 h-20 bg-brand-teal rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-brand-teal/20">
          <span className="text-3xl font-black text-white">E</span>
        </div>
        <h1 className="text-2xl font-bold text-white">ElectroUO</h1>
        <p className="text-gray-400 text-sm mt-1">Portal de Pagos</p>
      </div>

      {/* Card */}
      <div className="w-full bg-brand-card border border-brand-border rounded-2xl p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-white mb-1">Bienvenido</h2>
        <p className="text-gray-400 text-sm mb-6">Ingresa tu número de teléfono para ver tu cuenta</p>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2 block">
              Teléfono
            </label>
            <input
              type="tel"
              inputMode="numeric"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="84341865"
              className="w-full bg-brand-dark border border-brand-border rounded-xl px-4 py-3.5 text-white text-lg placeholder-gray-600 focus:outline-none focus:border-brand-teal transition-colors"
              autoFocus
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
            className="w-full bg-brand-teal text-white font-semibold py-3.5 rounded-xl transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"/>
                </svg>
                Verificando...
              </span>
            ) : 'Ingresar'}
          </button>
        </form>
      </div>

      <p className="text-gray-600 text-xs mt-8 text-center">
        ¿Problemas para ingresar?<br />Contacta a ElectroUO
      </p>
    </div>
  )
}
