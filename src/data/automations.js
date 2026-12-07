// Tác vụ hẹn giờ kiểu cronjob. Mỗi tác vụ = trigger (khi nào) + action (làm gì) + robot.
// Lịch chạy được quy về biểu thức cron 5 phần (phút giờ ngày tháng thứ) theo giờ máy người dùng.

export const DAY_SHORT = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
export const DAY_FULL = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy']
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0]

export const TRIGGERS = [
  { key: 'once', label: 'Một lần' },
  { key: 'repeat', label: 'Lặp lại' },
  { key: 'cron', label: 'Cron' },
  { key: 'event', label: 'Theo sự kiện' },
]
export const FREQS = [
  { key: 'weekly', label: 'Theo ngày trong tuần' },
  { key: 'daily', label: 'Hằng ngày' },
  { key: 'monthly', label: 'Hằng tháng' },
  { key: 'interval', label: 'Mỗi N giờ' },
]
export const EVENTS = [
  { key: 'calendar', label: 'Trước khi một sự kiện lịch bắt đầu', plugin: 'google-calendar' },
  { key: 'mail', label: 'Có email quan trọng mới', plugin: 'gmail' },
  { key: 'online', label: 'Robot vừa trực tuyến trở lại' },
  { key: 'idle', label: 'Không ai nói chuyện với robot một thời gian' },
]
export const ACTIONS = [
  { key: 'say', label: 'Nhắc bằng lời', desc: 'Robot nói một câu nhắc bạn, như lời nhắc thường', icon: 'bell' },
  { key: 'ai', label: 'Giao việc cho AI', desc: 'Viết yêu cầu bằng lời, robot tự gọi plugin cần thiết', icon: 'sparkle' },
  { key: 'tool', label: 'Gọi công cụ plugin', desc: 'Chạy đúng một công cụ với tham số cố định', icon: 'plug' },
  { key: 'mode', label: 'Đổi chế độ robot', desc: 'Ngủ, yên lặng, tập trung hay bình thường', icon: 'moon' },
]
export const MODES = [
  { key: 'normal', label: 'Bình thường', face: 'happy', desc: 'Nói chuyện và chủ động nhắc' },
  { key: 'quiet', label: 'Yên lặng', face: 'neutral', desc: 'Chỉ trả lời khi được gọi' },
  { key: 'focus', label: 'Tập trung', face: 'thinking', desc: 'Chặn lời nhắc trừ việc gấp' },
  { key: 'sleep', label: 'Ngủ', face: 'sleepy', desc: 'Tắt chủ động nói, giảm sáng' },
]
export const RESULT_MODES = [
  { key: 'summarize', label: 'Để AI tóm tắt rồi robot đọc' },
  { key: 'read', label: 'Robot đọc nguyên văn' },
  { key: 'nonempty', label: 'Chỉ nói khi có kết quả' },
  { key: 'silent', label: 'Chỉ lưu lịch sử, không nói' },
]
export const RETRIES = [
  { key: '0', label: 'Không thử lại' },
  { key: '1', label: '1 lần sau 1 phút' },
  { key: '3', label: '3 lần, cách 5 phút' },
]
export const CRON_PRESETS = [
  { label: 'Mỗi sáng 7:00', expr: '0 7 * * *' },
  { label: 'Ngày thường 7:00', expr: '0 7 * * 1-5' },
  { label: 'Mỗi 30 phút', expr: '*/30 * * * *' },
  { label: 'Tối Chủ nhật 20:00', expr: '0 20 * * 0' },
]

const pad = (n) => String(n).padStart(2, '0')

/* ---------- cron ---------- */
function parseField(f, lo, hi, dow) {
  const out = new Set()
  for (const part of f.split(',')) {
    const m = part.match(/^(\*|\d+(?:-\d+)?)(?:\/(\d+))?$/)
    if (!m) return null
    let a = lo; let b = hi
    if (m[1] !== '*') { const r = m[1].split('-').map(Number); a = r[0]; b = r.length > 1 ? r[1] : (m[2] ? hi : r[0]) }
    const step = m[2] ? Number(m[2]) : 1
    if (a < lo || b > hi || a > b || step < 1) return null
    for (let v = a; v <= b; v += step) out.add(dow && v === 7 ? 0 : v)
  }
  return out
}

export function parseCron(expr) {
  const p = String(expr || '').trim().split(/\s+/)
  if (p.length !== 5) return null
  const f = [parseField(p[0], 0, 59), parseField(p[1], 0, 23), parseField(p[2], 1, 31), parseField(p[3], 1, 12), parseField(p[4], 0, 7, true)]
  if (f.some((x) => !x)) return null
  return { min: f[0], hour: f[1], dom: f[2], mon: f[3], dow: f[4], domAny: p[2] === '*', dowAny: p[4] === '*' }
}

export function cronNext(expr, n = 5, from = new Date()) {
  const c = parseCron(expr)
  if (!c) return null
  const d = new Date(from); d.setSeconds(0, 0); d.setMinutes(d.getMinutes() + 1)
  const res = []
  for (let i = 0; i < 60 * 24 * 400 && res.length < n; i++) {
    const dayOk = c.domAny && c.dowAny ? true : c.domAny ? c.dow.has(d.getDay()) : c.dowAny ? c.dom.has(d.getDate()) : (c.dom.has(d.getDate()) || c.dow.has(d.getDay()))
    if (c.mon.has(d.getMonth() + 1) && dayOk && c.hour.has(d.getHours()) && c.min.has(d.getMinutes())) res.push(new Date(d))
    // nhảy nhanh qua giờ / ngày không khớp
    if (!c.mon.has(d.getMonth() + 1) || !dayOk) { d.setHours(23, 59) } else if (!c.hour.has(d.getHours())) { d.setMinutes(59) }
    d.setMinutes(d.getMinutes() + 1)
  }
  return res
}

/* ---------- trigger → cron / mô tả ---------- */
export function triggerCron(t) {
  const [hh, mm] = (t.time || '07:00').split(':').map(Number)
  if (t.type === 'cron') return t.cron
  if (t.type !== 'repeat') return null
  if (t.freq === 'daily') return `${mm} ${hh} * * *`
  if (t.freq === 'weekly') return t.days?.length ? `${mm} ${hh} * * ${[...t.days].sort((a, b) => a - b).join(',')}` : null
  if (t.freq === 'monthly') return `${mm} ${hh} ${t.dom || 1} * *`
  if (t.freq === 'interval') return `${mm} */${Math.max(1, Math.min(23, Number(t.every) || 1))} * * *`
  return null
}

const daysText = (days) => {
  const s = WEEK_ORDER.filter((i) => days.includes(i))
  if (s.length === 7) return 'mọi ngày'
  if (s.join(',') === '1,2,3,4,5') return 'thứ Hai đến thứ Sáu'
  if (s.join(',') === '6,0') return 'cuối tuần'
  return s.map((i) => DAY_FULL[i].toLowerCase()).join(', ')
}

export function describeTrigger(t) {
  const time = t.time || '07:00'
  if (t.type === 'once') {
    const d = new Date(`${t.date}T${time}`)
    return isNaN(d) ? 'Chưa chọn ngày giờ' : `Một lần · ${time}, ${DAY_FULL[d.getDay()].toLowerCase()} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
  }
  if (t.type === 'repeat') {
    if (t.freq === 'daily') return `Lặp lại · ${time} hằng ngày`
    if (t.freq === 'weekly') return t.days?.length ? `Lặp lại · ${time} ${daysText(t.days)}` : 'Chưa chọn ngày'
    if (t.freq === 'monthly') return `Lặp lại · ${time} ngày ${t.dom || 1} hằng tháng`
    if (t.freq === 'interval') return `Lặp lại · mỗi ${t.every || 1} giờ, vào phút ${(time.split(':')[1]) || '00'}`
  }
  if (t.type === 'cron') return parseCron(t.cron) ? 'Cron' : 'Cron chưa hợp lệ'
  if (t.type === 'event') {
    if (t.event === 'calendar') return `Sự kiện · ${t.before || 15} phút trước sự kiện lịch${t.match ? ` có chữ “${t.match}”` : ''}`
    if (t.event === 'mail') return 'Sự kiện · khi có email quan trọng mới'
    if (t.event === 'online') return 'Sự kiện · khi robot trực tuyến trở lại'
    if (t.event === 'idle') return `Sự kiện · sau ${t.idleHours || 2} giờ không ai nói chuyện`
  }
  return ''
}

export function nextRuns(job, n = 5) {
  const t = job.trigger
  if (t.type === 'once') { const d = new Date(`${t.date}T${t.time || '00:00'}`); return !isNaN(d) && d > new Date() ? [d] : [] }
  if (t.type === 'event') return []
  return cronNext(triggerCron(t), n) || []
}

export function triggerError(t) {
  if (t.type === 'once') { const d = new Date(`${t.date}T${t.time || '00:00'}`); if (isNaN(d)) return 'Chọn ngày và giờ chạy.'; if (d <= new Date()) return 'Thời điểm này đã qua.' }
  if (t.type === 'repeat' && t.freq === 'weekly' && !t.days?.length) return 'Chọn ít nhất một ngày trong tuần.'
  if (t.type === 'cron' && !parseCron(t.cron)) return 'Biểu thức cron chưa hợp lệ. Cần đủ 5 phần: phút, giờ, ngày, tháng, thứ.'
  return null
}

export const fmtRun = (d) => `${DAY_SHORT[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth() + 1)} ${pad(d.getHours())}:${pad(d.getMinutes())}`

export function describeAction(a, manifests) {
  if (a.type === 'say') return a.say ? `Robot nói: “${a.say}”` : 'Robot tự nói lời nhắc theo tính cách'
  if (a.type === 'ai') return `Giao việc cho AI: “${a.prompt}”`
  if (a.type === 'tool') { const m = manifests?.[a.plugin]; return `Gọi ${a.tool}${m ? ` (${m.name})` : ''}` }
  if (a.type === 'mode') { const m = MODES.find((x) => x.key === a.mode); return `Đổi chế độ: ${m?.label || a.mode}${a.mode === 'sleep' ? `, sáng ${a.brightness ?? 20}%` : ''}` }
  return ''
}

/* ---------- dữ liệu ---------- */
const ago = (min) => new Date(Date.now() - min * 60000).toISOString()
const inDays = (d) => { const x = new Date(); x.setDate(x.getDate() + d); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}` }

export function newJob(robotId) {
  return {
    id: 'a' + Math.random().toString(36).slice(2, 8), name: '', enabled: true,
    trigger: { type: 'repeat', freq: 'weekly', days: [1, 2, 3, 4, 5], time: '07:00', dom: 1, every: 3, date: inDays(1), cron: '0 7 * * 1-5', event: 'calendar', before: 15, match: '', idleHours: 2, deleteAfter: true, throttle: true },
    action: { type: 'ai', text: '', say: '', prompt: '', plugins: [], plugin: '', tool: '', args: {}, result: 'summarize', mode: 'sleep', brightness: 20, volume: 30 },
    robots: robotId ? [robotId] : [],
    options: { skipQuiet: true, catchUp: true, waitIdle: false, retry: '1', timeout: 30 },
    runs: [],
  }
}

export function seedAutomations(robots = []) {
  const r0 = robots[0]?.id; const r1 = robots[1]?.id
  const j = (patch) => { const b = newJob(r0); return { ...b, ...patch, trigger: { ...b.trigger, ...patch.trigger }, action: { ...b.action, ...patch.action }, options: { ...b.options, ...patch.options } } }
  return [
    j({ id: 'a-morning', name: 'Chào buổi sáng', trigger: { type: 'repeat', freq: 'weekly', days: [1, 2, 3, 4, 5], time: '07:00' },
      action: { type: 'ai', prompt: 'Chào mình buổi sáng, tóm tắt lịch hôm nay và thời tiết, nhắc mình uống nước. Nói ngắn dưới 4 câu.', plugins: ['google-calendar', 'weather'] },
      runs: [{ at: ago(60 * 15), robot: r0, ok: true, ms: 2400, out: 'Chào buổi sáng! Hôm nay cậu có 2 cuộc họp, trời Hà Nội 19°C. Nhớ uống nước nha!' }] }),
    j({ id: 'a-overdue', name: 'Nhắc việc quá hạn', trigger: { type: 'cron', cron: '0 20 * * *' },
      action: { type: 'tool', plugin: 'todoist', tool: 'todo.list', args: { filter: 'Quá hạn' }, result: 'nonempty' },
      runs: [{ at: ago(60 * 26), robot: r0, ok: false, ms: 400, out: 'Todoist trả về 401: thiếu API token. Mở cấu hình plugin để sửa.' }] }),
    j({ id: 'a-sleep', name: 'Chế độ ngủ', trigger: { type: 'repeat', freq: 'daily', time: '22:30' }, robots: [r0, r1].filter(Boolean),
      action: { type: 'mode', mode: 'sleep', brightness: 20, volume: 30 },
      runs: [{ at: ago(60 * 24), robot: r0, ok: true, ms: 200, out: 'Đã chuyển sang chế độ Ngủ.' }] }),
    j({ id: 'a-meeting', name: 'Chuẩn bị trước cuộc họp', trigger: { type: 'event', event: 'calendar', before: 15, match: 'họp' },
      action: { type: 'ai', prompt: 'Nhắc mình chuẩn bị, đọc tên cuộc họp và địa điểm.', plugins: ['google-calendar'] },
      runs: [{ at: ago(60 * 30), robot: r0, ok: true, ms: 1900, out: '15 phút nữa họp nhóm ở phòng 302 nha!' }] }),
    j({ id: 'a-exam', name: 'Ôn thi cuối kỳ', enabled: false, robots: [r1 || r0].filter(Boolean), trigger: { type: 'once', date: inDays(14), time: '19:00' },
      action: { type: 'ai', prompt: 'Hỏi mình 5 câu ôn tập môn Học sâu rồi chấm điểm.', plugins: [] } }),
  ]
}

/* ---------- lời nhắc = tác vụ có hành động "Nhắc bằng lời" ---------- */
export const isReminder = (j) => j.action.type === 'say'
export const SOURCES = {
  manual: { label: 'Tạo tay', icon: 'edit', cls: 'badge-off' },
  calendar: { label: 'Từ Google Calendar', icon: 'calendar', cls: 'badge-ai' },
  voice: { label: 'Tạo bằng giọng nói', icon: 'mic', cls: 'badge-primary' },
}
// Lặp lại kiểu đơn giản dùng trong form lời nhắc
export const SIMPLE_REPEAT = [
  { key: 'none', label: 'Một lần' },
  { key: 'daily', label: 'Hằng ngày' },
  { key: 'weekdays', label: 'Thứ 2 – Thứ 6' },
  { key: 'weekly', label: 'Hằng tuần' },
]
export function simpleRepeatOf(t) {
  if (t.type === 'once') return 'none'
  if (t.type === 'repeat' && t.freq === 'daily') return 'daily'
  if (t.type === 'repeat' && t.freq === 'weekly' && t.days?.length === 5 && [1, 2, 3, 4, 5].every((d) => t.days.includes(d))) return 'weekdays'
  if (t.type === 'repeat' && t.freq === 'weekly' && t.days?.length === 1) return 'weekly'
  return null // lịch phức tạp, chỉ sửa trong trình soạn đầy đủ
}
export function triggerFromSimple(rep, date, time, base) {
  const dow = new Date(`${date}T${time}`).getDay()
  if (rep === 'none') return { ...base, type: 'once', date, time, deleteAfter: true }
  if (rep === 'daily') return { ...base, type: 'repeat', freq: 'daily', date, time }
  if (rep === 'weekdays') return { ...base, type: 'repeat', freq: 'weekly', days: [1, 2, 3, 4, 5], date, time }
  return { ...base, type: 'repeat', freq: 'weekly', days: [isNaN(dow) ? 1 : dow], date, time }
}
export function newReminder(robotId) {
  const j = newJob(robotId)
  return { ...j, name: '', source: 'manual', trigger: { ...j.trigger, type: 'once', time: '08:00' }, action: { ...j.action, type: 'say' } }
}
// Chuyển dữ liệu "Lời nhắc" cũ sang tác vụ hẹn giờ
export function remindersToJobs(reminders = []) {
  return reminders.map((r) => {
    const d = new Date(r.time)
    const date = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; const time = `${pad(d.getHours())}:${pad(d.getMinutes())}`
    const j = newJob(r.robotId)
    return { ...j, id: 'n' + String(r.id).replace(/\W/g, '').slice(0, 8), name: r.text, source: r.source || 'manual',
      trigger: triggerFromSimple(r.repeat || 'none', date, time, j.trigger), action: { ...j.action, type: 'say', text: r.text, say: r.say || '' } }
  })
}
