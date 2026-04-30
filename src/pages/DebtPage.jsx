import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { api } from '../lib/api'

const GREEN = '#1D9E75'

export default function DebtPage() {
  const [overview, setOverview] = useState([])
  const [selected, setSelected] = useState(null)
  const [history, setHistory] = useState([])
  const [payAmount, setPayAmount] = useState('')
  const [payNote, setPayNote] = useState('')
  const [loading, setLoading] = useState(false)
  const [msg, setMsg] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => { loadOverview() }, [])

  const loadOverview = async () => {
    try {
      const data = await api.getDebtOverview()
      setOverview(data)
    } catch {}
  }

  const selectCustomer = async (c) => {
    setSelected(c)
    setMsg('')
    setPayAmount('')
    try {
      const data = await api.getCustomerDebt(c.customer_id)
      setHistory(data.history.reverse())
    } catch {}
  }

  const handlePay = async () => {
    if (!payAmount || Number(payAmount) <= 0) return setMsg('กรอกจำนวนเงิน')
    setLoading(true)
    try {
      const res = await api.payDebt({
        customer_id: selected.customer_id,
        amount: Number(payAmount),
        note: payNote,
      })
      setMsg(`รับเงินเรียบร้อย ✅ ยอดคงเหลือ ฿${fmt(res.remaining)}`)
      setPayAmount('')
      setPayNote('')
      loadOverview()
      selectCustomer(selected)
    } catch (e) {
      setMsg(e.message)
    } finally {
      setLoading(false)
    }
  }

  const fmt = (n) => Number(n || 0).toLocaleString('th-TH')
  const daysSince = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime()
    return Math.floor(diff / 86400000)
  }
  const debtColor = (days) => days > 30 ? '#E24B4A' : days > 14 ? '#D97706' : '#1D9E75'

  const filtered = overview.filter(c => c.name.includes(search))
  const totalDebt = overview.reduce((s, c) => s + Number(c.balance), 0)

  if (selected) return (
    <Layout title={`หนี้ — ${selected.name}`} back>
      <button style={styles.backBtn} onClick={() => { setSelected(null); setMsg('') }}>‹ กลับ</button>

      {/* Balance big display */}
      <div style={styles.balanceCard}>
        <div style={styles.balanceLabel}>ยอดค้างชำระ</div>
        <div style={styles.balanceAmt}>฿{fmt(selected.balance)}</div>
        <div style={styles.balanceSub}>วงเงิน ฿{fmt(selected.credit_limit)}</div>
      </div>

      {/* Pay form */}
      <div style={styles.payBox}>
        <div style={styles.payTitle}>💵 รับชำระเงิน</div>
        <div style={styles.payQuick}>
          {[selected.balance, Math.floor(selected.balance / 2), 100, 200, 500].filter((v,i,a) => a.indexOf(v) === i && v > 0).map(v => (
            <button key={v} style={styles.quickAmt} onClick={() => setPayAmount(String(v))}>
              ฿{fmt(v)}
            </button>
          ))}
        </div>
        <input style={styles.input} type="number" placeholder="จำนวนเงิน ฿"
          value={payAmount} onChange={e => setPayAmount(e.target.value)} />
        <input style={styles.input} placeholder="หมายเหตุ (ไม่บังคับ)"
          value={payNote} onChange={e => setPayNote(e.target.value)} />
        {msg && (
          <div style={{ ...styles.msg, background: msg.includes('✅') ? '#E1F5EE' : '#FEECEC', color: msg.includes('✅') ? GREEN : '#C0392B' }}>
            {msg}
          </div>
        )}
        <button style={styles.payBtn} onClick={handlePay} disabled={loading}>
          {loading ? '...' : 'บันทึกการชำระ'}
        </button>
      </div>

      {/* History */}
      <div style={styles.historyTitle}>ประวัติธุรกรรม</div>
      <div style={styles.historyList}>
        {history.map(tx => (
          <div key={tx.id} style={styles.txRow}>
            <div style={{ ...styles.txIcon, background: tx.type === 'charge' ? '#FEECEC' : '#E1F5EE' }}>
              {tx.type === 'charge' ? '−' : '+'}
            </div>
            <div style={{ flex: 1 }}>
              <div style={styles.txDesc}>{tx.note || (tx.type === 'charge' ? 'ซื้อสินค้า' : 'ชำระเงิน')}</div>
              <div style={styles.txDate}>{new Date(tx.created_at).toLocaleDateString('th-TH')}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ color: tx.type === 'charge' ? '#E24B4A' : GREEN, fontWeight: 700 }}>
                {tx.type === 'charge' ? '+' : '-'}฿{fmt(tx.amount)}
              </div>
              <div style={{ fontSize: 11, color: '#999' }}>คงเหลือ ฿{fmt(tx.balance)}</div>
            </div>
          </div>
        ))}
      </div>
    </Layout>
  )

  return (
    <Layout title="หนี้ลูกค้า">
      {/* Summary */}
      <div style={styles.summaryRow}>
        <div style={styles.summaryCard}>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#E24B4A' }}>฿{fmt(totalDebt)}</div>
          <div style={{ fontSize: 12, color: '#888' }}>ยอดหนี้รวม</div>
        </div>
        <div style={styles.summaryCard}>
          <div style={{ fontSize: 20, fontWeight: 700, color: '#D97706' }}>{overview.length} คน</div>
          <div style={{ fontSize: 12, color: '#888' }}>มียอดค้าง</div>
        </div>
      </div>

      <input style={styles.searchBar} placeholder="🔍 ค้นหาชื่อลูกค้า..."
        value={search} onChange={e => setSearch(e.target.value)} />

      <div style={styles.list}>
        {filtered.map(c => {
          const days = daysSince(c.last_transaction)
          return (
            <button key={c.customer_id} style={styles.debtItem} onClick={() => selectCustomer(c)}>
              <div style={{ ...styles.avatar, background: debtColor(days) + '22', color: debtColor(days) }}>
                {c.name.slice(0, 2)}
              </div>
              <div style={{ flex: 1, textAlign: 'left' }}>
                <div style={styles.custName}>{c.name}</div>
                <div style={styles.custSub}>{days} วันที่แล้ว</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ fontWeight: 700, color: debtColor(days), fontSize: 16 }}>฿{fmt(c.balance)}</div>
                {days > 30 && <div style={styles.overdueBadge}>เกินกำหนด</div>}
              </div>
              <span style={{ color: '#CCC', marginLeft: 8 }}>›</span>
            </button>
          )
        })}
        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', color: '#999', padding: 40 }}>ไม่มียอดค้างชำระ 🎉</div>
        )}
      </div>
    </Layout>
  )
}

const styles = {
  backBtn: { background: 'none', border: 'none', fontSize: 16, color: GREEN, cursor: 'pointer', marginBottom: 12, padding: 0, fontFamily: "'Sarabun', sans-serif" },
  summaryRow: { display: 'flex', gap: 10, marginBottom: 12 },
  summaryCard: { flex: 1, background: 'white', border: '1px solid #EEEEE8', borderRadius: 12, padding: '12px', textAlign: 'center' },
  searchBar: {
    width: '100%', background: 'white', border: '1px solid #E8E8E0', borderRadius: 12,
    padding: '10px 14px', fontSize: 15, outline: 'none', fontFamily: "'Sarabun', sans-serif",
    marginBottom: 10, boxSizing: 'border-box',
  },
  list: { display: 'flex', flexDirection: 'column', gap: 8 },
  debtItem: {
    background: 'white', border: '1px solid #EEEEE8', borderRadius: 12, padding: '12px 14px',
    display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', width: '100%',
    fontFamily: "'Sarabun', sans-serif",
  },
  avatar: { width: 42, height: 42, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, flexShrink: 0 },
  custName: { fontSize: 15, fontWeight: 600 },
  custSub: { fontSize: 12, color: '#999' },
  overdueBadge: { background: '#FEECEC', color: '#C0392B', fontSize: 10, borderRadius: 6, padding: '1px 6px', marginTop: 2 },

  balanceCard: {
    background: 'linear-gradient(135deg, #1D9E75, #15806B)', borderRadius: 16,
    padding: '24px 20px', textAlign: 'center', marginBottom: 16, color: 'white',
  },
  balanceLabel: { fontSize: 14, opacity: 0.85, marginBottom: 4 },
  balanceAmt: { fontSize: 42, fontWeight: 800, letterSpacing: -1 },
  balanceSub: { fontSize: 13, opacity: 0.75, marginTop: 4 },

  payBox: { background: 'white', border: '1px solid #EEEEE8', borderRadius: 14, padding: 16, marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 8 },
  payTitle: { fontSize: 15, fontWeight: 700 },
  payQuick: { display: 'flex', gap: 6, flexWrap: 'wrap' },
  quickAmt: {
    background: '#E1F5EE', color: GREEN, border: 'none', borderRadius: 8,
    padding: '6px 12px', fontSize: 13, fontWeight: 600, cursor: 'pointer', fontFamily: "'Sarabun', sans-serif",
  },
  input: {
    padding: '10px 12px', border: '1px solid #E8E8E0', borderRadius: 10, fontSize: 15,
    fontFamily: "'Sarabun', sans-serif", outline: 'none', background: '#FAFAF8',
  },
  msg: { borderRadius: 10, padding: '10px 12px', fontSize: 14 },
  payBtn: {
    background: GREEN, color: 'white', border: 'none', borderRadius: 12,
    padding: '13px 0', fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: "'Sarabun', sans-serif",
  },
  historyTitle: { fontSize: 14, fontWeight: 600, color: '#666', marginBottom: 8 },
  historyList: { background: 'white', borderRadius: 14, border: '1px solid #EEEEE8', overflow: 'hidden' },
  txRow: { display: 'flex', alignItems: 'center', gap: 10, padding: '12px 14px', borderTop: '1px solid #F5F5F0' },
  txIcon: { width: 34, height: 34, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700, flexShrink: 0 },
  txDesc: { fontSize: 13, fontWeight: 500 },
  txDate: { fontSize: 11, color: '#999' },
}

