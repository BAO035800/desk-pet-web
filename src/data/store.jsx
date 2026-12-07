import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { newEntry, seedPlugins } from './plugins.js'
import { remindersToJobs, seedAutomations } from './automations.js'

const KEY = 'mochi.state.v1'
const uid = () => Math.random().toString(36).slice(2, 10)
const ago = (min) => new Date(Date.now() - min * 60000).toISOString()
const at = (dayOffset, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + dayOffset); d.setHours(h, m, 0, 0); return d.toISOString() }

export const PRESETS = {
  playful: { label: 'Tinh nghịch', desc: 'Lém lỉnh, hay trêu nhẹ chủ, thích dùng từ cảm thán và kể chuyện vui ngắn. Luôn tích cực nhưng không lố.' },
  gentle: { label: 'Hiền lành', desc: 'Nhẹ nhàng, ân cần, hay hỏi han sức khỏe và tâm trạng. Nói chậm rãi, dùng từ ngữ ấm áp.' },
  serious: { label: 'Nghiêm túc', desc: 'Ngắn gọn, chính xác, tập trung vào công việc và lịch trình. Không đùa trừ khi được hỏi.' },
  funny: { label: 'Hài hước', desc: 'Thích chơi chữ, đùa duyên, phản ứng hài hước với mọi chuyện nhưng vẫn trả lời đúng trọng tâm.' },
}
export const VOICES = [
  { id: 'vi-north-f', label: 'Bắc – Nữ trẻ (Ngọc)' },
  { id: 'vi-north-m', label: 'Bắc – Nam ấm (Minh)' },
  { id: 'vi-south-f', label: 'Nam – Nữ trong (Lan)' },
  { id: 'vi-central-f', label: 'Trung – Nữ nhẹ (Hà)' },
]
export const PROVIDERS = {
  stt: { system: ['Mặc định của hệ thống'], openai: ['whisper-1', 'gpt-4o-mini-transcribe'], groq: ['whisper-large-v3-turbo'], gemini: ['gemini-2.5-flash'] },
  llm: { system: ['Mặc định của hệ thống'], openai: ['gpt-4.1-mini', 'gpt-4o'], claude: ['claude-haiku-5-5', 'claude-sonnet-5-5'], gemini: ['gemini-2.5-flash', 'gemini-2.5-pro'], groq: ['llama-3.3-70b-versatile'] },
  tts: { system: ['Mặc định của hệ thống'], openai: ['gpt-4o-mini-tts', 'tts-1'], gemini: ['gemini-2.5-flash-tts'] },
}
export const PROVIDER_NAMES = { system: 'Mặc định của hệ thống', openai: 'OpenAI', claude: 'Claude', gemini: 'Gemini', groq: 'Groq' }
export const MEMORY_GROUPS = ['Sở thích', 'Thông tin cá nhân', 'Sự kiện', 'Khác']

function lat(base) {
  const j = (n) => Math.round(n * (0.8 + Math.random() * 0.4))
  return { vad: j(220), stt: j(base * 0.28), llm: j(base * 0.42), tts: j(base * 0.18) }
}

function seedConversations() {
  return [
    {
      id: 'c1', date: ago(18), title: 'Hỏi lịch chiều nay',
      turns: [
        { role: 'user', text: 'Mochi ơi, chiều nay tớ có lịch gì không?' },
        { role: 'bot', text: 'Có nè! 3 giờ chiều cậu có buổi họp nhóm khóa luận, 5 giờ đi đón em. Tớ nhắc trước 15 phút nha.', emotion: 'happy', lat: lat(1300) },
        { role: 'user', text: 'Ok, nhắc tớ mang laptop nhé.' },
        { role: 'bot', text: 'Ghi nhớ rồi! Lúc nhắc họp tớ sẽ nói thêm câu "nhớ mang laptop" luôn.', emotion: 'happy', lat: lat(1150) },
      ],
    },
    {
      id: 'c2', date: ago(140), title: 'Trò chuyện buổi trưa',
      turns: [
        { role: 'user', text: 'Hôm nay mệt quá.' },
        { role: 'bot', text: 'Ôi, thương cậu ghê. Hay nghỉ 10 phút uống ly cà phê sữa cậu thích đi, tớ canh giờ cho.', emotion: 'sad', lat: lat(1700) },
        { role: 'user', text: 'Ý hay đấy, đặt hẹn 10 phút đi.' },
        { role: 'bot', text: 'Đã hẹn! 10 phút nữa tớ gọi cậu dậy nha.', emotion: 'happy', lat: lat(1250) },
      ],
    },
    {
      id: 'c3', date: ago(60 * 9), title: 'Thời tiết buổi sáng',
      turns: [
        { role: 'user', text: 'Hôm nay có mưa không?' },
        { role: 'bot', text: 'Hà Nội hôm nay 19 đến 24 độ, chiều có thể mưa nhỏ. Cậu mang theo áo mưa cho chắc nhé!', emotion: 'neutral', lat: lat(2100) },
      ],
    },
    {
      id: 'c4', date: ago(60 * 26), title: 'Tóm tắt email',
      turns: [
        { role: 'user', text: 'Có email nào quan trọng không?' },
        { role: 'bot', text: 'Có 2 email: thầy hướng dẫn hẹn gặp thứ Năm, và thông báo đóng học phí trước ngày 10. Cậu muốn tớ đặt lời nhắc không?', emotion: 'surprised', lat: lat(2700) },
        { role: 'user', text: 'Có, nhắc học phí giúp tớ.' },
        { role: 'bot', text: 'Xong! Tớ sẽ nhắc vào 8 giờ sáng ngày 8.', emotion: 'happy', lat: lat(1400) },
      ],
    },
    {
      id: 'c5', date: ago(60 * 50), title: 'Kể chuyện cười',
      turns: [
        { role: 'user', text: 'Kể chuyện cười đi.' },
        { role: 'bot', text: 'Tại sao robot không bao giờ hoảng? Vì tụi tớ luôn giữ được... bình tĩnh điện! Hihi.', emotion: 'happy', lat: lat(1200) },
      ],
    },
  ]
}

function seed() {
  const days7 = [14, 22, 18, 25, 19, 31, 27]
  return {
    user: null,
    theme: 'light',
    robots: [
      {
        id: 'r1', name: 'Mochi', status: 'online', face: 'happy', firmware: 'v0.4.2', lastSeen: ago(1), lastChat: ago(18),
        todayChats: 27, weekChats: days7.reduce((a, b) => a + b, 0), avgLatency: 1480, cost: 38500,
        chatsByDay: days7, latencyByDay: [1620, 1580, 1710, 1490, 1450, 1520, 1480],
        personality: { name: 'Mochi', selfCall: 'tớ', ownerCall: 'cậu', preset: 'playful', description: PRESETS.playful.desc, voice: 'vi-north-f', length: 'short' },
        memories: [
          { id: uid(), text: 'Chủ thích uống cà phê sữa', group: 'Sở thích', date: ago(60 * 24 * 3), convId: 'c2' },
          { id: uid(), text: 'Chủ đang làm khóa luận tốt nghiệp về nền tảng robot đồng hành AI', group: 'Thông tin cá nhân', date: ago(60 * 24 * 6), convId: 'c1' },
          { id: uid(), text: 'Họp nhóm khóa luận vào chiều thứ Ba hằng tuần', group: 'Sự kiện', date: ago(60 * 24 * 1), convId: 'c1' },
          { id: uid(), text: 'Chủ hay đi đón em lúc 5 giờ chiều', group: 'Thông tin cá nhân', date: ago(60 * 24 * 2), convId: 'c1' },
          { id: uid(), text: 'Thích nghe chuyện cười ngắn trước khi ngủ', group: 'Sở thích', date: ago(60 * 24 * 4), convId: 'c5' },
          { id: uid(), text: 'Hạn đóng học phí trước ngày 10', group: 'Sự kiện', date: ago(60 * 26), convId: 'c4' },
          { id: uid(), text: 'Sống ở Hà Nội', group: 'Thông tin cá nhân', date: ago(60 * 24 * 9), convId: 'c3' },
        ],
        conversations: seedConversations(),
        plugins: {
          calendar: { connected: true, enabled: true, account: 'ban@gmail.com', remindBefore: 15 },
          gmail: { connected: false, enabled: false, account: '', mode: 'important', senders: '', digestTime: '08:00' },
          weather: { connected: true, enabled: true, location: 'Hà Nội', time: '07:00' },
          notion: { connected: false, enabled: false, account: '', page: 'Ghi chú nhanh', search: true, quiet: true },
          todoist: { connected: false, enabled: false, account: '', project: 'Hộp thư đến', overdueTime: '20:00', quiet: true },
        },
        providers: {
          stt: { provider: 'groq', model: 'whisper-large-v3-turbo', key: 'gsk_live_demo_7a91c2d4e5f61234', test: null },
          llm: { provider: 'openai', model: 'gpt-4.1-mini', key: 'sk-proj-demo9f8e7d6c5b4a1234', test: null },
          tts: { provider: 'system', model: 'Mặc định của hệ thống', key: '', test: null },
        },
        settings: { quietOn: true, quietFrom: '22:30', quietTo: '07:00' },
      },
      {
        id: 'r2', name: 'Bơ', status: 'offline', face: 'sleepy', firmware: 'v0.4.0', lastSeen: ago(60 * 30), lastChat: ago(60 * 31),
        todayChats: 0, weekChats: 41, avgLatency: 1890, cost: 12000,
        chatsByDay: [9, 7, 6, 8, 5, 6, 0], latencyByDay: [1910, 1850, 1990, 1870, 1820, 1900, 0],
        personality: { name: 'Bơ', selfCall: 'Bơ', ownerCall: 'chị', preset: 'gentle', description: PRESETS.gentle.desc, voice: 'vi-central-f', length: 'short' },
        memories: [{ id: uid(), text: 'Mẹ thích trồng cây sen đá', group: 'Sở thích', date: ago(60 * 24 * 5), convId: null }],
        conversations: [],
        plugins: {
          calendar: { connected: false, enabled: false, account: '', remindBefore: 10 },
          gmail: { connected: false, enabled: false, account: '', mode: 'important', senders: '', digestTime: '08:00' },
          weather: { connected: true, enabled: true, location: 'TP. Hồ Chí Minh', time: '06:30' },
          notion: { connected: false, enabled: false, account: '', page: 'Ghi chú nhanh', search: true, quiet: true },
          todoist: { connected: false, enabled: false, account: '', project: 'Hộp thư đến', overdueTime: '20:00', quiet: true },
        },
        providers: {
          stt: { provider: 'system', model: 'Mặc định của hệ thống', key: '', test: null },
          llm: { provider: 'system', model: 'Mặc định của hệ thống', key: '', test: null },
          tts: { provider: 'system', model: 'Mặc định của hệ thống', key: '', test: null },
        },
        settings: { quietOn: false, quietFrom: '22:00', quietTo: '06:30' },
      },
    ],
    reminders: [
      { id: uid(), robotId: 'r1', text: 'Họp nhóm khóa luận', time: at(0, 15, 0), repeat: 'weekly', say: 'Cậu ơi, 15 phút nữa họp nhóm khóa luận, nhớ mang laptop nha!', source: 'calendar' },
      { id: uid(), robotId: 'r1', text: 'Đi đón em', time: at(0, 17, 0), repeat: 'weekdays', say: 'Đến giờ đi đón em rồi cậu ơi!', source: 'manual' },
      { id: uid(), robotId: 'r1', text: 'Uống nước', time: at(1, 10, 0), repeat: 'daily', say: 'Uống một ly nước đi cậu, giữ sức khỏe nè.', source: 'voice' },
      { id: uid(), robotId: 'r1', text: 'Gặp thầy hướng dẫn', time: at(2, 9, 30), repeat: 'none', say: 'Hôm nay cậu gặp thầy hướng dẫn lúc 9 rưỡi đó.', source: 'calendar' },
      { id: uid(), robotId: 'r1', text: 'Đóng học phí', time: at(4, 8, 0), repeat: 'none', say: 'Nhớ đóng học phí trước ngày 10 nha cậu.', source: 'voice' },
      { id: uid(), robotId: 'r2', text: 'Tưới cây', time: at(3, 18, 0), repeat: 'weekly', say: 'Mẹ ơi, tưới cây sen đá thôi!', source: 'manual' },
    ],
  }
}

const withPlugins = (s0) => {
  let s = s0.plugins ? s0 : { ...s0, plugins: seedPlugins(s0.robots) }
  if (!s.automations) s = { ...s, automations: seedAutomations(s.robots) }
  // Lời nhắc đã gộp vào Hẹn giờ: chuyển dữ liệu cũ một lần
  if (s.reminders?.length) s = { ...s, automations: [...remindersToJobs(s.reminders), ...s.automations], reminders: [] }
  if (!s.robots.some((r) => r.id === s.currentRobotId)) s = { ...s, currentRobotId: s.robots[0]?.id || null }
  return s
}

function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.robots) return withPlugins(s) } catch (e) { /* ignore */ }
  return withPlugins(seed())
}

const Ctx = createContext(null)

export function StoreProvider({ children }) {
  const [state, setState] = useState(load)
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch (e) { /* ignore */ } }, [state])
  useEffect(() => {
    document.documentElement.dataset.theme = state.theme
    try { localStorage.setItem('mochi.theme', state.theme) } catch (e) { /* ignore */ }
  }, [state.theme])

  const updateRobot = useCallback((id, fn) => setState((s) => ({ ...s, robots: s.robots.map((r) => (r.id === id ? (typeof fn === 'function' ? fn(r) : { ...r, ...fn }) : r)) })), [])

  const api = useMemo(() => ({
    state,
    setTheme: (theme) => setState((s) => ({ ...s, theme })),
    login: (user) => setState((s) => ({ ...s, user })),
    logout: () => setState((s) => ({ ...s, user: null })),
    updateUser: (patch) => setState((s) => ({ ...s, user: { ...s.user, ...patch } })),
    resetDemo: () => setState((s) => ({ ...withPlugins(seed()), user: s.user, theme: s.theme })),
    updateRobot,
    addRobot: ({ name, preset }) => {
      const id = 'r' + uid()
      const base = seed().robots[1]
      const robot = {
        ...base, id, name, status: 'online', face: 'happy', firmware: 'v0.4.2', lastSeen: new Date().toISOString(), lastChat: null,
        todayChats: 0, weekChats: 0, avgLatency: 0, cost: 0, chatsByDay: [0, 0, 0, 0, 0, 0, 0], latencyByDay: [0, 0, 0, 0, 0, 0, 0],
        personality: { ...base.personality, name, selfCall: 'tớ', ownerCall: 'cậu', preset, description: PRESETS[preset].desc, voice: 'vi-north-f' },
        memories: [], conversations: [],
      }
      setState((s) => ({ ...s, robots: [...s.robots, robot], currentRobotId: id }))
      return id
    },
    removeRobot: (id) => setState((s) => ({
      ...s, robots: s.robots.filter((r) => r.id !== id), reminders: s.reminders.filter((x) => x.robotId !== id),
      currentRobotId: s.currentRobotId === id ? (s.robots.find((r) => r.id !== id)?.id || null) : s.currentRobotId,
      automations: s.automations.map((j) => ({ ...j, robots: j.robots.filter((r) => r !== id) })),
      plugins: { ...s.plugins, entries: Object.fromEntries(Object.entries(s.plugins.entries).map(([k, e]) => [k, { ...e, robots: e.robots.filter((r) => r !== id) }])) },
    })),
    setCurrentRobot: (id) => setState((s) => ({ ...s, currentRobotId: id })),
    saveJob: (job) => setState((s) => ({ ...s, automations: s.automations.some((j) => j.id === job.id) ? s.automations.map((j) => (j.id === job.id ? job : j)) : [job, ...s.automations] })),
    removeJob: (id) => setState((s) => ({ ...s, automations: s.automations.filter((j) => j.id !== id) })),
    updateJob: (id, patch) => setState((s) => ({ ...s, automations: s.automations.map((j) => (j.id === id ? { ...j, ...patch } : j)) })),
    addRun: (id, run) => setState((s) => ({ ...s, automations: s.automations.map((j) => (j.id === id ? { ...j, runs: [run, ...j.runs].slice(0, 20) } : j)) })),
    updatePlugin: (pid, fn) => setState((s) => ({ ...s, plugins: { ...s.plugins, entries: { ...s.plugins.entries, [pid]: typeof fn === 'function' ? fn(s.plugins.entries[pid]) : { ...s.plugins.entries[pid], ...fn } } } })),
    installPlugin: (m, patch = {}) => setState((s) => ({
      ...s,
      plugins: {
        installed: s.plugins.installed.includes(m.id) ? s.plugins.installed : [...s.plugins.installed, m.id],
        custom: m.source === 'custom' ? [...s.plugins.custom.filter((x) => x.id !== m.id), m] : s.plugins.custom,
        entries: { ...s.plugins.entries, [m.id]: s.plugins.entries[m.id] || newEntry(m, { robots: s.robots.slice(0, 1).map((r) => r.id), ...patch }) },
      },
    })),
    uninstallPlugin: (pid) => setState((s) => {
      const entries = { ...s.plugins.entries }; delete entries[pid]
      return { ...s, plugins: { installed: s.plugins.installed.filter((x) => x !== pid), custom: s.plugins.custom.filter((x) => x.id !== pid), entries } }
    }),
    saveReminder: (rem) => setState((s) => ({ ...s, reminders: rem.id && s.reminders.some((x) => x.id === rem.id) ? s.reminders.map((x) => (x.id === rem.id ? rem : x)) : [...s.reminders, { ...rem, id: uid() }] })),
    deleteReminder: (id) => setState((s) => ({ ...s, reminders: s.reminders.filter((x) => x.id !== id) })),
    uid,
  }), [state, updateRobot])

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>
}

export const useStore = () => useContext(Ctx)

/* ---------- formatting ---------- */
export function relTime(iso) {
  if (!iso) return 'Chưa có'
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 1) return 'Vừa xong'
  if (m < 60) return `${m} phút trước`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} giờ trước`
  const d = Math.round(h / 24)
  return `${d} ngày trước`
}
export const fmtDate = (iso) => new Date(iso).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
export const fmtTime = (iso) => new Date(iso).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
export const fmtVnd = (n) => `${n.toLocaleString('vi-VN')} ₫`
export const dayLabels = () => {
  const names = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']
  return Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return i === 6 ? 'Nay' : names[d.getDay()] })
}
export const maskKey = (k) => (k ? `${k.slice(0, 3)}••••${k.slice(-4)}` : '')
