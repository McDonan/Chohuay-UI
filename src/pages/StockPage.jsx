import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { api } from '../lib/api'

const GREEN = '#1D9E75'
const SOURCES = [
  { value: 'makro',       label: '🏪 แมคโคร' },
  { value: 'super_cheap', label: '🏬 ซูปเปอร์ชีฟ' },
  { value: 'market',      label: '🧺 ตลาด' },
  { value: 'delivery',    label: '🚚 รถส่งของ' },
  { value: 'farm',        label: '🌿 จากสวน' },
  { value: 'other',       label: '📦 อื่นๆ' },
]

export default function StockPage() {
  const [stock, setStock] = useState([])
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ product_id: '', qty: '', unit_cost: '', source: 'makro', note: '' })
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => { loadStock() }, [])

  const loadStock = async () => {
    try {
      const data = await api.getStock()
      setStock(data)
    } catch {}
  }

  const filtered = stock.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase())
  )

  const handleRestock = async () => {
    if (!form.product_id || !form.qty || !form.unit_cost) return setMsg('กรอกข้อมูลให้ครบ')
    setLoading(true)
    try {
      await api.restock({
        product_id: Number(form.product_id),
        qty: Number(form.qty),
        unit_cost: Number(form.unit_cost),
        source: form.source,
        note: form.note,
      })
      setMsg('รับสินค้าเข้าเรียบร้อย ✅')
      setShowForm(false)
      setForm({ product_id: '', qty: '', unit_cost: '', source: 'makro', note: '' })
      loadStock()
    } catch (e) {
      setMsg(e.message)
    } finally {
      setLoading(false)
    }
  }

  const fmt = (n) => Number(n || 0).toLocaleString('th-TH')

  return (
    <Layout title="สต๊อกสินค้า">
      <div style={styles.topRow}>
        <input
          style={styles.searchBar}
          placeholder="🔍 ค้นหาสินค้า..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <button style={styles.addBtn} onClick={() => setShowForm(!showForm)}>
          + รับเข้า
        </button>
      </div>

      {msg && (
        <div style={{ ...styles.msg, background: msg.includes('✅') ? '#E1F5EE' : '#FEECEC', color: msg.includes('✅') ? GREEN : '#C0392B' }}>
          {msg}
        </div>
      )}

      {/* Restock form */}
      {showForm && (
        <div style={styles.formBox}>
          <div style={styles.formTitle}>📦 รับสินค้าเข้า</div>
          <select style={styles.input} value={form.product_id}
            onChange={e => setForm({ ...form, product_id: e.target.value })}>
            <option value="">-- เลือกสินค้า --</option>
            {stock.map(s => (
              <option key={s.product_id} value={s.product_id}>{s.name}</option>
            ))}
          </select>
          <div style={styles.row2}>
            <input style={styles.input} type="number" placeholder="จำนวน"
              value={form.qty} onChange={e => setForm({ ...form, qty: e.target.value })} />
            <input style={styles.input} type="number" placeholder="ต้นทุน/หน่วย ฿"
              value={form.unit_cost} onChange={e => setForm({ ...form, unit_cost: e.target.value })} />
          </div>
          <select style={styles.input} value={form.source}
            onChange={e => setForm({ ...form, source: e.target.value })}>
            {SOURCES.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <input style={styles.input} placeholder="หมายเหตุ (ไม่บังคับ)"
            value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} />
          <button style={styles.submitBtn} onClick={handleRestock} disabled={loading}>
            {loading ? '...' : 'บันทึก'}
          </button>
        </div>
      )}

      {/* Stock list */}
      <div style={styles.list}>
        {filtered.map(s => (
          <div key={s.product_id} style={styles.stockItem}>
            <div style={{ flex: 1 }}>
              <div style={styles.itemName}>{s.name}</div>
              <div style={styles.itemSub}>ต่ำสุด {s.min_qty} {s.sell_unit}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ ...styles.qty, color: s.is_low ? '#E24B4A' : GREEN }}>
                {s.qty} {s.sell_unit}
              </div>
              {s.is_low && <div style={styles.lowBadge}>ใกล้หมด</div>}
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', color: '#999', padding: 40 }}>ไม่พบสินค้า</div>
        )}
      </div>
    </Layout>
  )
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
    fontFamily: "'Sarabun', sans-serif", whiteSpace: 'nowrap',
  },
  msg: { borderRadius: 10, padding: '10px 14px', fontSize: 14, marginBottom: 10 },
  formBox: {
    background: 'white', border: '1px solid #E8E8E0', borderRadius: 14,
    padding: 16, marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 8,
  },
  formTitle: { fontSize: 15, fontWeight: 700, marginBottom: 4 },
  input: {
    padding: '10px 12px', border: '1px solid #E8E8E0', borderRadius: 10, fontSize: 15,
    fontFamily: "'Sarabun', sans-serif", outline: 'none', width: '100%',
    boxSizing: 'border-box', background: '#FAFAF8',
  },
  row2: { display: 'flex', gap: 8 },
  submitBtn: {
    background: GREEN, color: 'white', border: 'none', borderRadius: 12,
    padding: '13px 0', fontSize: 15, fontWeight: 600, cursor: 'pointer',
    fontFamily: "'Sarabun', sans-serif",
  },
  list: { display: 'flex', flexDirection: 'column', gap: 8 },
  stockItem: {
    background: 'white', border: '1px solid #EEEEE8', borderRadius: 12,
    padding: '12px 14px', display: 'flex', alignItems: 'center',
  },
  itemName: { fontSize: 15, fontWeight: 600 },
  itemSub: { fontSize: 12, color: '#999', marginTop: 2 },
  qty: { fontSize: 18, fontWeight: 700 },
  lowBadge: { background: '#FEECEC', color: '#C0392B', fontSize: 11, borderRadius: 6, padding: '2px 8px', marginTop: 2 },
}

