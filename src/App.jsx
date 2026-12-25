import { useState, useEffect } from 'react'
import LoginScreen from './screens/LoginScreen'
import HomeScreen from './screens/HomeScreen'
import ProductsScreen from './screens/ProductsScreen'
import HistoryScreen from './screens/HistoryScreen'
import BottomNav from './components/BottomNav'
import AdminLoginScreen from './screens/AdminLoginScreen'
import AdminCustomerList from './screens/AdminCustomerList'
import AdminCustomerDetail from './screens/AdminCustomerDetail'
import AdminSinpe from './screens/AdminSinpe'
import AdminNav from './components/AdminNav'

export default function App() {
  const [customer, setCustomer] = useState(() => {
    const saved = localStorage.getItem('electrouo_customer')
    return saved ? JSON.parse(saved) : null
  })
  const [activeTab, setActiveTab] = useState('home')
  const [isAdmin, setIsAdmin] = useState(() => {
    return localStorage.getItem('electrouo_admin') === 'true'
  })
  const [adminView, setAdminView] = useState('list') // 'list' | 'detail'
  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [adminTab, setAdminTab] = useState('customers') // 'customers' | 'sinpe'

  // Check for ?admin= URL param on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get('admin') === 'electrouo2026') {
      setIsAdmin(true)
      localStorage.setItem('electrouo_admin', 'true')
    }
  }, [])

  useEffect(() => {
    if (customer) {
      localStorage.setItem('electrouo_customer', JSON.stringify(customer))
    } else {
      localStorage.removeItem('electrouo_customer')
    }
  }, [customer])

  const handleLogout = () => {
    setCustomer(null)
    setIsAdmin(false)
    setActiveTab('home')
    setAdminView('list')
    setSelectedCustomer(null)
    localStorage.removeItem('electrouo_customer')
    localStorage.removeItem('electrouo_admin')
  }

  const handleAdminLogin = () => {
    setIsAdmin(true)
    localStorage.setItem('electrouo_admin', 'true')
  }

  const handleSelectCustomer = (c) => {
    setSelectedCustomer(c)
    setAdminView('detail')
  }

  // --- ADMIN FLOW ---
  const isAdminRoute = window.location.hash === '#admin' ||
    new URLSearchParams(window.location.search).has('admin')

  if (isAdminRoute || isAdmin) {
    if (!isAdmin) {
      return <AdminLoginScreen onLogin={handleAdminLogin} />
    }

    // Detail view (no nav)
    if (adminView === 'detail' && selectedCustomer) {
      return (
        <div className="min-h-screen bg-brand-dark flex flex-col max-w-md mx-auto">
          <div className="flex-1 overflow-y-auto pb-6">
            <AdminCustomerDetail
              customer={selectedCustomer}
              onBack={() => setAdminView('list')}
            />
          </div>
        </div>
      )
    }

    // Main admin with tabs
    return (
      <div className="min-h-screen bg-brand-dark flex flex-col max-w-md mx-auto relative">
        <div className="flex-1 overflow-y-auto pb-20">
          {adminTab === 'customers' && (
            <AdminCustomerList
              onSelect={handleSelectCustomer}
              onLogout={handleLogout}
            />
          )}
          {adminTab === 'sinpe' && <AdminSinpe />}
        </div>
        <AdminNav activeTab={adminTab} onTabChange={setAdminTab} />
      </div>
    )
  }

  // --- CUSTOMER FLOW ---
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
