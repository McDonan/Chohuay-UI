import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { api } from '../lib/api'

const GREEN = '#1D9E75'

const PRODUCT_TYPES = [
  { value: 'unit',         label: '📦 ชิ้น/ห่อ (unit)' },
  { value: 'bulk_weight',  label: '⚖️ แบ่งขายตามน้ำหนัก' },
  { value: 'farm',         label: '🌿 ของจากสวน' },
]

const SOURCES = [
  { value: 'makro',       label: '🏪 แมคโคร' },
  { value: 'super_cheap', label: '🏬 ซูปเปอร์ชีฟ' },
  { value: 'market',      label: '🧺 ตลาด' },
  { value: 'delivery',    label: '🚚 รถส่งของ' },
  { value: 'farm',        label: '🌿 จากสวน' },
  { value: 'other',       label: '📦 อื่นๆ' },
]

const EMPTY_FORM = {
  name: '', product_type: 'unit', barcode: '', cost_source: 'other',
  sell_price: '', sell_unit: 'ชิ้น', cost_price: '',
  bulk_unit: '', bulk_qty: '', bulk_cost: '', sell_qty_per_unit: '',
  initial_qty: '0', min_qty: '5',
}

export default function ProductsPage() {
  const [products, setProducts] = useState([])
  const [search, setSearch] = useState('')
  const [view, setView] = useState('list')   // list | add | edit | bundle
  const [form, setForm] = useState(EMPTY_FORM)
  const [selected, setSelected] = useState(null)
  const [bundles, setBundles] = useState([])
  const [bundleForm, setBundleForm] = useState({ min_qty: '', bundle_price: '' })
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => { loadProducts() }, [])

  const loadProducts = async () => {
    try {
      const data = await api.getProducts()
      setProducts(data)
    } catch {}
  }

  const loadBundles = async (productId) => {
    try {
      const data = await api.getBundles(productId)
      setBundles(data)
    } catch {}
  }

  const openEdit = (p) => {
    setSelected(p)
    setForm({
      name: p.name, product_type: p.product_type,
      barcode: p.barcode || '', cost_source: p.cost_source || 'other',
      sell_price: p.sell_price, sell_unit: p.sell_unit,
      cost_price: p.cost_price || '', bulk_unit: p.bulk_unit || '',
      bulk_qty: p.bulk_qty || '', bulk_cost: p.bulk_cost || '',
      sell_qty_per_unit: p.sell_qty_per_unit || '',
      initial_qty: '', min_qty: '',
    })
    setView('edit')
    setMsg('')
  }

  const openBundle = async (p) => {
    setSelected(p)
    await loadBundles(p.id)
    setView('bundle')
    setMsg('')
  }

  const handleSave = async () => {
    if (!form.name || !form.sell_price) return setMsg('กรอกชื่อและราคาขาย')
    setLoading(true)
    try {
      const payload = {
        ...form,
        sell_price: Number(form.sell_price),
        cost_price: form.cost_price ? Number(form.cost_price) : undefined,
        bulk_qty: form.bulk_qty ? Number(form.bulk_qty) : undefined,
        bulk_cost: form.bulk_cost ? Number(form.bulk_cost) : undefined,
        sell_qty_per_unit: form.sell_qty_per_unit ? Number(form.sell_qty_per_unit) : undefined,
        initial_qty: form.initial_qty ? Number(form.initial_qty) : 0,
        min_qty: form.min_qty ? Number(form.min_qty) : 5,
      }
      if (view === 'add') {
        await api.createProduct(payload)
        setMsg('เพิ่มสินค้าเรียบร้อย ✅')
      } else {
        await api.updateProduct(selected.id, payload)
        setMsg('อัพเดทเรียบร้อย ✅')
      }
      loadProducts()
      setTimeout(() => setView('list'), 800)
    } catch (e) {
      setMsg(e.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('ยืนยันลบสินค้านี้?')) return
    try {
      await api.deleteProduct(id)
      loadProducts()
    } catch (e) {
      setMsg(e.message)
    }
  }

  const handleAddBundle = async () => {
    if (!bundleForm.min_qty || !bundleForm.bundle_price) return setMsg('กรอกข้อมูลให้ครบ')
    try {
      await api.addBundle(selected.id, { min_qty: Number(bundleForm.min_qty), bundle_price: Number(bundleForm.bundle_price) })
      setBundleForm({ min_qty: '', bundle_price: '' })
      loadBundles(selected.id)
      setMsg('เพิ่ม bundle เรียบร้อย ✅')
    } catch (e) { setMsg(e.message) }
  }

  const handleDeleteBundle = async (ruleId) => {
    try {
      await api.deleteBundle(selected.id, ruleId)
      loadBundles(selected.id)
    } catch {}
  }

  const fmt = (n) => Number(n || 0).toLocaleString('th-TH')
  const filtered = products.filter(p => p.name.includes(search))

  const f = (key, placeholder, type = 'text', required = false) => (
    <input
      style={styles.input}
      type={type}
      placeholder={placeholder + (required ? ' *' : '')}
      value={form[key]}
      onChange={e => setForm({ ...form, [key]: e.target.value })}
    />
  )

  // ── Bundle view ──────────────────────────────────────────────
  if (view === 'bundle') return (
    <Layout title={`Bundle — ${selected?.name}`} back>
      <button style={styles.backBtn} onClick={() => setView('list')}>‹ กลับ</button>
      <div style={styles.formBox}>
        <div style={styles.formTitle}>🏷️ เพิ่ม Bundle Rule</div>
        <div style={styles.row2}>
          <input style={styles.input} type="number" placeholder="ซื้อกี่ชิ้น *"
            value={bundleForm.min_qty} onChange={e => setBundleForm({ ...bundleForm, min_qty: e.target.value })} />
          <input style={styles.input} type="number" placeholder="ราคารวม ฿ *"
            value={bundleForm.bundle_price} onChange={e => setBundleForm({ ...bundleForm, bundle_price: e.target.value })} />
        </div>
        {msg && <div style={{ ...styles.msg, background: msg.includes('✅') ? '#E1F5EE' : '#FEECEC', color: msg.includes('✅') ? GREEN : '#C0392B' }}>{msg}</div>}
        <button style={styles.saveBtn} onClick={handleAddBundle}>+ เพิ่ม Bundle</button>
      </div>

      <div style={styles.sectionTitle}>Bundle ที่มีอยู่</div>
      {bundles.length === 0 && <div style={styles.empty}>ยังไม่มี bundle rule</div>}
      {bundles.map(b => (
        <div key={b.id} style={styles.bundleRow}>
          <div style={{ flex: 1 }}>
            <span style={{ fontWeight: 600 }}>ซื้อ {b.min_qty} ชิ้น</span>
            <span style={{ color: '#666' }}> → ฿{fmt(b.bundle_price)}</span>
          </div>
          <span style={{ fontSize: 12, color: '#999' }}>฿{(b.bundle_price / b.min_qty).toFixed(2)}/ชิ้น</span>
          <button style={styles.delBtn} onClick={() => handleDeleteBundle(b.id)}>🗑</button>
        </div>
      ))}
    </Layout>
  )

  // ── Add/Edit form ─────────────────────────────────────────────
  if (view === 'add' || view === 'edit') return (
    <Layout title={view === 'add' ? 'เพิ่มสินค้า' : 'แก้ไขสินค้า'} back>
      <button style={styles.backBtn} onClick={() => setView('list')}>‹ กลับ</button>
      <div style={styles.formBox}>
        {f('name', 'ชื่อสินค้า', 'text', true)}
        <select style={styles.input} value={form.product_type}
          onChange={e => setForm({ ...form, product_type: e.target.value })}>
          {PRODUCT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <select style={styles.input} value={form.cost_source}
          onChange={e => setForm({ ...form, cost_source: e.target.value })}>
          {SOURCES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
        </select>
        {f('barcode', 'Barcode (ถ้ามี)')}

        <div style={styles.row2}>
          {f('sell_price', 'ราคาขาย ฿', 'number', true)}
          {f('sell_unit', 'หน่วยขาย (ชิ้น/ขีด/ถุง)', 'text')}
        </div>

        {form.product_type === 'unit' && f('cost_price', 'ราคาทุน ฿', 'number')}

        {form.product_type === 'farm' && f('cost_price', 'ตั้งต้นทุนเอง ฿', 'number')}

        {form.product_type === 'bulk_weight' && (
          <>
            <div style={styles.hint}>💡 ซื้อมาเป็นก้อนใหญ่ แบ่งขาย — ระบบคำนวณต้นทุนต่อหน่วยให้</div>
            <div style={styles.row2}>
              {f('bulk_unit', 'หน่วยซื้อ (กระสอบ/แกลลอน)')}
              {f('bulk_qty', 'ปริมาณรวม (กก./ลิตร)', 'number')}
            </div>
            <div style={styles.row2}>
              {f('bulk_cost', 'จ่ายต่อก้อน ฿', 'number')}
              {f('sell_qty_per_unit', 'กก./ลิตร ต่อหน่วยขาย', 'number')}
            </div>
            {form.bulk_qty && form.bulk_cost && form.sell_qty_per_unit && (
              <div style={styles.calcHint}>
                ต้นทุน/หน่วย = ฿{(Number(form.bulk_cost) / (Number(form.bulk_qty) / Number(form.sell_qty_per_unit))).toFixed(2)}
              </div>
            )}
          </>
        )}

        {view === 'add' && (
          <div style={styles.row2}>
            {f('initial_qty', 'สต๊อกเริ่มต้น', 'number')}
            {f('min_qty', 'สต๊อกขั้นต่ำ', 'number')}
          </div>
        )}

        {msg && (
          <div style={{ ...styles.msg, background: msg.includes('✅') ? '#E1F5EE' : '#FEECEC', color: msg.includes('✅') ? GREEN : '#C0392B' }}>
            {msg}
          </div>
        )}
        <button style={styles.saveBtn} onClick={handleSave} disabled={loading}>
          {loading ? '...' : view === 'add' ? 'เพิ่มสินค้า' : 'บันทึก'}
        </button>
      </div>
    </Layout>
  )

  // ── List ─────────────────────────────────────────────────────
  return (
    <Layout title="จัดการสินค้า">
      <div style={styles.topRow}>
        <input style={styles.searchBar} placeholder="🔍 ค้นหาสินค้า..."
          value={search} onChange={e => setSearch(e.target.value)} />
        <button style={styles.addBtn} onClick={() => { setForm(EMPTY_FORM); setMsg(''); setView('add') }}>
          + เพิ่ม
        </button>
      </div>

      <div style={styles.list}>
        {filtered.map(p => (
          <div key={p.id} style={styles.productCard}>
            <div style={{ flex: 1 }}>
              <div style={styles.prodName}>{p.name}</div>
              <div style={styles.prodMeta}>
                <span style={{ ...styles.typeBadge, ...getTypeBadge(p.product_type) }}>
                  {getTypeLabel(p.product_type)}
                </span>
                <span style={styles.prodPrice}>฿{fmt(p.sell_price)} / {p.sell_unit}</span>
                {p.cost_price && <span style={styles.prodCost}>ทุน ฿{fmt(p.cost_price)}</span>}
              </div>
              {p.stock_qty !== null && (
                <div style={{ fontSize: 12, color: '#999', marginTop: 2 }}>สต๊อก {p.stock_qty} {p.sell_unit}</div>
              )}
            </div>
            <div style={styles.actions}>
              <button style={styles.actionBtn} onClick={() => openBundle(p)} title="bundle">🏷️</button>
              <button style={styles.actionBtn} onClick={() => openEdit(p)} title="แก้ไข">✏️</button>
              <button style={{ ...styles.actionBtn, color: '#E24B4A' }} onClick={() => handleDelete(p.id)} title="ลบ">🗑</button>
            </div>
          </div>
        ))}
        {filtered.length === 0 && <div style={styles.empty}>ไม่พบสินค้า</div>}
      </div>
    </Layout>
  )
}

function getTypeLabel(type) {
  return { unit: 'Unit', bulk_weight: 'Bulk', farm: 'Farm' }[type] || type
}
function getTypeBadge(type) {
  return {
    unit:         { background: '#EEF4FF', color: '#2563EB' },
    bulk_weight:  { background: '#FFF7E6', color: '#D97706' },
    farm:         { background: '#E1F5EE', color: '#1D9E75' },
  }[type] || {}
}

const styles = {
  topRow: { display: 'flex', gap: 8, marginBottom: 12 },
  searchBar: {
    flex: 1, background: 'white', border: '1px solid #E8E8E0', borderRadius: 12,
    padding: '10px 14px', fontSize: 15, outline: 'none', fontFamily: "'Sarabun', sans-serif",
  },
  addBtn: {
    background: GREEN, color: 'white', border: 'none', borderRadius: 12,
    padding: '10px 16px', fontSize: 14, fontWeight: 600, cursor: 'pointer',
    fontFamily: "'Sarabun', sans-serif",
  },
  list: { display: 'flex', flexDirection: 'column', gap: 8 },
  productCard: {
    background: 'white', border: '1px solid #EEEEE8', borderRadius: 12,
    padding: '12px 14px', display: 'flex', alignItems: 'flex-start', gap: 8,
  },
  prodName: { fontSize: 15, fontWeight: 600, marginBottom: 4 },
  prodMeta: { display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' },
  typeBadge: { fontSize: 11, borderRadius: 6, padding: '2px 8px', fontWeight: 600 },
  prodPrice: { fontSize: 13, fontWeight: 600, color: GREEN },
  prodCost: { fontSize: 12, color: '#999' },
  actions: { display: 'flex', gap: 4, flexShrink: 0 },
  actionBtn: { background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', padding: '4px 6px' },

  backBtn: { background: 'none', border: 'none', fontSize: 16, color: GREEN, cursor: 'pointer', marginBottom: 12, padding: 0, fontFamily: "'Sarabun', sans-serif" },
  formBox: { background: 'white', border: '1px solid #EEEEE8', borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 },
  formTitle: { fontSize: 15, fontWeight: 700 },
  input: {
    padding: '10px 12px', border: '1px solid #E8E8E0', borderRadius: 10, fontSize: 15,
    fontFamily: "'Sarabun', sans-serif", outline: 'none', background: '#FAFAF8',
    flex: 1, boxSizing: 'border-box',
  },
  row2: { display: 'flex', gap: 8 },
  hint: { fontSize: 13, color: '#888', background: '#FAFAF8', borderRadius: 8, padding: '8px 10px' },
  calcHint: { fontSize: 13, color: GREEN, fontWeight: 600, background: '#E1F5EE', borderRadius: 8, padding: '8px 10px' },
  msg: { borderRadius: 10, padding: '10px 12px', fontSize: 14 },
  saveBtn: {
    background: GREEN, color: 'white', border: 'none', borderRadius: 12,
    padding: '13px 0', fontSize: 15, fontWeight: 600, cursor: 'pointer',
    fontFamily: "'Sarabun', sans-serif",
  },
  sectionTitle: { fontSize: 14, fontWeight: 600, color: '#666', margin: '16px 0 8px' },
  bundleRow: {
    background: 'white', border: '1px solid #EEEEE8', borderRadius: 10, padding: '12px 14px',
    display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8,
  },
  delBtn: { background: 'none', border: 'none', fontSize: 18, cursor: 'pointer' },
  empty: { textAlign: 'center', color: '#999', padding: 40 },
}

