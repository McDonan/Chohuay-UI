import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { api } from '../lib/api'

const GREEN = '#1D9E75'

export default function ServicesPage() {
  const [services, setServices] = useState([])
  const [form, setForm] = useState({ type: 'transfer', amount: '', fee: '', note: '' })
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const [showForm, setShowForm] = useState(false)

  useEffect(() => { loadServices() }, [])

  const loadServices = async () => {
    try {
      const data = await api.getServices()
      setServices(data)
    } catch {}
  }

  const handleSubmit = async () => {
    if (!form.amount || !form.fee) return setMsg('กรอกจำนวนเงินและค่าธรรมเนียม')
    setLoading(true)
    try {
      await api.createService({
        type: form.type,
        amount: Number(form.amount),
        fee: Number(form.fee),
        note: form.note,
      })
      setMsg('บันทึกเรียบร้อย ✅')
      setForm({ type: 'transfer', amount: '', fee: '', note: '' })
      setShowForm(false)
      loadServices()
    } catch (e) {
      setMsg(e.message)
    } finally {
      setLoading(false)
    }
  }

  const fmt = (n) => Number(n || 0).toLocaleString('th-TH')
  const fmtTime = (d) => new Date(d).toLocaleString('th-TH', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

  const totalFee = services.reduce((s, t) => s + Number(t.fee || 0), 0)

  return (
    <Layout title="โอนเงิน / เติมเงิน">
      {/* Summary */}
      <div style={styles.summaryRow}>
        <div style={styles.summaryCard}>
          <div style={styles.summaryVal}>฿{fmt(totalFee)}</div>
          <div style={styles.summaryLabel}>ค่าธรรมเนียมรวม</div>
        </div>
        <div style={{ ...styles.summaryCard, background: '#EEF4FF' }}>
          <div style={{ ...styles.summaryVal, color: '#2563EB' }}>{services.length}</div>
          <div style={styles.summaryLabel}>รายการ</div>
        </div>
      </div>

      <button style={styles.addBtn} onClick={() => { setShowForm(!showForm); setMsg('') }}>
        {showForm ? '✕ ปิด' : '+ บันทึกรายการใหม่'}
      </button>

      {showForm && (
        <div style={styles.formBox}>
          {/* Type selector */}
          <div style={styles.typeRow}>
            {[
              { value: 'transfer', label: '💸 โอนเงิน' },
              { value: 'topup',    label: '📱 เติมเงิน' },
            ].map(t => (
              <button key={t.value}
                style={{ ...styles.typeBtn, ...(form.type === t.value ? styles.typeBtnActive : {}) }}
                onClick={() => setForm({ ...form, type: t.value })}>
                {t.label}
              </button>
            ))}
          </div>

          <input
            style={styles.input}
            type="number"
            placeholder="จำนวนเงินที่ลูกค้าต้องการ ฿ *"
            value={form.amount}
            onChange={e => setForm({ ...form, amount: e.target.value })}
          />

          {/* Fee quick select */}
          <div>
            <div style={{ fontSize: 13, color: '#888', marginBottom: 6 }}>ค่าธรรมเนียม (กดเลือกหรือกรอกเอง)</div>
            <div style={styles.feeQuick}>
              {[5, 10, 15, 20, 30, 50].map(f => (
                <button key={f} style={{ ...styles.feeChip, ...(form.fee === String(f) ? styles.feeChipActive : {}) }}
                  onClick={() => setForm({ ...form, fee: String(f) })}>
                  ฿{f}
                </button>
              ))}
            </div>
            <input
              style={{ ...styles.input, marginTop: 6 }}
              type="number"
              placeholder="ค่าธรรมเนียม ฿ *"
              value={form.fee}
              onChange={e => setForm({ ...form, fee: e.target.value })}
            />
          </div>

          <input
            style={styles.input}
            placeholder="หมายเหตุ เช่น เติม AIS 100฿, โอน SCB"
            value={form.note}
            onChange={e => setForm({ ...form, note: e.target.value })}
          />

          {msg && (
            <div style={{ ...styles.msg, background: msg.includes('✅') ? '#E1F5EE' : '#FEECEC', color: msg.includes('✅') ? GREEN : '#C0392B' }}>
              {msg}
            </div>
          )}

          <button style={styles.submitBtn} onClick={handleSubmit} disabled={loading}>
            {loading ? '...' : 'บันทึก'}
          </button>
        </div>
      )}

      {/* History list */}
      <div style={styles.sectionTitle}>รายการล่าสุด</div>
      <div style={styles.list}>
        {services.length === 0 && <div style={styles.empty}>ยังไม่มีรายการ</div>}
        {services.map(s => (
          <div key={s.id} style={styles.serviceRow}>
            <div style={{ ...styles.typeIcon, background: s.type === 'transfer' ? '#EEF4FF' : '#F0E6FF' }}>
              {s.type === 'transfer' ? '💸' : '📱'}
            </div>
            <div style={{ flex: 1 }}>
              <div style={styles.serviceDesc}>
                {s.note || (s.type === 'transfer' ? 'โอนเงิน' : 'เติมเงิน')}
              </div>
              <div style={styles.serviceTime}>{fmtTime(s.created_at)}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={styles.serviceAmt}>฿{fmt(s.amount)}</div>
              <div style={styles.serviceFee}>ค่าธรรมเนียม +฿{fmt(s.fee)}</div>
            </div>
          </div>
        ))}
      </div>
    </Layout>
  )
}

const styles = {
  summaryRow: { display: 'flex', gap: 10, marginBottom: 12 },
  summaryCard: { flex: 1, background: '#E1F5EE', borderRadius: 12, padding: '12px', textAlign: 'center' },
  summaryVal: { fontSize: 22, fontWeight: 700, color: GREEN },
  summaryLabel: { fontSize: 12, color: '#666', marginTop: 2 },
  addBtn: {
    width: '100%', background: GREEN, color: 'white', border: 'none',
    borderRadius: 12, padding: '13px 0', fontSize: 15, fontWeight: 600,
    cursor: 'pointer', fontFamily: "'Sarabun', sans-serif", marginBottom: 12,
  },
  formBox: {
    background: 'white', border: '1px solid #EEEEE8', borderRadius: 14,
    padding: 16, marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 10,
  },
  typeRow: { display: 'flex', gap: 8 },
  typeBtn: {
    flex: 1, background: '#F5F5F0', border: '1px solid #E8E8E0', borderRadius: 10,
    padding: '10px 0', fontSize: 14, cursor: 'pointer', fontFamily: "'Sarabun', sans-serif",
  },
  typeBtnActive: { background: '#E1F5EE', border: '1px solid #1D9E75', color: GREEN, fontWeight: 600 },
  input: {
    padding: '10px 12px', border: '1px solid #E8E8E0', borderRadius: 10, fontSize: 15,
    fontFamily: "'Sarabun', sans-serif", outline: 'none', background: '#FAFAF8',
  },
  feeQuick: { display: 'flex', gap: 6, flexWrap: 'wrap' },
  feeChip: {
    background: '#F5F5F0', border: '1px solid #E8E8E0', borderRadius: 8,
    padding: '6px 12px', fontSize: 13, cursor: 'pointer', fontFamily: "'Sarabun', sans-serif",
  },
  feeChipActive: { background: '#E1F5EE', border: '1px solid #1D9E75', color: GREEN, fontWeight: 600 },
  msg: { borderRadius: 10, padding: '10px 12px', fontSize: 14 },
  submitBtn: {
    background: GREEN, color: 'white', border: 'none', borderRadius: 12,
    padding: '13px 0', fontSize: 15, fontWeight: 600, cursor: 'pointer',
    fontFamily: "'Sarabun', sans-serif",
  },
  sectionTitle: { fontSize: 14, fontWeight: 600, color: '#666', marginBottom: 8 },
  list: { display: 'flex', flexDirection: 'column', gap: 8 },
  empty: { textAlign: 'center', color: '#999', padding: 40 },
  serviceRow: {
    background: 'white', border: '1px solid #EEEEE8', borderRadius: 12,
    padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10,
  },
  typeIcon: { width: 40, height: 40, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, flexShrink: 0 },
  serviceDesc: { fontSize: 14, fontWeight: 600 },
  serviceTime: { fontSize: 12, color: '#999', marginTop: 2 },
  serviceAmt: { fontSize: 14, color: '#333', fontWeight: 500 },
  serviceFee: { fontSize: 12, color: GREEN, fontWeight: 600 },
}

