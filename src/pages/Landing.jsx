import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import RobotFace from '../components/RobotFace.jsx'
import { useToast } from '../components/ui.jsx'
import { useStore } from '../data/store.jsx'
import { Brand } from './AppLayout.jsx'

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
          <a href="#tinh-nang">Tính năng</a><a href="#cach-hoat-dong">Cách hoạt động</a><a href="#ma-nguon-mo">Mã nguồn mở</a><a href="#dat-truoc">Đặt trước</a>
        </nav>
        <div className="spacer" />
        <Link to={state.user ? '/app/robot' : '/dang-nhap'} className="btn btn-ghost btn-sm">{state.user ? 'Vào web quản lý' : 'Đăng nhập'}</Link>
        {!state.user && <Link to="/dang-ky" className="btn btn-sm hide-xs" style={{ background: 'var(--text)', color: 'var(--bg)' }}>Tạo tài khoản</Link>}
      </header>

      <section className="hero">
        <div className="hero-text">
          <h1>Người bạn nhỏ biết lắng nghe trên bàn làm việc của bạn</h1>
          <p className="lead">Biến một chú robot ESP32 giá rẻ thành người bạn để bàn: trò chuyện bằng tiếng Việt, nhớ những điều bạn kể, nhắc lịch đúng giờ và bày tỏ cảm xúc bằng đôi mắt.</p>
          <div className="row wrap">
            <a href="#dat-truoc" className="btn btn-primary btn-lg">Đăng ký đặt trước <Icon name="arrowRight" size={18} /></a>
            <Link to="/gia-lap" className="btn btn-secondary btn-lg"><Icon name="mic" size={18} /> Thử trên trình duyệt</Link>
          </div>
          <ul className="checks">
            <li><Icon name="check" size={16} stroke={2.6} />Không cần rành kỹ thuật</li>
            <li><Icon name="check" size={16} stroke={2.6} />Chọn nhà cung cấp AI bạn thích</li>
            <li><Icon name="check" size={16} stroke={2.6} />Mã nguồn mở, tự triển khai</li>
          </ul>
        </div>
        <div className="hero-art" aria-hidden="true">
          <div className="hero-blob" />
          <div className="bot">
            <div className="bot-ear l" /><div className="bot-ear r" />
            <div className="bot-head"><RobotFace expression={cycle[face]} size={296} /></div>
            <div className="bot-base" />
          </div>
          <div className="hero-desk" />
          <div className="bubble-r">
            <b>Chào buổi sáng!</b>
            <span>Chiều nay bạn có họp nhóm lúc 3 giờ, nhớ mang laptop nhé.</span>
            <em><Icon name="calendar" size={14} /> Đã xem lịch</em>
          </div>
          <div className="bubble-u">Hôm qua mình kể gì về chuyến đi Đà Lạt nhỉ?</div>
        </div>
      </section>

      <section id="tinh-nang" className="l-band">
        <div className="l-section">
          <div className="l-head">
            <h2 className="l-h2">Nhỏ xíu, nhưng hiểu bạn nhiều hơn bạn nghĩ</h2>
            <p className="muted">Không cần app riêng, không cần học lệnh. Chỉ cần nói như với một người bạn.</p>
          </div>
          <div className="panels">
            <article className="panel wide" style={{ background: '#FFF3EE' }}>
              <div className="col" style={{ gap: 10, flex: '1 1 200px' }}><h3>Trò chuyện tiếng Việt</h3><p>Giữ nút và nói tự nhiên, kể cả tiếng lóng hay nói trống không. Robot trả lời bằng giọng nói ấm áp.</p></div>
              <div className="col" style={{ gap: 8, flex: '1 1 240px' }} aria-label="Ví dụ hội thoại">
                <span className="pb user">Ê Mochi, nay chán quá, kể gì vui đi</span>
                <span className="pb bot">Ơ, sao vậy nè? Kể tớ nghe đi, rồi tớ kể cậu chuyện con mèo trốn học nha!</span>
              </div>
            </article>
            <article className="panel" style={{ background: '#F4F0FB' }}>
              <h3>Ghi nhớ</h3><p>Nhớ người thân, sở thích, việc bạn đang làm. Bạn xem, sửa, xóa được hết.</p>
              <ul className="mem" aria-label="Ví dụ điều robot nhớ">
                <li><span>Sinh nhật mẹ thứ Bảy 05/12</span><span>Gia đình</span></li>
                <li><span>Thích cà phê muối, không đường</span><span>Sở thích</span></li>
                <li><span>Họp nhóm chiều thứ Năm</span><span>Công việc</span></li>
              </ul>
            </article>
            <article className="panel wide dark">
              <div className="col" style={{ gap: 10 }}><h3>Cảm xúc trên đôi mắt</h3><p>Màn hình nhỏ đổi biểu cảm theo câu chuyện, nên robot trông như đang thật sự lắng nghe.</p></div>
              <div className="row wrap" style={{ gap: 12 }}>
                {[['happy', 'Vui'], ['sad', 'Buồn'], ['surprised', 'Ngạc nhiên'], ['thinking', 'Suy nghĩ'], ['sleepy', 'Buồn ngủ'], ['speaking', 'Đang nói']].map(([e, l]) => (
                  <figure key={e} className="col" style={{ margin: 0, alignItems: 'center', gap: 6 }}><RobotFace expression={e} size={84} rounded={14} label="" /><figcaption className="small" style={{ color: '#A9B0BB' }}>{l}</figcaption></figure>
                ))}
              </div>
            </article>
            <article className="panel" style={{ background: '#EEF3FD' }}>
              <h3>Nhắc lịch, tự động hóa</h3><p>Kết nối Google Calendar, Todoist qua plugin và đặt hẹn giờ: robot tự nhắc trước giờ hẹn.</p>
              <div className="row reminder"><b className="num">14:45</b><span>“Còn 15 phút nữa là họp nhóm đó, chuẩn bị laptop nha!”</span></div>
            </article>
          </div>
          <article id="ma-nguon-mo" className="panel oss">
            <div className="col" style={{ gap: 10, flex: '1 1 320px' }}><h3>Mã nguồn mở, dữ liệu của bạn</h3><p>Tự triển khai trên máy chủ riêng, dùng khóa API của bạn. Hội thoại và trí nhớ nằm trong tay bạn, không ở đâu khác.</p></div>
            <pre aria-label="Lệnh triển khai"><span>$</span> git clone https://github.com/BAO035800/desk-pet-web{'\n'}<span>$</span> cd desk-pet-web &amp;&amp; docker compose up -d</pre>
          </article>
        </div>
      </section>

      <section id="cach-hoat-dong" className="l-section">
        <div className="l-head">
          <h2 className="l-h2">Từ giọng nói của bạn đến câu trả lời của robot</h2>
          <p className="muted">Robot chỉ lo nghe, nói và biểu cảm. Mọi xử lý AI chạy trên máy chủ.</p>
        </div>
        <ol className="flow">
          {[['1', 'Robot ESP32', 'Micro thu giọng, gửi âm thanh qua Wi-Fi.', 'Micro · Loa · Màn OLED'], ['2', 'STT', 'Chuyển giọng nói tiếng Việt thành chữ.', ''], ['3', 'LLM', 'Dùng tính cách, trí nhớ và plugin để trả lời, kèm cảm xúc cho khuôn mặt.', 'Trí nhớ · Plugin · Hẹn giờ'], ['4', 'TTS', 'Đọc câu trả lời thành tiếng, robot đổi biểu cảm theo.', '']].map(([n, t, d, tag], i) => (
            <li key={n} className={`flow-step ${i === 2 ? 'hi' : ''}`}>
              <span className="row" style={{ gap: 10 }}><span className="flow-n" aria-hidden="true">{n}</span><h3>{t}</h3></span>
              <p>{d}</p>{tag && <span className="small muted" style={{ marginTop: 'auto' }}>{tag}</span>}
            </li>
          ))}
        </ol>
        <div className="row wrap" style={{ marginTop: 28, gap: 12 }}>
          {[['plug', 'Cắm điện và kết nối Wi-Fi'], ['key', 'Nhập mã 6 số trên web quản lý'], ['message', 'Gọi tên robot và bắt đầu trò chuyện']].map(([ic, t], i) => (
            <div key={t} className="row start-step"><span className="icon-tile" style={{ background: 'var(--primary-soft)', color: 'var(--primary-strong)' }}><Icon name={ic} /></span><div><span className="small muted">Bước {i + 1}</span><b style={{ display: 'block' }}>{t}</b></div></div>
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

      <section className="l-section">
        <div className="cta-band">
          <RobotFace expression="listening" size={220} rounded={24} />
          <div className="col" style={{ gap: 12, flex: '1 1 340px' }}>
            <h2>Chưa có robot? Thử ngay trên trình duyệt.</h2>
            <p>Bản thử trên web dùng đúng bộ não như robot thật. Khi có phần cứng, chỉ cần nhập mã 6 số để ghép đôi.</p>
          </div>
          <Link to="/gia-lap" className="btn btn-primary btn-lg">Thử trên trình duyệt</Link>
        </div>
      </section>

      <footer className="l-foot">
        <Brand />
        <p className="small muted">Nền tảng robot đồng hành AI · mã nguồn mở</p>
        <div className="spacer" />
        <nav className="row wrap small" aria-label="Chân trang"><Link to="/gia-lap">Thử trên trình duyệt</Link><Link to="/dang-nhap">Web quản lý</Link><a href="#hoi-dap">Hỏi đáp</a></nav>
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
        .hero { display: grid; grid-template-columns: 1.05fr 1fr; gap: 56px; align-items: center; padding: 56px clamp(16px, 5vw, 72px) 88px; max-width: 1280px; margin: 0 auto; }
        .hero-text { display: flex; flex-direction: column; gap: 24px; align-items: flex-start; }
        .hero h1 { font-size: clamp(36px, 5vw, 56px); font-weight: 800; letter-spacing: -0.03em; line-height: 1.08; text-wrap: balance; }
        .lead { font-size: 19px; line-height: 1.6; color: var(--text-2); max-width: 540px; }
        .checks { display: flex; flex-wrap: wrap; gap: 8px 20px; margin: 0; padding: 0; list-style: none; color: var(--text-2); font-size: 14px; }
        .checks li { display: inline-flex; align-items: center; gap: 6px; } .checks svg { color: var(--ok); }
        .hero-art { position: relative; min-height: 460px; display: flex; flex-direction: column; align-items: center; justify-content: center; }
        .hero-blob { position: absolute; inset: 40px 30px 30px; border-radius: 50%; background: var(--primary-soft); }
        .bot { position: relative; display: flex; flex-direction: column; align-items: center; }
        .bot-head { position: relative; padding: 22px; background: #FFF8F4; border-radius: 44px; box-shadow: 0 2px 0 #EAD8CE, 0 24px 48px rgba(120,60,30,.16); }
        .bot-ear { position: absolute; top: -26px; width: 14px; height: 30px; border-radius: 7px; background: #F0C9B8; }
        .bot-ear.l { left: 70px; } .bot-ear.r { right: 70px; }
        .bot-base { width: 180px; height: 34px; border-radius: 0 0 28px 28px; background: #F3DCD0; }
        [data-theme='dark'] .bot-head { background: #2A2623; box-shadow: 0 24px 48px rgba(0,0,0,.4); } [data-theme='dark'] .bot-base { background: #24201D; }
        .hero-desk { position: relative; width: 80%; height: 8px; border-radius: 4px; background: #E8D5CA; margin-top: 4px; }
        .bubble-r { position: absolute; right: 0; top: 0; max-width: 240px; padding: 14px 16px; border-radius: 18px 18px 18px 6px; background: var(--card); box-shadow: 0 10px 30px rgba(60,30,10,.12); font-size: 14px; line-height: 1.5; display: flex; flex-direction: column; gap: 4px; }
        .bubble-r span { color: var(--text-2); }
        .bubble-r em { align-self: flex-start; margin-top: 4px; font-style: normal; display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: var(--ai-soft); color: var(--ai); font-size: 12px; font-weight: 600; }
        .bubble-u { position: absolute; left: 0; bottom: 90px; max-width: 200px; padding: 12px 14px; border-radius: 18px 18px 6px 18px; background: var(--text); color: var(--bg); font-size: 14px; }
        @media (max-width: 900px) { .hero { grid-template-columns: 1fr; padding-top: 24px; } .hero-art { order: -1; transform: scale(.8); margin: -40px 0; } }
        .l-band { background: var(--card); border-block: 1px solid var(--line); }
        .l-section { max-width: 1200px; margin: 0 auto; padding: 88px clamp(16px, 4vw, 32px); }
        .l-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-end; gap: 20px; margin-bottom: 40px; }
        .l-head p { max-width: 400px; font-size: 17px; line-height: 1.6; }
        .l-h2 { font-size: clamp(28px, 3.6vw, 44px); font-weight: 800; letter-spacing: -0.025em; line-height: 1.12; max-width: 640px; text-wrap: balance; }
        .panels { display: flex; flex-wrap: wrap; gap: 20px; }
        .panel { flex: 1 1 340px; min-width: 0; padding: 32px; border-radius: 24px; display: flex; flex-direction: column; gap: 14px; color: #221C18; }
        .panel.wide { flex: 1.25 1 440px; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 28px; }
        .panel.wide.dark { flex-direction: column; align-items: stretch; }
        .panel h3 { font-size: 24px; letter-spacing: -0.01em; } .panel p { line-height: 1.6; color: #5E554E; }
        .panel.dark { background: #14161B; color: #F4EFEA; } .panel.dark p { color: #C9C0B8; }
        .pb { max-width: 90%; padding: 10px 14px; font-size: 14px; line-height: 1.5; }
        .pb.user { align-self: flex-end; background: #221C18; color: #fff; border-radius: 18px 18px 6px 18px; }
        .pb.bot { align-self: flex-start; background: #fff; border-radius: 18px 18px 18px 6px; box-shadow: 0 1px 2px rgba(60,30,10,.06); }
        .mem { margin: 0; padding: 0; list-style: none; border-top: 1px solid #DED6F0; }
        .mem li { display: flex; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid #DED6F0; font-size: 14px; } .mem li span:last-child { color: #5E5675; }
        .reminder { gap: 14px; padding: 14px 16px; border-radius: 16px; background: #fff; box-shadow: 0 8px 24px -12px rgba(29,79,168,.35); }
        .reminder b { font-size: 22px; color: #1D4FA8; } .reminder span { font-size: 14px; line-height: 1.45; }
        .oss { margin-top: 20px; flex-direction: row; flex-wrap: wrap; align-items: center; gap: 28px; background: var(--bg); border: 1px solid var(--line); color: var(--text); }
        .oss p { color: var(--text-2); }
        .oss pre { flex: 1 1 380px; margin: 0; padding: 18px 20px; border-radius: 16px; background: #14161B; color: #EAFBFF; font: 14px/1.7 var(--mono); overflow-x: auto; white-space: pre; }
        .oss pre span { color: #8A93A3; }
        .flow { display: flex; flex-wrap: wrap; gap: 12px; margin: 0; padding: 0; list-style: none; }
        .flow-step { flex: 1 1 200px; min-width: 0; padding: 22px; border-radius: 18px; background: var(--card); border: 1px solid var(--line); display: flex; flex-direction: column; gap: 10px; }
        .flow-step.hi { flex-grow: 1.3; background: var(--primary-soft); border-color: color-mix(in srgb, var(--primary) 40%, transparent); }
        .flow-step h3 { font-size: 18px; } .flow-step p { color: var(--text-2); font-size: 14px; line-height: 1.55; }
        .flow-n { width: 28px; height: 28px; border-radius: 50%; background: var(--text); color: var(--bg); display: inline-flex; align-items: center; justify-content: center; font-size: 13px; font-weight: 700; flex: none; }
        .flow-step.hi .flow-n { background: var(--primary); color: var(--primary-ink); }
        .start-step { flex: 1 1 240px; gap: 12px; padding: 14px; border-radius: 14px; background: var(--bg-2); }
        .cta-band { display: flex; flex-wrap: wrap; align-items: center; gap: 40px; padding: 48px; border-radius: 28px; background: #14161B; color: #F4EFEA; }
        .cta-band h2 { font-size: 32px; letter-spacing: -0.02em; line-height: 1.2; } .cta-band p { color: #C9C0B8; font-size: 17px; line-height: 1.6; }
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
