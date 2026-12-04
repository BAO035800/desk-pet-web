import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import RobotFace, { EXPRESSIONS } from '../components/RobotFace.jsx'
import { BarChart, ConfirmDialog, Empty, LatencyBar, LineChart, Modal, StatusBadge, latTotal, useToast } from '../components/ui.jsx'
import { MEMORY_GROUPS, PRESETS, VOICES, dayLabels, fmtDate, fmtTime, fmtVnd, relTime, useStore } from '../data/store.jsx'
import { Providers, RobotSettings } from './RobotDetail2.jsx'
import { RobotPlugins } from './Plugins.jsx'

const TABS = [
  { key: 'tong-quan', label: 'Tổng quan', icon: 'grid' },
  { key: 'tinh-cach', label: 'Tính cách', icon: 'heart' },
  { key: 'tri-nho', label: 'Trí nhớ', icon: 'sparkle' },
  { key: 'hoi-thoai', label: 'Hội thoại', icon: 'message' },
  { key: 'plugin', label: 'Plugin', icon: 'plug' },
  { key: 'nha-cung-cap', label: 'Nhà cung cấp AI', icon: 'cpu' },
  { key: 'cai-dat', label: 'Cài đặt robot', icon: 'settings' },
]

export default function RobotDetail() {
  const { id, tab = 'tong-quan', sub } = useParams()
  const { state } = useStore()
  const robot = state.robots.find((r) => r.id === id)
  if (!robot) return <Navigate to="/app/robot" replace />
  const offline = robot.status === 'offline'

  return (
    <div className="section">
      <Link to="/app/robot" className="row small" style={{ gap: 4, width: 'fit-content' }}><Icon name="chevronLeft" size={16} /> Robot của tôi</Link>
      <div className="card row wrap" style={{ gap: 20 }}>
        <RobotFace expression={offline ? 'sleepy' : robot.face} size={120} eyeColor={robot.eyeColor} />
        <div className="col" style={{ gap: 6, minWidth: 200, flex: 1 }}>
          <div className="row wrap" style={{ gap: 10 }}><h1>{robot.name}</h1><StatusBadge status={robot.status} /></div>
          <p className="muted small">Firmware <span className="mono">{robot.firmware}</span> · {offline ? `Online lần cuối ${relTime(robot.lastSeen)}` : 'Đang kết nối ổn định'} · Tính cách {PRESETS[robot.personality.preset]?.label || 'Tùy chỉnh'}</p>
        </div>
        <Link to={`/gia-lap?robot=${robot.id}`} className="btn btn-ai"><Icon name="play" /> Mở robot giả lập</Link>
      </div>

      <nav className="tabs" role="tablist" aria-label="Mục chi tiết robot">
        {TABS.map((t) => (
          <Link key={t.key} role="tab" aria-selected={tab === t.key} className="tab" to={`/app/robot/${id}/${t.key}`}><Icon name={t.icon} size={17} />{t.label}</Link>
        ))}
      </nav>

      <div role="tabpanel">
        {tab === 'tong-quan' && <Overview robot={robot} />}
        {tab === 'tinh-cach' && <Personality robot={robot} />}
        {tab === 'tri-nho' && <Memory robot={robot} />}
        {tab === 'hoi-thoai' && <Conversations robot={robot} convId={sub} />}
        {(tab === 'plugin' || tab === 'tich-hop') && <RobotPlugins robot={robot} />}
        {tab === 'nha-cung-cap' && <Providers robot={robot} />}
        {tab === 'cai-dat' && <RobotSettings robot={robot} />}
      </div>
    </div>
  )
}

/* ---------------- Tổng quan ---------------- */
function Overview({ robot }) {
  const labels = dayLabels()
  const offline = robot.status === 'offline'
  const lat = robot.latencyByDay.filter(Boolean)
  return (
    <div className="section">
      {offline && (
        <div className="callout warn"><Icon name="wifiOff" /><div><b>{robot.name} đang offline.</b> Kiểm tra nguồn điện và wifi của robot. Lần cuối online: {relTime(robot.lastSeen)}.</div></div>
      )}
      <div className="grid-4">
        <div className="card stat"><span className="stat-label"><Icon name="message" size={16} /> Lượt trò chuyện hôm nay</span><span className="stat-value">{robot.todayChats}</span><span className="stat-sub">{robot.weekChats} lượt trong 7 ngày</span></div>
        <div className="card stat"><span className="stat-label"><Icon name="zap" size={16} /> Độ trễ trung bình</span><span className="stat-value">{robot.avgLatency ? robot.avgLatency.toLocaleString('vi-VN') : '—'}<small style={{ fontSize: 14 }}> ms</small></span><span className="stat-sub">{robot.avgLatency ? (robot.avgLatency < 1500 ? 'Nhanh · mục tiêu < 1.500 ms' : 'Hơi chậm · mục tiêu < 1.500 ms') : 'Chưa có dữ liệu'}</span></div>
        <div className="card stat"><span className="stat-label"><Icon name="cpu" size={16} /> Chi phí API tháng này</span><span className="stat-value" style={{ fontSize: 22 }}>{fmtVnd(robot.cost)}</span><span className="stat-sub">Ước tính theo nhà cung cấp</span></div>
        <div className="card stat"><span className="stat-label"><Icon name="wifi" size={16} /> Kết nối</span><span className="stat-value" style={{ fontSize: 20, fontFamily: 'var(--font)' }}>{offline ? 'Offline' : 'Ổn định'}</span><span className="stat-sub">Firmware {robot.firmware} · {relTime(robot.lastSeen)}</span></div>
      </div>
      <div className="grid-2">
        <div className="card">
          <div className="card-title"><h3>Lượt trò chuyện theo ngày</h3></div>
          <BarChart data={robot.chatsByDay} labels={labels} height={150} ariaLabel={`Lượt trò chuyện 7 ngày: ${robot.chatsByDay.join(', ')}`} />
        </div>
        <div className="card">
          <div className="card-title"><h3>Độ trễ trung bình theo ngày</h3><span className="spacer" /><span className="small muted">ms</span></div>
          {lat.length > 1 ? <LineChart data={lat} labels={labels.slice(-lat.length)} height={150} unit=" ms" /> : <p className="muted">Chưa đủ dữ liệu.</p>}
        </div>
      </div>
      <div className="card">
        <div className="card-title"><h3>Cuộc trò chuyện gần đây</h3><span className="spacer" /><Link className="small" to={`/app/robot/${robot.id}/hoi-thoai`}>Xem tất cả</Link></div>
        {robot.conversations.length === 0 ? <Empty expression="neutral" title="Chưa có cuộc trò chuyện">Hãy thử nói chuyện với robot hoặc mở robot giả lập.</Empty> : (
          <div className="list">
            {robot.conversations.slice(0, 4).map((c) => <ConvRow key={c.id} c={c} robotId={robot.id} />)}
          </div>
        )}
      </div>
    </div>
  )
}

function ConvRow({ c, robotId, active }) {
  const last = c.turns.filter((t) => t.role === 'bot').slice(-1)[0]
  return (
    <Link to={`/app/robot/${robotId}/hoi-thoai/${c.id}`} className="list-item" style={{ textDecoration: 'none', color: 'inherit', background: active ? 'var(--primary-soft)' : undefined, borderRadius: active ? 12 : 0, paddingInline: 10 }}>
      <span aria-hidden="true" style={{ flex: 'none' }}><RobotFace expression={last?.emotion || 'neutral'} size={48} blink={false} rounded={10} /></span>
      <div style={{ minWidth: 0, flex: 1 }}>
        <b>{c.title}</b>
        <p className="small muted" style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{last?.text}</p>
      </div>
      <span className="small muted" style={{ flex: 'none' }}>{relTime(c.date)}</span>
      <Icon name="chevronRight" size={18} />
    </Link>
  )
}

/* ---------------- Tính cách ---------------- */
function Personality({ robot }) {
  const { updateRobot } = useStore()
  const toast = useToast()
  const [p, setP] = useState(robot.personality)
  const [playing, setPlaying] = useState(false)
  const dirty = JSON.stringify(p) !== JSON.stringify(robot.personality)
  const preview = () => {
    const text = `Xin chào ${p.ownerCall}, ${p.selfCall} là ${p.name} đây!`
    try {
      const u = new SpeechSynthesisUtterance(text); u.lang = 'vi-VN'
      u.pitch = p.voice === 'vi-child' ? 1.6 : p.voice.endsWith('-m') ? 0.8 : 1.1
      u.onend = () => setPlaying(false); setPlaying(true); speechSynthesis.cancel(); speechSynthesis.speak(u)
      setTimeout(() => setPlaying(false), 4000)
    } catch (e) { toast('Trình duyệt không hỗ trợ đọc thử', 'err') }
  }
  return (
    <div className="grid" style={{ gridTemplateColumns: 'minmax(0, 1.6fr) minmax(0, 1fr)', alignItems: 'start' }} data-stack>
      <div className="card section">
        <div className="grid-3">
          <div className="field"><label htmlFor="pn">Tên robot</label><input id="pn" className="input" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></div>
          <div className="field"><label htmlFor="ps">Robot xưng là</label><input id="ps" className="input" value={p.selfCall} onChange={(e) => setP({ ...p, selfCall: e.target.value })} placeholder="tớ, em, Mochi…" /></div>
          <div className="field"><label htmlFor="po">Gọi chủ là</label><input id="po" className="input" value={p.ownerCall} onChange={(e) => setP({ ...p, ownerCall: e.target.value })} placeholder="cậu, anh, chị…" /></div>
        </div>
        <div className="field">
          <span className="label">Mẫu tính cách</span>
          <div className="row wrap" style={{ gap: 8 }}>
            {Object.entries(PRESETS).map(([k, v]) => (
              <button key={k} type="button" className="chip" aria-pressed={p.preset === k} onClick={() => setP({ ...p, preset: k, description: v.desc })}>{p.preset === k && <Icon name="check" size={16} />}{v.label}</button>
            ))}
          </div>
        </div>
        <div className="field">
          <label htmlFor="pd">Mô tả tính cách</label>
          <textarea id="pd" className="textarea" value={p.description} onChange={(e) => setP({ ...p, description: e.target.value, preset: Object.entries(PRESETS).find(([, v]) => v.desc === e.target.value)?.[0] || 'custom' })} />
          <span className="hint">Viết tự nhiên như mô tả một người bạn. Mô tả này được đưa vào lời dặn cho mô hình AI.</span>
        </div>
        <div className="grid-2">
          <div className="field">
            <label htmlFor="pv">Giọng nói</label>
            <div className="row" style={{ gap: 8 }}>
              <select id="pv" className="select" value={p.voice} onChange={(e) => setP({ ...p, voice: e.target.value })}>{VOICES.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}</select>
              <button type="button" className="btn btn-secondary" onClick={preview} aria-label="Nghe thử giọng"><Icon name="volume" size={18} />{playing ? 'Đang đọc' : 'Nghe thử'}</button>
            </div>
          </div>
          <div className="field">
            <span className="label">Độ dài câu trả lời</span>
            <div className="seg" role="group" aria-label="Độ dài câu trả lời">
              {[['short', 'Ngắn'], ['medium', 'Vừa']].map(([v, l]) => <button key={v} type="button" aria-pressed={p.length === v} onClick={() => setP({ ...p, length: v })}>{l}</button>)}
            </div>
          </div>
        </div>
        <hr className="divider" />
        <div className="row wrap">
          <p className="small muted row" style={{ gap: 6 }}><Icon name="info" size={16} /> Robot sẽ áp dụng ở lần trò chuyện tiếp theo.</p>
          <div className="spacer" />
          <button className="btn btn-secondary" disabled={!dirty} onClick={() => setP(robot.personality)}>Hoàn tác</button>
          <button className="btn btn-primary" disabled={!dirty} onClick={() => { updateRobot(robot.id, (r) => ({ ...r, name: p.name || r.name, personality: p })); toast('Đã lưu tính cách. Robot sẽ áp dụng ở lần trò chuyện tiếp theo') }}>Lưu thay đổi</button>
        </div>
      </div>
      <div className="card ai col" style={{ alignItems: 'center', textAlign: 'center', gap: 14 }}>
        <span className="badge badge-ai"><Icon name="sparkle" size={14} /> Xem trước</span>
        <RobotFace expression={{ playful: 'happy', gentle: 'neutral', serious: 'neutral', funny: 'happy' }[p.preset] || 'neutral'} size={150} />
        <div className="msg bot" style={{ maxWidth: '100%', textAlign: 'left' }}>
          {{
            playful: `Hế lô ${p.ownerCall}! ${cap(p.selfCall)} là ${p.name} nè, hôm nay mình quậy gì đây?`,
            gentle: `Chào ${p.ownerCall}, ${p.selfCall} là ${p.name}. Hôm nay ${p.ownerCall} thấy trong người thế nào?`,
            serious: `Chào ${p.ownerCall}. ${cap(p.selfCall)} là ${p.name}. Hôm nay ${p.ownerCall} có 2 lịch hẹn.`,
            funny: `${cap(p.ownerCall)} ơi, ${p.selfCall} là ${p.name} – trợ lý xịn nhất cái bàn này đó!`,
          }[p.preset] || `Xin chào ${p.ownerCall}, ${p.selfCall} là ${p.name}.`}
        </div>
        <p className="small muted">Câu chào mẫu theo cách xưng hô và tính cách bạn chọn.</p>
      </div>
      <style>{`@media (max-width: 1023px) { [data-stack] { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  )
}
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s)

/* ---------------- Trí nhớ ---------------- */
const GROUP_STYLE = { 'Sở thích': 'badge-primary', 'Thông tin cá nhân': 'badge-ai', 'Sự kiện': 'badge-warn', 'Khác': 'badge-off' }
function Memory({ robot }) {
  const { updateRobot, uid } = useStore()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [g, setG] = useState('all')
  const [edit, setEdit] = useState(null)
  const [del, setDel] = useState(null)
  const [wipe, setWipe] = useState(false)
  const list = useMemo(() => robot.memories.filter((m) => (g === 'all' || m.group === g) && m.text.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.date.localeCompare(a.date)), [robot.memories, q, g])
  const save = (m) => {
    updateRobot(robot.id, (r) => ({ ...r, memories: m.id ? r.memories.map((x) => (x.id === m.id ? m : x)) : [{ ...m, id: uid(), date: new Date().toISOString(), convId: null }, ...r.memories] }))
    toast(m.id ? 'Đã cập nhật ghi nhớ' : 'Đã thêm ghi nhớ'); setEdit(null)
  }
  return (
    <div className="section">
      <div className="callout"><Icon name="shield" /><div><b>Bạn toàn quyền với dữ liệu này.</b> Đây là mọi điều {robot.name} ghi nhớ về bạn. Bạn có thể sửa, xóa từng mục hoặc xóa toàn bộ bất cứ lúc nào.</div></div>
      <div className="card section">
        <div className="row wrap">
          <div className="input-wrap" style={{ flex: '1 1 240px' }}>
            <input className="input" style={{ paddingLeft: 42 }} placeholder="Tìm trong trí nhớ…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm kiếm trí nhớ" />
            <Icon name="search" size={18} style={{ position: 'absolute', left: 14, color: 'var(--text-2)' }} />
          </div>
          <select className="select" style={{ width: 'auto', flex: '0 0 auto' }} value={g} onChange={(e) => setG(e.target.value)} aria-label="Lọc theo nhóm">
            <option value="all">Tất cả nhóm</option>{MEMORY_GROUPS.map((x) => <option key={x}>{x}</option>)}
          </select>
          <button className="btn btn-primary" onClick={() => setEdit({ text: '', group: 'Sở thích' })}><Icon name="plus" /> Thêm thủ công</button>
        </div>
        {list.length === 0 ? (
          <Empty expression={robot.memories.length ? 'thinking' : 'neutral'} title={robot.memories.length ? 'Không tìm thấy' : 'Robot chưa ghi nhớ điều gì'}>
            {robot.memories.length ? 'Thử từ khóa khác hoặc bỏ bộ lọc.' : 'Khi trò chuyện, robot sẽ tự ghi nhớ những điều quan trọng về bạn.'}
          </Empty>
        ) : (
          <div className="list">
            {list.map((m) => (
              <div className="list-item" key={m.id} style={{ alignItems: 'flex-start' }}>
                <span className="icon-tile" style={{ background: 'var(--ai-soft)', color: 'var(--ai)', width: 38, height: 38 }}><Icon name="sparkle" size={18} /></span>
                <div style={{ flex: 1, minWidth: 0 }} className="col">
                  <b style={{ fontWeight: 500 }}>{m.text}</b>
                  <div className="row wrap small muted" style={{ gap: 10 }}>
                    <span className={`badge ${GROUP_STYLE[m.group]}`}>{m.group}</span>
                    <span>Ghi nhớ {fmtDate(m.date)}</span>
                    {m.convId ? <Link to={`/app/robot/${robot.id}/hoi-thoai/${m.convId}`} className="row" style={{ gap: 4 }}><Icon name="link" size={14} />Xem cuộc trò chuyện</Link> : <span>Thêm thủ công</span>}
                  </div>
                </div>
                <button className="btn btn-ghost btn-icon" aria-label={`Sửa: ${m.text}`} onClick={() => setEdit(m)}><Icon name="edit" size={18} /></button>
                <button className="btn btn-ghost btn-icon" aria-label={`Xóa: ${m.text}`} onClick={() => setDel(m)} style={{ color: 'var(--err)' }}><Icon name="trash" size={18} /></button>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="card danger-zone row wrap">
        <div style={{ flex: 1, minWidth: 220 }}><h3>Xóa toàn bộ trí nhớ</h3><p className="small muted">{robot.name} sẽ quên mọi điều về bạn ({robot.memories.length} mục). Không thể hoàn tác.</p></div>
        <button className="btn btn-danger-ghost" disabled={!robot.memories.length} onClick={() => setWipe(true)}><Icon name="trash" size={18} /> Xóa toàn bộ</button>
      </div>
      <MemoryDialog value={edit} onClose={() => setEdit(null)} onSave={save} />
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Xóa ghi nhớ này?" message={`“${del?.text}” – robot sẽ không còn nhớ điều này.`} onConfirm={() => { updateRobot(robot.id, (r) => ({ ...r, memories: r.memories.filter((x) => x.id !== del.id) })); toast('Đã xóa ghi nhớ') }} />
      <ConfirmDialog open={wipe} onClose={() => setWipe(false)} title="Xóa toàn bộ trí nhớ?" requireText="XÓA" confirmText="Xóa toàn bộ" message={`Tất cả ${robot.memories.length} điều ${robot.name} ghi nhớ sẽ bị xóa vĩnh viễn.`} onConfirm={() => { updateRobot(robot.id, { memories: [] }); toast('Đã xóa toàn bộ trí nhớ') }} />
    </div>
  )
}

function MemoryDialog({ value, onClose, onSave }) {
  if (!value) return null
  return <MemoryForm key={value.id || 'new'} value={value} onClose={onClose} onSave={onSave} />
}
function MemoryForm({ value, onClose, onSave }) {
  const [cur, setM] = useState(value)
  return (
    <Modal open onClose={onClose} title={value.id ? 'Sửa ghi nhớ' : 'Thêm ghi nhớ'}
      footer={<><button className="btn btn-secondary" onClick={onClose}>Hủy</button><button className="btn btn-primary" disabled={!cur.text?.trim()} onClick={() => onSave({ ...cur, text: cur.text.trim() })}>Lưu</button></>}>
      <div className="col" style={{ gap: 14 }}>
        <div className="field"><label htmlFor="mt">Nội dung</label><textarea id="mt" className="textarea" style={{ minHeight: 80 }} value={cur.text} onChange={(e) => setM({ ...cur, text: e.target.value })} placeholder="Ví dụ: Chủ dị ứng tôm" /></div>
        <div className="field"><label htmlFor="mg">Nhóm</label><select id="mg" className="select" value={cur.group} onChange={(e) => setM({ ...cur, group: e.target.value })}>{MEMORY_GROUPS.map((x) => <option key={x}>{x}</option>)}</select></div>
      </div>
    </Modal>
  )
}

/* ---------------- Hội thoại ---------------- */
function Conversations({ robot, convId }) {
  const nav = useNavigate()
  const groups = useMemo(() => {
    const m = new Map()
    robot.conversations.forEach((c) => { const k = fmtDate(c.date); if (!m.has(k)) m.set(k, []); m.get(k).push(c) })
    return [...m.entries()]
  }, [robot.conversations])
  const conv = robot.conversations.find((c) => c.id === convId)
  if (!robot.conversations.length) return <div className="card"><Empty expression="neutral" title="Chưa có cuộc trò chuyện" action={<Link className="btn btn-ai" to={`/gia-lap?robot=${robot.id}`}><Icon name="play" /> Thử với robot giả lập</Link>}>Các phiên trò chuyện sẽ xuất hiện ở đây kèm phân tích độ trễ.</Empty></div>
  return (
    <div className="grid conv-grid" style={{ gridTemplateColumns: 'minmax(260px, 340px) minmax(0, 1fr)', alignItems: 'start' }}>
      <div className={`card ${conv ? 'hide-mobile' : ''}`} style={{ padding: 12 }}>
        {groups.map(([d, cs]) => (
          <div key={d}>
            <div className="small muted" style={{ padding: '10px 10px 4px', fontWeight: 600 }}>{d === fmtDate(new Date().toISOString()) ? 'Hôm nay' : d}</div>
            <div className="list">{cs.map((c) => <ConvRow key={c.id} c={c} robotId={robot.id} active={c.id === convId} />)}</div>
          </div>
        ))}
      </div>
      <div className={`card ${conv ? '' : 'hide-mobile'}`}>
        {!conv ? <Empty expression="neutral" title="Chọn một phiên trò chuyện">Xem lại lời chủ, lời robot, cảm xúc và độ trễ từng lượt.</Empty> : (
          <div className="section">
            <div className="row">
              <button className="btn btn-ghost btn-icon show-mobile" onClick={() => nav(`/app/robot/${robot.id}/hoi-thoai`)} aria-label="Quay lại danh sách"><Icon name="chevronLeft" /></button>
              <div><h3>{conv.title}</h3><p className="small muted">{fmtDate(conv.date)} lúc {fmtTime(conv.date)} · {conv.turns.length} lượt</p></div>
            </div>
            <div className="chat">{conv.turns.map((t, i) => <Turn key={i} t={t} name={robot.name} />)}</div>
          </div>
        )}
      </div>
      <style>{`
        .show-mobile { display: none; }
        @media (max-width: 1023px) { .conv-grid { grid-template-columns: 1fr !important; } .hide-mobile { display: none; } .show-mobile { display: inline-flex; } }
      `}</style>
    </div>
  )
}

export function Turn({ t, name, streaming }) {
  const [open, setOpen] = useState(false)
  if (t.role === 'user') return <div className="msg user">{t.text}</div>
  return (
    <div className="msg bot" style={{ maxWidth: '88%' }}>
      <div>{t.text}{streaming && <span className="caret" aria-hidden="true">▍</span>}</div>
      <div className="msg-meta">
        {t.emotion && <span className="badge badge-off" title="Cảm xúc" style={{ paddingLeft: 4 }}><RobotFace expression={t.emotion} size={26} blink={false} rounded={6} label="" />{EXPRESSIONS[t.emotion]?.label.toLowerCase()}</span>}
        {t.lat && (
          <button type="button" className="btn btn-ghost btn-sm" style={{ '--h': '30px', padding: '0 8px', fontSize: 12.5 }} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
            <Icon name="zap" size={14} /> <span className="num">{latTotal(t.lat).toLocaleString('vi-VN')} ms</span> · {open ? 'Ẩn' : 'Phân tích độ trễ'}
          </button>
        )}
      </div>
      {open && t.lat && <div style={{ marginTop: 10, padding: 12, background: 'var(--card)', borderRadius: 12 }}><LatencyBar lat={t.lat} /></div>}
    </div>
  )
}
