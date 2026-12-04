// Hệ thống plugin kiểu OpenClaw: mỗi plugin là một manifest khai báo
// cách xác thực, schema cấu hình và danh sách công cụ robot có thể gọi.
// Cấu hình người dùng nằm ở state.plugins.entries[<id>], tương ứng plugins.entries.<id> trong JSON.

export const SOURCES = {
  official: { label: 'Chính thức', cls: 'badge-ok' },
  community: { label: 'Cộng đồng', cls: 'badge-warn' },
  custom: { label: 'Tự thêm', cls: 'badge-off' },
}

export const CATEGORIES = [
  { key: 'all', label: 'Tất cả' },
  { key: 'productivity', label: 'Năng suất' },
  { key: 'info', label: 'Thông tin' },
  { key: 'fun', label: 'Giải trí' },
]

const f = (key, kind, label, extra = {}) => ({ key, kind, label, ...extra })
const t = (name, kind, desc) => ({ name, kind, desc })

export const CATALOG = [
  {
    id: 'google-calendar', name: 'Google Calendar', mono: '31', tint: '#E7EFFD', ink: '#1D4FA8', version: '1.3.0', author: 'Nhóm Mochi', source: 'official', category: 'productivity',
    desc: 'Nhắc lịch hẹn, cuộc họp trước giờ diễn ra và thêm sự kiện bằng giọng nói.',
    auth: { type: 'oauth', provider: 'Google' },
    perms: ['Đọc lịch và sự kiện', 'Tạo sự kiện mới khi bạn yêu cầu'],
    data: 'Tiêu đề, thời gian và địa điểm của sự kiện sắp tới. Mô tả chi tiết và người tham dự không được gửi cho mô hình AI.',
    config: [
      f('remindBefore', 'select', 'Nhắc trước sự kiện', { options: ['5 phút', '10 phút', '15 phút', '30 phút', '1 giờ'], default: '15 phút', help: 'Robot nói lời nhắc trước giờ bắt đầu.' }),
      f('calendars', 'text', 'Lịch được dùng', { default: 'Cá nhân', placeholder: 'Cá nhân, Công việc', help: 'Tên lịch, cách nhau bằng dấu phẩy.' }),
      f('morningDigest', 'time', 'Tóm tắt lịch buổi sáng', { default: '07:30', help: 'Để trống nếu không cần.' }),
      f('quietHours', 'bool', 'Tôn trọng giờ yên lặng', { default: true, help: 'Không chủ động nhắc trong giờ yên lặng của robot.' }),
    ],
    tools: [t('calendar.list_events', 'read', 'Liệt kê sự kiện trong một khoảng thời gian'), t('calendar.next_event', 'read', 'Lấy sự kiện sắp diễn ra'), t('calendar.create_event', 'write', 'Tạo sự kiện mới theo lời bạn nói')],
  },
  {
    id: 'gmail', name: 'Gmail', mono: 'M', tint: '#FCE8E6', ink: '#B3261E', version: '1.1.2', author: 'Nhóm Mochi', source: 'official', category: 'productivity',
    desc: 'Tóm tắt email quan trọng, báo khi có thư từ người bạn chọn.',
    auth: { type: 'oauth', provider: 'Google' },
    perms: ['Chỉ đọc email', 'Không gửi, xóa hay đánh dấu email'],
    data: 'Tiêu đề, người gửi và đoạn đầu email (tối đa 500 ký tự) của các thư đã lọc. Tệp đính kèm không bao giờ được gửi.',
    config: [
      f('mode', 'select', 'Robot báo khi có', { options: ['Email quan trọng', 'Thư từ người gửi được chọn'], default: 'Email quan trọng' }),
      f('senders', 'text', 'Người gửi được chọn', { default: '', placeholder: 'thay.huong@daihoc.edu.vn, me@gmail.com', help: 'Dùng khi chọn “Thư từ người gửi được chọn”.' }),
      f('digestTime', 'time', 'Giờ tóm tắt hằng ngày', { default: '08:00' }),
      f('quietHours', 'bool', 'Tôn trọng giờ yên lặng', { default: true }),
    ],
    tools: [t('gmail.list_important', 'read', 'Lấy danh sách thư quan trọng chưa đọc'), t('gmail.summarize', 'read', 'Tóm tắt một thư')],
  },
  {
    id: 'weather', name: 'Thời tiết', mono: '°C', tint: '#FFF3D6', ink: '#7A4F00', version: '2.0.1', author: 'Nhóm Mochi', source: 'official', category: 'info',
    desc: 'Báo thời tiết buổi sáng, nhắc mang ô và cảnh báo nắng nóng.',
    auth: { type: 'none', note: 'Dữ liệu lấy từ dịch vụ thời tiết công khai, không cần tài khoản.' },
    perms: ['Dùng thành phố bạn nhập, không dùng GPS'],
    data: 'Tên thành phố và số liệu thời tiết. Không có dữ liệu cá nhân nào khác.',
    config: [
      f('city', 'text', 'Thành phố', { default: 'Hà Nội', required: true, placeholder: 'Hà Nội' }),
      f('units', 'select', 'Đơn vị nhiệt độ', { options: ['°C', '°F'], default: '°C' }),
      f('morningTime', 'time', 'Giờ báo buổi sáng', { default: '07:00' }),
      f('rainAlert', 'bool', 'Nhắc mang ô khi có mưa', { default: true, help: 'Khi khả năng mưa trên 60%.' }),
    ],
    tools: [t('weather.forecast', 'read', 'Dự báo theo giờ và theo ngày')],
  },
  {
    id: 'todoist', name: 'Todoist', mono: 'T', tint: '#FFEDE6', ink: '#9E3A1B', version: '0.9.4', author: 'cộng đồng', source: 'community', category: 'productivity',
    desc: 'Thêm việc cần làm bằng giọng nói, nhắc việc sắp đến hạn và quá hạn.',
    auth: { type: 'key', label: 'API token Todoist', placeholder: 'Lấy ở Cài đặt › Tích hợp › Nhà phát triển' },
    perms: ['Xem công việc và dự án', 'Tạo, sửa và đánh dấu hoàn thành công việc'],
    data: 'Tên công việc, hạn chót và tên dự án. Ghi chú bên trong công việc không được gửi.',
    config: [
      f('project', 'text', 'Dự án mặc định', { default: '', placeholder: 'Hộp thư đến', help: 'Việc mới được thêm vào đây.' }),
      f('overdueTime', 'time', 'Giờ nhắc việc quá hạn', { default: '20:00' }),
      f('priorityOnly', 'bool', 'Chỉ nhắc việc ưu tiên cao', { default: false }),
    ],
    tools: [t('todo.list', 'read', 'Liệt kê việc hôm nay và quá hạn'), t('todo.add', 'write', 'Thêm việc mới'), t('todo.complete', 'write', 'Đánh dấu hoàn thành'), t('todo.delete', 'write', 'Xóa việc')],
  },
  {
    id: 'notion', name: 'Notion', mono: 'N', tint: '#EFEAE6', ink: '#221C18', version: '1.0.0', author: 'Nhóm Mochi', source: 'official', category: 'productivity',
    desc: 'Ghi chú nhanh bằng giọng nói vào trang bạn chọn, tìm lại ghi chú cũ.',
    auth: { type: 'oauth', provider: 'Notion' },
    perms: ['Chỉ đọc và ghi vào trang được chọn'],
    data: 'Nội dung bạn đọc cho robot ghi lại và tiêu đề các ghi chú khớp khi tìm kiếm.',
    config: [
      f('page', 'text', 'Trang lưu ghi chú nhanh', { default: 'Ghi chú nhanh', required: true }),
      f('search', 'bool', 'Cho phép tìm trong ghi chú cũ', { default: true }),
    ],
    tools: [t('notes.append', 'write', 'Thêm ghi chú vào trang đã chọn'), t('notes.search', 'read', 'Tìm ghi chú theo từ khóa')],
  },
  {
    id: 'spotify', name: 'Spotify', mono: 'S', tint: '#E3F5EA', ink: '#177245', version: '0.6.2', author: 'cộng đồng', source: 'community', category: 'fun',
    desc: 'Bật nhạc, chuyển bài và hỏi bài đang phát trên thiết bị của bạn.',
    auth: { type: 'oauth', provider: 'Spotify' },
    perms: ['Điều khiển phát nhạc', 'Xem bài đang phát'],
    data: 'Tên bài hát, nghệ sĩ và danh sách phát bạn yêu cầu.',
    config: [f('device', 'text', 'Thiết bị phát mặc định', { default: '', placeholder: 'Loa phòng khách' })],
    tools: [t('music.play', 'write', 'Phát bài hát hoặc danh sách phát'), t('music.next', 'write', 'Chuyển bài'), t('music.now_playing', 'read', 'Hỏi bài đang phát')],
  },
  {
    id: 'google-drive', name: 'Google Drive', mono: 'D', tint: '#E7EFFD', ink: '#1D4FA8', version: '1.0.3', author: 'Nhóm Mochi', source: 'official', category: 'productivity',
    desc: 'Tìm tài liệu theo tên và đọc tóm tắt nội dung tệp văn bản.',
    auth: { type: 'oauth', provider: 'Google' },
    perms: ['Đọc tên và nội dung tệp (chỉ đọc)'],
    data: 'Tên tệp và tối đa 2.000 ký tự đầu của tệp được chọn để tóm tắt.',
    config: [f('folder', 'text', 'Chỉ tìm trong thư mục', { default: '', placeholder: 'Để trống để tìm toàn bộ Drive' })],
    tools: [t('drive.search', 'read', 'Tìm tệp theo tên'), t('drive.summarize', 'read', 'Tóm tắt nội dung tệp')],
  },
  {
    id: 'news', name: 'Tin tức sáng', mono: 'Tn', tint: '#FCE8EF', ink: '#9C2456', version: '0.3.0', author: 'cộng đồng', source: 'community', category: 'info',
    desc: 'Đọc tiêu đề tin tức nổi bật theo chủ đề bạn quan tâm mỗi sáng.',
    auth: { type: 'none', note: 'Lấy tin từ nguồn RSS công khai.' },
    perms: ['Không cần quyền truy cập dữ liệu cá nhân'],
    data: 'Chủ đề bạn chọn và tiêu đề tin tức.',
    config: [f('topics', 'text', 'Chủ đề', { default: 'Công nghệ, Giáo dục', required: true }), f('time', 'time', 'Giờ đọc tin', { default: '07:15' })],
    tools: [t('news.headlines', 'read', 'Lấy tiêu đề tin nổi bật')],
  },
  {
    id: 'pomodoro', name: 'Pomodoro', mono: 'P', tint: '#FFEDE6', ink: '#9E3A1B', version: '1.0.0', author: 'Nhóm Mochi', source: 'official', category: 'productivity',
    desc: 'Đếm giờ tập trung, robot đổi biểu cảm và nhắc nghỉ giải lao.',
    auth: { type: 'none', note: 'Chạy ngay trên máy chủ, không cần tài khoản.' },
    perms: ['Không cần quyền truy cập dữ liệu cá nhân'],
    data: 'Không gửi dữ liệu nào ra ngoài.',
    config: [f('focus', 'number', 'Thời gian tập trung (phút)', { default: 25, required: true }), f('rest', 'number', 'Thời gian nghỉ (phút)', { default: 5 })],
    tools: [t('timer.start', 'write', 'Bắt đầu phiên tập trung'), t('timer.stop', 'write', 'Dừng phiên')],
  },
]

export const MANUAL_SOURCES = {
  mcp: { label: 'MCP server (URL)', field: 'URL máy chủ MCP', placeholder: 'https://n8n.example.com/mcp', hint: 'Máy chủ MCP qua HTTP. Robot dùng được các công cụ mà máy chủ khai báo.', auth: true },
  npm: { label: 'Gói npm', field: 'Tên gói', placeholder: 'npm:@cong-dong/plugin-lich-thi', hint: 'Gói plugin trên npm, có manifest khai báo công cụ và phần cài đặt.', auth: false },
  git: { label: 'Repo git', field: 'Địa chỉ repo', placeholder: 'git:github.com/ban/plugin@v1.0.0', hint: 'Cài từ một repo. Nên ghim theo tag hoặc commit để plugin không bị đổi ngầm.', auth: false },
  webhook: { label: 'Webhook', field: 'URL webhook', placeholder: 'https://n8n.example.com/webhook/robot', hint: 'Robot gửi yêu cầu POST tới URL của bạn khi gọi công cụ, hợp với n8n hoặc Zapier.', auth: true },
}

// Bản demo không gọi mạng thật: "khám phá" công cụ trả về danh sách mẫu theo nguồn.
export function discoverTools(kind) {
  if (kind === 'npm' || kind === 'git') return [t('plugin.run', 'write', 'Chạy hành động chính của plugin'), t('plugin.status', 'read', 'Xem trạng thái')]
  return [t('gui_tin_nhom', 'write', 'Gửi tin nhắn vào nhóm chat gia đình'), t('ghi_chi_tieu', 'write', 'Ghi một khoản chi tiêu vào bảng tính'), t('tao_viec_lap_lai', 'write', 'Tạo việc lặp lại hằng tuần')]
}

export function makeCustomManifest({ kind, location, name }) {
  const id = (name || 'plugin').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plugin'
  return {
    id: `${id}-${Math.random().toString(36).slice(2, 6)}`, name: name || 'Plugin tự thêm', mono: (name || 'Plugin').split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase(), tint: '#F4F0FB', ink: '#4B2FA8',
    version: kind === 'mcp' ? 'MCP' : kind === 'webhook' ? 'Webhook' : '0.1.0', author: 'Bạn', source: 'custom', category: 'productivity',
    desc: `Thêm thủ công từ ${MANUAL_SOURCES[kind].label.toLowerCase()}.`,
    auth: MANUAL_SOURCES[kind].auth ? { type: 'mcp', url: location } : { type: 'none', note: `Cài từ ${location}` },
    perms: ['Gọi các công cụ plugin khai báo'], data: 'Tham số mà robot truyền khi gọi công cụ.',
    config: [f('timeoutMs', 'number', 'Thời gian chờ tối đa (ms)', { default: 8000, help: 'Quá thời gian này robot báo lỗi.' }), f('speakResult', 'bool', 'Đọc kết quả trả về', { default: true })],
    tools: discoverTools(kind), location, kind,
  }
}

export const defaultConfig = (m) => Object.fromEntries(m.config.map((c) => [c.key, c.default ?? '']))

export function newEntry(m, patch = {}) {
  return { enabled: false, connected: m.auth.type === 'none', account: '', secret: '', headerName: 'Authorization', config: defaultConfig(m), toolsDeny: [], confirmWrite: true, robots: [], log: [], ...patch }
}

// Trạng thái hiển thị của một plugin đã cài.
export function pluginStatus(m, e) {
  if (!e.enabled) return { key: 'off', label: 'Đang tắt', cls: 'badge-off' }
  if (!e.connected) return { key: 'auth', label: m.auth.type === 'oauth' ? 'Chưa kết nối' : 'Thiếu khóa', cls: 'badge-err' }
  if (m.config.some((c) => c.required && (e.config[c.key] === '' || e.config[c.key] == null))) return { key: 'config', label: 'Cần cấu hình', cls: 'badge-warn' }
  if (!e.robots.length) return { key: 'norobot', label: 'Chưa gán robot', cls: 'badge-warn' }
  return { key: 'ok', label: 'Hoạt động', cls: 'badge-ok' }
}

export function entryJson(m, e) {
  const config = { ...e.config }
  if (m.auth.type === 'key') config.apiKey = e.secret ? '***' : ''
  if (m.auth.type === 'mcp') { config.url = m.auth.url; config.headers = { [e.headerName || 'Authorization']: e.secret ? '***' : '' } }
  return JSON.stringify({ plugins: { entries: { [m.id]: { enabled: e.enabled, config, tools: { allow: m.tools.filter((x) => !e.toolsDeny.includes(x.name)).map((x) => x.name) }, robots: e.robots } } } }, null, 2)
}

const ago = (min) => new Date(Date.now() - min * 60000).toISOString()

// Dữ liệu mẫu ban đầu. Đọc cấu hình tích hợp cũ (robot.plugins) nếu có để không mất cài đặt của người dùng.
export function seedPlugins(robots = []) {
  const byId = Object.fromEntries(CATALOG.map((m) => [m.id, m]))
  const old = (k) => robots.map((r) => ({ r, p: r.plugins?.[k] })).filter((x) => x.p)
  const pick = (k) => old(k).find((x) => x.p.connected)?.p
  const robotsWith = (k) => old(k).filter((x) => x.p.enabled).map((x) => x.r.id)
  const cal = pick('calendar'); const mail = pick('gmail'); const w = pick('weather')
  const entries = {
    'google-calendar': newEntry(byId['google-calendar'], {
      enabled: true, connected: true, account: cal?.account || 'ban@gmail.com', robots: robotsWith('calendar').length ? robotsWith('calendar') : robots.slice(0, 1).map((r) => r.id),
      config: { ...defaultConfig(byId['google-calendar']), remindBefore: `${cal?.remindBefore || 15} phút` },
      log: [{ fn: 'calendar.list_events', at: ago(40), robot: robots[0]?.id, ms: 230, ok: true }, { fn: 'calendar.create_event', at: ago(60 * 18), robot: robots[0]?.id, ms: 380, ok: true }],
    }),
    gmail: newEntry(byId.gmail, { enabled: !!mail, connected: !!mail, account: mail?.account || '', robots: robotsWith('gmail') }),
    weather: newEntry(byId.weather, {
      enabled: true, connected: true, robots: robots.map((r) => r.id),
      config: { ...defaultConfig(byId.weather), city: w?.location || 'Hà Nội', morningTime: w?.time || '07:00' },
      log: [{ fn: 'weather.forecast', at: ago(35), robot: robots[0]?.id, ms: 160, ok: true }],
    }),
    todoist: newEntry(byId.todoist, { enabled: false }),
  }
  return { installed: ['google-calendar', 'gmail', 'weather', 'todoist'], custom: [], entries }
}
