import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import RobotFace from '../components/RobotFace.jsx'
import { ConfirmDialog, Empty, Modal, Switch, useToast } from '../components/ui.jsx'
import { relTime, fmtTime, useStore } from '../data/store.jsx'
import { pluginStatus } from '../data/plugins.js'
import {
  ACTIONS, CRON_PRESETS, DAY_FULL, DAY_SHORT, EVENTS, FREQS, MODES, RESULT_MODES, RETRIES, TRIGGERS, WEEK_ORDER,
  SIMPLE_REPEAT, SOURCES, describeAction, describeTrigger, fmtRun, isReminder, newJob, newReminder, nextRuns, simpleRepeatOf, triggerCron, triggerError, triggerFromSimple,
} from '../data/automations.js'
import { useManifests } from './Plugins.jsx'
import { useCurrentRobot } from './AppLayout.jsx'

const ICON = { say: 'bell', ai: 'sparkle', tool: 'plug', mode: 'moon' }
const TINT = { say: ['var(--warn-soft)', 'var(--warn)'], ai: ['var(--primary-soft)', 'var(--primary-strong)'], tool: ['var(--ai-soft)', 'var(--ai)'], mode: ['#F4F0FB', '#4B2FA8'] }
const sec = (ms) => `${(ms / 1000).toLocaleString('vi-VN', { maximumFractionDigits: 1 })} giây`

// Mô phỏng một lần chạy (bản demo chưa có máy chủ lịch).
function simulateRun(job, state, byId) {
  const robot = state.robots.find((r) => r.id === job.robots[0])
  if (!robot) return { ok: false, ms: 50, out: 'Chưa chọn robot nào cho tác vụ.' }
  const a = job.action
  if (a.type === 'tool' || a.type === 'ai') {
    const ids = a.type === 'tool' ? [a.plugin] : a.plugins
    for (const pid of ids) {
      const m = byId[pid]; const e = state.plugins.entries[pid]
      if (!m || !e) return { ok: false, ms: 120, out: `Plugin ${pid} chưa được cài.` }
      const st = pluginStatus(m, e)
      if (st.key === 'off') return { ok: false, ms: 120, out: `${m.name} đang tắt. Bật plugin để tác vụ chạy được.` }
      if (st.key === 'auth') return { ok: false, ms: 400, out: `${m.name} ${m.auth.type === 'key' ? 'thiếu khóa API (401)' : 'chưa kết nối tài khoản'}. Mở cấu hình plugin để sửa.` }
    }
  }
  if (robot.status === 'offline' && !job.options.catchUp) return { ok: false, ms: 0, out: `${robot.name} đang ngoại tuyến, bỏ qua lần chạy này.` }
  if (a.type === 'say') return { ok: true, ms: 900, out: `“${a.say || `${robot.personality.ownerCall[0].toUpperCase() + robot.personality.ownerCall.slice(1)} ơi, nhớ ${a.text.charAt(0).toLowerCase() + a.text.slice(1)} nha.`}”` }
  if (a.type === 'mode') return { ok: true, ms: 200, out: `Đã chuyển ${robot.name} sang chế độ ${MODES.find((x) => x.key === a.mode)?.label.toLowerCase()}.` }
  if (a.type === 'tool') return { ok: true, ms: 640, out: `${a.tool} trả về kết quả, robot ${a.result === 'silent' ? 'đã lưu vào lịch sử' : 'đã đọc cho bạn nghe'}.` }
  return { ok: true, ms: 2100, out: `“Xin chào ${robot.personality.ownerCall}! ${robot.personality.selfCall[0].toUpperCase() + robot.personality.selfCall.slice(1)} đã làm xong việc: ${a.prompt.slice(0, 70)}${a.prompt.length > 70 ? '…' : ''}”` }
}

/* ======================= Danh sách ======================= */
export default function Automations() {
  const { state, updateJob, addRun } = useStore()
  const { byId } = useManifests()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const filter = ['nhac', 'tu-dong', 'loi', 'tat'].includes(params.get('loai')) ? params.get('loai') : 'all'
  const setFilter = (k) => setParams(k === 'all' ? {} : { loai: k }, { replace: true })
  const [remEdit, setRemEdit] = useState(null)
  const [running, setRunning] = useState(null)
  const robotName = (id) => state.robots.find((r) => r.id === id)?.name
  const jobs = state.automations
  const lastOk = (j) => (j.runs[0] ? j.runs[0].ok : null)
  const shown = jobs.filter((j) => filter === 'all' || (filter === 'nhac' ? isReminder(j) : filter === 'tu-dong' ? !isReminder(j) : filter === 'tat' ? !j.enabled : lastOk(j) === false))
  const nRem = jobs.filter(isReminder).length
  const run = (j) => {
    setRunning(j.id)
    setTimeout(() => {
      const r = simulateRun(j, state, byId)
      addRun(j.id, { at: new Date().toISOString(), robot: j.robots[0], manual: true, ...r })
      setRunning(null)
      toast(r.ok ? `${j.name}: chạy thử thành công` : `${j.name}: ${r.out}`, r.ok ? 'ok' : 'err')
    }, 1100)
  }
  const upcoming = useMemo(() => jobs.filter((j) => j.enabled).flatMap((j) => nextRuns(j, 3).map((d) => ({ d, j })))
    .filter((x) => x.d - Date.now() < 864e5).sort((a, b) => a.d - b.d).slice(0, 6), [jobs])
  const runs = jobs.flatMap((j) => j.runs.map((r) => ({ ...r, name: j.name, jid: j.id }))).sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 6)

  return (
    <div className="section">
      <div className="page-head">
        <div><h1>Hẹn giờ</h1><p>Mọi việc robot làm theo giờ: lời nhắc đơn giản, hoặc tác vụ tự động như giao việc cho AI, gọi plugin, đổi chế độ.</p></div>
        <div className="row wrap" style={{ gap: 8 }}>
          <button className="btn btn-secondary" onClick={() => setRemEdit('new')}><Icon name="bell" /> Lời nhắc</button>
          <Link to="/app/hen-gio/moi" className="btn btn-primary"><Icon name="plus" /> Tác vụ tự động</Link>
        </div>
      </div>
      <div className="row wrap" style={{ alignItems: 'flex-start', gap: 20 }}>
        <section aria-label="Danh sách tác vụ" className="col" style={{ flex: '2 1 560px', minWidth: 0, gap: 12 }}>
          <div className="row wrap" style={{ gap: 6 }} role="group" aria-label="Lọc">
            {[['all', `Tất cả · ${jobs.length}`], ['nhac', `Lời nhắc · ${nRem}`], ['tu-dong', `Tự động hóa · ${jobs.length - nRem}`], ['tat', 'Đang tắt'], ['loi', 'Có lỗi']].map(([k, l]) => <button key={k} className="chip" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
          </div>
          {jobs.length === 0 && <div className="card"><Empty expression="sleepy" title="Chưa có hẹn giờ nào" action={<button className="btn btn-primary" onClick={() => setRemEdit('new')}>Thêm lời nhắc đầu tiên</button>}>Bạn cũng có thể nói với robot: “8 giờ tối nhắc mình uống thuốc”.</Empty></div>}
          {jobs.length > 0 && shown.length === 0 && <p className="muted">{filter === 'nhac' ? 'Chưa có lời nhắc nào. Bấm “Lời nhắc” để thêm, hoặc nói với robot.' : 'Không có mục nào ở đây.'}</p>}
          <ul className="col" style={{ margin: 0, padding: 0, listStyle: 'none', gap: 12 }}>
            {shown.map((j) => {
              const next = j.enabled ? nextRuns(j, 1)[0] : null
              const last = j.runs[0]
              const cron = j.trigger.type === 'cron' ? j.trigger.cron : null
              return (
                <li key={j.id} className="card col" style={{ gap: 12, opacity: j.enabled ? 1 : 0.65 }}>
                  <div className="row wrap" style={{ alignItems: 'flex-start', gap: 14 }}>
                    <span className="icon-tile" aria-hidden="true" style={{ background: TINT[j.action.type][0], color: TINT[j.action.type][1] }}><Icon name={ICON[j.action.type]} /></span>
                    <div className="col" style={{ flex: '1 1 240px', minWidth: 0, gap: 4 }}>
                      {isReminder(j) && simpleRepeatOf(j.trigger)
                        ? <button type="button" className="link-btn" onClick={() => setRemEdit(j)} style={{ color: 'var(--text)', fontWeight: 700, fontSize: 16, textAlign: 'left' }}>{j.name || 'Lời nhắc chưa đặt tên'}</button>
                        : <Link to={`/app/hen-gio/${j.id}`} style={{ color: 'var(--text)', fontWeight: 700, fontSize: 16, textDecoration: 'none' }}>{j.name || 'Tác vụ chưa đặt tên'}</Link>}
                      <span className="small" style={{ color: 'var(--text)', opacity: 0.85, lineHeight: 1.5 }}>{describeAction(j.action, byId)}</span>
                    </div>
                    <button className="btn btn-secondary btn-sm" onClick={() => run(j)} disabled={running === j.id}><Icon name={running === j.id ? 'refresh' : 'play'} size={14} />{running === j.id ? 'Đang chạy…' : 'Chạy ngay'}</button>
                    <Switch checked={j.enabled} onChange={(v) => { updateJob(j.id, { enabled: v }); toast(`${j.name}: ${v ? 'đã bật' : 'đã tắt'}`, 'info') }} label={`Bật ${j.name}`} />
                  </div>
                  <div className="row wrap small" style={{ gap: '8px 18px', paddingTop: 12, borderTop: '1px solid var(--line)', color: 'var(--text-2)' }}>
                    <span className="row" style={{ gap: 6 }}><Icon name="clock" size={14} />{describeTrigger(j.trigger)}</span>
                    {cron && <span className="mono" style={{ padding: '2px 8px', borderRadius: 6, background: 'var(--bg-2)', fontSize: 12 }}>{cron}</span>}
                    <span>Lần tới: <b className="num" style={{ color: 'var(--text)' }}>{!j.enabled ? 'Đang tắt' : next ? fmtRun(next) : j.trigger.type === 'event' ? 'Khi có sự kiện' : 'Không còn lần nào'}</b></span>
                    <span>Robot: <b style={{ color: 'var(--text)' }}>{j.robots.map(robotName).filter(Boolean).join(', ') || 'Chưa chọn'}</b></span>
                    {isReminder(j) && SOURCES[j.source] && <span className="row" style={{ gap: 4 }}><Icon name={SOURCES[j.source].icon} size={14} />{SOURCES[j.source].label}</span>}
                    <span className={`badge ${!last ? 'badge-off' : last.ok ? 'badge-ok' : 'badge-err'}`} style={{ marginLeft: 'auto' }}><span className="dot" />{!last ? 'Chưa chạy' : last.ok ? `Thành công · ${relTime(last.at).toLowerCase()}` : 'Lỗi lần trước'}</span>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        <aside className="col" style={{ flex: '1 1 320px', minWidth: 0, gap: 20 }}>
          <section className="card section dark-card" aria-labelledby="au-next">
            <h2 id="au-next" style={{ fontSize: 17 }}>24 giờ tới</h2>
            {upcoming.length === 0 ? <p className="small" style={{ color: '#A9B0BB' }}>Không có tác vụ nào chạy trong 24 giờ tới.</p> : (
              <ol style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                {upcoming.map(({ d, j }, i) => (
                  <li key={i} className="row" style={{ gap: 14, padding: '10px 0', borderTop: '1px solid #2A2D35', alignItems: 'flex-start' }}>
                    <span className="num" style={{ width: 52, flex: 'none', fontWeight: 700, color: '#FFB49E' }}>{fmtTime(d.toISOString())}</span>
                    <span className="col" style={{ gap: 2 }}><b style={{ fontSize: 14 }}>{j.name}</b><span className="small" style={{ color: '#A9B0BB' }}>{j.robots.map(robotName).filter(Boolean).join(', ')} · {ACTIONS.find((a) => a.key === j.action.type).label.toLowerCase()}{d.getDate() !== new Date().getDate() ? ' · ngày mai' : ''}</span></span>
                  </li>
                ))}
              </ol>
            )}
          </section>
          <section className="card section" aria-labelledby="au-log">
            <h2 id="au-log" style={{ fontSize: 17 }}>Lần chạy gần đây</h2>
            {runs.length === 0 ? <p className="small muted">Chưa có lần chạy nào.</p> : (
              <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                {runs.map((r, i) => (
                  <li key={i} className="row" style={{ gap: 10, padding: '10px 0', borderTop: '1px solid var(--line)', alignItems: 'flex-start' }}>
                    <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', marginTop: 6, flex: 'none', background: r.ok ? '#22A065' : '#D93A2F' }} />
                    <span className="col" style={{ flex: 1, minWidth: 0, gap: 2 }}>
                      <Link to={`/app/hen-gio/${r.jid}`} style={{ fontWeight: 600, fontSize: 14, color: 'var(--text)', textDecoration: 'none' }}>{r.name}</Link>
                      <span className="small muted">{relTime(r.at)} · {robotName(r.robot) || 'robot đã xóa'} · {sec(r.ms)}{r.manual ? ' · chạy tay' : ''}</span>
                      <span className="small" style={{ lineHeight: 1.45, color: r.ok ? 'var(--text-2)' : 'var(--err)' }}>{r.out}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
      <ReminderModal job={remEdit} onClose={() => setRemEdit(null)} />
    </div>
  )
}

/* ======================= Lời nhắc nhanh ======================= */
const pad2 = (n) => String(n).padStart(2, '0')
const todayStr = () => { const d = new Date(); d.setDate(d.getDate() + (d.getHours() >= 20 ? 1 : 0)); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}` }

function ReminderModal({ job, onClose }) {
  const { state, saveJob, removeJob } = useStore()
  const robot = useCurrentRobot()
  const toast = useToast()
  const nav = useNavigate()
  const open = !!job
  const isNew = job === 'new'
  const [f, setF] = useState(null)
  const [err, setErr] = useState('')
  const [del, setDel] = useState(false)
  if (open && !f) {
    const j = isNew ? newReminder(robot?.id) : job
    const t = j.trigger
    setF({ j, text: j.action.text || j.name, say: j.action.say || '', date: t.date || todayStr(), time: t.time || '08:00', rep: simpleRepeatOf(t) || 'none', robotId: j.robots[0] || robot?.id })
  }
  if (!open && f) { setF(null); setErr('') }
  if (!f) return null
  const close = () => onClose()
  const build = () => ({ ...f.j, name: f.text.trim(), robots: [f.robotId], trigger: triggerFromSimple(f.rep, f.date, f.time, f.j.trigger), action: { ...f.j.action, type: 'say', text: f.text.trim(), say: f.say.trim() } })
  const save = (e) => {
    e.preventDefault()
    if (!f.text.trim()) return setErr('Nhập nội dung cần nhắc.')
    const j = build(); const te = triggerError(j.trigger)
    if (te) return setErr(te)
    saveJob(j); toast(isNew ? 'Đã thêm lời nhắc' : 'Đã lưu lời nhắc'); close()
  }
  const set = (p) => { setF({ ...f, ...p }); setErr('') }
  return (
    <>
      <Modal open title={isNew ? 'Thêm lời nhắc' : 'Sửa lời nhắc'} icon={<span className="icon-tile" style={{ background: TINT.say[0], color: TINT.say[1] }}><Icon name="bell" /></span>} onClose={close}
        footer={<>
          {!isNew && <button type="button" className="btn btn-danger-ghost" style={{ marginRight: 'auto' }} onClick={() => setDel(true)}>Xóa</button>}
          <button type="button" className="btn btn-ghost" onClick={close}>Hủy</button>
          <button type="submit" form="rem-form" className="btn btn-primary">{isNew ? 'Thêm lời nhắc' : 'Lưu'}</button>
        </>}>
        <form id="rem-form" className="col" style={{ gap: 14 }} onSubmit={save}>
          <div className="field"><label htmlFor="rm-t">Nhắc việc gì</label><input id="rm-t" className="input" value={f.text} onChange={(e) => set({ text: e.target.value })} placeholder="Ví dụ: Uống nước" /></div>
          <div className="grid-2">
            <div className="field"><label htmlFor="rm-d">{f.rep === 'none' ? 'Ngày' : 'Bắt đầu từ'}</label><input id="rm-d" type="date" className="input" value={f.date} onChange={(e) => set({ date: e.target.value })} /></div>
            <div className="field"><label htmlFor="rm-h">Giờ</label><input id="rm-h" type="time" className="input" value={f.time} onChange={(e) => set({ time: e.target.value })} /></div>
          </div>
          <div className="field"><label htmlFor="rm-r">Lặp lại</label><select id="rm-r" className="select" value={f.rep} onChange={(e) => set({ rep: e.target.value })}>{SIMPLE_REPEAT.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select></div>
          {state.robots.length > 1 && <div className="field"><label htmlFor="rm-b">Robot nhắc</label><select id="rm-b" className="select" value={f.robotId} onChange={(e) => set({ robotId: e.target.value })}>{state.robots.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}</select></div>}
          <div className="field"><label htmlFor="rm-s">Robot sẽ nói</label><textarea id="rm-s" className="textarea" rows="2" value={f.say} onChange={(e) => set({ say: e.target.value })} placeholder="Để trống để robot tự nói theo tính cách." /></div>
          {err && <p className="small" role="alert" style={{ color: 'var(--err)' }}>{err}</p>}
          <button type="button" className="link-btn small" style={{ alignSelf: 'flex-start' }} onClick={() => { const j = build(); if (!j.name) return setErr('Nhập nội dung cần nhắc trước.'); saveJob(j); close(); nav(`/app/hen-gio/${j.id}`) }}>Cần lịch phức tạp hơn hoặc tùy chọn khác? Mở trình soạn đầy đủ</button>
        </form>
      </Modal>
      <ConfirmDialog open={del} onClose={() => setDel(false)} title="Xóa lời nhắc?" confirmText="Xóa" message={`“${f.text}” sẽ bị xóa khỏi robot.`} onConfirm={() => { removeJob(f.j.id); toast('Đã xóa lời nhắc'); setDel(false); close() }} />
    </>
  )
}

/* ======================= Trình soạn ======================= */
export function AutomationEdit() {
  const { jid } = useParams()
  const { state } = useStore()
  const robot = useCurrentRobot()
  const existing = state.automations.find((j) => j.id === jid)
  if (jid !== 'moi' && !existing) return <Navigate to="/app/hen-gio" replace />
  return <Editor key={jid} initial={existing || newJob(robot?.id)} isNew={!existing} />
}

const Seg = ({ items, value, onChange, label }) => (
  <div className="seg" role="radiogroup" aria-label={label}>
    {items.map((x) => <button key={x.key} type="button" role="radio" aria-checked={value === x.key} className={value === x.key ? 'on' : ''} onClick={() => onChange(x.key)}>{x.label}</button>)}
  </div>
)
const Step = ({ n, title, children }) => (
  <section className="card section" aria-label={title}>
    <h2 className="row" style={{ fontSize: 17, gap: 10 }}><span className="step-num" aria-hidden="true">{n}</span>{title}</h2>
    {children}
  </section>
)

function Editor({ initial, isNew }) {
  const { state, saveJob, removeJob, addRun } = useStore()
  const { byId } = useManifests()
  const toast = useToast()
  const nav = useNavigate()
  const [j, setJ] = useState(initial)
  const [del, setDel] = useState(false)
  const [test, setTest] = useState(null)
  const [touched, setTouched] = useState(false)
  const t = j.trigger; const a = j.action; const o = j.options
  const setT = (p) => setJ((x) => ({ ...x, trigger: { ...x.trigger, ...p } }))
  const setA = (p) => setJ((x) => ({ ...x, action: { ...x.action, ...p } }))
  const setO = (p) => setJ((x) => ({ ...x, options: { ...x.options, ...p } }))
  const installed = state.plugins.installed.map((id) => byId[id]).filter(Boolean)
  const toolPlugin = byId[a.plugin]
  const tErr = triggerError(t)
  const runs = tErr ? [] : nextRuns(j, 5)
  const cronEq = t.type === 'repeat' && !tErr ? triggerCron(t) : null
  const errors = {
    name: !j.name.trim() ? 'Đặt tên cho tác vụ.' : null,
    trigger: tErr,
    action: a.type === 'say' && !(a.text || '').trim() ? 'Nhập nội dung cần nhắc.' : a.type === 'ai' && !a.prompt.trim() ? 'Viết yêu cầu cho AI.' : a.type === 'tool' && (!a.plugin || !a.tool) ? 'Chọn plugin và công cụ.' : null,
    robots: j.robots.length ? null : 'Chọn ít nhất một robot.',
  }
  const hasErr = Object.values(errors).some(Boolean)
  const save = () => {
    setTouched(true)
    if (hasErr) { toast('Còn vài chỗ cần điền trước khi lưu', 'err'); return }
    saveJob({ ...j, name: j.name.trim() }); toast(isNew ? 'Đã tạo tác vụ' : 'Đã lưu tác vụ'); nav('/app/hen-gio')
  }
  const runTest = () => {
    setTest('running')
    setTimeout(() => {
      const r = simulateRun(j, state, byId)
      setTest(r)
      if (!isNew) addRun(j.id, { at: new Date().toISOString(), robot: j.robots[0], manual: true, ...r })
    }, 1200)
  }
  const robotNames = j.robots.map((id) => state.robots.find((r) => r.id === id)?.name).filter(Boolean).join(', ')
  const whenText = tErr ? 'Lịch chạy chưa hợp lệ' : describeTrigger(t).replace(/^(Lặp lại|Một lần|Sự kiện) · /, '')
  const sentence = `${whenText.charAt(0).toUpperCase() + whenText.slice(1)}${t.type === 'cron' && !tErr ? ` (${t.cron})` : ''}, ${robotNames ? `robot ${robotNames}` : 'chưa chọn robot nào'} sẽ ${a.type === 'say' ? `nhắc “${a.text || '…'}”` : a.type === 'ai' ? 'làm việc bạn giao cho AI' : a.type === 'tool' ? `gọi ${a.tool || 'một công cụ plugin'}` : `chuyển sang chế độ ${MODES.find((m) => m.key === a.mode)?.label.toLowerCase()}`}.`
  const showErr = (k) => touched && errors[k] && <span className="err-text"><Icon name="alert" size={14} /> {errors[k]}</span>
  const toggle = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])
  const testFace = test === 'running' ? 'thinking' : test?.ok ? 'speaking' : test ? 'sad' : 'happy'

  return (
    <div className="section">
      <Link to="/app/hen-gio" className="row small" style={{ gap: 4, width: 'fit-content' }}><Icon name="chevronLeft" size={16} /> Hẹn giờ</Link>
      <div className="field" style={{ maxWidth: 560 }}>
        <label htmlFor="jname">Tên tác vụ</label>
        <input id="jname" className={`input ${touched && errors.name ? 'invalid' : ''}`} style={{ fontSize: 20, fontWeight: 700, minHeight: 52 }} value={j.name} onChange={(e) => setJ({ ...j, name: e.target.value })} placeholder="Ví dụ: Chào buổi sáng" />
        {showErr('name')}
      </div>

      <div className="row wrap" style={{ alignItems: 'flex-start', gap: 20 }}>
        <div className="col" style={{ flex: '2 1 520px', minWidth: 0, gap: 20 }}>
          <Step n="1" title="Khi nào chạy">
            <Seg items={TRIGGERS} value={t.type} onChange={(v) => setT({ type: v })} label="Kiểu lịch" />
            {t.type === 'once' && (<>
              <div className="grid-2">
                <div className="field"><label htmlFor="jd">Ngày</label><input id="jd" type="date" className="input" value={t.date} onChange={(e) => setT({ date: e.target.value })} /></div>
                <div className="field"><label htmlFor="jt">Giờ</label><input id="jt" type="time" className="input" value={t.time} onChange={(e) => setT({ time: e.target.value })} /></div>
              </div>
              <label className="row check"><input type="checkbox" checked={t.deleteAfter} onChange={(e) => setT({ deleteAfter: e.target.checked })} />Tự tắt tác vụ sau khi chạy xong</label>
            </>)}
            {t.type === 'repeat' && (<>
              <div className="grid-2">
                <div className="field"><label htmlFor="jf">Tần suất</label><select id="jf" className="select" value={t.freq} onChange={(e) => setT({ freq: e.target.value })}>{FREQS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}</select></div>
                {t.freq === 'interval'
                  ? <div className="field"><label htmlFor="je">Mỗi bao nhiêu giờ</label><input id="je" type="number" min="1" max="23" className="input" value={t.every} onChange={(e) => setT({ every: e.target.value })} /></div>
                  : <div className="field"><label htmlFor="jt2">Giờ</label><input id="jt2" type="time" className="input" value={t.time} onChange={(e) => setT({ time: e.target.value })} /></div>}
              </div>
              {t.freq === 'weekly' && (
                <div className="row wrap" style={{ gap: 6 }} role="group" aria-label="Ngày trong tuần">
                  {WEEK_ORDER.map((d) => <button key={d} type="button" className="day-btn" aria-pressed={t.days.includes(d)} aria-label={DAY_FULL[d]} onClick={() => setT({ days: toggle(t.days, d) })}>{DAY_SHORT[d]}</button>)}
                </div>
              )}
              {t.freq === 'monthly' && <div className="field" style={{ maxWidth: 200 }}><label htmlFor="jdom">Ngày trong tháng</label><input id="jdom" type="number" min="1" max="31" className="input" value={t.dom} onChange={(e) => setT({ dom: e.target.value })} /></div>}
            </>)}
            {t.type === 'cron' && (<>
              <div className="field"><label htmlFor="jc">Biểu thức cron (phút giờ ngày tháng thứ)</label>
                <input id="jc" className={`input mono ${tErr ? 'invalid' : ''}`} style={{ fontSize: 18, fontWeight: 600, letterSpacing: '0.06em', minHeight: 52 }} value={t.cron} onChange={(e) => setT({ cron: e.target.value })} spellCheck="false" aria-invalid={!!tErr} />
                <span className="hint">Thứ: 0 hoặc 7 là Chủ nhật, 1 là thứ Hai. Hỗ trợ *, dấu phẩy, khoảng a-b và bước /n.</span>
              </div>
              <div className="row wrap" style={{ gap: 6 }}>{CRON_PRESETS.map((p) => <button key={p.expr} type="button" className="chip" style={{ minHeight: 34, fontSize: 13 }} onClick={() => setT({ cron: p.expr })}>{p.label}</button>)}</div>
            </>)}
            {t.type === 'event' && (<>
              <div className="field"><label htmlFor="jev">Khi</label><select id="jev" className="select" value={t.event} onChange={(e) => setT({ event: e.target.value })}>{EVENTS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}</select></div>
              {t.event === 'calendar' && (
                <div className="grid-2">
                  <div className="field"><label htmlFor="jb">Trước bao lâu</label><select id="jb" className="select" value={t.before} onChange={(e) => setT({ before: Number(e.target.value) })}>{[5, 10, 15, 30, 60].map((m) => <option key={m} value={m}>{m === 60 ? '1 giờ' : `${m} phút`}</option>)}</select></div>
                  <div className="field"><label htmlFor="jm">Chỉ khi tên sự kiện chứa</label><input id="jm" className="input" value={t.match} onChange={(e) => setT({ match: e.target.value })} placeholder="Để trống: mọi sự kiện" /></div>
                </div>
              )}
              {t.event === 'idle' && <div className="field" style={{ maxWidth: 240 }}><label htmlFor="ji">Sau khoảng (giờ)</label><input id="ji" type="number" min="1" className="input" value={t.idleHours} onChange={(e) => setT({ idleHours: e.target.value })} /></div>}
              {EVENTS.find((x) => x.key === t.event)?.plugin && (() => {
                const pid = EVENTS.find((x) => x.key === t.event).plugin; const m = byId[pid]; const e = state.plugins.entries[pid]
                const ok = m && e && pluginStatus(m, e).key === 'ok'
                return <span className="small" style={{ color: ok ? 'var(--text-2)' : 'var(--err)' }}>{ok ? `Dùng plugin ${m.name}.` : `Cần plugin ${m?.name || pid} đang bật và đã kết nối.`} <Link to={`/app/plugin${state.plugins.installed.includes(pid) ? '/' + pid : ''}`}>Mở plugin</Link></span>
              })()}
              <label className="row check"><input type="checkbox" checked={t.throttle} onChange={(e) => setT({ throttle: e.target.checked })} />Chạy tối đa 1 lần mỗi 30 phút</label>
            </>)}
            <div className={`when-box ${tErr ? 'bad' : ''}`} role="status">
              <b>{tErr || (t.type === 'event' ? describeTrigger(t).replace('Sự kiện · ', 'Chạy ') + '.' : t.type === 'cron' ? 'Biểu thức hợp lệ.' : describeTrigger(t).replace(/^(Lặp lại|Một lần) · /, 'Chạy lúc ') + '.')}</b>
              {runs.length > 0 && (
                <div className="row wrap" style={{ gap: 6 }}>
                  <span className="small muted">Các lần chạy tới:</span>
                  {runs.map((d) => <span key={+d} className="run-pill num">{fmtRun(d)}</span>)}
                </div>
              )}
              {cronEq && <span className="small muted">Tương đương cron <span className="mono" style={{ color: 'var(--text)' }}>{cronEq}</span> · giờ trên máy của bạn</span>}
            </div>
          </Step>

          <Step n="2" title="Làm gì">
            <div className="row wrap" style={{ gap: 10 }} role="radiogroup" aria-label="Loại hành động">
              {ACTIONS.map((x) => (
                <button key={x.key} type="button" role="radio" aria-checked={a.type === x.key} className={`pick-card ${a.type === x.key ? 'on' : ''}`} onClick={() => setA({ type: x.key })}>
                  <b>{x.label}</b><span>{x.desc}</span>
                </button>
              ))}
            </div>
            {a.type === 'say' && (<>
              <div className="field"><label htmlFor="jtx">Nhắc việc gì</label>
                <input id="jtx" className={`input ${touched && errors.action ? 'invalid' : ''}`} value={a.text || ''} onChange={(e) => setA({ text: e.target.value })} placeholder="Ví dụ: Uống nước" />
                {showErr('action')}
              </div>
              <div className="field"><label htmlFor="jsay">Robot sẽ nói</label><textarea id="jsay" rows="2" className="textarea" value={a.say || ''} onChange={(e) => setA({ say: e.target.value })} placeholder="Để trống để robot tự nói theo tính cách." /></div>
            </>)}
            {a.type === 'ai' && (<>
              <div className="field"><label htmlFor="jp">Yêu cầu cho AI</label>
                <textarea id="jp" rows="4" className={`textarea ${touched && errors.action ? 'invalid' : ''}`} value={a.prompt} onChange={(e) => setA({ prompt: e.target.value })} placeholder="Ví dụ: Chào mình buổi sáng, tóm tắt lịch hôm nay và thời tiết." />
                {showErr('action')}
              </div>
              <div className="field"><span className="label">Plugin AI được dùng trong tác vụ này</span>
                <div className="row wrap" style={{ gap: 8 }}>
                  {installed.map((m) => <button key={m.id} type="button" className="chip" aria-pressed={a.plugins.includes(m.id)} onClick={() => setA({ plugins: toggle(a.plugins, m.id) })}>{m.name}</button>)}
                </div>
                <span className="hint">AI chỉ gọi được công cụ của plugin được chọn ở đây.</span>
              </div>
            </>)}
            {a.type === 'tool' && (<>
              <div className="grid-2">
                <div className="field"><label htmlFor="jpl">Plugin</label>
                  <select id="jpl" className="select" value={a.plugin} onChange={(e) => setA({ plugin: e.target.value, tool: byId[e.target.value]?.tools[0]?.name || '', args: {} })}>
                    <option value="">Chọn plugin</option>{installed.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select></div>
                <div className="field"><label htmlFor="jtl">Công cụ</label>
                  <select id="jtl" className="select mono" value={a.tool} onChange={(e) => setA({ tool: e.target.value, args: {} })} disabled={!toolPlugin}>
                    {!toolPlugin && <option value="">Chọn plugin trước</option>}
                    {toolPlugin?.tools.map((x) => <option key={x.name} value={x.name}>{x.name}</option>)}
                  </select></div>
              </div>
              {showErr('action')}
              {toolPlugin && a.tool && (
                <div className="field"><label htmlFor="jargs">Tham số (mỗi dòng: tên = giá trị)</label>
                  <textarea id="jargs" rows="3" className="textarea mono" value={Object.entries(a.args || {}).map(([k, v]) => `${k} = ${v}`).join('\n')} onChange={(e) => setA({ args: Object.fromEntries(e.target.value.split('\n').map((l) => l.split('=').map((s) => s.trim())).filter((p) => p[0])) })} placeholder="filter = Quá hạn" />
                  <span className="hint">{toolPlugin.tools.find((x) => x.name === a.tool)?.desc}</span>
                </div>
              )}
              <div className="field"><label htmlFor="jres">Với kết quả trả về</label><select id="jres" className="select" value={a.result} onChange={(e) => setA({ result: e.target.value })}>{RESULT_MODES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}</select></div>
            </>)}
            {a.type === 'mode' && (<>
              <div className="row wrap" style={{ gap: 10 }} role="radiogroup" aria-label="Chế độ">
                {MODES.map((m) => (
                  <button key={m.key} type="button" role="radio" aria-checked={a.mode === m.key} className={`pick-card center ${a.mode === m.key ? 'on' : ''}`} onClick={() => setA({ mode: m.key })}>
                    <RobotFace expression={m.face} size={72} blink={false} rounded={12} label="" /><b>{m.label}</b><span>{m.desc}</span>
                  </button>
                ))}
              </div>
              <div className="grid-2">
                <label className="field"><span className="row" style={{ justifyContent: 'space-between' }}>Độ sáng màn hình<span className="muted">{a.brightness}%</span></span><input type="range" min="0" max="100" value={a.brightness} onChange={(e) => setA({ brightness: Number(e.target.value) })} style={{ accentColor: 'var(--focus)' }} /></label>
                <label className="field"><span className="row" style={{ justifyContent: 'space-between' }}>Âm lượng<span className="muted">{a.volume}%</span></span><input type="range" min="0" max="100" value={a.volume} onChange={(e) => setA({ volume: Number(e.target.value) })} style={{ accentColor: 'var(--focus)' }} /></label>
              </div>
            </>)}
          </Step>

          <Step n="3" title="Robot và tùy chọn">
            <div className="row wrap" style={{ gap: 10 }} role="group" aria-label="Robot chạy tác vụ">
              {state.robots.map((r) => (
                <button key={r.id} type="button" className={`pick-chip ${j.robots.includes(r.id) ? 'on' : ''}`} aria-pressed={j.robots.includes(r.id)} onClick={() => setJ({ ...j, robots: toggle(j.robots, r.id) })}>
                  <RobotFace expression={r.status === 'offline' ? 'disconnected' : r.face} size={40} blink={false} rounded={8} eyeColor={r.eyeColor} label="" />{r.name}
                </button>
              ))}
            </div>
            {showErr('robots')}
            <div className="col" style={{ gap: 10 }}>
              <label className="row check"><input type="checkbox" checked={o.skipQuiet} onChange={(e) => setO({ skipQuiet: e.target.checked })} />Bỏ qua nếu đang trong giờ yên lặng của robot</label>
              <label className="row check"><input type="checkbox" checked={o.catchUp} onChange={(e) => setO({ catchUp: e.target.checked })} />Nếu robot ngoại tuyến, chạy bù khi robot trực tuyến lại (trong 1 giờ)</label>
              <label className="row check"><input type="checkbox" checked={o.waitIdle} onChange={(e) => setO({ waitIdle: e.target.checked })} />Nếu robot đang trò chuyện, đợi xong rồi mới chạy</label>
            </div>
            <div className="grid-2">
              <div className="field"><label htmlFor="jr">Thử lại khi lỗi</label><select id="jr" className="select" value={o.retry} onChange={(e) => setO({ retry: e.target.value })}>{RETRIES.map((r) => <option key={r.key} value={r.key}>{r.label}</option>)}</select></div>
              <div className="field"><label htmlFor="jto">Thời gian chạy tối đa</label><select id="jto" className="select" value={o.timeout} onChange={(e) => setO({ timeout: Number(e.target.value) })}>{[10, 30, 120].map((s) => <option key={s} value={s}>{s < 60 ? `${s} giây` : `${s / 60} phút`}</option>)}</select></div>
            </div>
          </Step>

          <div className="row wrap" style={{ justifyContent: 'space-between' }}>
            {!isNew ? <button className="btn btn-danger-ghost" onClick={() => setDel(true)}>Xóa tác vụ</button> : <span />}
            <div className="row"><Link to="/app/hen-gio" className="btn btn-secondary">Hủy</Link><button className="btn btn-primary" onClick={save}>{isNew ? 'Tạo tác vụ' : 'Lưu tác vụ'}</button></div>
          </div>
        </div>

        <aside className="col" style={{ flex: '1 1 320px', minWidth: 0, gap: 20, position: 'sticky', top: 20 }}>
          <section className="card section dark-card" aria-labelledby="je-sum">
            <h2 id="je-sum" style={{ fontSize: 17 }}>Tóm tắt</h2>
            <p style={{ color: '#D6DAE1', lineHeight: 1.6 }}>{sentence}</p>
            <div className="row" style={{ justifyContent: 'center' }}><RobotFace expression={testFace} size={180} /></div>
            <button className="btn btn-primary btn-block" onClick={runTest} disabled={test === 'running'}>{test === 'running' ? 'Đang chạy thử…' : 'Chạy thử ngay'}</button>
            {test && test !== 'running' && (
              <div role="status" className="col" style={{ gap: 6, padding: 14, borderRadius: 14, background: '#22252C' }}>
                <span className="small" style={{ fontWeight: 600, color: test.ok ? '#7FDDAA' : '#FF9A8E' }}>{test.ok ? 'Chạy thử xong' : 'Chạy thử lỗi'} · {sec(test.ms)}</span>
                <span style={{ fontSize: 14, lineHeight: 1.55 }}>{test.out}</span>
              </div>
            )}
            <span className="small" style={{ color: '#A9B0BB' }}>Bản demo mô phỏng kết quả chạy. Khi có máy chủ, robot thật sẽ thực hiện tác vụ.</span>
          </section>
          {!isNew && j.runs.length > 0 && (
            <section className="card section" aria-labelledby="je-runs">
              <h2 id="je-runs" style={{ fontSize: 17 }}>Lịch sử chạy</h2>
              <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                {j.runs.slice(0, 6).map((r, i) => (
                  <li key={i} className="row" style={{ gap: 10, padding: '10px 0', borderTop: '1px solid var(--line)', alignItems: 'flex-start' }}>
                    <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: '50%', marginTop: 6, flex: 'none', background: r.ok ? '#22A065' : '#D93A2F' }} />
                    <span className="col" style={{ gap: 2 }}><span className="small muted">{relTime(r.at)} · {sec(r.ms)}{r.manual ? ' · chạy tay' : ''}</span><span className="small" style={{ color: r.ok ? 'var(--text)' : 'var(--err)' }}>{r.out}</span></span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
      <ConfirmDialog open={del} onClose={() => setDel(false)} title={`Xóa “${j.name}”?`} confirmText="Xóa tác vụ" message="Tác vụ và lịch sử chạy của nó sẽ bị xóa." onConfirm={() => { removeJob(j.id); toast('Đã xóa tác vụ'); nav('/app/hen-gio') }} />
    </div>
  )
}
