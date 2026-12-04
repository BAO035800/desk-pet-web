import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import Icon, { GoogleLogo } from '../components/Icon.jsx'
import RobotFace from '../components/RobotFace.jsx'
import { ConfirmDialog, Empty, Modal, PasswordInput, Switch, useToast } from '../components/ui.jsx'
import { fmtTime, relTime, useStore } from '../data/store.jsx'
import { CATALOG, CATEGORIES, MANUAL_SOURCES, SOURCES, discoverTools, entryJson, makeCustomManifest, pluginStatus } from '../data/plugins.js'

export function useManifests() {
  const { state } = useStore()
  return useMemo(() => {
    const all = [...CATALOG, ...state.plugins.custom]
    return { all, byId: Object.fromEntries(all.map((m) => [m.id, m])) }
  }, [state.plugins.custom])
}

export function PluginLogo({ m, size = 40 }) {
  return (
    <span className="icon-tile" aria-hidden="true" style={{ width: size, height: size, borderRadius: Math.round(size * 0.3), background: m.tint, color: m.ink, fontWeight: 800, fontSize: Math.round(size * 0.34) }}>{m.mono}</span>
  )
}

const SourceBadge = ({ m }) => <span className={`badge ${SOURCES[m.source].cls}`}>{SOURCES[m.source].label}</span>

/* ======================= Danh sách plugin ======================= */
export default function Plugins() {
  const [tab, setTab] = useState('installed')
  const { state } = useStore()
  return (
    <div className="section">
      <div className="row wrap" style={{ alignItems: 'flex-end' }}>
        <div className="col" style={{ gap: 6, flex: 1, minWidth: 260, maxWidth: 640 }}>
          <p className="muted">Plugin cho robot thêm công cụ mới bằng cách nối tới dịch vụ bên thứ ba. Mỗi plugin khai báo công cụ, quyền và phần cài đặt riêng.</p>
        </div>
        <button className="btn btn-primary" onClick={() => setTab('manual')}><Icon name="plus" /> Thêm plugin</button>
      </div>
      <div className="tabs" role="tablist" aria-label="Plugin">
        {[['installed', `Đã cài · ${state.plugins.installed.length}`], ['store', 'Kho plugin'], ['manual', 'Thêm thủ công']].map(([k, l]) => (
          <button key={k} type="button" role="tab" className="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      {tab === 'installed' && <Installed onBrowse={() => setTab('store')} />}
      {tab === 'store' && <Store />}
      {tab === 'manual' && <Manual />}
    </div>
  )
}

function Installed({ onBrowse }) {
  const { state, updatePlugin } = useStore()
  const { byId } = useManifests()
  const toast = useToast()
  const names = (ids) => (ids.length === state.robots.length && ids.length > 1 ? 'Tất cả robot' : ids.map((id) => state.robots.find((r) => r.id === id)?.name).filter(Boolean).join(', ') || 'Chưa chọn')
  const list = state.plugins.installed.map((id) => byId[id]).filter(Boolean)
  if (!list.length) return <div className="card"><Empty expression="thinking" title="Chưa cài plugin nào" action={<button className="btn btn-primary" onClick={onBrowse}>Mở kho plugin</button>}>Plugin giúp robot xem lịch, đọc email, ghi chú và nhiều việc khác.</Empty></div>
  return (
    <>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table className="ptable">
            <thead><tr><th>Plugin</th><th>Nguồn</th><th>Công cụ</th><th>Robot dùng</th><th>Trạng thái</th><th>Bật</th><th><span className="sr-only">Thao tác</span></th></tr></thead>
            <tbody>
              {list.map((m) => {
                const e = state.plugins.entries[m.id]
                const st = pluginStatus(m, e)
                const allowed = m.tools.filter((x) => !e.toolsDeny.includes(x.name)).length
                return (
                  <tr key={m.id}>
                    <td><div className="row" style={{ gap: 12 }}><PluginLogo m={m} /><div><b>{m.name}</b><div className="small muted mono">{m.id} · {m.version === 'MCP' || m.version === 'Webhook' ? m.version : `v${m.version}`}</div></div></div></td>
                    <td><SourceBadge m={m} /></td>
                    <td className="num">{allowed}/{m.tools.length}</td>
                    <td className="muted">{names(e.robots)}</td>
                    <td><span className={`badge ${st.cls}`}><span className="dot" />{st.label}</span></td>
                    <td><Switch checked={e.enabled} onChange={(v) => { updatePlugin(m.id, { enabled: v }); toast(`${m.name}: ${v ? 'đã bật' : 'đã tắt'}`, 'info') }} label={`Bật ${m.name}`} /></td>
                    <td style={{ textAlign: 'right' }}><Link className="btn btn-secondary btn-sm" to={`/app/plugin/${m.id}`}>{st.key === 'ok' || st.key === 'off' ? 'Cấu hình' : 'Sửa cấu hình'}</Link></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className="small muted">Robot chỉ gọi công cụ của plugin đang bật và được gán cho robot đó. Mỗi lần gọi đều ghi vào lịch sử hội thoại.</p>
    </>
  )
}

function Store() {
  const { state, installPlugin } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('all')
  const items = CATALOG.filter((m) => (cat === 'all' || m.category === cat) && (`${m.name} ${m.desc} ${m.tools.map((x) => x.name).join(' ')}`).toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <>
      <div className="row wrap">
        <label className="input-wrap" style={{ flex: 1, minWidth: 260 }}>
          <span className="sr-only">Tìm plugin</span>
          <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm: lịch, nhạc, ghi chú, tin tức…" />
        </label>
        <div className="row wrap" style={{ gap: 6 }} role="group" aria-label="Nhóm">
          {CATEGORIES.map((c) => <button key={c.key} type="button" className="chip" aria-pressed={cat === c.key} onClick={() => setCat(c.key)}>{c.label}</button>)}
        </div>
      </div>
      {items.length === 0 && <div className="card"><Empty expression="thinking" title={`Không có plugin khớp “${q}”`}>Thử từ khóa khác, hoặc thêm plugin thủ công từ MCP server, npm hay git.</Empty></div>}
      <div className="grid-auto" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
        {items.map((m) => {
          const done = state.plugins.installed.includes(m.id)
          return (
            <div key={m.id} className="card col" style={{ gap: 12 }}>
              <div className="row" style={{ alignItems: 'flex-start' }}>
                <PluginLogo m={m} size={44} />
                <div style={{ flex: 1, minWidth: 0 }}><h3>{m.name}</h3><div className="small muted">{m.author} · v{m.version}</div></div>
                <SourceBadge m={m} />
              </div>
              <p className="small" style={{ color: 'var(--text)' }}>{m.desc}</p>
              <span className="small muted mono" style={{ fontSize: 12 }}>{m.tools.map((x) => x.name).join(' · ')}</span>
              {done
                ? <Link to={`/app/plugin/${m.id}`} className="btn btn-secondary btn-block" style={{ marginTop: 'auto' }}><Icon name="check" size={16} /> Đã cài · mở cấu hình</Link>
                : <button className="btn btn-secondary btn-block" style={{ marginTop: 'auto' }} onClick={() => { installPlugin(m); toast(`Đã cài ${m.name}`); nav(`/app/plugin/${m.id}`) }}>Cài đặt</button>}
            </div>
          )
        })}
      </div>
      <div className="callout warn" role="note"><Icon name="alert" /><div>Plugin cộng đồng chạy trên máy chủ với quyền của hệ thống. Chỉ cài plugin bạn tin tưởng và xem quyền nó xin trước khi bật.</div></div>
    </>
  )
}

function Manual() {
  const { installPlugin } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const [kind, setKind] = useState('mcp')
  const [loc, setLoc] = useState('')
  const [header, setHeader] = useState('Authorization')
  const [secret, setSecret] = useState('')
  const [name, setName] = useState('')
  const [scan, setScan] = useState('idle')
  const [tools, setTools] = useState([])
  const [pick, setPick] = useState({})
  const src = MANUAL_SOURCES[kind]
  const err = scan === 'error'
  const discover = () => {
    if (!loc.trim()) { setScan('error'); return }
    setScan('scanning')
    setTimeout(() => { const ts = discoverTools(kind); setTools(ts); setPick(Object.fromEntries(ts.map((x) => [x.name, true]))); setScan('done') }, 1000)
  }
  const add = () => {
    const m = makeCustomManifest({ kind, location: loc.trim(), name: name.trim() || 'Plugin tự thêm' })
    m.tools = tools
    installPlugin(m, { enabled: true, connected: true, secret, headerName: header, toolsDeny: tools.filter((x) => !pick[x.name]).map((x) => x.name) })
    toast(`Đã thêm ${m.name}`); nav(`/app/plugin/${m.id}`)
  }
  return (
    <div className="row wrap" style={{ alignItems: 'flex-start', gap: 20 }}>
      <div className="card section" style={{ flex: '1.4 1 460px', minWidth: 0 }}>
        <h2>Thêm plugin thủ công</h2>
        <div className="field">
          <span className="label" id="msrc">Nguồn</span>
          <div className="row wrap" style={{ gap: 8 }} role="radiogroup" aria-labelledby="msrc">
            {Object.entries(MANUAL_SOURCES).map(([k, v]) => <button key={k} type="button" role="radio" aria-checked={kind === k} className="chip" aria-pressed={kind === k} onClick={() => { setKind(k); setScan('idle'); setTools([]) }}>{v.label}</button>)}
          </div>
          <span className="hint">{src.hint}</span>
        </div>
        <div className="field"><label htmlFor="mloc">{src.field}</label>
          <input id="mloc" className={`input mono ${err ? 'invalid' : ''}`} value={loc} onChange={(e) => { setLoc(e.target.value); if (err) setScan('idle') }} placeholder={src.placeholder} aria-invalid={err} aria-describedby={err ? 'mloc-err' : undefined} />
          {err && <span id="mloc-err" className="err-text"><Icon name="alert" size={14} /> Nhập {src.field.toLowerCase()} trước khi kiểm tra.</span>}
        </div>
        {src.auth && (
          <div className="grid-2">
            <div className="field"><label htmlFor="mh">Header xác thực</label><input id="mh" className="input mono" value={header} onChange={(e) => setHeader(e.target.value)} /></div>
            <div className="field"><label htmlFor="ms">Giá trị bí mật</label><PasswordInput id="ms" value={secret} onChange={setSecret} placeholder="Bearer …" autoComplete="off" /></div>
          </div>
        )}
        <div className="field"><label htmlFor="mn">Tên hiển thị</label><input id="mn" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ví dụ: Tự động hóa n8n" /></div>
        <div className="row wrap" style={{ justifyContent: 'flex-end' }}>
          <button className="btn btn-secondary" onClick={discover} disabled={scan === 'scanning'}>{scan === 'scanning' ? 'Đang kiểm tra…' : 'Kiểm tra và tìm công cụ'}</button>
          <button className="btn btn-primary" onClick={add} disabled={scan !== 'done'}>Thêm plugin</button>
        </div>
      </div>
      <div className="card section" style={{ flex: '1 1 320px', minWidth: 0, background: '#16181D', color: '#F4EFEA', borderColor: '#16181D' }}>
        <h2>Công cụ tìm thấy</h2>
        {scan !== 'done'
          ? <p className="small" style={{ color: '#A9B0BB' }}>Bấm “Kiểm tra và tìm công cụ” để máy chủ kết nối thử và đọc danh sách công cụ plugin khai báo. Bạn chọn công cụ nào robot được dùng.</p>
          : (<>
            <span className="small" style={{ color: '#7FDDAA', fontWeight: 600 }}>Kết nối được · {tools.length} công cụ</span>
            <ul className="col" style={{ margin: 0, padding: 0, listStyle: 'none', gap: 8 }}>
              {tools.map((x) => (
                <li key={x.name} style={{ padding: '10px 12px', borderRadius: 12, background: '#22252C' }}>
                  <label className="row" style={{ alignItems: 'flex-start', gap: 10, cursor: 'pointer' }}>
                    <input type="checkbox" checked={!!pick[x.name]} onChange={(e) => setPick({ ...pick, [x.name]: e.target.checked })} style={{ width: 18, height: 18, marginTop: 2, accentColor: '#FF7A59' }} />
                    <span className="col" style={{ gap: 2 }}><span className="mono" style={{ fontSize: 13, fontWeight: 600 }}>{x.name}</span><span className="small" style={{ color: '#A9B0BB' }}>{x.desc}</span></span>
                  </label>
                </li>
              ))}
            </ul>
          </>)}
      </div>
    </div>
  )
}

/* ======================= Cấu hình một plugin ======================= */
export function PluginConfig() {
  const { pid } = useParams()
  const { state } = useStore()
  const { byId } = useManifests()
  const m = byId[pid]
  if (!m || !state.plugins.installed.includes(pid)) return <Navigate to="/app/plugin" replace />
  return <ConfigBody key={pid} m={m} />
}

function ConfigBody({ m }) {
  const { state, updatePlugin, uninstallPlugin } = useStore()
  const toast = useToast()
  const nav = useNavigate()
  const saved = state.plugins.entries[m.id]
  const [e, setE] = useState(saved)
  const [oauth, setOauth] = useState(false)
  const [failed, setFailed] = useState(false)
  const [test, setTest] = useState(null)
  const [showJson, setShowJson] = useState(true)
  const [remove, setRemove] = useState(false)
  const set = (patch) => setE((x) => ({ ...x, ...patch }))
  const setCfg = (k, v) => setE((x) => ({ ...x, config: { ...x.config, [k]: v } }))
  const st = pluginStatus(m, e)
  const dirty = JSON.stringify(e) !== JSON.stringify(saved)
  const account = state.user?.google || state.user?.email || 'ban@gmail.com'
  const missing = m.config.filter((c) => c.required && (e.config[c.key] === '' || e.config[c.key] == null))
  const save = () => {
    if (missing.length) { toast(`Còn thiếu: ${missing.map((c) => c.label).join(', ')}`, 'err'); return }
    updatePlugin(m.id, e); toast('Đã lưu cấu hình plugin')
  }
  const runTest = () => {
    setTest('testing')
    setTimeout(() => {
      if (m.auth.type === 'key' && e.secret.trim().length < 8) { setTest({ ok: false, msg: 'Khóa không hợp lệ hoặc quá ngắn (401).' }); return }
      setTest({ ok: true, msg: m.auth.type === 'mcp' ? `Kết nối được · tìm thấy ${m.tools.length} công cụ` : 'Kết nối thành công · 210 ms' })
      set({ connected: true })
    }, 900)
  }
  const robotName = (id) => state.robots.find((r) => r.id === id)?.name || 'robot đã xóa'

  return (
    <div className="section">
      <Link to="/app/plugin" className="row small" style={{ gap: 4, width: 'fit-content' }}><Icon name="chevronLeft" size={16} /> Plugin đã cài</Link>

      <div className="card row wrap" style={{ gap: 18 }}>
        <PluginLogo m={m} size={60} />
        <div className="col" style={{ gap: 6, flex: 1, minWidth: 240 }}>
          <div className="row wrap" style={{ gap: 10 }}><h1 style={{ fontSize: 24 }}>{m.name}</h1><SourceBadge m={m} /><span className={`badge ${st.cls}`}><span className="dot" />{st.label}</span></div>
          <span className="small muted"><span className="mono">{m.id}</span> · {m.version === 'MCP' || m.version === 'Webhook' ? m.version : `v${m.version}`} · {m.author}</span>
        </div>
        <div className="row"><span className="small muted">{e.enabled ? 'Đang bật' : 'Đang tắt'}</span><Switch checked={e.enabled} onChange={(v) => set({ enabled: v })} label={`Bật ${m.name}`} /></div>
      </div>

      {m.source === 'community' && <div className="callout warn" role="note"><Icon name="alert" /><div>Đây là plugin cộng đồng, chạy trên máy chủ với quyền của hệ thống. Xem kỹ quyền bên dưới trước khi bật.</div></div>}
      {failed && <div className="callout err" role="alert"><Icon name="alert" /><div style={{ flex: 1 }}><b>Kết nối chưa thành công.</b> Bạn đã từ chối cấp quyền hoặc phiên đăng nhập đã hết hạn.</div><button className="btn btn-secondary btn-sm" onClick={() => { setFailed(false); setOauth(true) }}>Thử lại</button></div>}

      <div className="row wrap" style={{ alignItems: 'flex-start', gap: 20 }}>
        <div className="col" style={{ flex: '2 1 480px', minWidth: 0, gap: 20 }}>
          <div className="card section">
            <div className="row wrap"><h2 style={{ fontSize: 17, flex: 1 }}>Kết nối</h2><span className="small muted">{({ oauth: `OAuth · ${m.auth.provider}`, key: 'Khóa API', mcp: 'MCP qua HTTP', none: 'Không cần tài khoản' })[m.auth.type]}</span></div>
            {m.auth.type === 'oauth' && (e.connected ? (
              <div className="row wrap">
                {m.auth.provider === 'Google' ? <GoogleLogo size={28} /> : <PluginLogo m={m} size={32} />}
                <div style={{ flex: 1 }}><b>{e.account || account}</b><div className="small muted">Đăng nhập qua {m.auth.provider} · tự làm mới phiên</div></div>
                <button className="btn btn-danger-ghost btn-sm" onClick={() => set({ connected: false, account: '' })}>Ngắt kết nối</button>
              </div>
            ) : (
              <div className="row wrap">
                <p className="muted" style={{ flex: 1, minWidth: 220 }}>Kết nối tài khoản {m.auth.provider} để robot dùng được các công cụ của plugin.</p>
                <button className="btn btn-secondary btn-lg" onClick={() => setOauth(true)}>{m.auth.provider === 'Google' ? <GoogleLogo /> : <Icon name="link" />} Kết nối với {m.auth.provider}</button>
              </div>
            ))}
            {m.auth.type === 'key' && (
              <div className="row wrap" style={{ alignItems: 'flex-end' }}>
                <div className="field" style={{ flex: 1, minWidth: 260 }}><label htmlFor="pkey">{m.auth.label} <span className="small" style={{ color: 'var(--err)', fontWeight: 500 }}>Bắt buộc</span></label>
                  <PasswordInput id="pkey" value={e.secret} onChange={(v) => { set({ secret: v, connected: false }); setTest(null) }} placeholder={m.auth.placeholder} autoComplete="off" />
                </div>
                <button className="btn btn-secondary" onClick={runTest} disabled={test === 'testing'}>{test === 'testing' ? 'Đang kiểm tra…' : 'Kiểm tra'}</button>
              </div>
            )}
            {m.auth.type === 'mcp' && (<>
              <div className="field"><label htmlFor="purl">URL</label><input id="purl" className="input mono" value={m.auth.url} readOnly /></div>
              <div className="row wrap" style={{ alignItems: 'flex-end' }}>
                <div className="field" style={{ flex: '1 1 160px' }}><label htmlFor="phn">Header</label><input id="phn" className="input mono" value={e.headerName} onChange={(ev) => set({ headerName: ev.target.value })} /></div>
                <div className="field" style={{ flex: '2 1 220px' }}><label htmlFor="phv">Giá trị bí mật</label><PasswordInput id="phv" value={e.secret} onChange={(v) => set({ secret: v })} placeholder="Bearer …" autoComplete="off" /></div>
                <button className="btn btn-secondary" onClick={runTest} disabled={test === 'testing'}>{test === 'testing' ? 'Đang kiểm tra…' : 'Tải lại công cụ'}</button>
              </div>
            </>)}
            {m.auth.type === 'none' && <div className="row wrap"><span className="badge badge-ok"><Icon name="check" size={13} stroke={2.6} />Không cần tài khoản</span><p className="small muted">{m.auth.note}</p></div>}
            {test && test !== 'testing' && <span role="status" className="small" style={{ fontWeight: 600, color: test.ok ? 'var(--ok)' : 'var(--err)' }}>{test.msg}</span>}
            <hr className="divider" />
            <div><span className="label">Quyền plugin xin</span>
              <ul className="row wrap" style={{ margin: '8px 0 0', padding: 0, listStyle: 'none', gap: 6 }}>
                {m.perms.map((x) => <li key={x} className="badge badge-off" style={{ fontWeight: 500 }}><Icon name="lock" size={13} style={{ color: 'var(--ok)' }} />{x}</li>)}
              </ul>
            </div>
          </div>

          <div className="card section">
            <div className="row wrap"><h2 style={{ fontSize: 17, flex: 1 }}>Cài đặt</h2><span className="small muted">Sinh từ cấu hình plugin khai báo</span></div>
            <div className="grid-2">
              {m.config.map((c) => <ConfigField key={c.key} c={c} value={e.config[c.key]} onChange={(v) => setCfg(c.key, v)} />)}
            </div>
          </div>

          <div className="card section">
            <div className="row wrap"><h2 style={{ fontSize: 17, flex: 1 }}>Công cụ robot được dùng</h2><span className="small muted">{m.tools.length - e.toolsDeny.length}/{m.tools.length} đang bật</span></div>
            <ul className="list" style={{ margin: 0, padding: 0, listStyle: 'none' }}>
              {m.tools.map((x) => {
                const on = !e.toolsDeny.includes(x.name)
                return (
                  <li key={x.name} className="list-item" style={{ flexWrap: 'wrap' }}>
                    <div className="col" style={{ gap: 3, flex: '1 1 240px' }}>
                      <span className="row" style={{ gap: 8 }}><span className="mono" style={{ fontSize: 14, fontWeight: 600 }}>{x.name}</span><span className={`badge ${x.kind === 'write' ? 'badge-primary' : 'badge-ai'}`} style={{ fontSize: 11 }}>{x.kind === 'write' ? 'Ghi' : 'Đọc'}</span></span>
                      <span className="small muted">{x.desc}</span>
                    </div>
                    <Switch checked={on} onChange={(v) => set({ toolsDeny: v ? e.toolsDeny.filter((n) => n !== x.name) : [...e.toolsDeny, x.name] })} label={`Cho phép công cụ ${x.name}`} />
                  </li>
                )
              })}
            </ul>
            {m.tools.some((x) => x.kind === 'write') && (
              <label className="row" style={{ gap: 10 }}><input type="checkbox" checked={e.confirmWrite} onChange={(ev) => set({ confirmWrite: ev.target.checked })} style={{ width: 18, height: 18, accentColor: 'var(--focus)' }} />Robot hỏi lại bạn trước khi chạy công cụ ghi</label>
            )}
          </div>

          <div className="row wrap" style={{ justifyContent: 'space-between' }}>
            <button className="btn btn-danger-ghost" onClick={() => setRemove(true)}>Gỡ cài đặt plugin</button>
            <div className="row">
              {dirty && <span className="small muted">Có thay đổi chưa lưu</span>}
              <button className="btn btn-primary" onClick={save} disabled={!dirty}>Lưu cấu hình</button>
            </div>
          </div>
        </div>

        <div className="col" style={{ flex: '1 1 300px', minWidth: 0, gap: 20 }}>
          <div className="card section">
            <h2 style={{ fontSize: 17 }}>Robot được dùng plugin</h2>
            <div className="col" style={{ gap: 8 }} role="group" aria-label="Robot được dùng plugin">
              {state.robots.map((r) => {
                const on = e.robots.includes(r.id)
                return (
                  <label key={r.id} className="row" style={{ gap: 12, padding: '8px 12px 8px 8px', borderRadius: 14, border: `1.5px solid ${on ? 'var(--primary)' : 'var(--line)'}`, background: on ? 'var(--primary-soft)' : 'var(--card)', cursor: 'pointer' }}>
                    <RobotFace expression={r.status === 'offline' ? 'disconnected' : r.face} size={44} blink={false} rounded={9} label="" />
                    <span style={{ flex: 1, fontWeight: 600 }}>{r.name}</span>
                    <input type="checkbox" checked={on} onChange={(ev) => set({ robots: ev.target.checked ? [...e.robots, r.id] : e.robots.filter((x) => x !== r.id) })} style={{ width: 18, height: 18, accentColor: 'var(--focus)' }} />
                  </label>
                )
              })}
            </div>
          </div>

          <div className="card section" style={{ background: '#16181D', color: '#F4EFEA', borderColor: '#16181D' }}>
            <div className="row"><h2 style={{ fontSize: 16, flex: 1 }}>Dạng JSON</h2><button className="btn btn-sm" style={{ background: 'transparent', color: '#D6DAE1', borderColor: '#3A3E47' }} onClick={() => setShowJson((s) => !s)} aria-expanded={showJson}>{showJson ? 'Ẩn' : 'Hiện'}</button></div>
            {showJson && <pre className="mono" style={{ margin: 0, padding: 14, borderRadius: 12, background: '#0C0E13', color: '#EAFBFF', fontSize: 12.5, lineHeight: 1.6, overflowX: 'auto' }}>{entryJson(m, e)}</pre>}
            <span className="small" style={{ color: '#A9B0BB' }}>Khóa bí mật được mã hóa khi lưu và hiện dưới dạng ***.</span>
          </div>

          <div className="card section">
            <h2 style={{ fontSize: 17 }}>Lần gọi gần đây</h2>
            {e.log.length === 0 ? <p className="small muted">Chưa có lần gọi nào.</p> : (
              <ul className="list" style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                {e.log.map((l, i) => (
                  <li key={i} className="list-item" style={{ padding: '10px 0' }}>
                    <div className="col" style={{ gap: 2, flex: 1 }}><span className="mono small" style={{ fontWeight: 600 }}>{l.fn}</span><span className="small muted">{relTime(l.at)} · {fmtTime(l.at)} · {robotName(l.robot)}</span></div>
                    <span className="small num" style={{ color: l.ok ? 'var(--text-2)' : 'var(--err)' }}>{l.ok ? `${l.ms} ms` : 'Lỗi'}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="callout"><Icon name="sparkle" /><div><b>Dữ liệu gửi cho mô hình AI:</b> {m.data}</div></div>
        </div>
      </div>

      <Modal open={oauth} onClose={() => setOauth(false)} title={`Cho phép truy cập ${m.auth.provider}`} icon={m.auth.provider === 'Google' ? <GoogleLogo size={32} /> : <PluginLogo m={m} />}>
        <div className="col" style={{ gap: 14 }}>
          <p><b>Mochi Robot</b> muốn dùng tài khoản {m.auth.provider} <b>{account}</b> để:</p>
          <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none' }} className="col">{m.perms.map((x) => <li key={x} className="row small"><Icon name="check" size={16} style={{ color: 'var(--ok)' }} />{x}</li>)}</ul>
          <p className="small muted">Đây là màn hình mô phỏng cho bản demo.</p>
        </div>
        <div className="modal-foot">
          <button className="btn btn-secondary" onClick={() => { setOauth(false); setFailed(true) }}>Từ chối</button>
          <button className="btn btn-primary" onClick={() => { setOauth(false); setFailed(false); set({ connected: true, account }); toast(`Đã kết nối ${m.auth.provider}`) }}>Cho phép</button>
        </div>
      </Modal>
      <ConfirmDialog open={remove} onClose={() => setRemove(false)} title={`Gỡ ${m.name}?`} confirmText="Gỡ cài đặt"
        message={`Robot sẽ không thể dùng ${m.tools.length} công cụ của plugin này nữa. Cấu hình và khóa đã lưu sẽ bị xóa.`}
        onConfirm={() => { uninstallPlugin(m.id); toast(`Đã gỡ ${m.name}`); nav('/app/plugin') }} />
    </div>
  )
}

function ConfigField({ c, value, onChange }) {
  const id = `cf-${c.key}`
  if (c.kind === 'bool') return (
    <label className="row" style={{ gap: 10, alignItems: 'flex-start', paddingTop: 6 }}>
      <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} style={{ width: 18, height: 18, marginTop: 2, accentColor: 'var(--focus)', flex: 'none' }} />
      <span className="col" style={{ gap: 2 }}><b style={{ fontSize: 14 }}>{c.label}</b>{c.help && <span className="hint">{c.help}</span>}</span>
    </label>
  )
  const invalid = c.required && (value === '' || value == null)
  return (
    <div className="field">
      <label htmlFor={id}>{c.label} {c.required && <span className="small" style={{ color: 'var(--err)', fontWeight: 500 }}>Bắt buộc</span>}</label>
      {c.kind === 'select'
        ? <select id={id} className="select" value={value} onChange={(e) => onChange(e.target.value)}>{c.options.map((o) => <option key={o}>{o}</option>)}</select>
        : <input id={id} className={`input ${invalid ? 'invalid' : ''}`} type={c.kind} value={value} placeholder={c.placeholder} onChange={(e) => onChange(c.kind === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value)} aria-invalid={invalid} />}
      {c.help && <span className="hint">{c.help}</span>}
    </div>
  )
}

/* ======================= Tab Plugin trong trang robot ======================= */
export function RobotPlugins({ robot }) {
  const { state, updatePlugin } = useStore()
  const { byId } = useManifests()
  const toast = useToast()
  const list = state.plugins.installed.map((id) => byId[id]).filter(Boolean)
  if (!list.length) return <div className="card"><Empty expression="thinking" title="Chưa cài plugin nào" action={<Link className="btn btn-primary" to="/app/plugin">Mở trang Plugin</Link>}>Cài plugin để {robot.name} xem lịch, đọc email, ghi chú…</Empty></div>
  return (
    <div className="section">
      <div className="callout"><Icon name="plug" /><div style={{ flex: 1 }}>Chọn plugin {robot.name} được dùng. Cài thêm hoặc đổi cấu hình ở trang <Link to="/app/plugin">Plugin</Link>.</div></div>
      <div className="card" style={{ padding: '4px 20px' }}>
        <ul className="list" style={{ margin: 0, padding: 0, listStyle: 'none' }}>
          {list.map((m) => {
            const e = state.plugins.entries[m.id]
            const on = e.robots.includes(robot.id)
            const st = pluginStatus(m, e)
            return (
              <li key={m.id} className="list-item" style={{ flexWrap: 'wrap' }}>
                <PluginLogo m={m} />
                <div className="col" style={{ gap: 2, flex: '1 1 200px' }}><b>{m.name}</b><span className="small muted">{m.desc}</span></div>
                <span className={`badge ${st.cls}`}><span className="dot" />{st.label}</span>
                <Link to={`/app/plugin/${m.id}`} className="btn btn-ghost btn-sm">Cấu hình</Link>
                <Switch checked={on} onChange={(v) => { updatePlugin(m.id, (x) => ({ ...x, robots: v ? [...x.robots, robot.id] : x.robots.filter((r) => r !== robot.id) })); toast(`${robot.name} ${v ? 'được dùng' : 'không dùng'} ${m.name}`, 'info') }} label={`${robot.name} dùng ${m.name}`} />
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}
