const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

function getToken() {
  return localStorage.getItem('token')
}

async function request(method, path, body = null) {
  const headers = { 'Content-Type': 'application/json' }
  const token = getToken()
  if (token) headers['Authorization'] = `Bearer ${token}`

  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : null,
  })

  if (res.status === 401) {
    localStorage.removeItem('token')
    window.location.href = '/login'
    return
  }

  const data = await res.json()
  if (!res.ok) throw new Error(data.detail || 'เกิดข้อผิดพลาด')
  return data
}

export const api = {
  // Auth
  login: (pin) => request('POST', '/auth/login', { pin }),

  // Products
  getProducts: (search, category_id) => {
    const params = new URLSearchParams()
    if (search) params.append('search', search)
    if (category_id) params.append('category_id', category_id)
    return request('GET', `/products/?${params}`)
  },
  getProductByBarcode: (barcode) => request('GET', `/products/search-barcode/${barcode}`),
  createProduct: (data) => request('POST', '/products/', data),
  updateProduct: (id, data) => request('PATCH', `/products/${id}`, data),
  deleteProduct: (id) => request('DELETE', `/products/${id}`),
  getBundles: (productId) => request('GET', `/products/${productId}/bundles`),
  addBundle: (productId, data) => request('POST', `/products/${productId}/bundles`, data),
  deleteBundle: (productId, ruleId) => request('DELETE', `/products/${productId}/bundles/${ruleId}`),
  checkBundlePrice: (productId, qty) => request('GET', `/sales/bundle-price/${productId}?qty=${qty}`),

  // Stock
  getStock: () => request('GET', '/stock/'),
  restock: (data) => request('POST', '/stock/restock', data),
  getPurchaseHistory: (productId) => request('GET', `/stock/purchase-history/${productId}`),

  // Sales
  createSale: (data) => request('POST', '/sales/', data),
  cancelSale: (id) => request('DELETE', `/sales/${id}`),

  // Customers
  getCustomers: (search) => {
    const params = new URLSearchParams()
    if (search) params.append('search', search)
    return request('GET', `/customers/?${params}`)
  },
  createCustomer: (data) => request('POST', '/customers/', data),
  updateCustomer: (id, data) => request('PATCH', `/customers/${id}`, data),

  // Debt
  getDebtOverview: () => request('GET', '/debt/overview'),
  getCustomerDebt: (customerId) => request('GET', `/debt/customer/${customerId}`),
  payDebt: (data) => request('POST', '/debt/payment', data),

  // Services
  getServices: () => request('GET', '/services/'),
  createService: (data) => request('POST', '/services/', data),

  // Reports
  getDailyReport: (start, end) => {
    const params = new URLSearchParams()
    if (start) params.append('start', start)
    if (end) params.append('end', end)
    return request('GET', `/reports/daily?${params}`)
  },
  getLowStock: () => request('GET', '/reports/low-stock'),
  getTopProducts: (days = 7) => request('GET', `/reports/top-products?days=${days}`),
}
