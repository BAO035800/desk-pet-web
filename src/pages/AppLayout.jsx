import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import RobotFace from '../components/RobotFace.jsx'
import { useStore } from '../data/store.jsx'

export const NAV_GROUPS = [
  { label: 'Robot', items: [
    { to: '/app/robot', label: 'Robot của tôi', icon: 'grid' },
    { to: '/app/cai-dat', label: 'Cài đặt robot', icon: 'settings' },
    { to: '/app/tri-nho', label: 'Trí nhớ', icon: 'list' },
    { to: '/app/lich-su', label: 'Lịch sử hội thoại', icon: 'clock' },
  ] },
  { label: 'Kết nối', items: [
    { to: '/app/plugin', label: 'Plugin', icon: 'plug' },
    { to: '/app/nha-cung-cap', label: 'Nhà cung cấp AI', icon: 'cpu' },
    { to: '/app/hen-gio', label: 'Hẹn giờ', icon: 'zap' },
    { to: '/app/loi-nhac', label: 'Lời nhắc', icon: 'bell' },
  ] },
  { label: 'Thử nghiệm', items: [{ to: '/app/thu-tren-web', label: 'Thử trên web', icon: 'play' }] },
  { label: 'Quản trị', items: [{ to: '/app/admin', label: 'Admin', icon: 'shield' }] },
]
const BOTTOM = [
  { to: '/app/robot', label: 'Robot', icon: 'grid' },
  { to: '/app/tri-nho', label: 'Trí nhớ', icon: 'list' },
  { to: '/app/plugin', label: 'Plugin', icon: 'plug' },
  { to: '/app/hen-gio', label: 'Hẹn giờ', icon: 'zap' },
]

export function Brand({ to = '/' }) {
  return (
    <Link to={to} className="brand">
      <span className="brand-mark" aria-hidden="true"><span /><span /></span>
      Mochi
    </Link>
  )
}

export function useCurrentRobot() {
  const { state } = useStore()
  return state.robots.find((r) => r.id === state.currentRobotId) || state.robots[0] || null
}

const statusText = (r) => (r.status === 'offline' ? 'Ngoại tuyến' : r.status === 'chatting' ? 'Đang trò chuyện' : 'Đang trực tuyến')

function RobotSwitcher({ compact }) {
  const { state, setCurrentRobot } = useStore()
  const robot = useCurrentRobot()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const loc = useLocation()
  useEffect(() => setOpen(false), [loc.pathname])
  useEffect(() => {
    const h = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    const k = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k) }
  }, [])
  if (!robot) return <Link to="/app/robot?them=1" className="robot-switch"><span className="icon-tile"><Icon name="plus" /></span><b>Thêm robot</b></Link>
  const off = robot.status === 'offline'
  return (
    <div className="robot-switch-wrap" ref={ref}>
      <button type="button" className={`robot-switch ${compact ? 'compact' : ''}`} onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open} aria-label={`Robot đang chọn: ${robot.name}. Đổi robot`}>
        <RobotFace expression={off ? 'disconnected' : robot.face} size={compact ? 34 : 46} blink={false} rounded={9} eyeColor={robot.eyeColor} label="" />
        <span className="rs-text">
          <b>{robot.name}</b>
          {!compact && <span className={`rs-status ${off ? 'off' : ''}`}><span className="dot" />{statusText(robot)}</span>}
        </span>
        <Icon name="chevronDown" size={16} />
      </button>
      {open && (
        <div className="menu rs-menu" role="listbox" aria-label="Chọn robot">
          {state.robots.map((r) => (
            <button key={r.id} role="option" aria-selected={r.id === robot.id} onClick={() => { setCurrentRobot(r.id); setOpen(false) }}>
              <RobotFace expression={r.status === 'offline' ? 'disconnected' : r.face} size={32} blink={false} rounded={7} eyeColor={r.eyeColor} label="" />
              <span style={{ flex: 1, textAlign: 'left' }}><b>{r.name}</b><span className="small muted" style={{ display: 'block' }}>{statusText(r)}</span></span>
              {r.id === robot.id && <Icon name="check" size={16} />}
            </button>
          ))}
          <hr className="divider" />
          <Link to="/app/robot?them=1"><Icon name="plus" size={18} /> Thêm robot</Link>
        </div>
      )}
    </div>
  )
}

export default function AppLayout() {
  const { state, logout, setTheme } = useStore()
  const nav = useNavigate()
  const loc = useLocation()
  const [more, setMore] = useState(false)
  useEffect(() => setMore(false), [loc.pathname])
  const u = state.user
  const initials = u.name.split(' ').map((x) => x[0]).slice(-2).join('').toUpperCase()
  const dark = state.theme === 'dark'
  const themeBtn = (
    <button className="btn btn-ghost btn-icon" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối'}>
      <Icon name={dark ? 'sun' : 'moon'} size={18} />
    </button>
  )
  const inMore = !BOTTOM.some((b) => loc.pathname.startsWith(b.to))

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Điều hướng chính">
        <Brand to="/app/robot" />
        <RobotSwitcher />
        <nav className="side-nav">
          {NAV_GROUPS.map((g) => (
            <div key={g.label} className="side-group">
              <span className="side-label">{g.label}</span>
              {g.items.map((n) => (
                <NavLink key={n.to} to={n.to} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <Icon name={n.icon} size={19} /> {n.label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="spacer" />
        <div className="side-user">
          <Link to="/app/tai-khoan" className="side-user-link" aria-label={`Tài khoản: ${u.name}`}>
            <span className="avatar" aria-hidden="true">{initials}</span>
            <span className="side-user-text"><b>{u.name}</b><span>{u.email}</span></span>
          </Link>
          {themeBtn}
          <button className="btn btn-ghost btn-icon" onClick={() => { logout(); nav('/dang-nhap') }} aria-label="Đăng xuất"><Icon name="logout" size={18} /></button>
        </div>
      </aside>

      <div className="main">
        <header className="mobile-top">
          <Brand to="/app/robot" />
          <div className="spacer" />
          <RobotSwitcher compact />
          {themeBtn}
        </header>
        <main className="content" id="main">
          <Outlet />
        </main>
      </div>

      <nav className="bottom-nav" aria-label="Điều hướng chính">
        {BOTTOM.map((n) => (
          <NavLink key={n.to} to={n.to} className={({ isActive }) => (isActive ? 'active' : '')}>
            <Icon name={n.icon} size={22} /> {n.label}
          </NavLink>
        ))}
        <button type="button" className={inMore ? 'active' : ''} onClick={() => setMore((m) => !m)} aria-expanded={more} aria-haspopup="menu"><Icon name="menu" size={22} /> Thêm</button>
      </nav>
      {more && (
        <div className="more-sheet" role="menu" aria-label="Mục khác">
          {NAV_GROUPS.flatMap((g) => g.items).filter((n) => !BOTTOM.some((b) => b.to === n.to)).map((n) => (
            <Link key={n.to} role="menuitem" to={n.to}><Icon name={n.icon} size={20} /> {n.label}</Link>
          ))}
          <Link role="menuitem" to="/app/tai-khoan"><Icon name="user" size={20} /> Tài khoản</Link>
          <button role="menuitem" onClick={() => { logout(); nav('/dang-nhap') }}><Icon name="logout" size={20} /> Đăng xuất</button>
        </div>
      )}
    </div>
  )
}

// Bọc các trang áp cho robot đang chọn.
export function WithRobot({ children }) {
  const robot = useCurrentRobot()
  if (!robot) return <Navigate to="/app/robot" replace />
  return children(robot)
}
