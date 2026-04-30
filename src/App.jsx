import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { isLoggedIn } from './lib/auth'

import LoginPage    from './pages/LoginPage'
import HomePage     from './pages/HomePage'
import SalePage     from './pages/SalePage'
import StockPage    from './pages/StockPage'
import DebtPage     from './pages/DebtPage'
import ReportsPage  from './pages/ReportsPage'
import ProductsPage from './pages/ProductsPage'
import ServicesPage from './pages/ServicesPage'

function PrivateRoute({ children }) {
  return isLoggedIn() ? children : <Navigate to="/login" replace />
}

function OwnerRoute({ children }) {
  const role = localStorage.getItem('role')
  if (!isLoggedIn()) return <Navigate to="/login" replace />
  if (role !== 'owner') return <Navigate to="/" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route path="/" element={<PrivateRoute><HomePage /></PrivateRoute>} />
        <Route path="/sale" element={<PrivateRoute><SalePage /></PrivateRoute>} />
        <Route path="/stock" element={<PrivateRoute><StockPage /></PrivateRoute>} />
        <Route path="/debt" element={<PrivateRoute><DebtPage /></PrivateRoute>} />
        <Route path="/services" element={<PrivateRoute><ServicesPage /></PrivateRoute>} />

        {/* Owner only */}
        <Route path="/reports"  element={<OwnerRoute><ReportsPage /></OwnerRoute>} />
        <Route path="/products" element={<OwnerRoute><ProductsPage /></OwnerRoute>} />

        {/* fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
