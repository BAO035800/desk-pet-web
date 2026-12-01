import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import RobotFace from '../components/RobotFace.jsx'
import { useToast } from '../components/ui.jsx'
import { useStore } from '../data/store.jsx'
import { Brand } from './AppLayout.jsx'

const FEATURES = [
  { icon: 'message', title: 'Trò chuyện tiếng Việt tự nhiên', text: 'Nói chuyện như với một người bạn, hiểu giọng Bắc, Trung, Nam và trả lời gần như tức thì.', face: 'speaking' },
  { icon: 'sparkle', title: 'Nhớ về bạn', text: 'Nhớ món bạn thích, lịch quen thuộc, chuyện bạn kể – và dùng nó đúng lúc.', face: 'happy' },
  { icon: 'bell', title: 'Chủ động nhắc nhở', text: 'Nhắc lịch từ Google Calendar, tóm tắt email quan trọng, báo thời tiết mỗi sáng.', face: 'surprised' },
  { icon: 'heart', title: 'Biểu cảm & chuyển động', text: 'Đôi mắt to biết vui, buồn, ngạc nhiên, buồn ngủ – mỗi câu trả lời đều có cảm xúc.', face: 'listening' },
  { icon: 'shield', title: 'Bạn kiểm soát dữ liệu', text: 'Xem, sửa, xóa mọi điều robot ghi nhớ. Đặt giờ im lặng. Xuất dữ liệu bất cứ lúc nào.', face: 'neutral' },
]
const FAQ = [
  ['Robot có cần kết nối internet không?', 'Có. Robot cần wifi để nhận dạng giọng nói và trò chuyện bằng AI. Khi mất mạng, robot vẫn hiện biểu cảm và báo cho bạn biết.'],
  ['Robot có nghe lén tôi không?', 'Không. Robot chỉ thu âm khi bạn giữ nút nói hoặc gọi tên. Bạn có thể xem và xóa mọi cuộc trò chuyện trên web quản lý.'],
  ['Tôi có thể dùng API key của riêng mình?', 'Có. Bạn có thể chọn nhà cung cấp (OpenAI, Claude, Gemini, Groq…) cho từng phần nhận dạng giọng nói, mô hình ngôn ngữ và giọng nói. Khóa được mã hóa khi lưu.'],
  ['Khi nào giao hàng?', 'Chúng tôi sẽ thông báo lịch giao hàng và giá chính thức qua email cho người đăng ký đặt trước.'],
]

export default function Landing() {
  const toast = useToast()
  const { state } = useStore()
  const [face, setFace] = useState(0)
  const [f, setF] = useState({ name: '', email: '', phone: '' })
  const [err, setErr] = useState({})
  const [done, setDone] = useState(false)
  const cycle = ['happy', 'listening', 'thinking', 'speaking', 'surprised', 'happy', 'sleepy']
  useEffect(() => { const t = setInterval(() => setFace((x) => (x + 1) % cycle.length), 2200); return () => clearInterval(t) }, [])

  const submit = (e) => {
    e.preventDefault()
    const er = {}
    if (!f.name.trim()) er.name = 'Vui lòng nhập họ tên.'
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = 'Email chưa đúng định dạng.'
    if (f.phone && !/^[0-9+ ]{9,13}$/.test(f.phone)) er.phone = 'Số điện thoại chưa hợp lệ.'
    setErr(er)
    if (!Object.keys(er).length) { setDone(true); toast('Đã đăng ký đặt trước!') }
  }

  return (
    <div className="landing">
      <header className="l-nav">
        <Brand />
        <nav className="row l-links" aria-label="Trang">
          <a href="#tinh-nang">Tính năng</a><a href="#cach-hoat-dong">Cách hoạt động</a><a href="#hoi-dap">Hỏi đáp</a>
        </nav>
        <div className="spacer" />
        <Link to="/gia-lap" className="btn btn-ghost btn-sm hide-xs">Thử robot giả lập</Link>
        <Link to={state.user ? '/app/robot' : '/dang-nhap'} className="btn btn-secondary btn-sm">{state.user ? 'Vào web quản lý' : 'Đăng nhập'}</Link>
      </header>

      <section className="hero">
        <div className="hero-text">
          <span className="badge badge-primary"><Icon name="sparkle" size={14} /> Robot đồng hành AI · tiếng Việt</span>
          <h1>Người bạn nhỏ trên bàn làm việc của bạn</h1>
          <p className="lead">Mochi trò chuyện bằng tiếng Việt, nhớ những điều bạn kể, nhắc lịch, đọc email quan trọng và báo thời tiết – với đôi mắt biết cười.</p>
          <div className="row wrap">
            <a href="#dat-truoc" className="btn btn-primary btn-lg">Đăng ký đặt trước <Icon name="arrowRight" size={18} /></a>
            <Link to="/gia-lap" className="btn btn-secondary btn-lg"><Icon name="play" size={18} /> Trò chuyện thử</Link>
          </div>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="desk">
            <div className="mug"><span /></div>
            <div className="bot">
              <div className="bot-head"><RobotFace expression={cycle[face]} size={250} /></div>
              <div className="bot-ear l" /><div className="bot-ear r" />
              <div className="bot-base" />
            </div>
            <div className="note">“Chiều nay 3h họp nhóm nha!”</div>
          </div>
          <div className="table" />
        </div>
      </section>

      <section id="tinh-nang" className="l-section">
        <h2 className="l-h2">Nhỏ xíu, nhưng hiểu bạn</h2>
        <div className="feat-grid">
          {FEATURES.map((x, i) => (
            <div className={`card feat ${i === 0 ? 'big' : ''}`} key={x.title}>
              <span className="icon-tile" style={{ background: i % 2 ? 'var(--ai-soft)' : 'var(--primary-soft)', color: i % 2 ? 'var(--ai)' : 'var(--primary-strong)' }}><Icon name={x.icon} size={22} /></span>
              <h3>{x.title}</h3>
              <p className="muted">{x.text}</p>
              {i === 0 && (
                <div className="col" style={{ gap: 8, marginTop: 8 }}>
                  <div className="msg user small">Mochi ơi, mai có mưa không?</div>
                  <div className="msg bot small">Mai Hà Nội mưa rào buổi chiều đó, cậu nhớ mang áo mưa nha! ☂</div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section id="cach-hoat-dong" className="l-section">
        <h2 className="l-h2">Bắt đầu trong 3 bước</h2>
        <div className="grid-3">
          {[
            ['plug', 'Cắm điện và kết nối wifi', 'Robot tự hướng dẫn bạn kết nối wifi qua điện thoại.', 'sleepy'],
            ['key', 'Nhập mã trên web', 'Robot hiện mã 6 số. Nhập mã vào web quản lý để liên kết với tài khoản.', 'thinking'],
            ['message', 'Bắt đầu trò chuyện', 'Gọi tên robot hoặc chạm để nói. Vậy là xong!', 'happy'],
          ].map(([ic, t, d, fc], i) => (
            <div className="card col step" key={t} style={{ alignItems: 'flex-start' }}>
              <div className="row" style={{ width: '100%' }}><span className="step-num num">{i + 1}</span><div className="spacer" /><RobotFace expression={fc} size={84} blink={false} /></div>
              <h3>{t}</h3><p className="muted">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="dat-truoc" className="l-section">
        <div className="card preorder">
          <div className="col" style={{ gap: 12, flex: 1, minWidth: 260 }}>
            <h2 className="l-h2" style={{ textAlign: 'left', margin: 0 }}>Đăng ký đặt trước</h2>
            <p className="muted">Nhận thông báo sớm nhất về ngày mở bán và ưu đãi cho người đặt trước. Không tốn phí, không ràng buộc.</p>
            <RobotFace expression={done ? 'happy' : 'listening'} size={150} />
          </div>
          {done ? (
            <div className="col" style={{ flex: 1, minWidth: 260, justifyContent: 'center' }} role="status">
              <span className="icon-tile" style={{ background: 'var(--ok-soft)', color: 'var(--ok)' }}><Icon name="check" size={24} stroke={2.6} /></span>
              <h3>Cảm ơn {f.name.split(' ').slice(-1)[0]}!</h3>
              <p className="muted">Chúng tôi sẽ gửi thông tin tới <b>{f.email}</b> khi Mochi sẵn sàng.</p>
            </div>
          ) : (
            <form className="col" style={{ flex: 1, minWidth: 260, gap: 14 }} onSubmit={submit} noValidate>
              {[['name', 'Họ và tên', 'text', 'name', 'Nguyễn Văn A'], ['email', 'Email', 'email', 'email', 'ban@vidu.com'], ['phone', 'Số điện thoại (không bắt buộc)', 'tel', 'tel', '09xx xxx xxx']].map(([k, l, t, ac, ph]) => (
                <div className="field" key={k}>
                  <label htmlFor={`po-${k}`}>{l}</label>
                  <input id={`po-${k}`} className={`input ${err[k] ? 'invalid' : ''}`} type={t} autoComplete={ac} placeholder={ph} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} aria-invalid={!!err[k]} />
                  {err[k] && <span className="err-text"><Icon name="alert" size={14} />{err[k]}</span>}
                </div>
              ))}
              <button className="btn btn-primary btn-lg">Đăng ký đặt trước</button>
            </form>
          )}
        </div>
      </section>

      <section id="hoi-dap" className="l-section" style={{ maxWidth: 820 }}>
        <h2 className="l-h2">Câu hỏi thường gặp</h2>
        <div className="col">
          {FAQ.map(([q, a]) => (
            <details key={q} className="card faq">
              <summary><b>{q}</b><Icon name="chevronDown" size={18} /></summary>
              <p className="muted" style={{ marginTop: 10 }}>{a}</p>
            </details>
          ))}
        </div>
      </section>

      <footer className="l-foot">
        <Brand />
        <p className="small muted">Robot đồng hành AI để bàn · Đồ án khóa luận tốt nghiệp</p>
        <div className="spacer" />
        <nav className="row wrap small" aria-label="Chân trang"><Link to="/gia-lap">Robot giả lập</Link><Link to="/dang-nhap">Web quản lý</Link><a href="#hoi-dap">Hỏi đáp</a></nav>
      </footer>

      <style>{`
        .landing { overflow-x: hidden; }
        .l-nav { display: flex; align-items: center; gap: 16px; padding: 14px clamp(16px, 4vw, 48px); position: sticky; top: 0; z-index: 10; background: color-mix(in srgb, var(--bg) 90%, transparent); backdrop-filter: blur(10px); }
        .l-nav .brand { padding: 0; }
        .l-links { gap: 22px; margin-left: 16px; }
        .l-links a { color: var(--text-2); text-decoration: none; font-weight: 600; font-size: 15px; }
        .l-links a:hover { color: var(--text); }
        @media (max-width: 860px) { .l-links { display: none; } }
        @media (max-width: 480px) { .hide-xs { display: none; } }
        .hero { display: grid; grid-template-columns: 1.05fr 1fr; gap: 40px; align-items: center; padding: 48px clamp(16px, 5vw, 72px) 64px; max-width: 1280px; margin: 0 auto; }
        .hero-text { display: flex; flex-direction: column; gap: 22px; align-items: flex-start; }
        .hero h1 { font-size: clamp(36px, 5.2vw, 60px); font-weight: 800; letter-spacing: -0.03em; line-height: 1.08; }
        .lead { font-size: 18px; color: var(--text-2); max-width: 520px; }
        .hero-art { position: relative; display: flex; flex-direction: column; align-items: center; }
        .desk { position: relative; display: flex; align-items: flex-end; gap: 18px; z-index: 1; }
        .bot { position: relative; display: flex; flex-direction: column; align-items: center; animation: bob 3.4s ease-in-out infinite; }
        .bot-head { padding: 14px; background: #F4EEE4; border-radius: 48px; box-shadow: var(--shadow-lg), inset 0 -8px 0 rgba(0,0,0,.05); }
        [data-theme='dark'] .bot-head, [data-theme='dark'] .bot-base, [data-theme='dark'] .bot-ear { background: #2D2838; }
        .bot-ear { position: absolute; top: -22px; width: 54px; height: 54px; background: #F4EEE4; border-radius: 16px 16px 6px 6px; z-index: -1; }
        .bot-ear.l { left: 26px; transform: rotate(-16deg); } .bot-ear.r { right: 26px; transform: rotate(16deg); }
        .bot-base { width: 170px; height: 34px; background: #EDE4D6; border-radius: 0 0 50px 50px; margin-top: -6px; }
        .mug { width: 58px; height: 70px; background: var(--primary); border-radius: 8px 8px 18px 18px; position: relative; margin-bottom: 0; }
        .mug span { position: absolute; right: -16px; top: 14px; width: 22px; height: 30px; border: 6px solid var(--primary); border-radius: 0 14px 14px 0; border-left: 0; }
        .note { position: absolute; top: -20px; right: -30px; background: #FFF3B0; color: #4A3B00; padding: 10px 14px; font-weight: 600; font-size: 14px; border-radius: 4px; transform: rotate(5deg); box-shadow: var(--shadow); max-width: 150px; }
        .table { width: 110%; height: 22px; border-radius: 99px; background: linear-gradient(90deg, #E5D3BC, #D9C2A5); margin-top: -2px; }
        [data-theme='dark'] .table { background: linear-gradient(90deg, #3A3046, #2F2839); }
        @keyframes bob { 50% { transform: translateY(-8px) } }
        @media (max-width: 900px) { .hero { grid-template-columns: 1fr; padding-top: 24px; } .hero-art { order: -1; transform: scale(.82); margin: -20px 0 -30px; } .note { right: -10px; } }
        .l-section { max-width: 1180px; margin: 0 auto; padding: 56px clamp(16px, 4vw, 48px); }
        .l-h2 { font-size: clamp(26px, 3.4vw, 38px); font-weight: 800; letter-spacing: -0.02em; text-align: center; margin-bottom: 32px; }
        .feat-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
        .feat { display: flex; flex-direction: column; gap: 10px; }
        .feat.big { grid-row: span 2; background: linear-gradient(160deg, var(--card), var(--primary-soft)); }
        @media (max-width: 900px) { .feat-grid { grid-template-columns: 1fr 1fr; } .feat.big { grid-row: auto; grid-column: span 2; } }
        @media (max-width: 600px) { .feat-grid { grid-template-columns: 1fr; } .feat.big { grid-column: auto; } }
        .step-num { width: 40px; height: 40px; border-radius: 12px; background: var(--primary-strong); color: var(--primary-ink); display: grid; place-items: center; font-weight: 700; font-size: 18px; }
        .preorder { display: flex; gap: 32px; flex-wrap: wrap; padding: clamp(20px, 4vw, 40px); background: linear-gradient(135deg, var(--card), var(--ai-soft)); }
        .faq { padding: 16px 20px; box-shadow: none; }
        .faq summary { display: flex; justify-content: space-between; align-items: center; gap: 12px; cursor: pointer; list-style: none; min-height: 32px; }
        .faq summary::-webkit-details-marker { display: none; }
        .faq[open] summary svg { transform: rotate(180deg); }
        .l-foot { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; padding: 28px clamp(16px, 4vw, 48px); border-top: 1px solid var(--line); margin-top: 32px; }
        .l-foot nav { gap: 18px; }
        .l-foot .brand { padding: 0; }
      `}</style>
    </div>
  )
}
