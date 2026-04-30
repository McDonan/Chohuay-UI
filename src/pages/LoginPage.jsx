import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { saveAuth } from '../lib/auth'

const GREEN = '#1D9E75'

export default function LoginPage() {
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const handlePress = (val) => {
    if (val === 'del') return setPin((p) => p.slice(0, -1))
    if (pin.length >= 4) return
    const next = pin + val
    setPin(next)
    if (next.length === 4) submit(next)
  }

  const submit = async (p) => {
    setLoading(true)
    setError('')
    try {
      const res = await api.login(p)
      saveAuth(res.access_token, res.role, res.name)
      navigate('/')
    } catch {
      setError('PIN ไม่ถูกต้อง ลองใหม่อีกครั้ง')
      setPin('')
    } finally {
      setLoading(false)
    }
  }

  const keys = ['1','2','3','4','5','6','7','8','9','','0','del']

  return (
    <div style={styles.root}>
      <div style={styles.header}>
        <div style={styles.logo}>🏪</div>
        <h1 style={styles.storeName}>ร้านโชห่วย</h1>
        <p style={styles.sub}>กรอก PIN เพื่อเข้าใช้งาน</p>
      </div>

      {/* PIN dots */}
      <div style={styles.dots}>
        {[0,1,2,3].map(i => (
          <div key={i} style={{
            ...styles.dot,
            background: i < pin.length ? GREEN : '#DDD',
            transform: i < pin.length ? 'scale(1.15)' : 'scale(1)',
          }} />
        ))}
      </div>

      {error && <div style={styles.error}>{error}</div>}

      {/* Numpad */}
      <div style={styles.numpad}>
        {keys.map((k, i) => (
          <button
            key={i}
            style={{
              ...styles.key,
              ...(k === '' ? styles.keyEmpty : {}),
              ...(k === 'del' ? styles.keyDel : {}),
            }}
            onClick={() => k && handlePress(k)}
            disabled={loading || !k}
          >
            {k === 'del' ? '⌫' : k}
          </button>
        ))}
      </div>
    </div>
  )
}

const styles = {
  root: {
    minHeight: '100dvh', display: 'flex', flexDirection: 'column',
    alignItems: 'center', justifyContent: 'center',
    background: 'linear-gradient(160deg, #E8F5EF 0%, #F5F5F0 60%)',
    fontFamily: "'Sarabun', sans-serif", padding: 24, gap: 28,
  },
  header: { textAlign: 'center' },
  logo: { fontSize: 56, lineHeight: 1 },
  storeName: { fontSize: 28, fontWeight: 700, color: '#1A1A1A', margin: '8px 0 4px' },
  sub: { fontSize: 15, color: '#888', margin: 0 },
  dots: { display: 'flex', gap: 16 },
  dot: {
    width: 18, height: 18, borderRadius: '50%',
    transition: 'all 0.15s ease',
  },
  error: {
    background: '#FEECEC', color: '#C0392B',
    borderRadius: 10, padding: '10px 20px', fontSize: 14,
  },
  numpad: {
    display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 12, width: '100%', maxWidth: 300,
  },
  key: {
    height: 70, borderRadius: 16, border: '1px solid #E8E8E0',
    background: 'white', fontSize: 26, fontWeight: 500,
    cursor: 'pointer', color: '#1A1A1A',
    boxShadow: '0 2px 4px rgba(0,0,0,0.06)',
    fontFamily: "'Sarabun', sans-serif",
    transition: 'transform 0.1s, background 0.1s',
  },
  keyEmpty: { background: 'transparent', border: 'none', boxShadow: 'none', cursor: 'default' },
  keyDel: { fontSize: 22, color: '#888' },
}
