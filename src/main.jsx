import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import './styles.css'
import { StoreProvider, useStore } from './data/store.jsx'
import { ToastProvider } from './components/ui.jsx'
import Landing from './pages/Landing.jsx'
import { Login, Register, Forgot } from './pages/Auth.jsx'
import AppLayout from './pages/AppLayout.jsx'
import Robots from './pages/Robots.jsx'
import Reminders from './pages/Reminders.jsx'
import Account from './pages/Account.jsx'
import Simulator from './pages/Simulator.jsx'
import Plugins, { PluginConfig } from './pages/Plugins.jsx'
import Automations, { AutomationEdit } from './pages/Automations.jsx'
import Admin from './pages/Admin.jsx'
import { HistoryPage, LegacyRobotRedirect, MemoryPage, ProvidersPage, TestOnWebPage } from './pages/RobotPages.jsx'
import RobotSettingsPage from './pages/RobotSettingsPage.jsx'

function RequireAuth({ children }) {
  const { state } = useStore()
  const loc = useLocation()
  if (!state.user) return <Navigate to="/dang-nhap" replace state={{ from: loc.pathname }} />
  return children
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <StoreProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/dang-nhap" element={<Login />} />
            <Route path="/dang-ky" element={<Register />} />
            <Route path="/quen-mat-khau" element={<Forgot />} />
            <Route path="/gia-lap" element={<Simulator />} />
            <Route path="/app" element={<RequireAuth><AppLayout /></RequireAuth>}>
              <Route index element={<Navigate to="robot" replace />} />
              <Route path="robot" element={<Robots />} />
              <Route path="robot/:id" element={<LegacyRobotRedirect />} />
              <Route path="robot/:id/:tab" element={<LegacyRobotRedirect />} />
              <Route path="robot/:id/:tab/:sub" element={<LegacyRobotRedirect />} />
              <Route path="thu-tren-web" element={<TestOnWebPage />} />
              <Route path="tro-chuyen" element={<Navigate to="/app/thu-tren-web" replace />} />
              <Route path="cai-dat" element={<RobotSettingsPage />} />
              <Route path="tinh-cach" element={<Navigate to="/app/cai-dat?tab=tinh-cach" replace />} />
              <Route path="tri-nho" element={<MemoryPage />} />
              <Route path="lich-su" element={<HistoryPage />} />
              <Route path="lich-su/:conv" element={<HistoryPage />} />
              <Route path="nha-cung-cap" element={<ProvidersPage />} />
              <Route path="hen-gio" element={<Automations />} />
              <Route path="hen-gio/:jid" element={<AutomationEdit />} />
              <Route path="admin" element={<Admin />} />
              <Route path="plugin" element={<Plugins />} />
              <Route path="plugin/:pid" element={<PluginConfig />} />
              <Route path="loi-nhac" element={<Reminders />} />
              <Route path="tai-khoan" element={<Account />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </StoreProvider>
  </React.StrictMode>,
)
