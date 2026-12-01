import { useMemo, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { ConfirmDialog, Empty, Modal, Seg, useToast } from '../components/ui.jsx'
import { fmtTime, useStore } from '../data/store.jsx'

const REPEAT = { none: 'Không lặp', daily: 'Hằng ngày', weekdays: 'Thứ 2 – Thứ 6', weekly: 'Hằng tuần' }
const SOURCE = {
  manual: { label: 'Tạo tay', icon: 'edit', cls: 'badge-off' },
  calendar: { label: 'Google Calendar', icon: 'calendar', cls: 'badge-ai' },
  voice: { label: 'Tạo bằng giọng nói', icon: 'mic', cls: 'badge-primary' },
}
const DOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

function occursOn(r, day) {
  const t = new Date(r.time)
  if (sameDay(t, day)) return true
  if (day < new Date(t.getFullYear(), t.getMonth(), t.getDate())) return false
  if (r.repeat === 'daily') return true
  if (r.repeat === 'weekdays') return day.getDay() >= 1 && day.getDay() <= 5
  if (r.repeat === 'weekly') return day.getDay() === t.getDay()
  return false
}

export default function Reminders() {
  const { state, saveReminder, deleteReminder } = useStore()
  const toast = useToast()
  const [view, setView] = useState('list')
  const [robotF, setRobotF] = useState('all')
  const [edit, setEdit] = useState(null)
  const [del, setDel] = useState(null)
  const [weekOff, setWeekOff] = useState(0)
  const robots = state.robots
  const rName = (id) => robots.find((r) => r.id === id)?.name || '—'
  const list = useMemo(() => state.reminders.filter((r) => robotF === 'all' || r.robotId === robotF).sort((a, b) => a.time.localeCompare(b.time)), [state.reminders, robotF])

  const week = useMemo(() => {
    const d = new Date(); d.setHours(0, 0, 0, 0)
    const monday = new Date(d); monday.setDate(d.getDate() - ((d.getDay() + 6) % 7) + weekOff * 7)
    return Array.from({ length: 7 }, (_, i) => { const x = new Date(monday); x.setDate(monday.getDate() + i); return x })
  }, [weekOff])

  const newRem = () => setEdit({ robotId: robots[0]?.id, text: '', time: (() => { const d = new Date(); d.setHours(d.getHours() + 1, 0, 0, 0); return d.toISOString() })(), repeat: 'none', say: '', source: 'manual' })

  return (
    <div className="section">
      <div className="row wrap">
        <Seg value={view} onChange={setView} label="Kiểu xem" options={[{ value: 'list', label: 'Danh sách', icon: 'list' }, { value: 'week', label: 'Lịch tuần', icon: 'calendar' }]} />
        <select className="select" style={{ width: 'auto' }} value={robotF} onChange={(e) => setRobotF(e.target.value)} aria-label="Lọc theo robot">
          <option value="all">Tất cả robot</option>{robots.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
        <div className="spacer" />
        <button className="btn btn-primary" onClick={newRem} disabled={!robots.length}><Icon name="plus" /> Thêm lời nhắc</button>
      </div>

      {list.length === 0 ? (
        <div className="card"><Empty expression="sleepy" title="Chưa có lời nhắc" action={robots.length ? <button className="btn btn-primary" onClick={newRem}><Icon name="plus" /> Thêm lời nhắc</button> : null}>Bạn cũng có thể nói với robot: “Nhắc tớ uống nước lúc 10 giờ”.</Empty></div>
      ) : view === 'list' ? (
        <div className="card" style={{ padding: '6px 20px' }}>
          <div className="list">
            {list.map((r) => {
              const s = SOURCE[r.source]
              const t = new Date(r.time)
              return (
                <div key={r.id} className="list-item" style={{ alignItems: 'flex-start' }}>
                  <div style={{ width: 64, flex: 'none', textAlign: 'center', background: 'var(--primary-soft)', borderRadius: 12, padding: '6px 0' }}>
                    <div className="num" style={{ fontWeight: 600, color: 'var(--primary-strong)' }}>{fmtTime(r.time)}</div>
                    <div className="small muted">{DOW[t.getDay()]} {t.getDate()}/{t.getMonth() + 1}</div>
                  </div>
                  <div className="col" style={{ gap: 4, flex: 1, minWidth: 0 }}>
                    <b>{r.text}</b>
                    {r.say && <p className="small" style={{ color: 'var(--text-2)' }}><Icon name="volume" size={14} style={{ verticalAlign: -2, marginRight: 4 }} />“{r.say}”</p>}
                    <div className="row wrap small" style={{ gap: 8 }}>
                      <span className={`badge ${s.cls}`}><Icon name={s.icon} size={13} />{s.label}</span>
                      <span className="badge badge-off"><Icon name="refresh" size={13} />{REPEAT[r.repeat]}</span>
                      <span className="badge badge-off"><Icon name="robot" size={13} />{rName(r.robotId)}</span>
                    </div>
                  </div>
                  <button className="btn btn-ghost btn-icon" aria-label={`Sửa ${r.text}`} onClick={() => setEdit(r)}><Icon name="edit" size={18} /></button>
                  <button className="btn btn-ghost btn-icon" aria-label={`Xóa ${r.text}`} style={{ color: 'var(--err)' }} onClick={() => setDel(r)}><Icon name="trash" size={18} /></button>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="card section">
          <div className="row">
            <button className="btn btn-secondary btn-icon" onClick={() => setWeekOff(weekOff - 1)} aria-label="Tuần trước"><Icon name="chevronLeft" /></button>
            <b style={{ flex: 1, textAlign: 'center' }}>{week[0].toLocaleDateString('vi-VN')} – {week[6].toLocaleDateString('vi-VN')}</b>
            {weekOff !== 0 && <button className="btn btn-ghost btn-sm" onClick={() => setWeekOff(0)}>Tuần này</button>}
            <button className="btn btn-secondary btn-icon" onClick={() => setWeekOff(weekOff + 1)} aria-label="Tuần sau"><Icon name="chevronRight" /></button>
          </div>
          <div className="week">
            {week.map((d) => {
              const items = list.filter((r) => occursOn(r, d)).sort((a, b) => fmtTime(a.time).localeCompare(fmtTime(b.time)))
              const today = sameDay(d, new Date())
              return (
                <div key={d.toISOString()} className={`week-day ${today ? 'today' : ''}`}>
                  <div className="week-head"><span className="small muted">{DOW[d.getDay()]}</span><b className="num">{d.getDate()}</b></div>
                  {items.map((r) => (
                    <button key={r.id} className={`week-item src-${r.source}`} onClick={() => setEdit(r)}>
                      <span className="num small">{fmtTime(r.time)}</span>
                      <span>{r.text}</span>
                    </button>
                  ))}
                  {!items.length && <span className="small muted" style={{ textAlign: 'center', padding: 8 }}>—</span>}
                </div>
              )
            })}
          </div>
          <div className="row wrap small muted" style={{ gap: 14 }}>
            {Object.entries(SOURCE).map(([k, s]) => <span key={k} className="row" style={{ gap: 6 }}><i className={`legend src-${k}`} />{s.label}</span>)}
          </div>
        </div>
      )}
      <style>{`
        .week { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); gap: 8px; }
        .week-day { background: var(--bg-2); border-radius: 14px; padding: 8px; display: flex; flex-direction: column; gap: 6px; min-height: 180px; }
        .week-day.today { outline: 2px solid var(--primary); background: var(--primary-soft); }
        .week-head { display: flex; flex-direction: column; align-items: center; padding-bottom: 4px; }
        .week-item { text-align: left; border: 0; border-left: 4px solid; border-radius: 8px; padding: 6px 8px; background: var(--card); color: var(--text); font: 500 13px/1.3 var(--font); cursor: pointer; display: flex; flex-direction: column; gap: 2px; }
        .src-manual { border-color: #A9A39A; } .src-calendar { border-color: #7F77DD; } .src-voice { border-color: #E8704A; }
        i.legend { display: inline-block; width: 12px; height: 12px; border-radius: 3px; background: currentColor; }
        i.legend.src-manual { background: #A9A39A } i.legend.src-calendar { background: #7F77DD } i.legend.src-voice { background: #E8704A }
        @media (max-width: 900px) { .week { grid-template-columns: 1fr; } .week-day { min-height: 0; flex-direction: row; flex-wrap: wrap; align-items: center; } .week-head { flex-direction: row; gap: 6px; width: 64px; } }
      `}</style>
      {edit && <ReminderDialog key={edit.id || 'new'} value={edit} robots={robots} onClose={() => setEdit(null)} onSave={(r) => { saveReminder(r); toast(r.id ? 'Đã cập nhật lời nhắc' : 'Đã thêm lời nhắc'); setEdit(null) }} />}
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Xóa lời nhắc?" message={`“${del?.text}” sẽ bị xóa khỏi robot.`} onConfirm={() => { deleteReminder(del.id); toast('Đã xóa lời nhắc') }} />
    </div>
  )
}

const toLocalInput = (iso) => { const d = new Date(iso); const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}` }

function ReminderDialog({ value, robots, onClose, onSave }) {
  const [r, setR] = useState(value)
  const fromCal = value.source === 'calendar'
  return (
    <Modal open onClose={onClose} title={value.id ? 'Sửa lời nhắc' : 'Thêm lời nhắc'}
      footer={<><button className="btn btn-secondary" onClick={onClose}>Hủy</button><button className="btn btn-primary" disabled={!r.text.trim()} onClick={() => onSave({ ...r, text: r.text.trim(), say: r.say.trim() })}>Lưu</button></>}>
      <div className="col" style={{ gap: 14 }}>
        {fromCal && <div className="callout"><Icon name="calendar" /><span className="small">Lời nhắc này đồng bộ từ Google Calendar. Thay đổi thời gian ở đây sẽ không cập nhật lên lịch Google.</span></div>}
        <div className="field"><label htmlFor="rt">Nội dung</label><input id="rt" className="input" value={r.text} onChange={(e) => setR({ ...r, text: e.target.value })} placeholder="Ví dụ: Uống nước" /></div>
        <div className="grid-2">
          <div className="field"><label htmlFor="rtime">Thời gian</label><input id="rtime" type="datetime-local" className="input mono" value={toLocalInput(r.time)} onChange={(e) => e.target.value && setR({ ...r, time: new Date(e.target.value).toISOString() })} /></div>
          <div className="field"><label htmlFor="rrep">Lặp lại</label><select id="rrep" className="select" value={r.repeat} onChange={(e) => setR({ ...r, repeat: e.target.value })}>{Object.entries(REPEAT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
        </div>
        <div className="field"><label htmlFor="rrob">Robot</label><select id="rrob" className="select" value={r.robotId} onChange={(e) => setR({ ...r, robotId: e.target.value })}>{robots.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
        <div className="field"><label htmlFor="rsay">Robot sẽ nói</label><textarea id="rsay" className="textarea" style={{ minHeight: 80 }} value={r.say} onChange={(e) => setR({ ...r, say: e.target.value })} placeholder="Để trống để robot tự diễn đạt theo tính cách." /></div>
      </div>
    </Modal>
  )
}
