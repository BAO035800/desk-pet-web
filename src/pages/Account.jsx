import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Icon, { GoogleLogo } from '../components/Icon.jsx'
import { ConfirmDialog, PasswordInput, Seg, useToast } from '../components/ui.jsx'
import { useStore } from '../data/store.jsx'

export default function Account() {
  const { state, updateUser, setTheme, logout, resetDemo } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const u = state.user
  const [info, setInfo] = useState({ name: u.name, email: u.email })
  const [pw, setPw] = useState({ cur: '', next: '' })
  const [del, setDel] = useState(false)

  const exportData = () => {
    const blob = new Blob([JSON.stringify({ user: u, robots: state.robots, reminders: state.reminders }, null, 2)], { type: 'application/json' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'mochi-du-lieu.json'; a.click()
    toast('Đã xuất dữ liệu')
  }

  return (
    <div className="section" style={{ maxWidth: 820 }}>
      <div className="card section">
        <h3>Thông tin cá nhân</h3>
        <div className="grid-2">
          <div className="field"><label htmlFor="an">Họ và tên</label><input id="an" className="input" value={info.name} onChange={(e) => setInfo({ ...info, name: e.target.value })} autoComplete="name" /></div>
          <div className="field"><label htmlFor="ae">Email</label><input id="ae" className="input" type="email" value={info.email} onChange={(e) => setInfo({ ...info, email: e.target.value })} autoComplete="email" /></div>
        </div>
        <div className="row"><div className="spacer" /><button className="btn btn-primary" onClick={() => { updateUser(info); toast('Đã lưu thông tin') }}>Lưu</button></div>
      </div>

      <div className="card section">
        <h3>Đổi mật khẩu</h3>
        <div className="grid-2">
          <div className="field"><label htmlFor="pc">Mật khẩu hiện tại</label><PasswordInput id="pc" value={pw.cur} onChange={(v) => setPw({ ...pw, cur: v })} /></div>
          <div className="field"><label htmlFor="pn">Mật khẩu mới</label><PasswordInput id="pn" value={pw.next} onChange={(v) => setPw({ ...pw, next: v })} autoComplete="new-password" placeholder="Ít nhất 8 ký tự" /></div>
        </div>
        <div className="row"><div className="spacer" /><button className="btn btn-primary" disabled={!pw.cur || pw.next.length < 8} onClick={() => { setPw({ cur: '', next: '' }); toast('Đã đổi mật khẩu') }}>Đổi mật khẩu</button></div>
      </div>

      <div className="card section">
        <h3>Tài khoản Google đã liên kết</h3>
        {u.google ? (
          <div className="row wrap"><GoogleLogo size={28} /><div style={{ flex: 1 }}><b>{u.google}</b><div className="small muted">Dùng để đăng nhập và kết nối Calendar, Gmail</div></div><button className="btn btn-danger-ghost btn-sm" onClick={() => { updateUser({ google: null }); toast('Đã hủy liên kết Google') }}>Hủy liên kết</button></div>
        ) : (
          <div className="row wrap"><p className="muted" style={{ flex: 1 }}>Chưa liên kết tài khoản Google.</p><button className="btn btn-secondary" onClick={() => { updateUser({ google: info.email.includes('@gmail') ? info.email : 'ban@gmail.com' }); toast('Đã liên kết Google') }}><GoogleLogo /> Liên kết Google</button></div>
        )}
      </div>

      <div className="card section">
        <h3>Giao diện</h3>
        <div className="row wrap"><p className="muted" style={{ flex: 1 }}>Chế độ hiển thị</p>
          <Seg value={state.theme} onChange={setTheme} label="Chế độ hiển thị" options={[{ value: 'light', label: 'Sáng', icon: 'sun' }, { value: 'dark', label: 'Tối', icon: 'moon' }]} />
        </div>
      </div>

      <div className="card section">
        <h3>Dữ liệu</h3>
        <div className="row wrap"><p className="muted" style={{ flex: 1, minWidth: 220 }}>Tải về toàn bộ thông tin tài khoản, trí nhớ robot, hội thoại và lời nhắc (JSON).</p><button className="btn btn-secondary" onClick={exportData}><Icon name="download" size={18} /> Xuất dữ liệu</button></div>
        <div className="row wrap"><p className="muted" style={{ flex: 1, minWidth: 220 }}>Khôi phục dữ liệu mẫu của bản demo.</p><button className="btn btn-ghost" onClick={() => { resetDemo(); toast('Đã khôi phục dữ liệu mẫu', 'info') }}><Icon name="refresh" size={18} /> Khôi phục dữ liệu mẫu</button></div>
      </div>

      <div className="card danger-zone row wrap">
        <div style={{ flex: 1, minWidth: 220 }}><h3 style={{ color: 'var(--err)' }}>Xóa tài khoản</h3><p className="small muted">Xóa vĩnh viễn tài khoản, mọi robot đã liên kết và toàn bộ dữ liệu. Không thể hoàn tác.</p></div>
        <button className="btn btn-danger" onClick={() => setDel(true)}><Icon name="trash" size={18} /> Xóa tài khoản</button>
      </div>
      <ConfirmDialog open={del} onClose={() => setDel(false)} title="Xóa tài khoản?" requireText="XÓA TÀI KHOẢN" confirmText="Xóa vĩnh viễn" message="Toàn bộ robot, trí nhớ, hội thoại và lời nhắc sẽ bị xóa." onConfirm={() => { try { localStorage.removeItem('mochi.state.v1') } catch (e) { /* */ } resetDemo(); logout(); nav('/') }} />
    </div>
  )
}
