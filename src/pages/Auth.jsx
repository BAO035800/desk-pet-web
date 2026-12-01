import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Icon, { GoogleLogo } from '../components/Icon.jsx'
import RobotFace from '../components/RobotFace.jsx'
import { PasswordInput, useToast } from '../components/ui.jsx'
import { useStore } from '../data/store.jsx'
import { Brand } from './AppLayout.jsx'

function AuthShell({ children, face = 'happy', bubble }) {
  return (
    <div className="auth">
      <div className="auth-form">
        <Brand />
        <div className="auth-inner">{children}</div>
        <p className="small muted" style={{ textAlign: 'center' }}>Bản demo – dữ liệu chỉ lưu trên trình duyệt của bạn.</p>
      </div>
      <div className="auth-art" aria-hidden="true">
        <div className="bubble">{bubble}</div>
        <div className="desk-robot">
          <RobotFace expression={face} size={260} />
          <div className="desk-robot-body" />
        </div>
        <div className="desk-line" />
      </div>
      <style>{`
        .auth { min-height: 100vh; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); }
        .auth-form { display: flex; flex-direction: column; padding: 28px clamp(20px, 5vw, 64px); gap: 20px; }
        .auth-inner { flex: 1; display: flex; flex-direction: column; justify-content: center; gap: 22px; max-width: 420px; width: 100%; margin: 0 auto; }
        .auth-art { position: relative; background: radial-gradient(circle at 60% 40%, var(--primary-soft), var(--ai-soft) 70%); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 22px; overflow: hidden; }
        .desk-robot { display: flex; flex-direction: column; align-items: center; animation: bob 3.2s ease-in-out infinite; }
        .desk-robot .face { border: 10px solid #F4EEE4; box-shadow: var(--shadow-lg); }
        [data-theme='dark'] .desk-robot .face { border-color: #2D2838; }
        .desk-robot-body { width: 150px; height: 36px; background: #F4EEE4; border-radius: 0 0 40px 40px; margin-top: -4px; box-shadow: var(--shadow); }
        [data-theme='dark'] .desk-robot-body { background: #2D2838; }
        .desk-line { width: 70%; height: 8px; border-radius: 99px; background: color-mix(in srgb, var(--primary) 30%, transparent); margin-top: -18px; }
        .bubble { background: var(--card); padding: 12px 18px; border-radius: 18px 18px 18px 4px; box-shadow: var(--shadow); font-weight: 600; max-width: 280px; transform: translateX(80px); }
        @keyframes bob { 50% { transform: translateY(-8px) } }
        @media (max-width: 1023px) { .auth { grid-template-columns: 1fr; } .auth-art { display: none; } }
        .or { display: flex; align-items: center; gap: 12px; color: var(--text-2); font-size: 13px; }
        .or::before, .or::after { content: ''; flex: 1; height: 1px; background: var(--line); }
        .btn-google { background: var(--card); color: var(--text); border: 1px solid var(--line-2); --h: 52px; font-size: 16px; }
        .btn-google:hover { background: var(--bg-2); }
      `}</style>
    </div>
  )
}

function useFinishLogin() {
  const { login } = useStore()
  const nav = useNavigate()
  const loc = useLocation()
  return (user) => { login(user); nav(loc.state?.from || '/app/robot', { replace: true }) }
}

export function Login() {
  const finish = useFinishLogin()
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = (e) => {
    e.preventDefault()
    if (!/^\S+@\S+\.\S+$/.test(email)) return setErr('Email chưa đúng định dạng.')
    if (pw.length < 6) return setErr('Mật khẩu cần ít nhất 6 ký tự.')
    setErr(''); setBusy(true)
    setTimeout(() => finish({ name: email.split('@')[0], email, google: null }), 500)
  }
  return (
    <AuthShell bubble="Chào cậu! Tớ nhớ cậu lắm đó ✦">
      <div className="col" style={{ gap: 6 }}>
        <h1>Đăng nhập</h1>
        <p className="muted">Quản lý robot, tính cách và trí nhớ của bạn nhỏ trên bàn.</p>
      </div>
      <button className="btn btn-google btn-block" onClick={() => finish({ name: 'Nguyễn Gia Bảo', email: 'bao@gmail.com', google: 'bao@gmail.com' })}>
        <GoogleLogo /> Đăng nhập bằng Google
      </button>
      <div className="or">hoặc dùng email</div>
      <form className="col" style={{ gap: 14 }} onSubmit={submit} noValidate>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" className={`input ${err.includes('Email') ? 'invalid' : ''}`} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ban@vidu.com" />
        </div>
        <div className="field">
          <div className="row"><label htmlFor="pw" className="label">Mật khẩu</label><div className="spacer" /><Link to="/quen-mat-khau" className="small">Quên mật khẩu?</Link></div>
          <PasswordInput id="pw" value={pw} onChange={setPw} placeholder="Ít nhất 6 ký tự" />
        </div>
        {err && <p className="err-text" role="alert"><Icon name="alert" size={16} />{err}</p>}
        <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{busy ? 'Đang đăng nhập…' : 'Đăng nhập'}</button>
      </form>
      <p className="muted" style={{ textAlign: 'center' }}>Chưa có tài khoản? <Link to="/dang-ky">Đăng ký</Link></p>
    </AuthShell>
  )
}

export function Register() {
  const finish = useFinishLogin()
  const [f, setF] = useState({ name: '', email: '', pw: '' })
  const [err, setErr] = useState({})
  const submit = (e) => {
    e.preventDefault()
    const er = {}
    if (!f.name.trim()) er.name = 'Vui lòng nhập họ tên.'
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Email chưa đúng định dạng.'
    if (f.pw.length < 8) er.pw = 'Mật khẩu cần ít nhất 8 ký tự.'
    setErr(er)
    if (!Object.keys(er).length) finish({ name: f.name.trim(), email: f.email, google: null })
  }
  return (
    <AuthShell face="surprised" bubble="Ồ, bạn mới! Mình làm quen nhé?">
      <div className="col" style={{ gap: 6 }}>
        <h1>Tạo tài khoản</h1>
        <p className="muted">Chỉ mất một phút để bắt đầu kết bạn với robot của bạn.</p>
      </div>
      <button className="btn btn-google btn-block" onClick={() => finish({ name: 'Nguyễn Gia Bảo', email: 'bao@gmail.com', google: 'bao@gmail.com' })}>
        <GoogleLogo /> Đăng ký bằng Google
      </button>
      <div className="or">hoặc</div>
      <form className="col" style={{ gap: 14 }} onSubmit={submit} noValidate>
        {[
          { k: 'name', label: 'Họ và tên', type: 'text', ac: 'name', ph: 'Nguyễn Văn A' },
          { k: 'email', label: 'Email', type: 'email', ac: 'email', ph: 'ban@vidu.com' },
        ].map((x) => (
          <div className="field" key={x.k}>
            <label htmlFor={x.k}>{x.label}</label>
            <input id={x.k} className={`input ${err[x.k] ? 'invalid' : ''}`} type={x.type} autoComplete={x.ac} placeholder={x.ph} value={f[x.k]} onChange={(e) => setF({ ...f, [x.k]: e.target.value })} aria-invalid={!!err[x.k]} />
            {err[x.k] && <span className="err-text"><Icon name="alert" size={14} />{err[x.k]}</span>}
          </div>
        ))}
        <div className="field">
          <label htmlFor="pw">Mật khẩu</label>
          <PasswordInput id="pw" value={f.pw} onChange={(v) => setF({ ...f, pw: v })} placeholder="Ít nhất 8 ký tự" autoComplete="new-password" />
          {err.pw && <span className="err-text"><Icon name="alert" size={14} />{err.pw}</span>}
        </div>
        <button className="btn btn-primary btn-lg btn-block">Tạo tài khoản</button>
      </form>
      <p className="muted" style={{ textAlign: 'center' }}>Đã có tài khoản? <Link to="/dang-nhap">Đăng nhập</Link></p>
    </AuthShell>
  )
}

export function Forgot() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const toast = useToast()
  return (
    <AuthShell face={sent ? 'happy' : 'thinking'} bubble={sent ? 'Đã gửi thư rồi nè!' : 'Hmm… để tớ giúp cậu nhớ lại.'}>
      <div className="col" style={{ gap: 6 }}>
        <h1>Quên mật khẩu</h1>
        <p className="muted">{sent ? `Chúng tôi đã gửi liên kết đặt lại mật khẩu tới ${email}. Hãy kiểm tra hộp thư (cả mục Spam).` : 'Nhập email đã đăng ký, chúng tôi sẽ gửi liên kết đặt lại mật khẩu.'}</p>
      </div>
      {!sent ? (
        <form className="col" style={{ gap: 14 }} onSubmit={(e) => { e.preventDefault(); if (/^\S+@\S+\.\S+$/.test(email)) setSent(true); else toast('Email chưa đúng định dạng', 'err') }}>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input id="email" className="input" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="ban@vidu.com" />
          </div>
          <button className="btn btn-primary btn-lg btn-block">Gửi liên kết</button>
        </form>
      ) : (
        <button className="btn btn-secondary btn-block" onClick={() => setSent(false)}>Gửi lại</button>
      )}
      <Link to="/dang-nhap" className="row" style={{ justifyContent: 'center', gap: 6 }}><Icon name="chevronLeft" size={16} /> Quay lại đăng nhập</Link>
    </AuthShell>
  )
}
