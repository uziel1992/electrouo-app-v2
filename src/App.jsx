import { useState, useEffect } from 'react'
import LoginScreen from './screens/LoginScreen'
import HomeScreen from './screens/HomeScreen'
import ProductsScreen from './screens/ProductsScreen'
import HistoryScreen from './screens/HistoryScreen'
import BottomNav from './components/BottomNav'

export default function App() {
  const [customer, setCustomer] = useState(() => {
    const saved = localStorage.getItem('electrouo_customer')
    return saved ? JSON.parse(saved) : null
  })
  const [activeTab, setActiveTab] = useState('home')

  useEffect(() => {
    if (customer) {
      localStorage.setItem('electrouo_customer', JSON.stringify(customer))
    } else {
      localStorage.removeItem('electrouo_customer')
    }
  }, [customer])

  const handleLogout = () => {
    setCustomer(null)
    setActiveTab('home')
  }

  if (!customer) {
    return <LoginScreen onLogin={setCustomer} />
  }

  return (
    <div className="min-h-screen bg-brand-dark flex flex-col max-w-md mx-auto relative">
      <div className="flex-1 overflow-y-auto pb-20">
        {activeTab === 'home' && (
          <HomeScreen customer={customer} onLogout={handleLogout} />
        )}
        {activeTab === 'products' && (
          <ProductsScreen customer={customer} />
        )}
        {activeTab === 'history' && (
          <HistoryScreen customer={customer} />
        )}
      </div>
      <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  )
}
