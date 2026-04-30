import { useState, useEffect } from 'react'
import Layout from '../components/Layout'
import { api } from '../lib/api'

const GREEN = '#1D9E75'

export default function ReportsPage() {
  const [tab, setTab] = useState('daily')
  const [daily, setDaily] = useState([])
  const [topProducts, setTopProducts] = useState([])
  const [lowStock, setLowStock] = useState([])
  const [days, setDays] = useState(7)
  const [loading, setLoading] = useState(false)

  useEffect(() => { loadAll() }, [])
  useEffect(() => { loadTopProducts() }, [days])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [d, l] = await Promise.all([api.getDailyReport(), api.getLowStock()])
      setDaily(d)
      setLowStock(l)
      await loadTopProducts()
    } catch {}
    setLoading(false)
  }

  const loadTopProducts = async () => {
    try {
      const data = await api.getTopProducts(days)
      setTopProducts(data)
    } catch {}
  }

  const fmt = (n) => Number(n || 0).toLocaleString('th-TH')
  const fmtDate = (d) => new Date(d).toLocaleDateString('th-TH', { day: 'numeric', month: 'short' })

  const totalRevenue = daily.reduce((s, d) => s + Number(d.revenue || 0), 0)
  const totalProfit  = daily.reduce((s, d) => s + Number(d.profit || 0), 0)
  const totalFee     = daily.reduce((s, d) => s + Number(d.service_fee_income || 0), 0)

  const tabs = [
    { key: 'daily',    label: '📅 รายวัน' },
    { key: 'products', label: '🏆 สินค้าขายดี' },
    { key: 'stock',    label: '⚠️ สต๊อกต่ำ' },
  ]

  return (
    <Layout title="รายงาน">
      {/* Summary cards */}
      <div style={styles.cardRow}>
        <div style={styles.card}>
          <div style={styles.cardVal}>฿{fmt(totalRevenue)}</div>
          <div style={styles.cardLabel}>รายได้รวม</div>
        </div>
        <div style={{ ...styles.card, background: '#EEF4FF' }}>
          <div style={{ ...styles.cardVal, color: '#2563EB' }}>฿{fmt(totalProfit)}</div>
          <div style={styles.cardLabel}>กำไรรวม</div>
        </div>
        <div style={{ ...styles.card, background: '#FFF7E6' }}>
          <div style={{ ...styles.cardVal, color: '#D97706' }}>฿{fmt(totalFee)}</div>
          <div style={styles.cardLabel}>ค่าธรรมเนียม</div>
        </div>
      </div>

      {/* Tabs */}
      <div style={styles.tabBar}>
        {tabs.map(t => (
          <button key={t.key} style={{ ...styles.tabBtn, ...(tab === t.key ? styles.tabActive : {}) }}
            onClick={() => setTab(t.key)}>
            {t.label}
          </button>
        ))}
      </div>

      {loading && <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>กำลังโหลด...</div>}

      {/* Daily tab */}
      {tab === 'daily' && !loading && (
        <div style={styles.list}>
          {daily.length === 0 && <div style={styles.empty}>ยังไม่มีข้อมูล</div>}
          {daily.map(d => (
            <div key={d.sale_date} style={styles.dayCard}>
              <div style={styles.dayDate}>{fmtDate(d.sale_date)}</div>
              <div style={styles.dayStats}>
                <div style={styles.stat}>
                  <div style={styles.statVal}>฿{fmt(d.revenue)}</div>
                  <div style={styles.statLabel}>ขาย</div>
                </div>
                <div style={styles.statDivider} />
                <div style={styles.stat}>
                  <div style={{ ...styles.statVal, color: '#2563EB' }}>฿{fmt(d.profit)}</div>
                  <div style={styles.statLabel}>กำไร</div>
                </div>
                <div style={styles.statDivider} />
                <div style={styles.stat}>
                  <div style={{ ...styles.statVal, color: '#D97706' }}>฿{fmt(d.service_fee_income)}</div>
                  <div style={styles.statLabel}>ค่าธรรมเนียม</div>
                </div>
                <div style={styles.statDivider} />
                <div style={styles.stat}>
                  <div style={{ ...styles.statVal, color: '#666' }}>{d.total_sales}</div>
                  <div style={styles.statLabel}>บิล</div>
                </div>
              </div>
              {/* Profit bar */}
              <div style={styles.barBg}>
                <div style={{
                  ...styles.barFill,
                  width: `${Math.min(100, (d.profit / (d.revenue || 1)) * 100)}%`,
                }} />
              </div>
              <div style={{ fontSize: 11, color: '#999', marginTop: 2 }}>
                margin {d.revenue > 0 ? ((d.profit / d.revenue) * 100).toFixed(1) : 0}%
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Top products tab */}
      {tab === 'products' && !loading && (
        <>
          <div style={styles.daysRow}>
            {[7, 14, 30].map(d => (
              <button key={d} style={{ ...styles.dayPill, ...(days === d ? styles.dayPillActive : {}) }}
                onClick={() => setDays(d)}>
                {d} วัน
              </button>
            ))}
          </div>
          <div style={styles.list}>
            {topProducts.length === 0 && <div style={styles.empty}>ยังไม่มีข้อมูล</div>}
            {topProducts.map((p, i) => (
              <div key={p.name} style={styles.productRow}>
                <div style={{ ...styles.rank, background: i < 3 ? ['#FFD700','#C0C0C0','#CD7F32'][i] : '#EEE', color: i < 3 ? 'white' : '#999' }}>
                  {i + 1}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={styles.prodName}>{p.name}</div>
                  <div style={styles.prodSub}>ขาย {fmt(p.total_qty)} หน่วย</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, color: GREEN }}>฿{fmt(p.total_revenue)}</div>
                  <div style={{ fontSize: 12, color: '#2563EB' }}>กำไร ฿{fmt(p.total_profit)}</div>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Low stock tab */}
      {tab === 'stock' && !loading && (
        <div style={styles.list}>
          {lowStock.length === 0 && (
            <div style={{ ...styles.empty, color: GREEN }}>สต๊อกปกติทุกรายการ ✅</div>
          )}
          {lowStock.map(s => (
            <div key={s.id} style={styles.stockRow}>
              <div style={styles.stockIcon}>📦</div>
              <div style={{ flex: 1 }}>
                <div style={styles.prodName}>{s.name}</div>
                <div style={styles.prodSub}>ขั้นต่ำ {s.min_qty} {s.sell_unit}</div>
              </div>
              <div style={styles.stockQty}>
                <span style={{ color: '#E24B4A', fontWeight: 700, fontSize: 18 }}>{s.quantity}</span>
                <span style={{ fontSize: 12, color: '#999' }}> {s.sell_unit}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  )
}

const styles = {
  cardRow: { display: 'flex', gap: 8, marginBottom: 14 },
  card: { flex: 1, background: '#E1F5EE', borderRadius: 12, padding: '10px 8px', textAlign: 'center' },
  cardVal: { fontSize: 15, fontWeight: 700, color: GREEN },
  cardLabel: { fontSize: 11, color: '#666', marginTop: 2 },

  tabBar: { display: 'flex', gap: 6, marginBottom: 12 },
  tabBtn: {
    flex: 1, background: 'white', border: '1px solid #E8E8E0', borderRadius: 10,
    padding: '8px 4px', fontSize: 12, cursor: 'pointer', fontFamily: "'Sarabun', sans-serif", color: '#666',
  },
  tabActive: { background: '#E1F5EE', border: '1px solid #1D9E75', color: GREEN, fontWeight: 600 },

  list: { display: 'flex', flexDirection: 'column', gap: 8 },
  empty: { textAlign: 'center', color: '#999', padding: 40 },

  dayCard: { background: 'white', border: '1px solid #EEEEE8', borderRadius: 12, padding: '12px 14px' },
  dayDate: { fontSize: 14, fontWeight: 700, marginBottom: 10, color: '#333' },
  dayStats: { display: 'flex', alignItems: 'center', marginBottom: 8 },
  stat: { flex: 1, textAlign: 'center' },
  statVal: { fontSize: 14, fontWeight: 700, color: GREEN },
  statLabel: { fontSize: 10, color: '#999', marginTop: 1 },
  statDivider: { width: 1, height: 28, background: '#EEEEE8' },
  barBg: { height: 4, background: '#F0F0EC', borderRadius: 4, overflow: 'hidden' },
  barFill: { height: '100%', background: GREEN, borderRadius: 4, transition: 'width 0.5s' },

  daysRow: { display: 'flex', gap: 8, marginBottom: 10 },
  dayPill: {
    flex: 1, background: 'white', border: '1px solid #E8E8E0', borderRadius: 20,
    padding: '7px 0', fontSize: 13, cursor: 'pointer', fontFamily: "'Sarabun', sans-serif",
  },
  dayPillActive: { background: GREEN, color: 'white', border: '1px solid ' + GREEN, fontWeight: 600 },

  productRow: {
    background: 'white', border: '1px solid #EEEEE8', borderRadius: 12,
    padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10,
  },
  rank: { width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13, fontWeight: 700, flexShrink: 0 },
  prodName: { fontSize: 14, fontWeight: 600 },
  prodSub: { fontSize: 12, color: '#999', marginTop: 1 },

  stockRow: { background: 'white', border: '1px solid #EEEEE8', borderRadius: 12, padding: '12px 14px', display: 'flex', alignItems: 'center', gap: 10 },
  stockIcon: { fontSize: 24 },
  stockQty: { textAlign: 'right' },
}

