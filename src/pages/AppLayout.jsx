import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import RobotFace from '../components/RobotFace.jsx'
import { useStore } from '../data/store.jsx'

const NAV = [
  { to: '/app/robot', label: 'Robot của tôi', short: 'Robot', icon: 'robot' },
  { to: '/app/plugin', label: 'Plugin', short: 'Plugin', icon: 'plug' },
  { to: '/app/loi-nhac', label: 'Lời nhắc', short: 'Lời nhắc', icon: 'bell' },
  { to: '/app/tai-khoan', label: 'Cài đặt tài khoản', short: 'Tài khoản', icon: 'settings' },
]

export function Brand({ to = '/' }) {
  return (
    <Link to={to} className="brand">
      <RobotFace expression="happy" size={38} blink={false} rounded={10} label="Logo Mochi" />
      Mochi
    </Link>
  )
}

function titleFor(path) {
  if (path.startsWith('/app/robot/')) return 'Chi tiết robot'
  if (path.startsWith('/app/robot')) return 'Robot của tôi'
  if (path.startsWith('/app/plugin/')) return 'Cấu hình plugin'
  if (path.startsWith('/app/plugin')) return 'Plugin'
  if (path.startsWith('/app/loi-nhac')) return 'Lời nhắc'
  if (path.startsWith('/app/tai-khoan')) return 'Cài đặt tài khoản'
  return ''
}

export default function AppLayout() {
  const { state, logout, setTheme } = useStore()
  const loc = useLocation()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)
  const menuRef = useRef(null)
  useEffect(() => setOpen(false), [loc.pathname])
  useEffect(() => {
    const h = (e) => { if (!menuRef.current?.contains(e.target)) setOpen(false) }
    const k = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k) }
  }, [])
  const u = state.user
  const initials = u.name.split(' ').map((x) => x[0]).slice(-2).join('').toUpperCase()

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Điều hướng chính">
        <Brand to="/app/robot" />
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Icon name={n.icon} /> {n.label}
          </NavLink>
        ))}
        <div className="spacer" />
        <Link to="/gia-lap" className="nav-link"><Icon name="play" /> Robot giả lập</Link>
        <Link to="/" className="nav-link"><Icon name="heart" /> Trang giới thiệu</Link>
        <div className="card flat" style={{ padding: 14, marginTop: 8, background: 'var(--ai-soft)', border: 0 }}>
          <div className="row" style={{ gap: 8, marginBottom: 6 }}><Icon name="shield" size={18} style={{ color: 'var(--ai)' }} /><b className="small">Dữ liệu của bạn</b></div>
          <p className="small muted">Bạn toàn quyền xem, sửa và xóa những gì robot ghi nhớ.</p>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <h1 style={{ fontSize: 20 }}>{titleFor(loc.pathname)}</h1>
          <div className="spacer" />
          <button className="btn btn-ghost btn-icon" onClick={() => setTheme(state.theme === 'dark' ? 'light' : 'dark')} aria-label={state.theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}>
            <Icon name={state.theme === 'dark' ? 'sun' : 'moon'} />
          </button>
          <div style={{ position: 'relative' }} ref={menuRef}>
            <button className="avatar-btn" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}>
              <span className="avatar" aria-hidden="true">{initials}</span>
              <span className="hide-sm">{u.name}</span>
              <Icon name="chevronDown" size={16} />
            </button>
            {open && (
              <div className="menu" role="menu">
                <div style={{ padding: '8px 12px 10px' }}>
                  <b>{u.name}</b>
                  <div className="small muted">{u.email}</div>
                </div>
                <hr className="divider" />
                <Link role="menuitem" to="/app/tai-khoan"><Icon name="user" size={18} /> Tài khoản</Link>
                <Link role="menuitem" to="/gia-lap"><Icon name="play" size={18} /> Robot giả lập</Link>
                <button role="menuitem" onClick={() => { logout(); nav('/dang-nhap') }}><Icon name="logout" size={18} /> Đăng xuất</button>
              </div>
            )}
          </div>
        </header>
        <main className="content" id="main">
          <Outlet />
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Điều hướng chính">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name={n.icon} size={22} /> {n.short}
          </NavLink>
        ))}
        <Link to="/gia-lap"><Icon name="play" size={22} /> Giả lập</Link>
      </nav>
    </div>
  )
}
