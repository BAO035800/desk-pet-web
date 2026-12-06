import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import RobotFace from '../components/RobotFace.jsx'
import { ConfirmDialog, Switch, useToast } from '../components/ui.jsx'
import { relTime, useStore } from '../data/store.jsx'
import { WithRobot } from './AppLayout.jsx'
import { Personality } from './RobotDetail.jsx'
import { BleRecoveryModal, ChangeWifiModal, RouterSwapModal } from './WifiFlows.jsx'

export const LATEST_FIRMWARE = 'v0.4.2'

// Cấu hình phần cứng mặc định cho robot chưa có (dữ liệu cũ).
export const deviceDefaults = (r) => ({
  wifi: r.id === 'r2' ? 'Nha-Tro-2.4G' : 'Nha-Minh-5G', signal: r.id === 'r2' ? -78 : -54,
  ip: `192.168.1.${20 + (r.id.charCodeAt(r.id.length - 1) % 60)}`, mac: `A4:CF:12:${r.id.slice(-2).toUpperCase().padStart(2, '0')}:7B:3E`,
  wakeOn: true, wakeWord: `${r.name} ơi`, sensitivity: 'medium', listenLight: true,
  autoUpdate: true,
})

const signalText = (dbm) => (dbm >= -60 ? 'Mạnh' : dbm >= -72 ? 'Trung bình' : 'Yếu')
const SENS = [['low', 'Thấp', 'Ít bị đánh thức nhầm'], ['medium', 'Vừa', 'Cân bằng'], ['high', 'Cao', 'Nghe được từ xa hơn']]

function Section({ title, desc, children, right }) {
  return (
    <section className="card section">
      <div className="row wrap" style={{ alignItems: 'flex-start' }}>
        <div style={{ flex: 1, minWidth: 220 }}><h3>{title}</h3>{desc && <p className="small muted" style={{ marginTop: 4 }}>{desc}</p>}</div>
        {right}
      </div>
      {children}
    </section>
  )
}


function DeviceSettings({ robot }) {
  const { updateRobot, removeRobot } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const off = robot.status === 'offline'
  const init = () => ({ name: robot.name, q: { ...robot.settings }, d: { ...deviceDefaults(robot), ...(robot.device || {}) } })
  const [f, setF] = useState(init)
  const [busy, setBusy] = useState(null) // 'restart' | 'update' | 'lost'
  const [progress, setProgress] = useState(0)
  const [confirm, setConfirm] = useState(null) // 'remove' | 'reset'
  const [wifiFlow, setWifiFlow] = useState(null) // 'change' | 'ble' | 'router'
  const applyWifi = (patch, extra = {}) => {
    setF((x) => ({ ...x, d: { ...x.d, ...patch } }))
    updateRobot(robot.id, (r) => ({ ...r, ...extra, device: { ...deviceDefaults(r), ...(r.device || {}), ...patch } }))
  }
  const loseWifi = () => {
    setBusy('lost'); toast(`${robot.name} mất Wi-Fi, đang thử lại (tua nhanh 30 giây)`, 'info')
    setTimeout(() => { setBusy(null); updateRobot(robot.id, { status: 'offline', lastSeen: new Date().toISOString() }); toast(`${robot.name} đã bật Bluetooth để cài lại Wi-Fi`, 'info') }, 2400)
  }
  const setD = (p) => setF((x) => ({ ...x, d: { ...x.d, ...p } }))
  const setQ = (p) => setF((x) => ({ ...x, q: { ...x.q, ...p } }))
  const dirty = JSON.stringify(f) !== JSON.stringify(init())
  const outdated = robot.firmware !== LATEST_FIRMWARE
  const code = `MC-${robot.id.slice(-4).toUpperCase()}`

  const save = () => {
    const name = f.name.trim() || robot.name
    updateRobot(robot.id, (r) => ({ ...r, name, personality: { ...r.personality, name }, settings: f.q, device: f.d }))
    toast(off ? `Đã lưu. Cài đặt sẽ gửi xuống ${name} khi robot kết nối lại.` : `Đã lưu và gửi xuống ${name}`)
  }
  const restart = () => { setBusy('restart'); setTimeout(() => { setBusy(null); toast(`${robot.name} đã khởi động lại`) }, 1800) }
  const update = () => {
    setBusy('update'); setProgress(0)
    let p = 0
    const t = setInterval(() => {
      p += 12; setProgress(Math.min(p, 100))
      if (p >= 100) { clearInterval(t); setBusy(null); updateRobot(robot.id, { firmware: LATEST_FIRMWARE }); toast(`Đã cập nhật firmware ${LATEST_FIRMWARE}`) }
    }, 350)
  }

  return (
    <div className="section">
      <div className="card row wrap" style={{ gap: 20 }}>
        <div style={{ padding: 12, borderRadius: 18, background: off ? 'var(--bg-2)' : '#1F1C1A' }}>
          <RobotFace expression={off ? 'disconnected' : busy === 'restart' ? 'sleepy' : robot.face} size={120} eyeColor={robot.eyeColor} />
        </div>
        <dl className="device-facts">
          <div><dt>Trạng thái</dt><dd><span className={`badge ${off ? 'badge-off' : 'badge-ok'}`}><span className="dot" />{off ? `Ngoại tuyến · ${relTime(robot.lastSeen).toLowerCase()}` : busy === 'restart' ? 'Đang khởi động lại…' : 'Trực tuyến'}</span></dd></div>
          <div><dt>Mã thiết bị</dt><dd className="mono">{code}</dd></div>
          <div><dt>Firmware</dt><dd className="row" style={{ gap: 6 }}><span className="mono">{robot.firmware}</span>{outdated && <span className="badge badge-warn" style={{ fontSize: 11 }}>Có bản mới</span>}</dd></div>
          <div><dt>Wi-Fi</dt><dd>{off ? '—' : `${f.d.wifi} · ${signalText(f.d.signal)}`}</dd></div>
        </dl>
        <button className="btn btn-secondary" onClick={restart} disabled={off || !!busy}><Icon name="refresh" size={16} />{busy === 'restart' ? 'Đang khởi động…' : 'Khởi động lại'}</button>
      </div>
      {off && (
        <div className="callout warn"><Icon name="wifiOff" /><div style={{ flex: 1 }}><b>{robot.name} đang ngoại tuyến.</b> Nếu robot mất Wi-Fi, nó sẽ bật Bluetooth và hiện mã kết nối trên màn hình. Đứng gần robot để cài lại Wi-Fi. Các cài đặt khác vẫn lưu được và sẽ gửi xuống khi robot online.
          <div style={{ marginTop: 10 }}><button className="btn btn-primary btn-sm" onClick={() => setWifiFlow('ble')}><Icon name="bluetooth" size={16} /> Kết nối lại qua Bluetooth</button></div></div></div>
      )}

      <div className="settings-grid">
        <div className="col" style={{ gap: 20 }}>
          <Section title="Tên robot" desc="Tên hiển thị trên web và là tên robot tự xưng khi giới thiệu.">
            <div className="field"><label htmlFor="dn">Tên robot</label><input id="dn" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
          </Section>

          <Section title="Micro và từ đánh thức" desc="Cách robot biết bạn đang gọi nó.">
            <label className="row check"><input type="checkbox" checked={f.d.wakeOn} onChange={(e) => setD({ wakeOn: e.target.checked })} />Gọi tên để bắt đầu nói (ngoài nút giữ để nói)</label>
            <div className="field" style={{ opacity: f.d.wakeOn ? 1 : 0.5 }}><label htmlFor="dw">Từ đánh thức</label><input id="dw" className="input" value={f.d.wakeWord} disabled={!f.d.wakeOn} onChange={(e) => setD({ wakeWord: e.target.value })} /><span className="hint">Nên dùng 2–3 âm tiết, dễ phân biệt với lời nói thường.</span></div>
            <div className="field"><span className="label" id="dsens">Độ nhạy micro</span>
              <div className="seg" role="radiogroup" aria-labelledby="dsens">
                {SENS.map(([k, l, h]) => <button key={k} type="button" role="radio" aria-checked={f.d.sensitivity === k} className={f.d.sensitivity === k ? 'on' : ''} title={h} onClick={() => setD({ sensitivity: k })}>{l}</button>)}
              </div>
              <span className="hint">{SENS.find((s) => s[0] === f.d.sensitivity)[2]}</span>
            </div>
            <label className="row check"><input type="checkbox" checked={f.d.listenLight} onChange={(e) => setD({ listenLight: e.target.checked })} />Hiện viền sáng khi robot đang nghe</label>
          </Section>
          <Section title="Giờ yên lặng" desc="Robot không chủ động nói (nhắc lịch, hẹn giờ, báo email) trong khoảng giờ này. Bạn vẫn gọi robot được." right={<Switch checked={f.q.quietOn} onChange={(v) => setQ({ quietOn: v })} label="Bật giờ yên lặng" />}>
            <div className="grid-2" style={{ opacity: f.q.quietOn ? 1 : 0.5 }}>
              <div className="field"><label htmlFor="qf">Từ</label><input id="qf" type="time" className="input" disabled={!f.q.quietOn} value={f.q.quietFrom} onChange={(e) => setQ({ quietFrom: e.target.value })} /></div>
              <div className="field"><label htmlFor="qt">Đến</label><input id="qt" type="time" className="input" disabled={!f.q.quietOn} value={f.q.quietTo} onChange={(e) => setQ({ quietTo: e.target.value })} /></div>
            </div>
          </Section>

        </div>

        <div className="col" style={{ gap: 20 }}>
          <Section title="Kết nối Wi-Fi" right={off
            ? <button className="btn btn-secondary btn-sm" onClick={() => setWifiFlow('ble')}><Icon name="bluetooth" size={16} /> Cài qua Bluetooth</button>
            : <button className="btn btn-secondary btn-sm" disabled={!!busy} onClick={() => setWifiFlow('change')}>Đổi Wi-Fi</button>}>
            <dl className="kv">
              <div><dt>Mạng</dt><dd>{f.d.wifi}</dd></div>
              <div><dt>Tín hiệu</dt><dd>{signalText(f.d.signal)} <span className="muted num">({f.d.signal} dBm)</span></dd></div>
              <div><dt>Địa chỉ IP</dt><dd className="mono">{off ? '—' : f.d.ip}</dd></div>
              <div><dt>MAC</dt><dd className="mono">{f.d.mac}</dd></div>
              <div><dt>Mạng dự phòng</dt><dd>{f.d.backupWifi || <span className="muted">Chưa có</span>}</dd></div>
            </dl>
            {f.d.signal < -72 && <p className="small" style={{ color: 'var(--warn)' }}>Tín hiệu yếu có thể làm robot trả lời chậm. Thử đặt robot gần bộ phát hơn.</p>}
            {!off && (
              <div className="row wrap demo-check" style={{ gap: 8 }}>
                <span style={{ flex: 1, minWidth: 140 }}>Thử tình huống</span>
                <button className="btn btn-ghost btn-sm" disabled={!!busy} onClick={loseWifi}><Icon name="wifiOff" size={16} /> {busy === 'lost' ? 'Đang thử lại…' : 'Mất Wi-Fi'}</button>
                {f.d.backupWifi && <button className="btn btn-ghost btn-sm" disabled={!!busy} onClick={() => setWifiFlow('router')}><Icon name="refresh" size={16} /> Router đổi</button>}
              </div>
            )}
          </Section>

          <Section title="Firmware" desc={outdated ? `Đang dùng ${robot.firmware}, đã có bản ${LATEST_FIRMWARE}.` : `Đang dùng bản mới nhất ${robot.firmware}.`}
            right={outdated && <button className="btn btn-primary btn-sm" disabled={off || !!busy} onClick={update}>{busy === 'update' ? 'Đang cập nhật…' : `Cập nhật ${LATEST_FIRMWARE}`}</button>}>
            {busy === 'update' && (
              <div className="col" style={{ gap: 6 }} role="status">
                <div style={{ height: 8, borderRadius: 4, background: 'var(--bg-2)', overflow: 'hidden' }}><div style={{ width: `${progress}%`, height: '100%', background: 'var(--primary)', transition: 'width .3s' }} /></div>
                <span className="small muted">Đang tải và cài đặt {progress}%. Đừng rút điện robot.</span>
              </div>
            )}
            <label className="row check"><input type="checkbox" checked={f.d.autoUpdate} onChange={(e) => setD({ autoUpdate: e.target.checked })} />Tự cập nhật vào giờ yên lặng</label>
          </Section>

          <section className="card danger-zone section">
            <h3 style={{ color: 'var(--err)' }}>Vùng nguy hiểm</h3>
            <div className="row wrap"><p className="small muted" style={{ flex: 1, minWidth: 200 }}>Xóa Wi-Fi và cài đặt trên robot, giữ trí nhớ và lịch sử trên tài khoản.</p><button className="btn btn-danger-ghost btn-sm" disabled={off} onClick={() => setConfirm('reset')}>Khôi phục cài đặt gốc</button></div>
            <div className="row wrap"><p className="small muted" style={{ flex: 1, minWidth: 200 }}>Gỡ {robot.name} khỏi tài khoản. Trí nhớ, lịch sử và lời nhắc của robot sẽ bị xóa.</p><button className="btn btn-danger btn-sm" onClick={() => setConfirm('remove')}><Icon name="trash" size={16} /> Gỡ robot</button></div>
          </section>
        </div>
      </div>

      {dirty && (
        <div className="save-bar" role="region" aria-label="Lưu thay đổi">
          <span className="small">Có thay đổi chưa lưu</span>
          <div className="spacer" />
          <button className="btn btn-ghost btn-sm" onClick={() => setF(init())}>Hoàn tác</button>
          <button className="btn btn-primary btn-sm" onClick={save}>Lưu cài đặt</button>
        </div>
      )}

      <ConfirmDialog open={confirm === 'remove'} onClose={() => setConfirm(null)} title={`Gỡ ${robot.name}?`} confirmText="Gỡ robot" requireText={robot.name} message="Thao tác này không thể hoàn tác. Robot sẽ quay về màn hình kích hoạt."
        onConfirm={() => { removeRobot(robot.id); toast(`Đã gỡ ${robot.name}`); nav('/app/robot') }} />
      <ConfirmDialog open={confirm === 'reset'} onClose={() => setConfirm(null)} title="Khôi phục cài đặt gốc?" confirmText="Khôi phục" message={`${robot.name} sẽ xóa Wi-Fi và cài đặt trên thiết bị rồi khởi động lại. Bạn cần kết nối Wi-Fi lại cho robot.`}
        onConfirm={() => { const d = deviceDefaults(robot); setF((x) => ({ ...x, d })); updateRobot(robot.id, { device: d }); restart() }} />
      <ChangeWifiModal open={wifiFlow === 'change'} onClose={() => setWifiFlow(null)} robot={robot} device={f.d} onDone={(p) => { applyWifi(p); toast(p.wifi ? `${robot.name} đã chuyển sang ${p.wifi}` : `Đã lưu ${p.backupWifi} làm mạng dự phòng`) }} />
      <RouterSwapModal open={wifiFlow === 'router'} onClose={() => setWifiFlow(null)} robot={robot} device={f.d} onDone={(p) => applyWifi(p)} />
      <BleRecoveryModal open={wifiFlow === 'ble'} onClose={() => setWifiFlow(null)} robot={robot} device={f.d} onDone={(p) => { applyWifi(p, { status: 'online', lastSeen: new Date().toISOString() }); toast(`${robot.name} đã online lại`) }} />
    </div>
  )
}

export default function RobotSettingsPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'tinh-cach' ? 'tinh-cach' : 'thiet-bi'
  return (
    <WithRobot>{(robot) => (
      <div className="section">
        <div className="page-head"><div><h1>Cài đặt {robot.name}</h1><p>Thiết bị và tính cách của robot đang chọn.</p></div></div>
        <div className="tabs" role="tablist" aria-label="Cài đặt robot">
          <button type="button" role="tab" className="tab" aria-selected={tab === 'thiet-bi'} onClick={() => setParams({}, { replace: true })}><Icon name="settings" size={17} /> Thiết bị</button>
          <button type="button" role="tab" className="tab" aria-selected={tab === 'tinh-cach'} onClick={() => setParams({ tab: 'tinh-cach' }, { replace: true })}><Icon name="heart" size={17} /> Tính cách</button>
        </div>
        {tab === 'thiet-bi' ? <DeviceSettings key={robot.id} robot={robot} /> : <Personality key={robot.id} robot={robot} />}
      </div>
    )}</WithRobot>
  )
}
