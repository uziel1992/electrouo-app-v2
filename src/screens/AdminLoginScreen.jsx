import { useState, useEffect } from 'react'

const ADMIN_PIN = '646764'
const ADMIN_URL_KEY = 'electrouo2026'

export default function AdminLoginScreen({ onLogin }) {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    // URL bypass: ?admin=electrouo2026
    const params = new URLSearchParams(window.location.search)
    if (params.get('admin') === ADMIN_URL_KEY) {
      onLogin()
    }
  }, [])

  const handleSubmit = (e) => {
    e.preventDefault()
    if (pin === ADMIN_PIN) {
      onLogin()
    } else {
      setError('PIN incorrecto')
      setPin('')
    }
  }

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col items-center justify-center px-6">
      <div className="mb-8 text-center">
        <div className="w-20 h-20 bg-brand-gold/20 border border-brand-gold/40 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <span className="text-3xl">🔐</span>
        </div>
        <h1 className="text-2xl font-bold text-white">ElectroUO</h1>
        <p className="text-brand-gold text-sm mt-1 font-medium">Panel Admin</p>
      </div>

      <div className="w-full bg-brand-card border border-brand-border rounded-2xl p-6 shadow-xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-2 block">
              PIN de acceso
            </label>
            <input
              type="password"
              inputMode="numeric"
              value={pin}
              onChange={e => { setPin(e.target.value); setError('') }}
              placeholder="······"
              maxLength={8}
              className="w-full bg-brand-dark border border-brand-border rounded-xl px-4 py-3.5 text-white text-xl text-center tracking-widest placeholder-gray-600 focus:outline-none focus:border-brand-gold transition-colors"
              autoFocus
            />
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/30 rounded-xl px-4 py-3 text-red-400 text-sm text-center">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full bg-brand-gold text-black font-bold py-3.5 rounded-xl transition-all active:scale-95"
          >
            Entrar
          </button>
        </form>
      </div>
    </div>
  )
}
