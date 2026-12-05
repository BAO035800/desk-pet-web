import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import RobotFace from '../components/RobotFace.jsx'
import { Empty, Modal, Skeleton, StatusBadge, useToast } from '../components/ui.jsx'
import { PRESETS, relTime, useStore } from '../data/store.jsx'

export default function Robots() {
  const { state, setCurrentRobot } = useStore()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const [adding, setAdding] = useState(params.get('them') === '1')
  const [loading, setLoading] = useState(true)
  useEffect(() => { const t = setTimeout(() => setLoading(false), 350); return () => clearTimeout(t) }, [])
  useEffect(() => { if (params.get('them') === '1') { setAdding(true); setParams({}, { replace: true }) } }, [params, setParams])
  const robots = state.robots
  const onlineCount = robots.filter((r) => r.status !== 'offline').length
  const go = (r, to) => { setCurrentRobot(r.id); nav(to) }

  return (
    <div className="section">
      <div className="page-head">
        <div><h1>Robot của tôi</h1><p>{robots.length ? `${robots.length} robot · ${onlineCount} đang trực tuyến` : 'Kích hoạt robot đầu tiên của bạn bằng mã 6 số hiện trên màn hình robot.'}</p></div>
        {robots.length > 0 && <button className="btn btn-primary" onClick={() => setAdding(true)}><Icon name="plus" /> Thêm robot</button>}
      </div>

      {loading ? (
        <div className="grid-auto">
          {[0, 1].map((i) => (
            <div className="card col" key={i}><Skeleton h={150} r={18} /><Skeleton h={20} w="50%" /><Skeleton h={14} w="80%" /><Skeleton h={14} w="60%" /></div>
          ))}
        </div>
      ) : robots.length === 0 ? (
        <div className="card">
          <Empty expression="sleepy" title="Chưa có robot nào" action={<button className="btn btn-primary btn-lg" onClick={() => setAdding(true)}><Icon name="plus" /> Kích hoạt robot</button>}>
            Cắm điện robot và kết nối Wi-Fi. Khi robot hiện <b>mã 6 số</b> trên màn hình, bấm “Kích hoạt robot” và nhập mã đó.
          </Empty>
          <div className="grid-3" style={{ marginTop: 8 }}>
            {[['plug', 'Cắm điện cho robot'], ['wifi', 'Kết nối Wi-Fi của robot'], ['key', 'Nhập mã hiện trên màn hình']].map(([ic, t], i) => (
              <div key={i} className="row" style={{ padding: 14, background: 'var(--bg-2)', borderRadius: 14 }}>
                <span className="icon-tile" style={{ background: 'var(--card)', color: 'var(--primary-strong)' }}><Icon name={ic} /></span>
                <div><div className="small muted">Bước {i + 1}</div><b>{t}</b></div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
          {robots.map((r) => {
            const off = r.status === 'offline'
            const cur = r.id === state.currentRobotId
            return (
              <article key={r.id} className={`card robot-card ${off ? 'offline' : ''} ${cur ? 'current' : ''}`} aria-label={`${r.name}, ${off ? 'ngoại tuyến' : 'đang trực tuyến'}`}>
                <div className="rc-stage">
                  <RobotFace expression={off ? 'disconnected' : r.status === 'chatting' ? 'speaking' : r.face} size={180} eyeColor={r.eyeColor} />
                  <span className={`badge ${off ? 'badge-off' : 'badge-ok'} rc-badge`}><span className="dot" />{off ? 'Ngoại tuyến' : r.status === 'chatting' ? 'Đang trò chuyện' : 'Trực tuyến'}</span>
                  {cur && <span className="badge rc-cur">Đang chọn</span>}
                </div>
                <div className="col" style={{ gap: 6, padding: '0 4px' }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}><h2 style={{ fontSize: 20 }}>{r.name}</h2><span className="badge badge-primary">{PRESETS[r.personality.preset]?.label || 'Tùy chỉnh'}</span></div>
                  <p className="small muted">{off ? `Mất kết nối ${relTime(r.lastSeen).toLowerCase()}` : r.lastChat ? `Trò chuyện ${relTime(r.lastChat).toLowerCase()} · ${r.todayChats} lượt hôm nay` : 'Chưa trò chuyện'}</p>
                  <p className="small" style={{ color: 'var(--text-2)' }}>Mã thiết bị <span className="mono">MC-{r.id.slice(-4).toUpperCase()}</span> · Firmware <span className="mono">{r.firmware}</span></p>
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => go(r, '/app/lich-su')}>Lịch sử</button>
                  <button className="btn btn-secondary" style={{ flex: 1 }} onClick={() => go(r, '/app/tinh-cach')}>Cài đặt</button>
                </div>
              </article>
            )
          })}
          <button className="add-card" onClick={() => setAdding(true)}>
            <span className="icon-tile" style={{ background: 'var(--primary-soft)', color: 'var(--primary-strong)' }}><Icon name="plus" size={24} /></span>
            <b>Thêm robot mới</b><span className="small muted">Nhập mã 6 số hiện trên robot</span>
          </button>
        </div>
      )}
      <AddRobotDialog open={adding} onClose={() => setAdding(false)} />
    </div>
  )
}

function CodeInput({ value, onChange, error }) {
  const refs = useRef([])
  const set = (i, ch) => {
    const arr = value.split('')
    arr[i] = ch
    const v = arr.join('').slice(0, 6)
    onChange(v)
  }
  return (
    <div className="code-input" role="group" aria-label="Mã kích hoạt 6 số">
      {Array.from({ length: 6 }, (_, i) => (
        <input
          key={i} ref={(el) => (refs.current[i] = el)} inputMode="numeric" maxLength={1} aria-label={`Số thứ ${i + 1}`}
          value={value[i] || ''} style={error ? { borderColor: 'var(--err)' } : undefined}
          onChange={(e) => {
            const d = e.target.value.replace(/\D/g, '')
            if (d.length > 1) { onChange(d.slice(0, 6)); refs.current[Math.min(5, d.length)]?.focus(); return }
            set(i, d); if (d && i < 5) refs.current[i + 1]?.focus()
          }}
          onKeyDown={(e) => {
            if (e.key === 'Backspace' && !value[i] && i > 0) refs.current[i - 1]?.focus()
            if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus()
            if (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus()
          }}
          onPaste={(e) => { e.preventDefault(); const d = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6); onChange(d); refs.current[Math.min(5, d.length)]?.focus() }}
        />
      ))}
    </div>
  )
}

function AddRobotDialog({ open, onClose }) {
  const { addRobot } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const [step, setStep] = useState(0)
  const [code, setCode] = useState('')
  const [err, setErr] = useState('')
  const [checking, setChecking] = useState(false)
  const [name, setName] = useState('')
  const [preset, setPreset] = useState('playful')
  const [newId, setNewId] = useState(null)
  useEffect(() => { if (open) { setStep(0); setCode(''); setErr(''); setName(''); setPreset('playful'); setNewId(null) } }, [open])

  const verify = () => {
    if (code.length < 6) return setErr('Mã gồm đủ 6 chữ số.')
    setChecking(true); setErr('')
    setTimeout(() => {
      setChecking(false)
      if (code === '000000') setErr('Mã không đúng hoặc đã hết hạn. Hãy xem lại mã trên màn hình robot.')
      else setStep(1)
    }, 700)
  }
  const titles = ['Nhập mã kích hoạt', 'Đặt tên cho robot', 'Chọn tính cách', 'Hoàn tất!']
  const face = ['listening', 'happy', 'thinking', 'happy'][step]

  return (
    <Modal open={open} onClose={onClose} title={titles[step]} width={540}
      footer={step < 3 ? (
        <>
          {step > 0 && <button className="btn btn-secondary" onClick={() => setStep(step - 1)}>Quay lại</button>}
          {step === 0 && <button className="btn btn-primary" onClick={verify} disabled={checking}>{checking ? 'Đang kiểm tra…' : 'Tiếp tục'}</button>}
          {step === 1 && <button className="btn btn-primary" disabled={!name.trim()} onClick={() => setStep(2)}>Tiếp tục</button>}
          {step === 2 && <button className="btn btn-primary" onClick={() => { const id = addRobot({ name: name.trim(), preset }); setNewId(id); setStep(3); toast(`Đã kích hoạt ${name.trim()}`) }}>Hoàn tất</button>}
        </>
      ) : (
        <>
          <button className="btn btn-secondary" onClick={onClose}>Đóng</button>
          <button className="btn btn-primary" onClick={() => { onClose(); nav('/app/tinh-cach') }}>Xem robot <Icon name="arrowRight" size={18} /></button>
        </>
      )}
    >
      <div className="steps" aria-label={`Bước ${step + 1} trên 4`} style={{ marginBottom: 20 }}>{[0, 1, 2, 3].map((i) => <span key={i} className={i <= step ? 'on' : ''} />)}</div>
      <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18 }}>
        <RobotFace expression={face} size={130} />
      </div>
      {step === 0 && (
        <div className="col" style={{ gap: 14 }}>
          <p className="muted" style={{ textAlign: 'center' }}>Robot sẽ hiển thị một mã gồm 6 chữ số trên màn hình sau khi kết nối wifi.</p>
          <CodeInput value={code} onChange={(v) => { setCode(v); setErr('') }} error={!!err} />
          {err && <p className="err-text" role="alert" style={{ justifyContent: 'center' }}><Icon name="alert" size={16} />{err}</p>}
          <p className="small muted" style={{ textAlign: 'center' }}>Mẹo demo: nhập mã bất kỳ (trừ 000000 để xem lỗi).</p>
        </div>
      )}
      {step === 1 && (
        <div className="field">
          <label htmlFor="rname">Tên robot</label>
          <input id="rname" className="input" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ: Mochi, Bơ, Su Su…" onKeyDown={(e) => e.key === 'Enter' && name.trim() && setStep(2)} />
          <span className="hint">Robot sẽ tự giới thiệu bằng tên này.</span>
        </div>
      )}
      {step === 2 && (
        <div className="grid-2" role="radiogroup" aria-label="Tính cách mẫu">
          {Object.entries(PRESETS).map(([k, p]) => (
            <button key={k} type="button" role="radio" aria-checked={preset === k} onClick={() => setPreset(k)} className="card flat" style={{ textAlign: 'left', cursor: 'pointer', padding: 14, borderWidth: 2, borderColor: preset === k ? 'var(--ai-mid)' : 'var(--line)', background: preset === k ? 'var(--ai-soft)' : 'var(--card)', color: 'var(--text)', font: 'inherit' }}>
              <b>{p.label}</b>
              <p className="small muted" style={{ marginTop: 4 }}>{p.desc.split('.')[0]}.</p>
            </button>
          ))}
        </div>
      )}
      {step === 3 && (
        <p style={{ textAlign: 'center' }}><b>{name}</b> đã sẵn sàng! Hãy thử nói “Xin chào {name}” với robot nhé.</p>
      )}
    </Modal>
  )
}
