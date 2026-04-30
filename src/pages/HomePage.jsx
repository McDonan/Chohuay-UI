import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Layout from '../components/Layout'
import { api } from '../lib/api'
import { isOwner } from '../lib/auth'

const GREEN = '#1D9E75'

export default function HomePage() {
  const navigate = useNavigate()
  const [summary, setSummary] = useState(null)
  const [lowStock, setLowStock] = useState([])
  const [debtOverview, setDebtOverview] = useState([])
  const today = new Date().toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  useEffect(() => {
    const load = async () => {
      try {
        const [daily, stock] = await Promise.all([
          api.getDailyReport(),
          api.getLowStock(),
        ])
        setSummary(daily[0] || null)
        setLowStock(stock.slice(0, 3))

        if (isOwner()) {
          const debt = await api.getDebtOverview()
          setDebtOverview(debt.slice(0, 3))
        }
      } catch {}
    }
    load()
  }, [])

  const fmt = (n) => Number(n || 0).toLocaleString('th-TH')

  const cards = [
    { label: 'ขายวันนี้',  value: `฿${fmt(summary?.revenue)}`,  color: '#E1F5EE', text: GREEN },
    { label: 'กำไรวันนี้', value: `฿${fmt(summary?.profit)}`,   color: '#EEF4FF', text: '#2563EB' },
    { label: 'ค่าธรรมเนียม', value: `฿${fmt(summary?.service_fee_income)}`, color: '#FFF7E6', text: '#D97706' },
  ]

  const menuItems = [
    { icon: '🛒', label: 'ขายสินค้า',    sub: 'เพิ่มรายการขาย',    path: '/sale',     color: '#E1F5EE', show: true },
    { icon: '📦', label: 'รับสินค้าเข้า', sub: 'อัพเดทสต๊อก',       path: '/stock',    color: '#EEF4FF', show: true },
    { icon: '👤', label: 'หนี้ลูกค้า',   sub: 'รับเงิน / ติดตาม',  path: '/debt',     color: '#FFF7E6', show: true },
    { icon: '📊', label: 'รายงาน',        sub: 'กำไร / สต๊อก',      path: '/reports',  color: '#FCE8E8', show: isOwner() },
    { icon: '📱', label: 'โอน/เติมเงิน',  sub: 'บันทึกค่าธรรมเนียม', path: '/services', color: '#F0E6FF', show: true },
    { icon: '🏷️', label: 'จัดการสินค้า', sub: 'เพิ่ม / แก้ไข',      path: '/products', color: '#E6FFF0', show: isOwner() },
  ]

  return (
    <Layout title="ร้านโชห่วย">
      <p style={{ color: '#888', fontSize: 13, marginBottom: 12, marginTop: 0 }}>{today}</p>

      {/* Summary cards */}
      <div style={styles.cardRow}>
        {cards.map((c) => (
          <div key={c.label} style={{ ...styles.card, background: c.color }}>
            <div style={{ ...styles.cardVal, color: c.text }}>{c.value}</div>
            <div style={styles.cardLabel}>{c.label}</div>
          </div>
        ))}
      </div>

      {/* Main menu */}
      <div style={styles.menuGrid}>
        {menuItems.filter(m => m.show).map((m) => (
          <button key={m.path} style={styles.menuBtn} onClick={() => navigate(m.path)}>
            <div style={{ ...styles.iconWrap, background: m.color }}>{m.icon}</div>
            <div style={styles.menuLabel}>{m.label}</div>
            <div style={styles.menuSub}>{m.sub}</div>
          </button>
        ))}
      </div>

      {/* Alerts */}
      {(lowStock.length > 0 || debtOverview.length > 0) && (
        <div style={styles.alertBox}>
          <div style={styles.alertTitle}>⚠️ แจ้งเตือน</div>
          {lowStock.map((s) => (
            <div key={s.id} style={styles.alertRow}>
              <span style={{ ...styles.dot, background: '#E24B4A' }} />
              <span style={styles.alertText}>{s.name} ใกล้หมด</span>
              <span style={styles.alertVal}>เหลือ {s.quantity} {s.sell_unit}</span>
            </div>
          ))}
          {debtOverview.filter(d => d.balance > 0).map((d) => (
            <div key={d.customer_id} style={styles.alertRow}>
              <span style={{ ...styles.dot, background: '#EF9F27' }} />
              <span style={styles.alertText}>{d.name}</span>
              <span style={styles.alertVal}>ค้าง ฿{fmt(d.balance)}</span>
            </div>
          ))}
        </div>
      )}
    </Layout>
  )
}

const styles = {
  cardRow: { display: 'flex', gap: 8, marginBottom: 16 },
  card: { flex: 1, borderRadius: 12, padding: '10px 8px', textAlign: 'center' },
  cardVal: { fontSize: 16, fontWeight: 700 },
  cardLabel: { fontSize: 11, color: '#666', marginTop: 2 },
  menuGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 },
  menuBtn: {
    background: 'white', border: '1px solid #EEEEE8', borderRadius: 14,
    padding: '16px 12px', display: 'flex', flexDirection: 'column',
    alignItems: 'center', gap: 6, cursor: 'pointer',
  },
  iconWrap: { width: 50, height: 50, borderRadius: '50%', fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center' },
  menuLabel: { fontSize: 15, fontWeight: 600, color: '#1A1A1A' },
  menuSub: { fontSize: 11, color: '#999', textAlign: 'center' },
  alertBox: { background: 'white', borderRadius: 14, border: '1px solid #EEEEE8', padding: 12 },
  alertTitle: { fontSize: 13, fontWeight: 600, color: '#555', marginBottom: 8 },
  alertRow: { display: 'flex', alignItems: 'center', gap: 8, padding: '6px 0', borderTop: '1px solid #F5F5F0' },
  dot: { width: 8, height: 8, borderRadius: '50%', flexShrink: 0 },
  alertText: { fontSize: 13, flex: 1, color: '#333' },
  alertVal: { fontSize: 12, color: '#888' },
}
