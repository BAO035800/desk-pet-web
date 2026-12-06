import { useEffect, useRef, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { Modal, PasswordInput, Seg } from '../components/ui.jsx'

/*
  Mô phỏng hai luồng Wi-Fi của robot thật:
  A. Robot đang online → web gửi Wi-Fi mới qua server (WebSocket) → robot lưu NVS (dùng ngay hoặc làm dự phòng).
  B. Robot mất Wi-Fi → robot bật BLE, màn hình hiện mã PoP → web kết nối Bluetooth, nhập PoP, chọn Wi-Fi.
  Ở bản web mọi bước đều giả lập bằng hẹn giờ; giao thức thật giữ nguyên thứ tự các bước này.
*/

const ACTOR = {
  web: { label: 'Web', cls: 'actor-web' },
  server: { label: 'Server', cls: 'actor-server' },
  robot: { label: 'Robot', cls: 'actor-robot' },
  state: { label: 'Trạng thái', cls: 'actor-server' },
}

export const NEARBY = [
  { ssid: 'Nha-Minh-5G', rssi: -54, lock: true },
  { ssid: 'Nha-Minh-2.4G', rssi: -58, lock: true },
  { ssid: 'Nha-Tro-2.4G', rssi: -71, lock: true },
  { ssid: 'Viettel-A3F2', rssi: -80, lock: true },
  { ssid: 'Cafe-Free', rssi: -83, lock: false },
]

// Giữ nguyên thông tin thiết bị lúc mở hộp thoại, để chữ các bước không đổi khi robot vừa cập nhật xong.
function useSnapshot(open, value) {
  const snap = useRef(null)
  if (!open) snap.current = null
  else if (!snap.current) snap.current = value
  return snap.current || value
}

const bars = (rssi) => (rssi >= -60 ? 3 : rssi >= -72 ? 2 : 1)
function Signal({ rssi }) {
  const n = bars(rssi)
  return (
    <span className="sig" aria-label={`Tín hiệu ${n === 3 ? 'mạnh' : n === 2 ? 'trung bình' : 'yếu'}`}>
      {[1, 2, 3].map((i) => <i key={i} className={i <= n ? 'on' : ''} style={{ height: 4 + i * 4 }} />)}
    </span>
  )
}

/* Dòng thời gian các bước, chạy lần lượt. step.fail = true thì dừng ở bước đó. */
function Flow({ steps, onFinish }) {
  const [i, setI] = useState(0)
  const done = useRef(false)
  useEffect(() => {
    if (i % 1) return // đã dừng ở bước lỗi
    if (i >= steps.length) { if (!done.current) { done.current = true; onFinish?.(true) } return }
    const s = steps[i]
    const t = setTimeout(() => {
      if (s.fail) { done.current = true; setI(i + 0.5); onFinish?.(false, s) } else setI(i + 1)
    }, s.ms ?? 900)
    return () => clearTimeout(t)
  }, [i]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <ol className="flow" aria-live="polite">
      {steps.map((s, k) => {
        const st = k === Math.floor(i) ? (i % 1 ? 'fail' : 'active') : k < i ? 'done' : 'todo'
        const a = ACTOR[s.actor]
        return (
          <li key={k} className={`flow-step ${st}`}>
            <span className="flow-dot">{st === 'done' ? <Icon name="check" size={14} stroke={3} /> : st === 'fail' ? <Icon name="x" size={14} stroke={3} /> : st === 'active' ? <span className="spin" /> : null}</span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}><b>{st === 'fail' ? s.failTitle || s.title : s.title}</b><span className={`actor ${a.cls}`}>{a.label}</span></div>
              <div className="small muted">{st === 'fail' ? s.failText || s.text : s.text}</div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/* ---------------- A. Đổi Wi-Fi khi robot đang online ---------------- */
export function ChangeWifiModal({ open, onClose, robot, device: live, onDone }) {
  const device = useSnapshot(open, live)
  const [stage, setStage] = useState('form')
  const [mode, setMode] = useState('now')
  const [ssid, setSsid] = useState('')
  const [pw, setPw] = useState('')
  const [wrong, setWrong] = useState(false)
  const [err, setErr] = useState('')
  const [result, setResult] = useState(null)
  useEffect(() => { if (open) { setStage('form'); setMode('now'); setSsid(''); setPw(''); setWrong(false); setErr(''); setResult(null) } }, [open])

  const net = NEARBY.find((n) => n.ssid === ssid)
  const needPw = !net || net.lock
  const submit = (e) => {
    e.preventDefault()
    if (!ssid.trim()) return setErr('Chọn hoặc nhập tên mạng.')
    if (ssid.trim() === device.wifi) return setErr(`${robot.name} đang dùng mạng này rồi.`)
    if (needPw && pw.length < 8) return setErr('Mật khẩu Wi-Fi cần ít nhất 8 ký tự.')
    setErr(''); setStage('run')
  }

  const name = ssid.trim()
  const common = [
    { actor: 'web', title: 'Web gửi Wi-Fi mới', text: `Mạng “${name}” và mật khẩu, mã hóa trên đường truyền.`, ms: 700 },
    { actor: 'server', title: 'Server chuyển tiếp', text: 'Qua WebSocket đang mở với robot. Server không lưu mật khẩu.', ms: 900 },
  ]
  const steps = mode === 'now'
    ? [...common,
      { actor: 'robot', title: 'Robot lưu vào NVS', text: `Giữ “${device.wifi}” làm bản dự phòng trong lúc thử.`, ms: 800 },
      { actor: 'robot', title: `Robot kết nối “${name}”`, text: 'Ngắt mạng cũ và thử mạng mới, tối đa 20 giây.', ms: 1600, fail: wrong, failTitle: `Không vào được “${name}”`, failText: `Sai mật khẩu. Robot đã quay lại “${device.wifi}”, không bị mất kết nối.` },
      { actor: 'state', title: 'Robot online lại', text: `Đã chuyển sang “${name}”.`, ms: 700 }]
    : [...common,
      { actor: 'robot', title: 'Robot lưu làm mạng dự phòng', text: `Vẫn dùng “${device.wifi}”. Khi mạng này hỏng, robot tự chuyển sang “${name}”.`, ms: 900 }]

  const finish = (ok) => {
    setResult(ok)
    if (!ok) return
    if (mode === 'now') onDone({ wifi: name, signal: net?.rssi ?? -62, ip: `192.168.1.${30 + Math.floor(Math.random() * 60)}`, backupWifi: device.wifi })
    else onDone({ backupWifi: name })
  }

  const footer = stage === 'form'
    ? <><button type="button" className="btn btn-ghost" onClick={onClose}>Hủy</button><button type="submit" form="wifi-form" className="btn btn-primary">{mode === 'now' ? 'Gửi xuống robot' : 'Lưu dự phòng'}</button></>
    : result === null ? <button className="btn btn-ghost" disabled>Đang xử lý…</button>
      : result ? <button className="btn btn-primary" onClick={onClose}>Xong</button>
        : <><button className="btn btn-ghost" onClick={onClose}>Đóng</button><button className="btn btn-primary" onClick={() => { setStage('form'); setResult(null); setPw(''); setWrong(false) }}>Nhập lại mật khẩu</button></>

  return (
    <Modal open={open} onClose={result === null && stage === 'run' ? undefined : onClose} title={`Đổi Wi-Fi cho ${robot.name}`} width={560} footer={footer}>
      {stage === 'form' ? (
        <form id="wifi-form" className="col" style={{ gap: 16 }} onSubmit={submit}>
          <p className="small muted">Robot đang online qua “{device.wifi}”, nên bạn đổi được ngay từ đây, không cần đứng cạnh robot.</p>
          <Seg label="Cách áp dụng" value={mode} onChange={setMode} options={[{ value: 'now', label: 'Dùng ngay' }, { value: 'backup', label: 'Lưu làm dự phòng' }]} />
          <p className="small muted" style={{ marginTop: -8 }}>{mode === 'now' ? 'Robot chuyển sang mạng mới ngay. Nếu sai mật khẩu, robot quay về mạng cũ.' : 'Dùng khi sắp đổi router: robot giữ mạng hiện tại, mạng cũ hỏng thì tự dùng mạng này.'}</p>
          <div className="field">
            <label>Mạng robot đang thấy</label>
            <div className="net-list" role="radiogroup" aria-label="Mạng robot đang thấy">
              {NEARBY.filter((n) => n.ssid !== device.wifi).map((n) => (
                <button type="button" key={n.ssid} role="radio" aria-checked={ssid === n.ssid} className="net" onClick={() => { setSsid(n.ssid); setErr('') }}>
                  <Signal rssi={n.rssi} /><span style={{ flex: 1 }}>{n.ssid}</span>{n.lock && <Icon name="lock" size={15} />}
                </button>
              ))}
            </div>
          </div>
          <div className="field"><label htmlFor="wf-ssid">Hoặc nhập tên mạng</label><input id="wf-ssid" className="input" value={ssid} onChange={(e) => { setSsid(e.target.value); setErr('') }} placeholder="Tên Wi-Fi (SSID)" autoComplete="off" /></div>
          {needPw && <div className="field"><label htmlFor="wf-pw">Mật khẩu</label><PasswordInput id="wf-pw" value={pw} onChange={(v) => { setPw(v); setErr('') }} autoComplete="new-password" /></div>}
          {err && <p className="small" role="alert" style={{ color: 'var(--err)' }}>{err}</p>}
          {mode === 'now' && <label className="row check demo-check"><input type="checkbox" checked={wrong} onChange={(e) => setWrong(e.target.checked)} />Mô phỏng: mật khẩu mạng mới sai</label>}
        </form>
      ) : (
        <div className="col" style={{ gap: 16 }}>
          <Flow steps={steps} onFinish={finish} />
          {result === true && <div className="callout ok"><Icon name="check" /><div>{mode === 'now' ? <><b>Đã cập nhật.</b> {robot.name} đang online qua “{name}”.</> : <><b>Đã lưu “{name}” làm mạng dự phòng.</b> Bạn có thể đổi router bất cứ lúc nào.</>}</div></div>}
        </div>
      )}
    </Modal>
  )
}

/* ---------------- A'. Router đổi → robot tự dùng mạng dự phòng ---------------- */
export function RouterSwapModal({ open, onClose, robot, device: live, onDone }) {
  const device = useSnapshot(open, live)
  const [ok, setOk] = useState(null)
  useEffect(() => { if (open) setOk(null) }, [open])
  const steps = [
    { actor: 'state', title: `Mất kết nối “${device.wifi}”`, text: 'Router cũ đã tắt hoặc đổi mật khẩu.', ms: 900 },
    { actor: 'robot', title: 'Robot thử lại mạng cũ', text: 'Thử 3 lần trong khoảng 30 giây (tua nhanh).', ms: 1400 },
    { actor: 'robot', title: `Chuyển sang “${device.backupWifi}”`, text: 'Mạng cũ không được nên dùng bản dự phòng trong NVS.', ms: 1200 },
    { actor: 'state', title: 'Robot online lại', text: 'Web nhận trạng thái mới qua WebSocket.', ms: 700 },
  ]
  return (
    <Modal open={open} onClose={ok === null ? undefined : onClose} title="Mô phỏng: router đổi" width={520}
      footer={<button className="btn btn-primary" disabled={ok === null} onClick={onClose}>{ok === null ? 'Đang chạy…' : 'Xong'}</button>}>
      <Flow steps={steps} onFinish={(r) => { setOk(r); onDone({ wifi: device.backupWifi, backupWifi: null, signal: -60, ip: `192.168.0.${30 + Math.floor(Math.random() * 60)}` }) }} />
    </Modal>
  )
}

/* ---------------- B. Mất Wi-Fi → cài lại qua Bluetooth ---------------- */
export function BleRecoveryModal({ open, onClose, robot, device: live, onDone }) {
  const device = useSnapshot(open, live)
  const devName = `Mochi-${robot.id.slice(-4).toUpperCase()}`
  const pop = useRef('')
  const [stage, setStage] = useState('intro')
  const [code, setCode] = useState(['', '', '', '', '', ''])
  const [popErr, setPopErr] = useState('')
  const [nets, setNets] = useState(null)
  const [ssid, setSsid] = useState('')
  const [pw, setPw] = useState('')
  const [wrong, setWrong] = useState(false)
  const [err, setErr] = useState('')
  const [result, setResult] = useState(null)
  const inputs = useRef([])
  const hasBt = typeof navigator !== 'undefined' && 'bluetooth' in navigator

  useEffect(() => {
    if (!open) return
    pop.current = String(Math.floor(100000 + Math.random() * 900000))
    setStage('intro'); setCode(['', '', '', '', '', '']); setPopErr(''); setNets(null); setSsid(''); setPw(''); setWrong(false); setErr(''); setResult(null)
  }, [open])
  useEffect(() => {
    if (stage === 'scan') { const t = setTimeout(() => setStage('pick'), 1600); return () => clearTimeout(t) }
    if (stage === 'pop') setTimeout(() => inputs.current[0]?.focus(), 30)
    if (stage === 'networks' && !nets) { const t = setTimeout(() => setNets(NEARBY), 1400); return () => clearTimeout(t) }
  }, [stage]) // eslint-disable-line react-hooks/exhaustive-deps

  const setDigit = (k, v) => {
    const d = v.replace(/\D/g, '')
    if (d.length > 1) { const arr = d.slice(0, 6).split(''); setCode([...arr, ...Array(6 - arr.length).fill('')]); inputs.current[Math.min(arr.length, 5)]?.focus(); return }
    const c = [...code]; c[k] = d; setCode(c); setPopErr('')
    if (d && k < 5) inputs.current[k + 1]?.focus()
  }
  const checkPop = (e) => {
    e.preventDefault()
    const v = code.join('')
    if (v.length < 6) return setPopErr('Nhập đủ 6 số đang hiện trên màn hình robot.')
    if (v !== pop.current) { setPopErr('Mã không đúng. Xem lại màn hình robot rồi nhập lại.'); setCode(['', '', '', '', '', '']); inputs.current[0]?.focus(); return }
    setStage('networks')
  }
  const net = nets?.find((n) => n.ssid === ssid)
  const connect = (e) => {
    e.preventDefault()
    if (!ssid) return setErr('Chọn một mạng.')
    if (net?.lock && pw.length < 8) return setErr('Mật khẩu Wi-Fi cần ít nhất 8 ký tự.')
    setErr(''); setResult(null); setStage('connect')
  }
  const steps = [
    { actor: 'web', title: 'Gửi Wi-Fi qua Bluetooth', text: `Mạng “${ssid}”, kênh đã mã hóa bằng mã PoP.`, ms: 800 },
    { actor: 'robot', title: 'Robot lưu vào NVS', text: 'Ghi mạng mới vào bộ nhớ thiết bị.', ms: 700 },
    { actor: 'robot', title: `Robot kết nối “${ssid}”`, text: 'Thử kết nối, tối đa 20 giây.', ms: 1500, fail: wrong, failTitle: `Không vào được “${ssid}”`, failText: 'Sai mật khẩu. Bluetooth vẫn bật, bạn nhập lại được ngay.' },
    { actor: 'robot', title: 'Robot tắt Bluetooth', text: 'Token đăng nhập cũ vẫn giữ, không phải ghép lại robot.', ms: 700 },
    { actor: 'state', title: 'Robot online lại', text: 'Web cập nhật trạng thái.', ms: 700 },
  ]
  const finish = (ok) => {
    setResult(ok)
    if (ok) onDone({ wifi: ssid, signal: net?.rssi ?? -62, ip: `192.168.1.${30 + Math.floor(Math.random() * 60)}` })
  }

  const running = stage === 'connect' && result === null
  const footer = {
    intro: <><button className="btn btn-ghost" onClick={onClose}>Để sau</button><button className="btn btn-primary" onClick={() => setStage('scan')}><Icon name="bluetooth" size={18} /> Tìm robot</button></>,
    scan: <button className="btn btn-ghost" onClick={onClose}>Hủy</button>,
    pick: <button className="btn btn-ghost" onClick={onClose}>Hủy</button>,
    pop: <><button className="btn btn-ghost" onClick={() => setStage('pick')}>Quay lại</button><button type="submit" form="pop-form" className="btn btn-primary">Xác nhận</button></>,
    networks: <><button className="btn btn-ghost" onClick={onClose}>Hủy</button><button type="submit" form="ble-wifi" className="btn btn-primary" disabled={!nets}>Kết nối</button></>,
    connect: running ? <button className="btn btn-ghost" disabled>Đang kết nối…</button>
      : result ? <button className="btn btn-primary" onClick={onClose}>Xong</button>
        : <button className="btn btn-primary" onClick={() => { setStage('networks'); setPw(''); setWrong(false) }}>Nhập lại mật khẩu</button>,
  }[stage]
  const stepNo = { intro: 0, scan: 1, pick: 1, pop: 2, networks: 3, connect: 4 }[stage]

  return (
    <Modal open={open} onClose={running ? undefined : onClose} title={`Kết nối lại ${robot.name} qua Bluetooth`} width={560} footer={footer}>
      <div className="steps" aria-hidden="true" style={{ marginBottom: 18 }}>{[0, 1, 2, 3, 4].map((k) => <span key={k} className={k <= stepNo ? 'on' : ''} />)}</div>

      {stage === 'intro' && (
        <div className="col" style={{ gap: 14 }}>
          <p>{robot.name} mất Wi-Fi “{device.wifi}” và đã thử lại khoảng 30 giây không được. Robot đã bật Bluetooth để bạn cài lại Wi-Fi.</p>
          <ul className="col small" style={{ gap: 8, paddingLeft: 18, margin: 0 }}>
            <li>Đứng gần robot, trong khoảng 5 mét.</li>
            <li>Bật Bluetooth trên máy tính hoặc điện thoại.</li>
            <li>Màn hình robot đang hiện một mã 6 số (mã PoP). Bạn sẽ cần nhập mã này.</li>
          </ul>
          {!hasBt && <div className="callout warn"><Icon name="info" /><div>Trình duyệt này chưa hỗ trợ Web Bluetooth. Với robot thật, hãy mở trang bằng Chrome hoặc Edge. Bản mô phỏng vẫn chạy được.</div></div>}
        </div>
      )}

      {(stage === 'scan' || stage === 'pick') && (
        <div className="col" style={{ gap: 12 }}>
          <b>Chọn robot</b>
          {stage === 'scan'
            ? <div className="row muted small" role="status" style={{ gap: 10, padding: '18px 4px' }}><span className="spin" /> Đang tìm thiết bị Bluetooth gần đây…</div>
            : <div className="net-list">
              <button className="net" onClick={() => setStage('pop')}><Icon name="bluetooth" size={18} /><span style={{ flex: 1 }}><b>{devName}</b><span className="small muted" style={{ display: 'block' }}>Đang chờ cài Wi-Fi</span></span><Icon name="chevronRight" size={18} /></button>
            </div>}
        </div>
      )}

      {stage === 'pop' && (
        <form id="pop-form" className="col" style={{ gap: 16 }} onSubmit={checkPop}>
          <p>Nhập mã 6 số đang hiện trên màn hình {robot.name}.</p>
          <div className="oled-preview" aria-label="Màn hình robot trong bản mô phỏng">
            <span className="small">Màn hình robot</span>
            <div className="oled"><span>MÃ KẾT NỐI</span><b className="mono">{pop.current.slice(0, 3)} {pop.current.slice(3)}</b></div>
            <span className="small muted">Chỉ hiện ở bản mô phỏng</span>
          </div>
          <div className="code-input" role="group" aria-label="Mã PoP">
            {code.map((c, k) => (
              <input key={k} ref={(el) => (inputs.current[k] = el)} inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={c} aria-label={`Số thứ ${k + 1}`}
                onChange={(e) => setDigit(k, e.target.value)} onKeyDown={(e) => { if (e.key === 'Backspace' && !c && k > 0) inputs.current[k - 1]?.focus() }} />
            ))}
          </div>
          {popErr && <p className="small" role="alert" style={{ color: 'var(--err)', textAlign: 'center' }}>{popErr}</p>}
        </form>
      )}

      {stage === 'networks' && (
        <form id="ble-wifi" className="col" style={{ gap: 14 }} onSubmit={connect}>
          <b>Chọn Wi-Fi cho {robot.name}</b>
          {!nets
            ? <div className="row muted small" role="status" style={{ gap: 10, padding: '18px 4px' }}><span className="spin" /> Robot đang quét Wi-Fi xung quanh…</div>
            : <div className="net-list" role="radiogroup" aria-label="Mạng robot quét được">
              {nets.map((n) => (
                <button type="button" key={n.ssid} role="radio" aria-checked={ssid === n.ssid} className="net" onClick={() => { setSsid(n.ssid); setErr('') }}>
                  <Signal rssi={n.rssi} /><span style={{ flex: 1 }}>{n.ssid}{n.ssid === device.wifi && <span className="small muted"> · mạng cũ</span>}</span>{n.lock && <Icon name="lock" size={15} />}
                </button>
              ))}
            </div>}
          {net?.lock && <div className="field"><label htmlFor="ble-pw">Mật khẩu “{ssid}”</label><PasswordInput id="ble-pw" value={pw} onChange={(v) => { setPw(v); setErr('') }} autoComplete="new-password" /></div>}
          {err && <p className="small" role="alert" style={{ color: 'var(--err)' }}>{err}</p>}
          {nets && <label className="row check demo-check"><input type="checkbox" checked={wrong} onChange={(e) => setWrong(e.target.checked)} />Mô phỏng: mật khẩu sai</label>}
        </form>
      )}

      {stage === 'connect' && (
        <div className="col" style={{ gap: 16 }}>
          <Flow key={`${ssid}-${wrong}`} steps={steps} onFinish={finish} />
          {result === true && <div className="callout ok"><Icon name="check" /><div><b>{robot.name} đã online lại</b> qua “{ssid}”.</div></div>}
        </div>
      )}
    </Modal>
  )
}
