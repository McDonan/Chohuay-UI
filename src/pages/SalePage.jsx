import { useState, useRef, useCallback } from 'react'
import Layout from '../components/Layout'
import { api } from '../lib/api'
import { isOwner } from '../lib/auth'

const GREEN = '#1D9E75'
// Phone number must be 9-10 digits (Thai format, no spaces or dashes)
const PHONE_VALIDATION_PATTERN = /^\d{9,10}$/
const CREATE_CUSTOMER_INPUT_STYLE_OVERRIDES = {
  border: '1px solid #E0E0D8',
  borderRadius: 8,
  padding: 10,
  marginBottom: 0,
}

export default function SalePage() {
  const [search, setSearch] = useState('')
  const [results, setResults] = useState([])
  const [cart, setCart] = useState([])
  const [customer, setCustomer] = useState(null)
  const [customers, setCustomers] = useState([])
  const [showCustomerPicker, setShowCustomerPicker] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(null)
  const [error, setError] = useState('')
  const [showCreateCustomer, setShowCreateCustomer] = useState(false)
  const [newCustomer, setNewCustomer] = useState({ name: '', phone: '' })
  const [createCustomerLoading, setCreateCustomerLoading] = useState(false)
  const [createCustomerError, setCreateCustomerError] = useState('')
  const searchTimer = useRef(null)
  const [isCredit, setIsCredit] = useState(false)

  // Optimize input handler to avoid new object spreads on every keystroke
  const handleNewCustomerChange = useCallback((field) => (e) => {
    setNewCustomer(prev => ({ ...prev, [field]: e.target.value }))
  }, [])

  // Utility to reset the create customer modal state
  const resetCreateCustomerForm = useCallback(() => {
    setShowCreateCustomer(false)
    setCreateCustomerError('')
    setNewCustomer({ name: '', phone: '' })
  }, [])

  // Quick access items (no barcode products)
  const quickItems = ['ยาเส้น', 'ใบจาก', 'บุหรี่', 'เหล้าขาว', 'พริก', 'มะนาว']

  const handleSearch = (val) => {
    setSearch(val)
    clearTimeout(searchTimer.current)
    if (!val.trim()) return setResults([])
    searchTimer.current = setTimeout(async () => {
      try {
        const data = await api.getProducts(val)
        setResults(data.slice(0, 6))
      } catch {}
    }, 300)
  }

  const handleBarcodeScan = async (barcode) => {
    try {
      const product = await api.getProductByBarcode(barcode)
      addToCart(product)
    } catch {
      setError('ไม่พบสินค้าจาก barcode นี้')
    }
  }

  const addToCart = async (product) => {
    setResults([])
    setSearch('')
    const existing = cart.find(c => c.product_id === product.id)
    const newQty = (existing?.qty || 0) + 1

    // check bundle price
    let unitPrice = Number(product.sell_price)
    let bundleRuleId = null
    try {
      const bp = await api.checkBundlePrice(product.id, newQty)
      if (bp.has_bundle) {
        unitPrice = bp.unit_price
        bundleRuleId = bp.bundle_rule_id
      }
    } catch {}

    if (existing) {
      setCart(cart.map(c => c.product_id === product.id
        ? { ...c, qty: newQty, unit_price: unitPrice, bundle_rule_id: bundleRuleId }
        : c
      ))
    } else {
      setCart([...cart, {
        product_id: product.id,
        name: product.name,
        sell_unit: product.sell_unit,
        qty: 1,
        unit_price: unitPrice,
        unit_cost: Number(product.cost_price || 0),
        bundle_rule_id: bundleRuleId,
      }])
    }
  }

  const changeQty = async (productId, delta) => {
    const item = cart.find(c => c.product_id === productId)
    if (!item) return
    const newQty = item.qty + delta
    if (newQty <= 0) return setCart(cart.filter(c => c.product_id !== productId))

    // re-check bundle
    let unitPrice = item.unit_price
    let bundleRuleId = item.bundle_rule_id
    try {
      const bp = await api.checkBundlePrice(productId, newQty)
      unitPrice = bp.has_bundle ? bp.unit_price : (await api.getProducts('', null)).find(p => p.id === productId)?.sell_price || unitPrice
      bundleRuleId = bp.has_bundle ? bp.bundle_rule_id : null
    } catch {}

    setCart(cart.map(c => c.product_id === productId
      ? { ...c, qty: newQty, unit_price: unitPrice, bundle_rule_id: bundleRuleId }
      : c
    ))
  }

  const loadCustomers = async () => {
    const data = await api.getCustomers()
    setCustomers(data)
    setShowCustomerPicker(true)
  }

  const handleCreateCustomer = async () => {
    const name = newCustomer.name.trim()
    const phone = newCustomer.phone.trim()

    if (!name) {
      setCreateCustomerError('กรุณากรอกชื่อลูกค้า')
      return
    }

    if (phone && !PHONE_VALIDATION_PATTERN.test(phone)) {
      setCreateCustomerError('กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (ตัวเลข 9-10 หลัก ไม่ต้องมีเครื่องหมาย)')
      return
    }

    setCreateCustomerLoading(true)
    setCreateCustomerError('')
    try {
      const created = await api.createCustomer({ name, phone })
      setCustomers(prev => [created, ...prev])
      setCustomer(created)
      resetCreateCustomerForm()
      setShowCustomerPicker(false) // Fix: close picker if open after creation

    } catch (e) {
      console.error('Failed to create customer:', e)
      const message = e instanceof Error && e.message
        ? e.message
        : 'ไม่สามารถสร้างลูกค้าได้ กรุณาลองใหม่อีกครั้ง'
      setCreateCustomerError(message)
    } finally {
      setCreateCustomerLoading(false)
    }
  }

  const total = cart.reduce((sum, c) => sum + c.unit_price * c.qty, 0)

  const handleCheckout = async (credit) => {
    if (cart.length === 0) return setError('ยังไม่มีสินค้าในตะกร้า')
    if (credit && !customer) {
      await loadCustomers()
      setIsCredit(true)
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await api.createSale({
        customer_id: customer?.id || null,
        is_credit: credit,
        payment_method: paymentMethod,
        items: cart.map(c => ({
          product_id: c.product_id,
          qty: c.qty,
          unit_price: c.unit_price,
          unit_cost: c.unit_cost,
          bundle_rule_id: c.bundle_rule_id,
        })),
      })
      setSuccess({ total: res.total_amount, profit: res.profit })
      setCart([])
      setCustomer(null)
      setIsCredit(false)
    } catch (e) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const fmt = (n) => Number(n || 0).toLocaleString('th-TH')

  if (success) return (
    <Layout title="ขายสินค้า">
      <div style={styles.successBox}>
        <div style={{ fontSize: 64 }}>✅</div>
        <div style={styles.successTitle}>ขายสำเร็จ!</div>
        <div style={styles.successAmt}>฿{fmt(success.total)}</div>
        <div style={{ color: '#666', fontSize: 14 }}>กำไร ฿{fmt(success.profit)}</div>
        <button style={styles.successBtn} onClick={() => setSuccess(null)}>ขายต่อ</button>
      </div>
    </Layout>
  )

  return (
    <Layout title="ขายสินค้า">
      {/* Search bar */}
      <div style={styles.searchBar}>
        <span style={{ fontSize: 18, color: '#999' }}>🔍</span>
        <input
          style={styles.searchInput}
          placeholder="ค้นหาสินค้า..."
          value={search}
          onChange={e => handleSearch(e.target.value)}
        />
        <button style={styles.scanBtn} onClick={() => {
          const barcode = prompt('กรอก Barcode:')
          if (barcode) handleBarcodeScan(barcode)
        }}>📷</button>
      </div>

      {/* Search results */}
      {results.length > 0 && (
        <div style={styles.resultList}>
          {results.map(p => (
            <button key={p.id} style={styles.resultItem} onClick={() => addToCart(p)}>
              <div style={{ fontSize: 14, fontWeight: 600 }}>{p.name}</div>
              <div style={{ fontSize: 12, color: '#888' }}>฿{fmt(p.sell_price)} / {p.sell_unit} • สต๊อก {p.stock_qty}</div>
            </button>
          ))}
        </div>
      )}

      {/* Quick chips */}
      <div style={styles.quickRow}>
        {quickItems.map(name => (
          <button key={name} style={styles.chip} onClick={() => handleSearch(name)}>{name}</button>
        ))}
      </div>

      {/* Cart */}
      {cart.length === 0 ? (
        <div style={styles.emptyCart}>
          <div style={{ fontSize: 48 }}>🛒</div>
          <div style={{ color: '#999', marginTop: 8 }}>ยังไม่มีสินค้า</div>
          <div style={{ color: '#bbb', fontSize: 13 }}>ค้นหาหรือกดปุ่มลัดด้านบน</div>
        </div>
      ) : (
        <div style={styles.cartBox}>
          {cart.map(item => (
            <div key={item.product_id} style={styles.cartItem}>
              <div style={{ flex: 1 }}>
                <div style={styles.cartName}>{item.name}</div>
                <div style={styles.cartSub}>
                  {item.bundle_rule_id ? '🏷️ ราคา bundle' : item.sell_unit}
                  {' • ฿'}{item.unit_price.toFixed(2)}/หน่วย
                </div>
              </div>
              <div style={styles.qtyCtrl}>
                <button style={styles.qtyBtn} onClick={() => changeQty(item.product_id, -1)}>−</button>
                <span style={styles.qtyNum}>{item.qty}</span>
                <button style={styles.qtyBtn} onClick={() => changeQty(item.product_id, +1)}>+</button>
              </div>
              <div style={styles.cartPrice}>฿{fmt(item.unit_price * item.qty)}</div>
            </div>
          ))}
        </div>
      )}

      {error && <div style={styles.errorBox}>{error}</div>}

      {/* Checkout */}
      {cart.length > 0 && (
        <div style={styles.checkoutBox}>
          {/* Payment method */}
          <div style={styles.payMethodRow}>
            {['cash', 'qr'].map(m => (
              <button key={m} style={{ ...styles.payMethodBtn, ...(paymentMethod === m ? styles.payMethodActive : {}) }}
                onClick={() => setPaymentMethod(m)}>
                {m === 'cash' ? '💵 เงินสด' : '📱 สแกน QR'}
              </button>
            ))}
          </div>

          {/* Customer (for credit) */}
          {customer && (
            <div style={styles.customerTag}>
              👤 {customer.name}
              <button style={styles.removeCustomer} onClick={() => setCustomer(null)}>✕</button>
            </div>
          )}

          <div style={styles.totalRow}>
            <span style={{ color: '#666' }}>รวม {cart.length} รายการ</span>
            <span style={styles.totalAmt}>฿{fmt(total)}</span>
          </div>

          <div style={styles.payBtnRow}>
            <button
              style={styles.btnCash}
              onClick={() => handleCheckout(false)}
              disabled={loading}
            >
              {loading ? '...' : '✅ ชำระเงิน'}
            </button>
            {isOwner() && (
              <button
                style={styles.btnCredit}
                onClick={() => handleCheckout(true)}
                disabled={loading}
              >
                📝 ติดหนี้
              </button>
            )}
          </div>
        </div>
      )}

      {/* Customer picker modal */}
      {showCustomerPicker && (
        <div style={styles.modal}>
          <div style={styles.modalBox}>
            <div style={styles.modalTitle}>เลือกลูกค้า</div>
            {customers.map(c => (
              <button key={c.id} style={styles.modalItem} onClick={() => {
                setCustomer(c)
                setShowCustomerPicker(false)
                setIsCredit(false) // Reset credit state after picking customer
              }}>
                {c.name}
                {c.phone && <span style={{ color: '#999', fontSize: 12 }}> • {c.phone}</span>}
              </button>
            ))}
            <button style={{ ...styles.modalItem, color: GREEN, fontWeight: 600 }} onClick={() => setShowCreateCustomer(true)}>
              + เพิ่มลูกค้าใหม่
            </button>
            <button style={styles.modalCancel} onClick={() => { setShowCustomerPicker(false); setIsCredit(false) }}>
              ยกเลิก
            </button>
          </div>
        </div>
      )}

      {/* Create customer modal */}
      {showCreateCustomer && (
        <div style={styles.modal}>
          <div style={styles.modalBox}>
            <div style={styles.modalTitle}>เพิ่มลูกค้าใหม่</div>
            <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
              <input
                style={{ ...styles.searchInput, ...CREATE_CUSTOMER_INPUT_STYLE_OVERRIDES }}
                placeholder="ชื่อลูกค้า"
                value={newCustomer.name}
                onChange={handleNewCustomerChange('name')}
                autoFocus
              />
              <input
                type="tel"

                style={{ ...styles.searchInput, ...CREATE_CUSTOMER_INPUT_STYLE_OVERRIDES }}
                placeholder="เบอร์โทร (ไม่บังคับ)"
                value={newCustomer.phone}
                onChange={handleNewCustomerChange('phone')}
              />
            </div>
            {createCustomerError && <div style={{ color: '#C0392B', marginBottom: 8 }}>{createCustomerError}</div>}
            <div style={{ display: 'flex', gap: 10, marginBottom: 8 }}>
              <button
                style={{ ...styles.btnCash, flex: 1, marginBottom: 0, opacity: createCustomerLoading ? 0.7 : 1 }}
                onClick={handleCreateCustomer}
                disabled={createCustomerLoading}
              >
                {createCustomerLoading ? 'กำลังบันทึก...' : 'บันทึก'}
              </button>
              <button
                style={{ ...styles.modalCancel, flex: 1, marginTop: 0 }}
                onClick={resetCreateCustomerForm}
              >
                ยกเลิก
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  )
}

const styles = {
  searchBar: {
    display: 'flex', alignItems: 'center', gap: 8,
    background: 'white', borderRadius: 12, padding: '10px 14px',
    border: '1px solid #E8E8E0', marginBottom: 10,
  },
  searchInput: { flex: 1, border: 'none', outline: 'none', fontSize: 15, fontFamily: "'Sarabun', sans-serif" },
  scanBtn: { background: 'none', border: 'none', fontSize: 20, cursor: 'pointer' },
  resultList: {
    background: 'white', border: '1px solid #E8E8E0', borderRadius: 12,
    overflow: 'hidden', marginBottom: 10,
  },
  resultItem: {
    width: '100%', background: 'none', border: 'none', borderTop: '1px solid #F0F0EC',
    padding: '10px 14px', cursor: 'pointer', textAlign: 'left',
    fontFamily: "'Sarabun', sans-serif",
  },
  quickRow: { display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4, marginBottom: 12 },
  chip: {
    background: '#E1F5EE', color: '#0F6E56', border: 'none',
    borderRadius: 20, padding: '6px 14px', fontSize: 13, fontWeight: 500,
    whiteSpace: 'nowrap', cursor: 'pointer', fontFamily: "'Sarabun', sans-serif",
  },
  emptyCart: {
    textAlign: 'center', padding: '40px 0', color: '#999',
  },
  cartBox: { background: 'white', borderRadius: 14, border: '1px solid #EEEEE8', overflow: 'hidden', marginBottom: 12 },
  cartItem: {
    display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px',
    borderTop: '1px solid #F5F5F0',
  },
  cartName: { fontSize: 14, fontWeight: 600, color: '#1A1A1A' },
  cartSub: { fontSize: 12, color: '#999', marginTop: 2 },
  qtyCtrl: { display: 'flex', alignItems: 'center', gap: 6 },
  qtyBtn: {
    width: 32, height: 32, borderRadius: '50%', border: '1px solid #E0E0D8',
    background: '#F5F5F0', fontSize: 20, cursor: 'pointer', lineHeight: 1,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  qtyNum: { fontSize: 15, fontWeight: 600, minWidth: 24, textAlign: 'center' },
  cartPrice: { fontSize: 14, fontWeight: 700, color: GREEN, minWidth: 56, textAlign: 'right' },
  errorBox: { background: '#FEECEC', color: '#C0392B', borderRadius: 10, padding: '10px 14px', fontSize: 14, marginBottom: 10 },
  checkoutBox: { background: 'white', borderRadius: 14, border: '1px solid #EEEEE8', padding: 14 },
  payMethodRow: { display: 'flex', gap: 8, marginBottom: 10 },
  payMethodBtn: {
    flex: 1, padding: '8px 0', borderRadius: 10, border: '1px solid #E0E0D8',
    background: '#F5F5F0', fontSize: 14, cursor: 'pointer', fontFamily: "'Sarabun', sans-serif",
  },
  payMethodActive: { background: '#E1F5EE', border: '1px solid #1D9E75', color: GREEN, fontWeight: 600 },
  customerTag: {
    background: '#FFF7E6', border: '1px solid #FBBF24', borderRadius: 8,
    padding: '6px 12px', fontSize: 13, marginBottom: 8,
    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
  },
  removeCustomer: { background: 'none', border: 'none', cursor: 'pointer', color: '#999' },
  totalRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 },
  totalAmt: { fontSize: 26, fontWeight: 700, color: '#1A1A1A' },
  payBtnRow: { display: 'flex', gap: 10 },
  btnCash: {
    flex: 2, background: GREEN, color: 'white', border: 'none',
    borderRadius: 12, padding: '14px 0', fontSize: 16, fontWeight: 600,
    cursor: 'pointer', fontFamily: "'Sarabun', sans-serif",
  },
  btnCredit: {
    flex: 1, background: '#FFF7E6', color: '#D97706', border: '1px solid #FBBF24',
    borderRadius: 12, padding: '14px 0', fontSize: 15, fontWeight: 600,
    cursor: 'pointer', fontFamily: "'Sarabun', sans-serif",
  },
  successBox: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', height: '70vh', gap: 12, textAlign: 'center',
  },
  successTitle: { fontSize: 24, fontWeight: 700 },
  successAmt: { fontSize: 40, fontWeight: 700, color: GREEN },
  successBtn: {
    background: GREEN, color: 'white', border: 'none',
    borderRadius: 12, padding: '14px 48px', fontSize: 16, fontWeight: 600,
    cursor: 'pointer', marginTop: 8, fontFamily: "'Sarabun', sans-serif",
  },
  modal: {
    position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)',
    display: 'flex', alignItems: 'flex-end', zIndex: 100,
  },
  modalBox: {
    background: 'white', width: '100%', borderRadius: '16px 16px 0 0',
    padding: 20, maxHeight: '70vh', overflowY: 'auto',
  },
  modalTitle: { fontSize: 17, fontWeight: 700, marginBottom: 12 },
  modalItem: {
    width: '100%', background: 'none', border: 'none', borderTop: '1px solid #F0F0EC',
    padding: '12px 0', cursor: 'pointer', textAlign: 'left',
    fontSize: 15, fontFamily: "'Sarabun', sans-serif",
  },
  modalCancel: {
    width: '100%', background: '#F5F5F0', border: 'none', borderRadius: 12,
    padding: '12px 0', fontSize: 15, cursor: 'pointer', marginTop: 12,
    fontFamily: "'Sarabun', sans-serif", color: '#666',
  },
}