import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Icon, { GoogleLogo } from '../components/Icon.jsx'
import RobotFace from '../components/RobotFace.jsx'
import { ConfirmDialog, Modal, PasswordInput, Switch, useToast } from '../components/ui.jsx'
import { PROVIDERS, PROVIDER_NAMES, maskKey, useStore } from '../data/store.jsx'

/* ======================= Tích hợp ======================= */
export const PLUGINS = {
  calendar: {
    name: 'Google Calendar', icon: 'calendar', tint: '#E8F0FE', ink: '#1A56C4', google: true,
    desc: 'Nhắc lịch hẹn, cuộc họp trước giờ diễn ra.',
    perms: ['Xem lịch và sự kiện (chỉ đọc)', 'Không tạo, sửa hay xóa sự kiện'],
    data: 'Tiêu đề, thời gian và địa điểm của sự kiện sắp tới được gửi cho mô hình AI để robot diễn đạt lời nhắc. Mô tả chi tiết và người tham dự không được gửi.',
  },
  gmail: {
    name: 'Gmail', icon: 'mail', tint: '#FCE8E6', ink: '#B3261E', google: true,
    desc: 'Tóm tắt email quan trọng, báo khi có thư từ người bạn chọn.',
    perms: ['Chỉ đọc email', 'Không gửi, xóa hay đánh dấu email'],
    data: 'Chỉ tiêu đề, người gửi và đoạn đầu email (tối đa 500 ký tự) của các thư được lọc mới gửi cho mô hình AI để tóm tắt. Tệp đính kèm không bao giờ được gửi.',
  },
  weather: {
    name: 'Thời tiết', icon: 'cloud', tint: '#E3F5EA', ink: '#1F7A45',
    desc: 'Báo thời tiết buổi sáng và cảnh báo mưa, nắng nóng.',
    perms: ['Dùng vị trí bạn nhập (không dùng GPS)'],
    data: 'Tên thành phố và số liệu thời tiết được gửi cho mô hình AI. Không có dữ liệu cá nhân nào khác.',
  },
  notion: {
    name: 'Notion', icon: 'edit', tint: '#EFEAE6', ink: '#221C18', via: 'Notion',
    desc: 'Ghi chú nhanh bằng giọng nói vào một trang bạn chọn, tìm lại ghi chú cũ.',
    perms: ['Chỉ đọc và ghi vào trang được chọn', 'Không truy cập các trang khác'],
    data: 'Nội dung bạn đọc cho robot ghi lại và tiêu đề các ghi chú khớp khi tìm kiếm.',
  },
  todoist: {
    name: 'Todoist', icon: 'list', tint: '#FFEDE6', ink: '#9E3A1B', via: 'Todoist',
    desc: 'Thêm việc cần làm bằng giọng nói, nhắc việc sắp đến hạn và quá hạn.',
    perms: ['Xem công việc và dự án', 'Tạo và đánh dấu hoàn thành công việc'],
    data: 'Tên công việc, hạn chót và tên dự án. Ghi chú bên trong công việc không được gửi.',
  },
}
export const PLUGIN_DEFAULTS = {
  calendar: { connected: false, enabled: false, account: '', remindBefore: 15, quiet: true },
  gmail: { connected: false, enabled: false, account: '', mode: 'important', senders: '', digestTime: '08:00', quiet: true },
  weather: { connected: true, enabled: true, location: 'Hà Nội', time: '07:00', rain: true, quiet: true },
  notion: { connected: false, enabled: false, account: '', page: 'Ghi chú nhanh', search: true, quiet: true },
  todoist: { connected: false, enabled: false, account: '', project: 'Hộp thư đến', overdueTime: '20:00', quiet: true },
}
const plug = (robot, k) => ({ ...PLUGIN_DEFAULTS[k], ...(robot.plugins?.[k] || {}) })
const viaOf = (p) => (p.google ? 'Google' : p.via)
const SOON = [{ name: 'Nhạc & Podcast', icon: 'volume' }]

export function Integrations({ robot, pluginKey }) {
  const { updateRobot } = useStore()
  const toast = useToast()
  if (pluginKey && PLUGINS[pluginKey]) return <PluginConfig robot={robot} k={pluginKey} />
  const setEnabled = (k, v) => { updateRobot(robot.id, (r) => ({ ...r, plugins: { ...r.plugins, [k]: { ...plug(r, k), enabled: v } } })); toast(`${PLUGINS[k].name}: ${v ? 'đã bật' : 'đã tắt'}`, 'info') }
  return (
    <div className="grid-auto">
      {Object.entries(PLUGINS).map(([k, p]) => {
        const s = plug(robot, k)
        return (
          <div key={k} className="card col" style={{ gap: 14 }}>
            <div className="row">
              <span className="icon-tile" style={{ background: p.tint, color: p.ink }}><Icon name={p.icon} size={22} /></span>
              <div className="spacer" />
              {s.connected
                ? <Switch checked={s.enabled} onChange={(v) => setEnabled(k, v)} label={`Bật ${p.name}`} />
                : null}
            </div>
            <div><h3>{p.name}</h3><p className="small muted" style={{ marginTop: 4 }}>{p.desc}</p></div>
            <div className="row" style={{ marginTop: 'auto' }}>
              {s.connected
                ? <span className="badge badge-ok"><Icon name="check" size={13} stroke={2.6} />Đã kết nối{!s.enabled && ' · đang tắt'}</span>
                : <span className="badge badge-off">Chưa kết nối</span>}
              <div className="spacer" />
              <Link to={`/app/robot/${robot.id}/tich-hop/${k}`} className="btn btn-secondary btn-sm">{s.connected ? 'Cấu hình' : 'Kết nối'} <Icon name="chevronRight" size={16} /></Link>
            </div>
          </div>
        )
      })}
      {SOON.map((p) => (
        <div key={p.name} className="card col" style={{ gap: 14, borderStyle: 'dashed', boxShadow: 'none', background: 'transparent' }}>
          <span className="icon-tile" style={{ background: 'var(--bg-2)', color: 'var(--text-2)' }}><Icon name={p.icon} size={22} /></span>
          <div><h3 className="muted">{p.name}</h3><p className="small muted" style={{ marginTop: 4 }}>Đang phát triển.</p></div>
          <span className="badge badge-off" style={{ marginTop: 'auto', width: 'fit-content' }}>Sắp có</span>
        </div>
      ))}
    </div>
  )
}

const VERB = { calendar: 'xem lịch của bạn', gmail: 'đọc và tóm tắt email', weather: 'báo thời tiết', notion: 'ghi chú và tìm lại ghi chú cũ', todoist: 'thêm và nhắc việc cần làm' }

function PluginConfig({ robot, k }) {
  const p = PLUGINS[k]
  const { updateRobot, state } = useStore()
  const toast = useToast()
  const [s, setS] = useState(() => plug(robot, k))
  const [oauth, setOauth] = useState(false)
  const [failed, setFailed] = useState(false)
  const [disc, setDisc] = useState(false)
  const persist = (next, msg) => { updateRobot(robot.id, (r) => ({ ...r, plugins: { ...r.plugins, [k]: next } })); setS(next); if (msg) toast(msg) }
  const account = state.user?.google || state.user?.email || 'ban@gmail.com'

  return (
    <div className="section" style={{ maxWidth: 820 }}>
      <Link to={`/app/robot/${robot.id}/tich-hop`} className="row small" style={{ gap: 4, width: 'fit-content' }}><Icon name="chevronLeft" size={16} /> Tất cả tích hợp</Link>
      <div className="card row wrap">
        <span className="icon-tile" style={{ background: p.tint, color: p.ink, width: 56, height: 56 }}><Icon name={p.icon} size={28} /></span>
        <div style={{ flex: 1, minWidth: 200 }}><h2>{p.name}</h2><p className="muted small">{p.desc}</p></div>
        {s.connected && <div className="row"><span className="small muted">{s.enabled ? 'Đang bật' : 'Đang tắt'}</span><Switch checked={s.enabled} onChange={(v) => persist({ ...s, enabled: v }, v ? 'Đã bật tích hợp' : 'Đã tắt tích hợp')} label={`Bật ${p.name}`} /></div>}
      </div>

      {failed && (
        <div className="callout err" role="alert"><Icon name="alert" /><div style={{ flex: 1 }}><b>Kết nối thất bại.</b> Bạn đã từ chối cấp quyền hoặc phiên đăng nhập Google hết hạn. Hãy thử lại.</div><button className="btn btn-secondary btn-sm" onClick={() => { setFailed(false); setOauth(true) }}>Thử lại</button></div>
      )}

      <div className="card section">
        <h3>Tài khoản</h3>
        {viaOf(p) ? (
          s.connected ? (
            <div className="row wrap">
              {p.google ? <GoogleLogo size={28} /> : <span className="icon-tile" style={{ background: p.tint, color: p.ink, width: 36, height: 36 }}><Icon name={p.icon} size={18} /></span>}
              <div style={{ flex: 1 }}><b>{s.account || account}</b><div className="small muted">Đã kết nối qua {viaOf(p)}</div></div>
              <button className="btn btn-danger-ghost btn-sm" onClick={() => setDisc(true)}>Ngắt kết nối</button>
            </div>
          ) : (
            <div className="row wrap">
              <p className="muted" style={{ flex: 1, minWidth: 220 }}>Kết nối tài khoản {viaOf(p)} để {robot.name} có thể {VERB[k]}.</p>
              <button className="btn btn-secondary btn-lg" onClick={() => setOauth(true)}>{p.google ? <GoogleLogo /> : <Icon name={p.icon} />} Kết nối với {viaOf(p)}</button>
            </div>
          )
        ) : (
          <div className="row wrap"><span className="badge badge-ok"><Icon name="check" size={13} stroke={2.6} />Không cần tài khoản</span><p className="small muted">Dữ liệu thời tiết lấy từ dịch vụ công khai.</p></div>
        )}
        <hr className="divider" />
        <div>
          <span className="label">Quyền được cấp</span>
          <ul style={{ margin: '8px 0 0', padding: 0, listStyle: 'none' }} className="col">
            {p.perms.map((x) => <li key={x} className="row small" style={{ gap: 8 }}><Icon name="lock" size={16} style={{ color: 'var(--ok)' }} />{x}</li>)}
          </ul>
        </div>
      </div>

      <div className="card section" aria-disabled={!s.connected} style={!s.connected ? { opacity: .6 } : undefined}>
        <div className="row"><h3>Cài đặt chủ động</h3>{!s.connected && <span className="badge badge-off">Kết nối để chỉnh</span>}</div>
        <fieldset disabled={!s.connected} style={{ border: 0, padding: 0, margin: 0 }} className="col">
          {k === 'calendar' && (
            <div className="field"><label htmlFor="rb">Nhắc trước khi sự kiện bắt đầu</label>
              <select id="rb" className="select" style={{ maxWidth: 260 }} value={s.remindBefore} onChange={(e) => setS({ ...s, remindBefore: +e.target.value })}>
                {[5, 10, 15, 30, 60].map((m) => <option key={m} value={m}>{m} phút</option>)}
              </select>
            </div>
          )}
          {k === 'gmail' && (<>
            <div className="field"><span className="label">Robot sẽ thông báo</span>
              <div className="seg" role="group" aria-label="Lọc email">
                {[['important', 'Chỉ email quan trọng'], ['senders', 'Từ người gửi được chọn']].map(([v, l]) => <button key={v} type="button" aria-pressed={s.mode === v} onClick={() => setS({ ...s, mode: v })}>{l}</button>)}
              </div>
            </div>
            {s.mode === 'senders' && <div className="field"><label htmlFor="snd">Người gửi (cách nhau bởi dấu phẩy)</label><input id="snd" className="input" value={s.senders} onChange={(e) => setS({ ...s, senders: e.target.value })} placeholder="thay.huong@daihoc.edu.vn, me@gmail.com" /></div>}
            <div className="field"><label htmlFor="dg">Giờ tóm tắt hằng ngày</label><input id="dg" type="time" className="input mono" style={{ maxWidth: 180 }} value={s.digestTime} onChange={(e) => setS({ ...s, digestTime: e.target.value })} /></div>
          </>)}
          {k === 'weather' && (
            <div className="grid-2">
              <div className="field"><label htmlFor="loc">Vị trí</label><input id="loc" className="input" value={s.location} onChange={(e) => setS({ ...s, location: e.target.value })} placeholder="Hà Nội" /></div>
              <div className="field"><label htmlFor="wt">Giờ thông báo buổi sáng</label><input id="wt" type="time" className="input mono" value={s.time} onChange={(e) => setS({ ...s, time: e.target.value })} /></div>
            </div>
          )}
          {k === 'weather' && (
            <label className="row small" style={{ gap: 10, fontSize: 15 }}><input type="checkbox" checked={s.rain} onChange={(e) => setS({ ...s, rain: e.target.checked })} style={{ width: 18, height: 18, accentColor: 'var(--focus)' }} />Nhắc mang ô khi có khả năng mưa</label>
          )}
          {k === 'notion' && (<>
            <div className="field"><label htmlFor="np">Trang lưu ghi chú nhanh</label><input id="np" className="input" style={{ maxWidth: 360 }} value={s.page} onChange={(e) => setS({ ...s, page: e.target.value })} placeholder="Ghi chú nhanh" /></div>
            <label className="row" style={{ gap: 10, fontSize: 15 }}><input type="checkbox" checked={s.search} onChange={(e) => setS({ ...s, search: e.target.checked })} style={{ width: 18, height: 18, accentColor: 'var(--focus)' }} />Cho phép tìm trong ghi chú cũ khi được hỏi</label>
          </>)}
          {k === 'todoist' && (
            <div className="grid-2">
              <div className="field"><label htmlFor="tp">Dự án mặc định khi thêm việc</label><input id="tp" className="input" value={s.project} onChange={(e) => setS({ ...s, project: e.target.value })} placeholder="Hộp thư đến" /></div>
              <div className="field"><label htmlFor="to">Giờ nhắc việc quá hạn</label><input id="to" type="time" className="input" value={s.overdueTime} onChange={(e) => setS({ ...s, overdueTime: e.target.value })} /></div>
            </div>
          )}
          <label className="row" style={{ gap: 10, fontSize: 15 }}><input type="checkbox" checked={s.quiet} onChange={(e) => setS({ ...s, quiet: e.target.checked })} style={{ width: 18, height: 18, accentColor: 'var(--focus)' }} />Không chủ động nói trong giờ yên lặng</label>
          <div className="row"><div className="spacer" /><button className="btn btn-primary" onClick={() => persist(s, 'Đã lưu cài đặt tích hợp')}>Lưu cài đặt</button></div>
        </fieldset>
      </div>

      <div className="callout"><Icon name="sparkle" /><div><b>Dữ liệu gửi cho mô hình AI:</b> {p.data}</div></div>

      <Modal open={oauth} onClose={() => setOauth(false)} title={`Cho phép truy cập ${viaOf(p)}`} icon={p.google ? <GoogleLogo size={32} /> : <span className="icon-tile" style={{ background: p.tint, color: p.ink }}><Icon name={p.icon} size={22} /></span>}>
        <div className="col" style={{ gap: 14 }}>
          <p><b>Mochi Robot</b> muốn truy cập tài khoản {viaOf(p)} <b>{account}</b>:</p>
          <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none' }} className="col">{p.perms.map((x) => <li key={x} className="row small"><Icon name="check" size={16} style={{ color: 'var(--ok)' }} />{x}</li>)}</ul>
          <p className="small muted">Đây là màn hình mô phỏng cho bản demo.</p>
        </div>
        <div className="modal-foot">
          <button className="btn btn-secondary" onClick={() => { setOauth(false); setFailed(true) }}>Từ chối</button>
          <button className="btn btn-primary" onClick={() => { setOauth(false); setFailed(false); persist({ ...s, connected: true, enabled: true, account }, `Đã kết nối ${p.name}`) }}>Cho phép</button>
        </div>
      </Modal>
      <ConfirmDialog open={disc} onClose={() => setDisc(false)} title={`Ngắt kết nối ${p.name}?`} confirmText="Ngắt kết nối" message={`${robot.name} sẽ không thể ${VERB[k]} nữa. Quyền truy cập sẽ bị thu hồi.`} onConfirm={() => persist({ ...s, connected: false, enabled: false, account: '' }, 'Đã ngắt kết nối')} />
    </div>
  )
}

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
const FACE_OPTS = [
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
