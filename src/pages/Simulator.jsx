import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import RobotFace, { EXPRESSIONS } from '../components/RobotFace.jsx'
import { LAT_STEPS, LatencyBar, latLevel, latTotal, useToast } from '../components/ui.jsx'
import { useStore } from '../data/store.jsx'
import { Turn } from './RobotDetail.jsx'
import { SAMPLES, reply } from './brain.js'

const PHASES = [
  { key: 'idle', label: 'Đang chờ', icon: 'clock' },
  { key: 'listening', label: 'Đang nghe', icon: 'mic' },
  { key: 'thinking', label: 'Đang suy nghĩ', icon: 'sparkle' },
  { key: 'speaking', label: 'Đang nói', icon: 'volume' },
]
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const rnd = (a, b) => Math.round(a + Math.random() * (b - a))
const SR = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null

function useWidth() {
  const [w, setW] = useState(typeof window !== 'undefined' ? window.innerWidth : 1200)
  useEffect(() => { const f = () => setW(window.innerWidth); window.addEventListener('resize', f); return () => window.removeEventListener('resize', f) }, [])
  return w
}

export default function Simulator({ embedded = false, robotId: fixedRobotId }) {
  const { state, setTheme } = useStore()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const robots = state.robots
  const robotId = fixedRobotId || params.get('robot') || robots[0]?.id || 'demo'
  const robot = robots.find((r) => r.id === robotId)
  const persona = robot?.personality || { name: 'Mochi', selfCall: 'tớ', ownerCall: 'cậu' }

  const [conn, setConn] = useState('connected') // disconnected | connecting | connected | error
  const [mode, setMode] = useState('demo') // demo | server
  const [server, setServer] = useState('wss://api.mochi.vn/ws/device')
  const [token, setToken] = useState('dev_' + (robotId || 'demo') + '_a8f3')
  const [phase, setPhase] = useState('idle')
  const [face, setFace] = useState('neutral')
  const [manualFace, setManualFace] = useState(null)
  const [msgs, setMsgs] = useState([])
  const [streamId, setStreamId] = useState(null)
  const [turns, setTurns] = useState([])
  const [panel, setPanel] = useState(true)
  const [tab, setTab] = useState('chat')
  const [demo, setDemo] = useState(false)
  const [sound, setSound] = useState(true)
  const [typed, setTyped] = useState('')
  const [interim, setInterim] = useState('')
  const wsRef = useRef(null)
  const recRef = useRef(null)
  const holdRef = useRef(false)
  const timingRef = useRef({})
  const chatEnd = useRef(null)
  const levelRef = useRef(0)
  const micRef = useRef(null)
  const width = useWidth()
  const busy = phase === 'thinking' || phase === 'speaking'
  const online = conn === 'connected'

  useEffect(() => { chatEnd.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [msgs])
  useEffect(() => { document.title = `${persona.name} – Robot giả lập` }, [persona.name])

  const shownFace = manualFace || (!online ? 'disconnected' : phase === 'listening' ? 'listening' : phase === 'thinking' ? 'thinking' : phase === 'speaking' ? 'speaking' : face)

  /* ---------- connection ---------- */
  const connect = () => {
    if (mode === 'demo') { setConn('connecting'); setTimeout(() => { setConn('connected'); toast('Đã kết nối (chế độ demo cục bộ)', 'info') }, 500); return }
    setConn('connecting')
    try {
      const ws = new WebSocket(`${server}${server.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`)
      wsRef.current = ws
      const to = setTimeout(() => { if (ws.readyState !== 1) { ws.close(); setConn('error') } }, 5000)
      ws.onopen = () => { clearTimeout(to); setConn('connected'); toast('Đã kết nối máy chủ') }
      ws.onerror = () => { clearTimeout(to); setConn('error') }
      ws.onclose = () => setConn((c) => (c === 'connected' ? 'disconnected' : c))
      ws.onmessage = (ev) => { try { const m = JSON.parse(ev.data); if (m.text) pushBot(m.text, m.emotion || 'neutral', null, m.proactive) } catch (e) { /* ignore */ } }
    } catch (e) { setConn('error') }
  }
  const disconnect = () => { wsRef.current?.close(); wsRef.current = null; setConn('disconnected'); setPhase('idle'); speechSynthesis?.cancel?.() }

  /* ---------- speaking ---------- */
  const speak = useCallback((text) => new Promise((res) => {
    if (!sound || !('speechSynthesis' in window)) return res()
    try {
      const u = new SpeechSynthesisUtterance(text); u.lang = 'vi-VN'; u.rate = 1.05; u.pitch = robot?.personality?.voice === 'vi-child' ? 1.6 : 1.15
      const v = speechSynthesis.getVoices().find((x) => x.lang?.toLowerCase().startsWith('vi')); if (v) u.voice = v
      u.onend = res; u.onerror = res
      speechSynthesis.cancel(); speechSynthesis.speak(u)
      setTimeout(res, 400 + text.length * 90)
    } catch (e) { res() }
  }), [sound, robot])

  const pushBot = async (text, emotion, lat, proactive) => {
    const id = Math.random().toString(36).slice(2)
    setMsgs((m) => [...m, { id, role: 'bot', text: '', emotion, lat, proactive }])
    setStreamId(id); setPhase('speaking')
    const spoken = speak(text)
    for (let i = 1; i <= text.length; i += 2) { setMsgs((m) => m.map((x) => (x.id === id ? { ...x, text: text.slice(0, i) } : x))); await sleep(26) }
    setMsgs((m) => m.map((x) => (x.id === id ? { ...x, text } : x)))
    setStreamId(null)
    await spoken
    setPhase('idle'); setFace(emotion)
    setTimeout(() => setFace((f) => (f === emotion ? 'neutral' : f)), 2600)
  }

  /* ---------- a turn ---------- */
  const runTurn = async (userText, t = {}) => {
    if (!userText.trim()) { setPhase('idle'); toast('Không nghe rõ, hãy thử lại', 'err'); return }
    setMsgs((m) => [...m, { id: Math.random().toString(36).slice(2), role: 'user', text: userText.trim() }])
    setPhase('thinking')
    const vad = t.vad ?? rnd(160, 260)
    const stt = t.stt ?? rnd(240, 520)
    const t0 = performance.now()
    let ans
    if (mode === 'server' && wsRef.current?.readyState === 1) {
      wsRef.current.send(JSON.stringify({ type: 'text', text: userText }))
      await sleep(rnd(400, 900)); ans = reply(userText, persona)
    } else {
      await sleep(rnd(380, 1100)); ans = reply(userText, persona)
    }
    const llm = Math.round(performance.now() - t0)
    const t1 = performance.now(); await sleep(rnd(140, 380)); const tts = Math.round(performance.now() - t1)
    const lat = { vad, stt, llm, tts }
    setTurns((x) => [...x, { ...lat, at: new Date(), text: userText }])
    await pushBot(ans.text, ans.emotion, lat)
  }

  /* ---------- push to talk ---------- */
  const startMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const ctx = new (window.AudioContext || window.webkitAudioContext)()
      const an = ctx.createAnalyser(); an.fftSize = 256
      ctx.createMediaStreamSource(stream).connect(an)
      const buf = new Uint8Array(an.frequencyBinCount)
      let raf
      const loop = () => { an.getByteTimeDomainData(buf); let s = 0; for (const v of buf) s += Math.abs(v - 128); levelRef.current = Math.min(1, s / buf.length / 30); raf = requestAnimationFrame(loop) }
      loop()
      micRef.current = () => { cancelAnimationFrame(raf); stream.getTracks().forEach((x) => x.stop()); ctx.close(); levelRef.current = 0 }
    } catch (e) { micRef.current = null }
  }
  const stopMic = () => { micRef.current?.(); micRef.current = null }

  const pressStart = () => {
    if (!online || busy || holdRef.current) return
    holdRef.current = true
    setManualFace(null); setPhase('listening'); setInterim('')
    speechSynthesis?.cancel?.()
    timingRef.current = { start: performance.now(), text: '' }
    startMic()
    if (SR) {
      try {
        const rec = new SR(); rec.lang = 'vi-VN'; rec.interimResults = true; rec.continuous = true
        rec.onresult = (e) => { let s = ''; for (const r of e.results) s += r[0].transcript; timingRef.current.text = s; setInterim(s) }
        rec.onerror = () => {}
        rec.onend = () => { timingRef.current.ended?.() }
        rec.start(); recRef.current = rec
      } catch (e) { recRef.current = null }
    }
  }
  const pressEnd = async () => {
    if (!holdRef.current) return
    holdRef.current = false
    stopMic()
    const tRelease = performance.now()
    const vad = rnd(150, 240)
    if (recRef.current) {
      const done = new Promise((r) => { timingRef.current.ended = r; setTimeout(r, 1800) })
      try { recRef.current.stop() } catch (e) { /* */ }
      await done; recRef.current = null
      const stt = Math.round(performance.now() - tRelease)
      const text = timingRef.current.text || typed || ''
      setInterim(''); setTyped('')
      if (!text) { setPhase('idle'); toast('Không nghe thấy gì. Thử nói to hơn, hoặc gõ câu bên dưới.', 'err'); return }
      runTurn(text, { vad, stt })
    } else {
      const text = typed || SAMPLES[Math.floor(Math.random() * SAMPLES.length)]
      setTyped(''); setInterim('')
      runTurn(text, { vad })
    }
  }

  useEffect(() => {
    const isField = (el) => el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable)
    const down = (e) => {
      if (e.code === 'Space' && !e.repeat && !isField(document.activeElement)) { e.preventDefault(); pressStart() }
      if (e.key === 'Escape' && demo) setDemo(false)
    }
    const up = (e) => { if (e.code === 'Space' && !isField(document.activeElement)) { e.preventDefault(); pressEnd() } }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up) }
  })

  /* ---------- events ---------- */
  const fireReminder = () => { if (!online) return toast('Robot đang mất kết nối', 'err'); pushBot(`${persona.ownerCall[0].toUpperCase() + persona.ownerCall.slice(1)} ơi, 15 phút nữa họp nhóm khóa luận, nhớ mang laptop nha!`, 'happy', null, 'Lời nhắc') }
  const fireMail = () => { if (!online) return toast('Robot đang mất kết nối', 'err'); pushBot(`Có email mới từ thầy hướng dẫn: hẹn gặp lúc 9 giờ sáng thứ Năm.`, 'surprised', null, 'Gmail') }
  const fireWeather = () => { if (!online) return toast('Robot đang mất kết nối', 'err'); pushBot(`Chào buổi sáng! Hôm nay Hà Nội 22 độ, trời nhiều mây, chiều có mưa rào.`, 'neutral', null, 'Thời tiết') }
  const dropConn = () => { disconnect(); setConn('error'); toast('Đã giả lập mất kết nối', 'err') }

  const toggleDemo = async () => {
    const next = !demo; setDemo(next)
    try { if (next) await document.documentElement.requestFullscreen?.(); else if (document.fullscreenElement) await document.exitFullscreen() } catch (e) { /* */ }
  }
  useEffect(() => { const f = () => { if (!document.fullscreenElement) setDemo(false) }; document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f) }, [])

  const avg = useMemo(() => {
    if (!turns.length) return null
    const a = {}; LAT_STEPS.forEach((s) => (a[s.key] = Math.round(turns.reduce((x, t) => x + t[s.key], 0) / turns.length)))
    return a
  }, [turns])

  const faceSize = demo ? Math.min(width * 0.8, 760) : Math.min(width < 1024 ? width - 64 : 460, 460)
  const connBadge = { connected: ['badge-ok', 'wifi', mode === 'demo' ? 'Đã kết nối · demo cục bộ' : 'WebSocket đã kết nối'], connecting: ['badge-warn badge-live', 'refresh', 'Đang kết nối…'], disconnected: ['badge-off', 'wifiOff', 'Chưa kết nối'], error: ['badge-err', 'alert', 'Mất kết nối'] }[conn]

  return (
    <div className={`sim ${demo ? 'demo' : ''} ${embedded ? 'embedded' : ''}`}>
      {!demo && embedded && (
        <div className="page-head sim-head">
          <div>
            <h1>Thử {persona.name} trên web</h1>
            <p>Robot ảo để kiểm tra tính cách, plugin và hẹn giờ trước khi dùng trên robot thật. {mode === 'server' ? 'Đang nối máy chủ qua WebSocket như một thiết bị thật.' : 'Đang chạy cục bộ trên trình duyệt.'}</p>
          </div>
          <div className="row wrap" style={{ gap: 8 }}>
            <span className={`badge ${connBadge[0]}`}><Icon name={connBadge[1]} size={14} />{connBadge[2]}</span>
            <button className="btn btn-ghost btn-icon" onClick={() => setSound((s) => !s)} aria-label={sound ? 'Tắt tiếng robot' : 'Bật tiếng robot'} aria-pressed={sound}><Icon name={sound ? 'volume' : 'x'} /></button>
            <button className="btn btn-secondary btn-sm" onClick={toggleDemo}><Icon name="maximize" size={16} /> Chế độ trình diễn</button>
          </div>
        </div>
      )}
      {!demo && !embedded && (
        <header className="sim-top">
          <Link to={state.user ? `/app/robot${robot ? '/' + robot.id : ''}` : '/'} className="btn btn-ghost btn-sm"><Icon name="chevronLeft" size={16} /> {state.user ? 'Web quản lý' : 'Trang chủ'}</Link>
          <div className="row" style={{ gap: 10 }}>
            <RobotFace expression="happy" size={32} blink={false} rounded={8} label="" />
            <b>Robot giả lập</b>
          </div>
          <span className={`badge ${connBadge[0]}`}><Icon name={connBadge[1]} size={14} />{connBadge[2]}</span>
          <div className="spacer" />
          <button className="btn btn-ghost btn-icon" onClick={() => setSound((s) => !s)} aria-label={sound ? 'Tắt tiếng robot' : 'Bật tiếng robot'} aria-pressed={sound}><Icon name={sound ? 'volume' : 'x'} /></button>
          <button className="btn btn-ghost btn-icon" onClick={() => setTheme(state.theme === 'dark' ? 'light' : 'dark')} aria-label="Đổi chế độ sáng/tối"><Icon name={state.theme === 'dark' ? 'sun' : 'moon'} /></button>
          <button className="btn btn-secondary btn-sm" onClick={toggleDemo}><Icon name="maximize" size={16} /> Chế độ trình diễn</button>
        </header>
      )}

      <div className="sim-body">
        {/* ---------- stage ---------- */}
        <section className="stage" aria-label="Robot">
          {demo && <button className="btn btn-ghost btn-icon exit-demo" onClick={toggleDemo} aria-label="Thoát chế độ trình diễn (Esc)"><Icon name="minimize" /></button>}
          <div className="robot-shell">
            <RobotFace expression={shownFace} size={faceSize} />
          </div>
          {!demo && (
            <ol className="phases" aria-label="Trạng thái robot">
              {PHASES.map((p) => (
                <li key={p.key} className={phase === p.key && online ? 'on' : ''} aria-current={phase === p.key && online ? 'step' : undefined}>
                  <Icon name={p.icon} size={15} />{p.label}
                </li>
              ))}
            </ol>
          )}
          <div className="live-text" aria-live="polite">
            {!online ? <span className="muted">Robot đang mất kết nối với máy chủ.</span>
              : phase === 'listening' ? <span>{interim || <span className="muted">Đang nghe…</span>}</span>
              : null}
          </div>
          <div className="talk-wrap">
            {phase === 'listening' && <Wave levelRef={levelRef} />}
            <button
              className={`talk ${phase === 'listening' ? 'rec' : ''}`}
              disabled={!online || busy}
              onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); pressStart() }}
              onPointerUp={pressEnd} onPointerCancel={pressEnd}
              onKeyDown={(e) => { if ((e.key === 'Enter') && !e.repeat) pressStart() }}
              onKeyUp={(e) => { if (e.key === 'Enter') pressEnd() }}
              onContextMenu={(e) => e.preventDefault()}
              aria-label="Giữ để nói (giữ phím Space)"
            >
              <Icon name="mic" size={demo ? 40 : 34} />
            </button>
            <span className="talk-label">{!online ? 'Mất kết nối' : busy ? PHASES.find((p) => p.key === phase).label + '…' : phase === 'listening' ? 'Thả ra để gửi' : <>Giữ để nói · hoặc giữ <kbd>Space</kbd></>}</span>
          </div>
          {!online && !demo && (
            <div className="callout err" style={{ maxWidth: 440 }}><Icon name="wifiOff" /><div style={{ flex: 1 }}><b>{conn === 'error' ? 'Không kết nối được máy chủ.' : 'Chưa kết nối.'}</b> <span className="small">{mode === 'server' ? 'Kiểm tra địa chỉ máy chủ và token thiết bị, hoặc chuyển sang chế độ demo.' : 'Bấm Kết nối để bắt đầu.'}</span></div>
              <button className="btn btn-secondary btn-sm" onClick={() => { if (conn === 'error' && mode === 'server') setMode('demo'); setTimeout(connect, 0) }}>{conn === 'error' && mode === 'server' ? 'Dùng demo' : 'Kết nối'}</button></div>
          )}
          {!demo && online && (
            <form className="type-box" onSubmit={(e) => { e.preventDefault(); if (!busy && typed.trim()) { const t = typed; setTyped(''); runTurn(t) } }}>
              <label className="sr-only" htmlFor="typed">Gõ thay vì nói</label>
              <input id="typed" className="input" placeholder={SR ? 'Hoặc gõ thay vì nói…' : 'Trình duyệt không hỗ trợ nhận dạng giọng nói – gõ câu ở đây'} value={typed} onChange={(e) => setTyped(e.target.value)} disabled={busy} />
              <button className="btn btn-primary btn-icon" disabled={busy || !typed.trim()} aria-label="Gửi"><Icon name="send" size={18} /></button>
            </form>
          )}
          {!demo && online && (
            <div className="row wrap" style={{ justifyContent: 'center', gap: 6, maxWidth: 560 }}>
              {SAMPLES.slice(0, 5).map((s) => <button key={s} className="chip" style={{ minHeight: 34, padding: '6px 12px', fontSize: 13 }} disabled={busy} onClick={() => runTurn(s)}>{s}</button>)}
            </div>
          )}
        </section>

        {/* ---------- panels ---------- */}
        {!demo && (
          <aside className="side">
            <div className="card side-card">
              <div className="tabs" role="tablist">
                <button role="tab" className="tab" aria-selected={tab === 'chat'} onClick={() => setTab('chat')}><Icon name="message" size={16} />Hội thoại</button>
                <button role="tab" className="tab" aria-selected={tab === 'lat'} onClick={() => setTab('lat')}><Icon name="zap" size={16} />Độ trễ {turns.length > 0 && <span className="badge badge-off">{turns.length}</span>}</button>
              </div>
              {tab === 'chat' ? (
                <div className="chat scroll" role="log" aria-label="Hội thoại">
                  {msgs.length === 0 && <p className="muted small" style={{ textAlign: 'center', padding: 24 }}>Giữ nút micro hoặc phím Space để nói chuyện với {persona.name}. Lời bạn nói (kết quả STT) và câu trả lời sẽ hiện ở đây.</p>}
                  {msgs.map((m) => (
                    <div key={m.id} className="col" style={{ gap: 4 }}>
                      {m.proactive && <span className="badge badge-primary" style={{ width: 'fit-content' }}><Icon name="bell" size={13} />Chủ động · {m.proactive}</span>}
                      <Turn t={m} name={persona.name} streaming={m.id === streamId} />
                    </div>
                  ))}
                  <div ref={chatEnd} />
                </div>
              ) : (
                <div className="scroll col" style={{ gap: 14 }}>
                  {turns.length === 0 ? <p className="muted small" style={{ textAlign: 'center', padding: 24 }}>Chưa có lượt nào. Mỗi lượt sẽ đo các bước VAD → STT → LLM (token đầu) → TTS (câu đầu).</p> : <>
                    <div className="card flat" style={{ padding: 14, background: 'var(--bg-2)', border: 0 }}>
                      <div className="row" style={{ marginBottom: 10 }}><b>Trung bình {turns.length} lượt</b></div>
                      <LatencyBar lat={avg} />
                    </div>
                    <div style={{ overflowX: 'auto' }}>
                      <table className="lat-table">
                        <thead><tr><th>#</th>{LAT_STEPS.map((s) => <th key={s.key}><i style={{ background: s.color }} />{s.label.split(' ')[0]}</th>)}<th>Tổng</th></tr></thead>
                        <tbody>
                          {turns.map((t, i) => { const tot = latTotal(t); const lv = latLevel(tot); return (
                            <tr key={i}><td className="muted">{i + 1}</td>{LAT_STEPS.map((s) => <td key={s.key} className="num">{t[s.key]}</td>)}<td><span className={`badge ${lv.cls} num`}>{tot.toLocaleString('vi-VN')}</span></td></tr>
                          ) })}
                          {avg && <tr className="avg"><td>TB</td>{LAT_STEPS.map((s) => <td key={s.key} className="num">{avg[s.key]}</td>)}<td><span className={`badge ${latLevel(latTotal(avg)).cls} num`}>{latTotal(avg).toLocaleString('vi-VN')}</span></td></tr>}
                        </tbody>
                      </table>
                    </div>
                    <p className="small muted">Ngưỡng: <span className="badge badge-ok">&lt; 1,5 s</span> <span className="badge badge-warn">1,5–2,5 s</span> <span className="badge badge-err">&gt; 2,5 s</span> · đơn vị ms</p>
                    <button className="btn btn-ghost btn-sm" style={{ alignSelf: 'flex-start' }} onClick={() => setTurns([])}><Icon name="trash" size={16} />Xóa số liệu</button>
                  </>}
                </div>
              )}
            </div>

            <div className="card side-card">
              <button className="row collapse-btn" onClick={() => setPanel((p) => !p)} aria-expanded={panel}>
                <Icon name="settings" size={18} /><b style={{ flex: 1, textAlign: 'left' }}>Bảng điều khiển</b><Icon name="chevronDown" size={18} style={{ transform: panel ? 'rotate(180deg)' : 'none', transition: '.2s' }} />
              </button>
              {panel && (
                <div className="col" style={{ gap: 14, marginTop: 14 }}>
                  <div className="grid-2" style={{ gap: 10 }}>
                    {embedded ? (
                      <div className="field"><span className="label">Robot</span><span className="small muted" style={{ paddingTop: 10 }}>{persona.name} · đổi ở ô chọn robot trên sidebar</span></div>
                    ) : (
                    <div className="field"><label htmlFor="sr">Robot</label>
                      <select id="sr" className="select" value={robotId} onChange={(e) => { setParams({ robot: e.target.value }); setToken('dev_' + e.target.value + '_a8f3'); setMsgs([]); setTurns([]) }}>
                        {robots.length ? robots.map((r) => <option key={r.id} value={r.id}>{r.name}</option>) : <option value="demo">Mochi (demo)</option>}
                      </select>
                    </div>
                    )}
                    <div className="field"><label htmlFor="sm">Chế độ</label>
                      <select id="sm" className="select" value={mode} onChange={(e) => { setMode(e.target.value); disconnect() }}>
                        <option value="demo">Demo cục bộ</option><option value="server">Máy chủ WebSocket</option>
                      </select>
                    </div>
                  </div>
                  {mode === 'server' && <>
                    <div className="field"><label htmlFor="ss">Địa chỉ máy chủ</label><input id="ss" className="input mono" style={{ fontSize: 13 }} value={server} onChange={(e) => setServer(e.target.value)} /></div>
                    <div className="field"><label htmlFor="st">Token thiết bị</label><input id="st" className="input mono" style={{ fontSize: 13 }} value={token} onChange={(e) => setToken(e.target.value)} /></div>
                  </>}
                  <div className="row">
                    {online || conn === 'connecting'
                      ? <button className="btn btn-secondary btn-sm" onClick={disconnect}><Icon name="wifiOff" size={16} />Ngắt kết nối</button>
                      : <button className="btn btn-primary btn-sm" onClick={connect}><Icon name="wifi" size={16} />Kết nối</button>}
                  </div>
                  <hr className="divider" />
                  <span className="label">Giả lập sự kiện</span>
                  <div className="row wrap" style={{ gap: 8 }}>
                    <button className="btn btn-ai btn-sm" onClick={fireReminder} disabled={busy}><Icon name="bell" size={16} />Kích hoạt lời nhắc thử</button>
                    <button className="btn btn-ai btn-sm" onClick={fireMail} disabled={busy}><Icon name="mail" size={16} />Email mới</button>
                    <button className="btn btn-ai btn-sm" onClick={fireWeather} disabled={busy}><Icon name="cloud" size={16} />Bản tin sáng</button>
                    <button className="btn btn-danger-ghost btn-sm" onClick={dropConn} disabled={!online}><Icon name="wifiOff" size={16} />Mất kết nối</button>
                  </div>
                  <hr className="divider" />
                  <span className="label">Xem thử biểu cảm</span>
                  <div className="row wrap" style={{ gap: 6 }}>
                    {Object.entries(EXPRESSIONS).map(([k, v]) => (
                      <button key={k} className="chip" style={{ minHeight: 34, padding: '4px 10px', fontSize: 13 }} aria-pressed={manualFace === k} onClick={() => setManualFace(manualFace === k ? null : k)}>{v.label}</button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      <style>{`
        .sim { min-height: 100vh; display: flex; flex-direction: column; }
        .sim.embedded { min-height: 0; gap: 20px; }
        .sim.embedded .sim-body { padding: 0; max-width: none; }
        .sim.embedded .stage { --bg: #16181D; --bg-2: #23262D; --card: #1E2026; --line: #2F333B; --line-2: #3A3E47; --text: #F4EFEA; --text-2: #A9B0BB; background: var(--bg); color: var(--text); border-radius: 24px; padding: 28px; }
        .sim-top { display: flex; align-items: center; gap: 12px; padding: 12px 20px; border-bottom: 1px solid var(--line); flex-wrap: wrap; }
        .sim-body { flex: 1; display: grid; grid-template-columns: minmax(0, 1fr) 420px; gap: 20px; padding: 20px; max-width: 1440px; width: 100%; margin: 0 auto; }
        .stage { display: flex; flex-direction: column; align-items: center; gap: 18px; padding: 20px 8px; position: relative; }
        .robot-shell { padding: 16px; background: #23262D; border-radius: 38px; box-shadow: 0 30px 60px -20px rgba(0,0,0,.45); }
        [data-theme='dark'] .robot-shell { background: #23262D; }
        .phases { display: flex; gap: 6px; list-style: none; padding: 0; margin: 0; flex-wrap: wrap; justify-content: center; }
        .phases li { display: flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 99px; font-size: 13px; font-weight: 600; color: var(--text-2); background: var(--bg-2); }
        .phases li.on { background: var(--primary); color: var(--primary-ink); box-shadow: none; }
        .live-text { min-height: 24px; text-align: center; font-weight: 500; max-width: 520px; }
        .talk-wrap { position: relative; display: flex; flex-direction: column; align-items: center; gap: 10px; }
        .talk { width: 96px; height: 96px; border-radius: 50%; border: 0; background: var(--primary); color: var(--primary-ink); cursor: pointer; display: grid; place-items: center; box-shadow: 0 2px 0 var(--primary-edge), 0 18px 36px -12px color-mix(in srgb, var(--primary) 80%, transparent); touch-action: none; user-select: none; -webkit-user-select: none; transition: transform .1s, background .2s; position: relative; z-index: 1; }
        .talk:hover:not(:disabled) { filter: brightness(1.06); }
        .talk.rec { transform: scale(1.08); background: var(--err); }
        .talk.rec::after { content: ''; position: absolute; inset: -10px; border-radius: 50%; border: 3px solid var(--err); opacity: .5; animation: ring 1.1s infinite; }
        @keyframes ring { from { transform: scale(.9); opacity: .6 } to { transform: scale(1.35); opacity: 0 } }
        .talk:disabled { background: var(--off-soft); color: var(--off); box-shadow: none; cursor: not-allowed; }
        .talk-label { font-size: 14px; color: var(--text-2); font-weight: 500; }
        .wave { position: absolute; top: 48px; left: 50%; transform: translate(-50%, -50%); display: flex; gap: 4px; align-items: center; height: 60px; width: 300px; justify-content: space-between; pointer-events: none; }
        .wave span { width: 5px; border-radius: 99px; background: var(--err); opacity: .7; height: 8px; transition: height .08s; }
        .type-box { display: flex; gap: 8px; width: min(520px, 100%); }
        .side { display: flex; flex-direction: column; gap: 16px; min-width: 0; }
        .side-card { padding: 14px 16px; }
        .scroll { max-height: 420px; overflow-y: auto; padding: 14px 2px 4px; }
        .collapse-btn { width: 100%; border: 0; background: none; color: var(--text); font: inherit; cursor: pointer; padding: 4px 0; }
        .lat-table { width: 100%; border-collapse: collapse; font-size: 13px; }
        .lat-table th { text-align: left; font-weight: 600; color: var(--text-2); padding: 6px 6px; white-space: nowrap; border-bottom: 1px solid var(--line); }
        .lat-table th i { display: inline-block; width: 8px; height: 8px; border-radius: 2px; margin-right: 5px; }
        .lat-table td { padding: 7px 6px; border-bottom: 1px solid var(--line); }
        .lat-table tr.avg td { font-weight: 700; border-bottom: 0; }
        .caret { animation: pulse .8s infinite; color: var(--ai); margin-left: 2px; }
        .sim.demo { background: #0C0E13; justify-content: center; }
        .sim.demo .sim-body { grid-template-columns: 1fr; place-items: center; }
        .sim.demo .robot-shell { background: #23262D; box-shadow: none; }
        .sim.demo .talk-label { color: #A9A39A; }
        .exit-demo { position: fixed; top: 16px; right: 16px; color: #A9A39A; }
        @media (max-width: 1023px) { .sim-body { grid-template-columns: 1fr; padding: 12px; } .scroll { max-height: 360px; } .wave { width: 240px; } }
      `}</style>
    </div>
  )
}

function Wave({ levelRef }) {
  const ref = useRef(null)
  useEffect(() => {
    let raf, t = 0
    const loop = () => {
      t += 0.12
      const lv = levelRef.current || 0.35 + Math.sin(t) * 0.15
      const bars = ref.current?.children || []
      for (let i = 0; i < bars.length; i++) {
        const mid = Math.abs(i - bars.length / 2) / (bars.length / 2)
        if (i > bars.length / 2 - 7 && i < bars.length / 2 + 7) { bars[i].style.opacity = 0; continue }
        const h = 6 + (1 - mid) * 50 * lv * (0.5 + Math.random() * 0.7)
        bars[i].style.height = `${h}px`; bars[i].style.opacity = .75
      }
      raf = requestAnimationFrame(loop)
    }
    loop()
    return () => cancelAnimationFrame(raf)
  }, [levelRef])
  return <div className="wave" ref={ref} aria-hidden="true">{Array.from({ length: 36 }, (_, i) => <span key={i} />)}</div>
}
