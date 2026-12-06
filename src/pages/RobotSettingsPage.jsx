import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import RobotFace from '../components/RobotFace.jsx'
import { ConfirmDialog, Switch, useToast } from '../components/ui.jsx'
import { relTime, useStore } from '../data/store.jsx'
import { WithRobot } from './AppLayout.jsx'
import { Personality } from './RobotDetail.jsx'
import { FACE_OPTS } from './RobotDetail2.jsx'

export const LATEST_FIRMWARE = 'v0.4.2'

// Cấu hình phần cứng mặc định cho robot chưa có (dữ liệu cũ).
export const deviceDefaults = (r) => ({
  wifi: r.id === 'r2' ? 'Nha-Tro-2.4G' : 'Nha-Minh-5G', signal: r.id === 'r2' ? -78 : -54,
  ip: `192.168.1.${20 + (r.id.charCodeAt(r.id.length - 1) % 60)}`, mac: `A4:CF:12:${r.id.slice(-2).toUpperCase().padStart(2, '0')}:7B:3E`,
  volume: 60, brightness: 80, nightDim: true, wakeOn: true, wakeWord: `${r.name} ơi`, sensitivity: 'medium', listenLight: true,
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

function Range({ id, label, value, onChange, suffix = '%' }) {
  return (
    <div className="field">
      <label htmlFor={id} className="row" style={{ justifyContent: 'space-between' }}>{label}<span className="muted num" style={{ fontWeight: 500 }}>{value}{suffix}</span></label>
      <input id={id} type="range" min="0" max="100" step="5" value={value} onChange={(e) => onChange(Number(e.target.value))} style={{ accentColor: 'var(--focus)' }} />
    </div>
  )
}

function DeviceSettings({ robot }) {
  const { updateRobot, removeRobot } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const off = robot.status === 'offline'
  const init = () => ({ name: robot.name, faceIdx: robot.faceIdx ?? 0, q: { ...robot.settings }, d: { ...deviceDefaults(robot), ...(robot.device || {}) } })
  const [f, setF] = useState(init)
  const [busy, setBusy] = useState(null) // 'restart' | 'update' | 'wifi'
  const [progress, setProgress] = useState(0)
  const [confirm, setConfirm] = useState(null) // 'remove' | 'reset' | 'wifi'
  const setD = (p) => setF((x) => ({ ...x, d: { ...x.d, ...p } }))
  const setQ = (p) => setF((x) => ({ ...x, q: { ...x.q, ...p } }))
  const dirty = JSON.stringify(f) !== JSON.stringify(init())
  const outdated = robot.firmware !== LATEST_FIRMWARE
  const code = `MC-${robot.id.slice(-4).toUpperCase()}`

  const save = () => {
    const name = f.name.trim() || robot.name
    updateRobot(robot.id, (r) => ({ ...r, name, faceIdx: f.faceIdx, face: FACE_OPTS[f.faceIdx].id, eyeColor: FACE_OPTS[f.faceIdx].color, personality: { ...r.personality, name }, settings: f.q, device: f.d }))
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
      {off && <div className="callout warn"><Icon name="wifiOff" /><div><b>{robot.name} đang ngoại tuyến.</b> Bạn vẫn chỉnh và lưu được, cài đặt sẽ được gửi xuống khi robot kết nối lại. Khởi động lại, cập nhật firmware và đổi Wi-Fi cần robot đang trực tuyến.</div></div>}

      <div className="settings-grid">
        <div className="col" style={{ gap: 20 }}>
          <Section title="Tên và khuôn mặt" desc="Tên hiển thị trên web và là tên robot tự xưng khi giới thiệu.">
            <div className="field"><label htmlFor="dn">Tên robot</label><input id="dn" className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            <div className="field"><span className="label">Khuôn mặt trên màn hình</span>
              <div className="row wrap" role="radiogroup" aria-label="Khuôn mặt">
                {FACE_OPTS.map((o, i) => (
                  <button key={i} type="button" role="radio" aria-checked={f.faceIdx === i} aria-label={o.label} onClick={() => setF({ ...f, faceIdx: i })} style={{ padding: 3, borderRadius: 16, border: `3px solid ${f.faceIdx === i ? 'var(--primary)' : 'transparent'}`, background: 'none', cursor: 'pointer' }}>
                    <RobotFace expression={o.id} size={60} eyeColor={o.color} blink={false} label="" />
                  </button>
                ))}
              </div>
            </div>
          </Section>

          <Section title="Âm thanh và màn hình">
            <Range id="dv" label="Âm lượng loa" value={f.d.volume} onChange={(v) => setD({ volume: v })} />
            <Range id="db" label="Độ sáng màn hình" value={f.d.brightness} onChange={(v) => setD({ brightness: v })} />
            <label className="row check"><input type="checkbox" checked={f.d.nightDim} onChange={(e) => setD({ nightDim: e.target.checked })} />Tự giảm sáng trong giờ yên lặng</label>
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
        </div>

        <div className="col" style={{ gap: 20 }}>
          <Section title="Kết nối Wi-Fi" right={<button className="btn btn-secondary btn-sm" disabled={off || !!busy} onClick={() => setConfirm('wifi')}>Đổi Wi-Fi</button>}>
            <dl className="kv">
              <div><dt>Mạng</dt><dd>{f.d.wifi}</dd></div>
              <div><dt>Tín hiệu</dt><dd>{signalText(f.d.signal)} <span className="muted num">({f.d.signal} dBm)</span></dd></div>
              <div><dt>Địa chỉ IP</dt><dd className="mono">{off ? '—' : f.d.ip}</dd></div>
              <div><dt>MAC</dt><dd className="mono">{f.d.mac}</dd></div>
            </dl>
            {f.d.signal < -72 && <p className="small" style={{ color: 'var(--warn)' }}>Tín hiệu yếu có thể làm robot trả lời chậm. Thử đặt robot gần bộ phát hơn.</p>}
          </Section>

          <Section title="Giờ yên lặng" desc="Robot không chủ động nói (nhắc lịch, hẹn giờ, báo email) trong khoảng giờ này. Bạn vẫn gọi robot được." right={<Switch checked={f.q.quietOn} onChange={(v) => setQ({ quietOn: v })} label="Bật giờ yên lặng" />}>
            <div className="grid-2" style={{ opacity: f.q.quietOn ? 1 : 0.5 }}>
              <div className="field"><label htmlFor="qf">Từ</label><input id="qf" type="time" className="input" disabled={!f.q.quietOn} value={f.q.quietFrom} onChange={(e) => setQ({ quietFrom: e.target.value })} /></div>
              <div className="field"><label htmlFor="qt">Đến</label><input id="qt" type="time" className="input" disabled={!f.q.quietOn} value={f.q.quietTo} onChange={(e) => setQ({ quietTo: e.target.value })} /></div>
            </div>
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
      <ConfirmDialog open={confirm === 'wifi'} onClose={() => setConfirm(null)} title="Đổi Wi-Fi cho robot?" confirmText="Vào chế độ cài Wi-Fi" message={`${robot.name} sẽ ngắt mạng hiện tại và phát Wi-Fi “Mochi-${code.slice(3)}”. Dùng điện thoại kết nối vào đó để chọn mạng mới. Robot sẽ ngoại tuyến cho tới khi kết nối xong.`}
        onConfirm={() => { updateRobot(robot.id, { status: 'offline', lastSeen: new Date().toISOString() }); toast(`${robot.name} đang ở chế độ cài Wi-Fi`, 'info') }} />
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
