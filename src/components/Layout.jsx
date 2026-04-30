import { useLocation, useNavigate } from 'react-router-dom'
import { getName, isOwner, logout } from '../lib/auth'

const tabs = [
  { path: '/',         icon: '🏠', label: 'หน้าหลัก' },
  { path: '/sale',     icon: '🛒', label: 'ขายสินค้า' },
  { path: '/stock',    icon: '📦', label: 'สต๊อก'    },
  { path: '/debt',     icon: '👤', label: 'หนี้'      },
  { path: '/reports',  icon: '📊', label: 'รายงาน'   },
]

export default function Layout({ children, title, back }) {
  const location = useLocation()
  const navigate = useNavigate()

  return (
    <div style={styles.root}>
      {/* Top bar */}
      <div style={styles.topbar}>
        <div style={styles.topLeft}>
          {back && (
            <button style={styles.backBtn} onClick={() => navigate(-1)}>‹</button>
          )}
          <span style={styles.topTitle}>{title || 'ร้านโชห่วย'}</span>
        </div>
        <div style={styles.topRight}>
          <span style={styles.userName}>{getName()}</span>
          {isOwner() && <span style={styles.ownerBadge}>เจ้าของ</span>}
          <button style={styles.logoutBtn} onClick={logout}>ออก</button>
        </div>
      </div>

      {/* Page content */}
      <div style={styles.content}>{children}</div>

      {/* Bottom nav */}
      <nav style={styles.bottomNav}>
        {tabs.map((tab) => {
          // owner-only tabs
          if ((tab.path === '/reports') && !isOwner()) return null
          const active = location.pathname === tab.path
          return (
            <button
              key={tab.path}
              style={{ ...styles.tab, ...(active ? styles.tabActive : {}) }}
              onClick={() => navigate(tab.path)}
            >
              <span style={styles.tabIcon}>{tab.icon}</span>
              <span style={styles.tabLabel}>{tab.label}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}

const GREEN = '#1D9E75'

const styles = {
  root: {
    display: 'flex', flexDirection: 'column',
    height: '100dvh', maxWidth: 480, margin: '0 auto',
    background: '#F5F5F0', fontFamily: "'Sarabun', sans-serif",
    position: 'relative',
  },
  topbar: {
    background: GREEN, padding: '12px 16px',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    flexShrink: 0,
  },
  topLeft: { display: 'flex', alignItems: 'center', gap: 8 },
  backBtn: {
    background: 'none', border: 'none', color: 'white',
    fontSize: 26, cursor: 'pointer', lineHeight: 1, padding: '0 4px 0 0',
  },
  topTitle: { color: 'white', fontSize: 17, fontWeight: 600 },
  topRight: { display: 'flex', alignItems: 'center', gap: 6 },
  userName: { color: 'rgba(255,255,255,0.9)', fontSize: 13 },
  ownerBadge: {
    background: 'rgba(255,255,255,0.2)', color: 'white',
    fontSize: 11, borderRadius: 20, padding: '2px 8px',
  },
  logoutBtn: {
    background: 'rgba(255,255,255,0.15)', border: 'none', color: 'white',
    fontSize: 12, borderRadius: 6, padding: '4px 10px', cursor: 'pointer',
  },
  content: { flex: 1, overflowY: 'auto', padding: '12px 14px 8px' },
  bottomNav: {
    display: 'flex', borderTop: '1px solid #E0E0DB',
    background: 'white', flexShrink: 0,
  },
  tab: {
    flex: 1, background: 'none', border: 'none', cursor: 'pointer',
    padding: '8px 0', display: 'flex', flexDirection: 'column',
    alignItems: 'center', gap: 2, color: '#999',
  },
  tabActive: { color: GREEN },
  tabIcon: { fontSize: 22 },
  tabLabel: { fontSize: 10, fontWeight: 500 },
}
