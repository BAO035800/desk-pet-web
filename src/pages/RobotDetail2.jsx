import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import RobotFace from '../components/RobotFace.jsx'
import { ConfirmDialog, PasswordInput, Switch, useToast } from '../components/ui.jsx'
import { PROVIDERS, PROVIDER_NAMES, maskKey, useStore } from '../data/store.jsx'

/* ======================= Nhà cung cấp AI ======================= */
const BLOCKS = [
  { key: 'stt', title: 'Nhận dạng giọng nói (STT)', icon: 'mic', desc: 'Chuyển lời bạn nói thành văn bản.' },
  { key: 'llm', title: 'Mô hình ngôn ngữ (LLM)', icon: 'sparkle', desc: 'Bộ não suy nghĩ và trả lời.' },
  { key: 'tts', title: 'Giọng nói (TTS)', icon: 'volume', desc: 'Đọc câu trả lời thành tiếng.' },
]
export function Providers({ robot }) {
  return (
    <div className="section">
      <div className="callout"><Icon name="lock" /><div><b>Khóa API được mã hóa khi lưu</b> và không bao giờ hiển thị lại đầy đủ. Chọn “Mặc định của hệ thống” để dùng hạn mức có sẵn, không cần khóa riêng.</div></div>
      <div className="grid-3" style={{ alignItems: 'start' }}>
        {BLOCKS.map((b) => <ProviderBlock key={b.key} robot={robot} b={b} />)}
      </div>
    </div>
  )
}

function ProviderBlock({ robot, b }) {
  const { updateRobot } = useStore()
  const toast = useToast()
  const saved = robot.providers[b.key]
  const [prov, setProv] = useState(saved.provider)
  const [model, setModel] = useState(saved.model)
  const [key, setKey] = useState('')
  const [editingKey, setEditingKey] = useState(!saved.key)
  const [test, setTest] = useState(saved.test)
  const [testing, setTesting] = useState(false)
  const models = PROVIDERS[b.key][prov]
  const needsKey = prov !== 'system'
  const effectiveKey = editingKey ? key : saved.key

  const runTest = () => {
    setTesting(true); setTest(null)
    setTimeout(() => {
      setTesting(false)
      let r
      if (needsKey && !effectiveKey) r = { ok: false, msg: 'Thiếu API key.' }
      else if (needsKey && (effectiveKey.length < 12 || /sai|wrong/i.test(effectiveKey))) r = { ok: false, msg: 'API key không hợp lệ (401 Unauthorized).' }
      else if (/quota|het/i.test(effectiveKey)) r = { ok: false, msg: 'Đã hết hạn mức sử dụng (429). Kiểm tra gói cước của nhà cung cấp.' }
      else r = { ok: true, ms: Math.round(({ stt: 260, llm: 480, tts: 210 })[b.key] * (0.7 + Math.random() * 0.7)) }
      setTest(r)
    }, 900)
  }
  const save = () => {
    const next = { provider: prov, model, key: needsKey ? effectiveKey : '', test }
    updateRobot(robot.id, (r) => ({ ...r, providers: { ...r.providers, [b.key]: next } }))
    setEditingKey(false); setKey(''); toast(`Đã lưu ${b.title.split(' (')[0]}`)
  }
  const dirty = prov !== saved.provider || model !== saved.model || (editingKey && key)

  return (
    <div className="card ai col" style={{ gap: 14 }}>
      <div className="row">
        <span className="icon-tile" style={{ background: 'var(--ai-soft)', color: 'var(--ai)' }}><Icon name={b.icon} size={22} /></span>
        <div><h3>{b.title}</h3><p className="small muted">{b.desc}</p></div>
      </div>
      <div className="field"><label htmlFor={`p-${b.key}`}>Nhà cung cấp</label>
        <select id={`p-${b.key}`} className="select" value={prov} onChange={(e) => { const v = e.target.value; setProv(v); setModel(PROVIDERS[b.key][v][0]); setTest(null); setEditingKey(v !== saved.provider || !saved.key) }}>
          {Object.keys(PROVIDERS[b.key]).map((p) => <option key={p} value={p}>{PROVIDER_NAMES[p]}</option>)}
        </select>
      </div>
      {needsKey && <>
        <div className="field"><label htmlFor={`m-${b.key}`}>Model</label>
          <select id={`m-${b.key}`} className="select mono" value={model} onChange={(e) => setModel(e.target.value)}>{models.map((m) => <option key={m}>{m}</option>)}</select>
        </div>
        <div className="field">
          <label htmlFor={`k-${b.key}`}>API key</label>
          {!editingKey ? (
            <div className="row">
              <span className="input mono" style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-2)' }} id={`k-${b.key}`} aria-label="API key đã lưu">{maskKey(saved.key)}</span>
              <button className="btn btn-secondary btn-sm" onClick={() => setEditingKey(true)}>Đổi</button>
            </div>
          ) : <PasswordInput id={`k-${b.key}`} value={key} onChange={(v) => { setKey(v); setTest(null) }} placeholder={prov === 'claude' ? 'sk-ant-…' : prov === 'groq' ? 'gsk_…' : prov === 'gemini' ? 'AIza…' : 'sk-…'} autoComplete="off" />}
        </div>
      </>}
      {!needsKey && <p className="small muted">Dùng nhà cung cấp do hệ thống chọn, tối ưu cho tiếng Việt và độ trễ.</p>}
      <div aria-live="polite">
        {test && (test.ok
          ? <div className="badge badge-ok" style={{ padding: '8px 12px' }}><Icon name="check" size={14} stroke={2.6} />Kết nối thành công · <span className="num">{test.ms} ms</span></div>
          : <div className="callout err" style={{ padding: '10px 12px' }}><Icon name="alert" size={18} /><span className="small">{test.msg}</span></div>)}
      </div>
      <div className="row" style={{ marginTop: 'auto' }}>
        <button className="btn btn-secondary btn-sm" onClick={runTest} disabled={testing}><Icon name="refresh" size={16} />{testing ? 'Đang kiểm tra…' : 'Kiểm tra kết nối'}</button>
        <div className="spacer" />
        <button className="btn btn-primary btn-sm" onClick={save} disabled={!dirty}>Lưu</button>
      </div>
    </div>
  )
}

/* ======================= Cài đặt robot ======================= */
export const FACE_OPTS = [
  { id: 'happy', color: undefined, label: 'Vui vẻ' },
  { id: 'neutral', color: undefined, label: 'Điềm tĩnh' },
  { id: 'surprised', color: undefined, label: 'Tò mò' },
  { id: 'happy', color: '#FFD3C2', label: 'Hồng đào' },
  { id: 'neutral', color: '#B9F0D3', label: 'Bạc hà' },
  { id: 'happy', color: '#C9C4FF', label: 'Lavender' },
]
export function RobotSettings({ robot }) {
  const { updateRobot, removeRobot } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const [name, setName] = useState(robot.name)
  const [face, setFace] = useState(robot.faceIdx ?? 0)
  const [q, setQ] = useState(robot.settings)
  const [rm, setRm] = useState(false)
  return (
    <div className="section" style={{ maxWidth: 820 }}>
      <div className="card section">
        <h3>Tên & khuôn mặt</h3>
        <div className="field"><label htmlFor="rn">Tên robot</label><input id="rn" className="input" style={{ maxWidth: 360 }} value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="field">
          <span className="label">Avatar khuôn mặt</span>
          <div className="row wrap" role="radiogroup" aria-label="Avatar khuôn mặt">
            {FACE_OPTS.map((f, i) => (
              <button key={i} type="button" role="radio" aria-checked={face === i} aria-label={f.label} onClick={() => setFace(i)} style={{ padding: 4, borderRadius: 18, border: `3px solid ${face === i ? 'var(--primary)' : 'transparent'}`, background: 'none', cursor: 'pointer' }}>
                <RobotFace expression={f.id} size={76} eyeColor={f.color} blink={false} />
              </button>
            ))}
          </div>
        </div>
        <div className="row"><div className="spacer" /><button className="btn btn-primary" onClick={() => { updateRobot(robot.id, (r) => ({ ...r, name: name.trim() || r.name, faceIdx: face, face: FACE_OPTS[face].id, eyeColor: FACE_OPTS[face].color, personality: { ...r.personality, name: name.trim() || r.name } })); toast('Đã lưu') }}>Lưu</button></div>
      </div>
      <div className="card section">
        <div className="row"><div style={{ flex: 1 }}><h3>Giờ im lặng</h3><p className="small muted">Robot không chủ động nói (nhắc lịch, báo email) trong khoảng giờ này. Bạn vẫn có thể gọi robot.</p></div><Switch checked={q.quietOn} onChange={(v) => setQ({ ...q, quietOn: v })} label="Bật giờ im lặng" /></div>
        <div className="row wrap" style={{ opacity: q.quietOn ? 1 : .5 }}>
          <div className="field"><label htmlFor="qf">Từ</label><input id="qf" type="time" className="input mono" disabled={!q.quietOn} value={q.quietFrom} onChange={(e) => setQ({ ...q, quietFrom: e.target.value })} /></div>
          <div className="field"><label htmlFor="qt">Đến</label><input id="qt" type="time" className="input mono" disabled={!q.quietOn} value={q.quietTo} onChange={(e) => setQ({ ...q, quietTo: e.target.value })} /></div>
          <RobotFace expression="sleepy" size={70} blink={false} label="Robot đang ngủ trong giờ im lặng" />
        </div>
        <div className="row"><div className="spacer" /><button className="btn btn-primary" onClick={() => { updateRobot(robot.id, { settings: q }); toast('Đã lưu giờ im lặng') }}>Lưu</button></div>
      </div>
      <div className="card danger-zone section">
        <div className="row wrap">
          <div style={{ flex: 1, minWidth: 220 }}><h3 style={{ color: 'var(--err)' }}>Vùng nguy hiểm</h3><p className="small muted">Gỡ {robot.name} khỏi tài khoản. Trí nhớ, lịch sử trò chuyện và lời nhắc của robot sẽ bị xóa. Robot sẽ quay về màn hình kích hoạt.</p></div>
          <button className="btn btn-danger" onClick={() => setRm(true)}><Icon name="trash" size={18} /> Gỡ robot</button>
        </div>
      </div>
      <ConfirmDialog open={rm} onClose={() => setRm(false)} title={`Gỡ ${robot.name}?`} confirmText="Gỡ robot" requireText={robot.name} message="Thao tác này không thể hoàn tác." onConfirm={() => { removeRobot(robot.id); toast(`Đã gỡ ${robot.name}`); nav('/app/robot') }} />
    </div>
  )
}
