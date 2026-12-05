import { useEffect } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { BarChart, LineChart } from '../components/ui.jsx'
import { dayLabels, fmtVnd, relTime, useStore } from '../data/store.jsx'
import { WithRobot } from './AppLayout.jsx'
import { Conversations, Memory, Personality } from './RobotDetail.jsx'
import { Providers, RobotSettings } from './RobotDetail2.jsx'
import Simulator from './Simulator.jsx'

function Head({ title, desc, children }) {
  return (
    <div className="page-head">
      <div><h1>{title}</h1>{desc && <p>{desc}</p>}</div>
      {children}
    </div>
  )
}

function OfflineNote({ robot }) {
  if (robot.status !== 'offline') return null
  return <div className="callout warn"><Icon name="wifiOff" /><div><b>{robot.name} đang ngoại tuyến</b> từ {relTime(robot.lastSeen)}. Thay đổi vẫn được lưu và gửi xuống robot khi robot kết nối lại.</div></div>
}

export function TestOnWebPage() {
  return <WithRobot>{(robot) => <Simulator key={robot.id} embedded robotId={robot.id} />}</WithRobot>
}

export function PersonalityPage() {
  return (
    <WithRobot>{(robot) => (
      <div className="section">
        <Head title={`Tính cách của ${robot.name}`} desc="Chọn một mẫu rồi tinh chỉnh tên, cách xưng hô, giọng nói và mô tả cho thật giống ý bạn." />
        <OfflineNote robot={robot} />
        <Personality key={robot.id} robot={robot} />
        <div className="section" style={{ marginTop: 8 }}>
          <h2 style={{ fontSize: 20 }}>Thiết bị</h2>
          <RobotSettings key={robot.id} robot={robot} />
        </div>
      </div>
    )}</WithRobot>
  )
}

export function MemoryPage() {
  return (
    <WithRobot>{(robot) => (
      <div className="section">
        <Head title={`Những điều ${robot.name} nhớ về bạn`} desc={`${robot.memories.length} điều · robot tự ghi nhớ khi trò chuyện, bạn có thể sửa hoặc xóa.`} />
        <Memory key={robot.id} robot={robot} />
      </div>
    )}</WithRobot>
  )
}

export function HistoryPage() {
  const { conv } = useParams()
  return (
    <WithRobot>{(robot) => {
      const labels = dayLabels()
      const lat = robot.latencyByDay.filter(Boolean)
      return (
        <div className="section">
          <Head title="Lịch sử hội thoại" desc={`${robot.name} · 7 ngày gần nhất`} />
          <div className="card kpi-strip">
            <div><span>Lượt trò chuyện hôm nay</span><b className="num">{robot.todayChats}</b><small>{robot.weekChats} lượt trong 7 ngày</small></div>
            <div><span>Độ trễ trung bình mỗi lượt</span><b className="num">{robot.avgLatency ? `${robot.avgLatency.toLocaleString('vi-VN')} ms` : '—'}</b><small>{robot.avgLatency ? (robot.avgLatency < 1500 ? 'Nhanh · mục tiêu dưới 1.500 ms' : 'Hơi chậm · mục tiêu dưới 1.500 ms') : 'Chưa có dữ liệu'}</small></div>
            <div><span>Chi phí ước tính tháng này</span><b className="num">{fmtVnd(robot.cost)}</b><small>Theo nhà cung cấp AI đang dùng</small></div>
          </div>
          <div className="grid-2">
            <div className="card">
              <div className="card-title"><h3>Độ trễ trung bình theo ngày</h3><span className="spacer" /><span className="small muted">ms</span></div>
              {lat.length > 1 ? <LineChart data={lat} labels={labels.slice(-lat.length)} height={150} unit=" ms" ariaLabel={`Độ trễ trung bình 7 ngày: ${lat.join(', ')} mili giây`} /> : <p className="muted">Chưa đủ dữ liệu.</p>}
            </div>
            <div className="card">
              <div className="card-title"><h3>Lượt trò chuyện theo ngày</h3></div>
              <BarChart data={robot.chatsByDay} labels={labels} height={150} ariaLabel={`Lượt trò chuyện 7 ngày: ${robot.chatsByDay.join(', ')}`} />
            </div>
          </div>
          <Conversations key={robot.id} robot={robot} convId={conv} />
        </div>
      )
    }}</WithRobot>
  )
}

export function ProvidersPage() {
  return (
    <WithRobot>{(robot) => (
      <div className="section">
        <Head title="Nhà cung cấp AI" desc={`Robot dùng ba dịch vụ: nghe (STT), suy nghĩ (LLM) và nói (TTS). Đây là cấu hình cho ${robot.name}.`} />
        <Providers key={robot.id} robot={robot} />
      </div>
    )}</WithRobot>
  )
}

// Đường dẫn cũ /app/robot/:id/:tab → chọn robot rồi chuyển sang trang mới.
const TAB_TO = { 'tong-quan': '/app/lich-su', 'tinh-cach': '/app/tinh-cach', 'tri-nho': '/app/tri-nho', 'hoi-thoai': '/app/lich-su', plugin: '/app/plugin', 'tich-hop': '/app/plugin', 'nha-cung-cap': '/app/nha-cung-cap', 'cai-dat': '/app/tinh-cach' }
export function LegacyRobotRedirect() {
  const { id, tab = 'tong-quan', sub } = useParams()
  const { state, setCurrentRobot } = useStore()
  const exists = state.robots.some((r) => r.id === id)
  const cur = state.currentRobotId
  useEffect(() => { if (exists && cur !== id) setCurrentRobot(id) }, [exists, id, cur, setCurrentRobot])
  if (!exists) return <Navigate to="/app/robot" replace />
  const base = TAB_TO[tab] || '/app/lich-su'
  return <Navigate to={tab === 'hoi-thoai' && sub ? `${base}/${sub}` : base} replace />
}

