import { createContext, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import RobotFace from './RobotFace.jsx'

/* ---------------- Toast ---------------- */
const ToastCtx = createContext(() => {})
export function ToastProvider({ children }) {
  const [items, setItems] = useState([])
  const push = useCallback((text, kind = 'ok') => {
    const id = Math.random().toString(36).slice(2)
    setItems((s) => [...s, { id, text, kind }])
    setTimeout(() => setItems((s) => s.filter((t) => t.id !== id)), 3200)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            <span className="ti"><Icon name={t.kind === 'err' ? 'x' : t.kind === 'info' ? 'info' : 'check'} size={16} stroke={2.6} /></span>
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}
export const useToast = () => useContext(ToastCtx)

/* ---------------- Modal ---------------- */
export function Modal({ open, onClose, title, icon, children, footer, width }) {
  const ref = useRef(null)
  const titleId = useId()
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement
    const t = setTimeout(() => {
      const el = ref.current?.querySelector('input, select, textarea, button:not([data-close])')
      ;(el || ref.current)?.focus()
    }, 20)
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.()
      if (e.key === 'Tab' && ref.current) {
        const f = [...ref.current.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled)
        if (!f.length) return
        const first = f[0], last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus() }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); prev?.focus?.() }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={ref} tabIndex={-1} style={width ? { width: `min(${width}px, 100%)` } : undefined}>
        <div className="modal-head">
          {icon}
          <h2 id={titleId} style={{ flex: 1, paddingTop: icon ? 6 : 0 }}>{title}</h2>
          <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Đóng" data-close><Icon name="x" /></button>
        </div>
        {children}
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}

export function ConfirmDialog({ open, onClose, onConfirm, title, message, confirmText = 'Xóa', requireText }) {
  const [typed, setTyped] = useState('')
  useEffect(() => { if (!open) setTyped('') }, [open])
  const ok = !requireText || typed.trim() === requireText
  return (
    <Modal
      open={open} onClose={onClose} title={title}
      icon={<span className="icon-tile" style={{ background: 'var(--err-soft)', color: 'var(--err)' }}><Icon name="alert" /></span>}
      footer={<>
        <button className="btn btn-secondary" onClick={onClose}>Hủy</button>
        <button className="btn btn-danger" disabled={!ok} onClick={() => { onConfirm(); onClose() }}>{confirmText}</button>
      </>}
    >
      <p className="muted">{message}</p>
      {requireText && (
        <div className="field" style={{ marginTop: 16 }}>
          <label htmlFor="confirm-type">Nhập <b>{requireText}</b> để xác nhận</label>
          <input id="confirm-type" className="input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" />
        </div>
      )}
    </Modal>
  )
}

/* ---------------- small bits ---------------- */
export function Switch({ checked, onChange, label, id }) {
  return (
    <span className="switch">
      <input id={id} type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-label={label} />
      <span />
    </span>
  )
}

const STATUS = {
  online: { cls: 'badge-ok', text: 'Đang online', icon: 'wifi' },
  chatting: { cls: 'badge-ai badge-live', text: 'Đang trò chuyện', icon: 'message' },
  offline: { cls: 'badge-off', text: 'Offline', icon: 'wifiOff' },
}
export function StatusBadge({ status }) {
  const s = STATUS[status] || STATUS.offline
  return <span className={`badge ${s.cls}`}><span className="dot" aria-hidden="true" />{s.text}</span>
}

export function Seg({ value, onChange, options, label }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.icon && <Icon name={o.icon} size={16} />} {o.label}
        </button>
      ))}
    </div>
  )
}

export function Empty({ expression = 'happy', title, children, action }) {
  return (
    <div className="empty">
      <RobotFace expression={expression} size={120} />
      <h3 style={{ marginTop: 8 }}>{title}</h3>
      {children && <p className="muted">{children}</p>}
      {action}
    </div>
  )
}

export function Skeleton({ h = 16, w = '100%', r }) {
  return <div className="skel" style={{ height: h, width: w, borderRadius: r }} aria-hidden="true" />
}

/* ---------------- charts ---------------- */
export function LineChart({ data, labels, height = 120, color = 'var(--primary)', unit = '', ariaLabel }) {
  const w = 320, h = height, pad = 6
  const max = Math.max(...data) * 1.15 || 1
  const min = Math.min(...data) * 0.8
  const pts = data.map((v, i) => [pad + (i * (w - pad * 2)) / (data.length - 1), h - 18 - ((v - min) / (max - min)) * (h - 30)])
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ')
  const area = `${d} L${pts[pts.length - 1][0]} ${h - 18} L${pts[0][0]} ${h - 18} Z`
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} role="img" aria-label={ariaLabel || `Biểu đồ: ${data.join(', ')}${unit}`}>
      <path d={area} fill={color} opacity=".12" />
      <path d={d} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r={i === pts.length - 1 ? 4 : 2.5} fill={color}><title>{`${labels?.[i] ?? ''}: ${data[i]}${unit}`}</title></circle>)}
      {labels && labels.map((l, i) => <text key={i} x={pts[i][0]} y={h - 2} textAnchor={i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'} fontSize="10.5" fill="var(--text-2)" fontFamily="var(--font)">{l}</text>)}
    </svg>
  )
}

export function BarChart({ data, labels, height = 120, color = 'var(--ai-mid)', ariaLabel }) {
  const w = 320, h = height
  const max = Math.max(...data) || 1
  const bw = (w / data.length) * 0.56
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} role="img" aria-label={ariaLabel || `Biểu đồ cột: ${data.join(', ')}`}>
      {data.map((v, i) => {
        const x = (i + 0.5) * (w / data.length) - bw / 2
        const bh = (v / max) * (h - 34)
        return (
          <g key={i}>
            <rect x={x} y={h - 18 - bh} width={bw} height={bh} rx="6" fill={color} opacity={i === data.length - 1 ? 1 : .55}><title>{`${labels?.[i] ?? ''}: ${v}`}</title></rect>
            <text x={x + bw / 2} y={h - 22 - bh} textAnchor="middle" fontSize="10.5" fill="var(--text-2)" fontFamily="var(--mono)">{v}</text>
            {labels && <text x={x + bw / 2} y={h - 2} textAnchor="middle" fontSize="10.5" fill="var(--text-2)" fontFamily="var(--font)">{labels[i]}</text>}
          </g>
        )
      })}
    </svg>
  )
}

/* ---------------- latency ---------------- */
export const LAT_STEPS = [
  { key: 'vad', label: 'VAD', color: '#B8B1A6' },
  { key: 'stt', label: 'STT', color: '#5B8DEF' },
  { key: 'llm', label: 'LLM (token đầu)', color: '#FF7A59' },
  { key: 'tts', label: 'TTS (câu đầu)', color: '#3DBE85' },
]
export const latTotal = (l) => l.vad + l.stt + l.llm + l.tts
export function latLevel(ms) {
  if (ms < 1500) return { cls: 'badge-ok', text: 'Nhanh', icon: 'check' }
  if (ms <= 2500) return { cls: 'badge-warn', text: 'Chấp nhận được', icon: 'alert' }
  return { cls: 'badge-err', text: 'Chậm', icon: 'alert' }
}
export const fmtMs = (ms) => `${Math.round(ms).toLocaleString('vi-VN')} ms`

export function LatencyBar({ lat, showLegend = true, compact }) {
  const total = latTotal(lat)
  const lv = latLevel(total)
  return (
    <div className="col" style={{ gap: 8 }}>
      <div className="row" style={{ gap: 8 }}>
        <span className="lat" style={{ flex: 1, height: compact ? 10 : 14 }} role="img" aria-label={`Độ trễ: ${LAT_STEPS.map((s) => `${s.label} ${lat[s.key]} ms`).join(', ')}, tổng ${total} ms`}>
          {LAT_STEPS.map((s) => <span key={s.key} style={{ width: `${(lat[s.key] / total) * 100}%`, background: s.color }} title={`${s.label}: ${lat[s.key]} ms`} />)}
        </span>
        <span className="num" style={{ fontWeight: 600, fontSize: 14 }}>{fmtMs(total)}</span>
        <span className={`badge ${lv.cls}`}><Icon name={lv.icon} size={13} stroke={2.6} />{lv.text}</span>
      </div>
      {showLegend && (
        <div className="lat-legend">
          {LAT_STEPS.map((s) => <span key={s.key}><i style={{ background: s.color }} />{s.label} <b className="num" style={{ color: 'var(--text)' }}>{lat[s.key]}</b></span>)}
        </div>
      )}
    </div>
  )
}

export function PasswordInput({ id, value, onChange, placeholder, autoComplete = 'current-password', mask }) {
  const [show, setShow] = useState(false)
  return (
    <div className="input-wrap">
      <input id={id} className="input mono" type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoComplete={autoComplete} spellCheck="false" />
      <button type="button" className="btn btn-ghost btn-icon" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ẩn' : 'Hiện'} aria-pressed={show}>
        <Icon name={show ? 'eyeOff' : 'eye'} size={18} />
      </button>
    </div>
  )
}
