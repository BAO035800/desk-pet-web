import { useState } from 'react'
import { relTime, useStore } from '../data/store.jsx'

const LATEST_FW = 'v0.4.2'
const DEMO_USERS = [
  { name: 'Trần Hùng', email: 'hung.tran@email.com', robots: 1, ai: 'Mặc định', joined: '03/11/2026', status: 'active' },
  { name: 'Lê Phương', email: 'phuongle@email.com', robots: 2, ai: 'Khóa riêng', joined: '18/11/2026', status: 'active' },
  { name: 'Nguyễn Quân', email: 'quan.ng@email.com', robots: 0, ai: 'Mặc định', joined: '01/12/2026', status: 'pending' },
  { name: 'Võ Thảo', email: 'thaovo@email.com', robots: 1, ai: 'Mặc định', joined: '25/09/2026', status: 'locked' },
]
const DEMO_DEVICES = [
  { code: 'MC-2214', name: 'Tí', owner: 'Trần Hùng', firmware: 'v0.4.2', status: 'online', lastSeen: new Date(Date.now() - 60e3).toISOString() },
  { code: 'MC-0981', name: 'Na', owner: 'Lê Phương', firmware: 'v0.3.1', status: 'error', lastSeen: new Date(Date.now() - 5 * 36e5).toISOString() },
]
const USTATUS = { active: ['Hoạt động', 'badge-ok'], pending: ['Chưa ghép robot', 'badge-off'], locked: ['Tạm khóa', 'badge-err'] }
const DSTATUS = { online: ['Trực tuyến', 'badge-ok'], chatting: ['Trực tuyến', 'badge-ok'], offline: ['Ngoại tuyến', 'badge-off'], error: ['Lỗi kết nối', 'badge-err'] }
const initials = (n) => n.split(' ').map((x) => x[0]).slice(-2).join('').toUpperCase()

export default function Admin() {
  const { state } = useStore()
  const [tab, setTab] = useState('users')
  const [q, setQ] = useState('')
  const me = { name: state.user.name, email: state.user.email, robots: state.robots.length, ai: state.robots.some((r) => Object.values(r.providers || {}).some((p) => p.key)) ? 'Khóa riêng' : 'Mặc định', joined: 'Bạn', status: 'active' }
  const users = [me, ...DEMO_USERS].filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase()))
  const devices = [
    ...state.robots.map((r) => ({ code: `MC-${r.id.slice(-4).toUpperCase()}`, name: r.name, owner: state.user.name, firmware: r.firmware, status: r.status, lastSeen: r.lastSeen })),
    ...DEMO_DEVICES,
  ].filter((d) => `${d.code} ${d.name} ${d.owner}`.toLowerCase().includes(q.toLowerCase()))
  const allDevices = state.robots.length + DEMO_DEVICES.length
  const online = state.robots.filter((r) => r.status !== 'offline').length + 1
  const old = devices.filter((d) => d.firmware !== LATEST_FW).length

  return (
    <div className="section">
      <div className="page-head">
        <div><h1>Quản trị hệ thống</h1><p>Người dùng và thiết bị trên máy chủ này. Bản demo kèm vài dòng dữ liệu mẫu bên cạnh robot của bạn.</p></div>
      </div>
      <div className="card kpi-strip">
        <div><span>Người dùng</span><b className="num">{DEMO_USERS.length + 1}</b><small>Tài khoản trên máy chủ</small></div>
        <div><span>Thiết bị</span><b className="num">{allDevices}</b><small>{online} đang trực tuyến</small></div>
        <div><span>Cần cập nhật firmware</span><b className="num">{old}</b><small>Bản mới nhất {LATEST_FW}</small></div>
      </div>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="row wrap" style={{ justifyContent: 'space-between', padding: '14px 18px', borderBottom: '1px solid var(--line)' }}>
          <div className="seg" role="tablist" aria-label="Bảng dữ liệu" style={{ flexWrap: 'nowrap' }}>
            <button role="tab" aria-selected={tab === 'users'} className={tab === 'users' ? 'on' : ''} onClick={() => setTab('users')}>Người dùng</button>
            <button role="tab" aria-selected={tab === 'devices'} className={tab === 'devices' ? 'on' : ''} onClick={() => setTab('devices')}>Thiết bị</button>
          </div>
          <label style={{ minWidth: 240 }}><span className="sr-only">Tìm kiếm</span>
            <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === 'users' ? 'Tìm theo tên, email' : 'Tìm theo mã, chủ sở hữu'} />
          </label>
        </div>
        <div style={{ overflowX: 'auto' }}>
          {tab === 'users' ? (
            <table className="ptable">
              <thead><tr><th>Người dùng</th><th>Robot</th><th>Nhà cung cấp AI</th><th>Ngày tham gia</th><th>Trạng thái</th></tr></thead>
              <tbody>{users.map((u) => (
                <tr key={u.email}>
                  <td><div className="row" style={{ gap: 10 }}><span className="avatar" aria-hidden="true">{initials(u.name)}</span><div><b>{u.name}</b><div className="small muted">{u.email}</div></div></div></td>
                  <td className="num">{u.robots}</td><td>{u.ai}</td><td className="muted">{u.joined}</td>
                  <td><span className={`badge ${USTATUS[u.status][1]}`}>{USTATUS[u.status][0]}</span></td>
                </tr>
              ))}</tbody>
            </table>
          ) : (
            <table className="ptable">
              <thead><tr><th>Mã thiết bị</th><th>Tên robot</th><th>Chủ sở hữu</th><th>Firmware</th><th>Trạng thái</th><th>Lần cuối kết nối</th></tr></thead>
              <tbody>{devices.map((d) => (
                <tr key={d.code}>
                  <td className="mono" style={{ fontWeight: 600 }}>{d.code}</td><td>{d.name}</td><td className="muted">{d.owner}</td>
                  <td><span className="row" style={{ gap: 6 }}><span className="num">{d.firmware}</span>{d.firmware !== LATEST_FW && <span className="badge badge-warn" style={{ fontSize: 11 }}>Cần cập nhật</span>}</span></td>
                  <td><span className={`badge ${DSTATUS[d.status][1]}`}><span className="dot" />{DSTATUS[d.status][0]}</span></td>
                  <td className="muted">{relTime(d.lastSeen)}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
          {(tab === 'users' ? users : devices).length === 0 && <p className="muted" style={{ padding: 20 }}>Không có kết quả khớp “{q}”.</p>}
        </div>
      </div>
    </div>
  )
}
