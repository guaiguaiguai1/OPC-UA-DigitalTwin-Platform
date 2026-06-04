import { useEffect } from 'react'
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Avatar, Dropdown, Space, Typography } from 'antd'
import {
  DashboardOutlined,
  NodeIndexOutlined,
  DesktopOutlined,
  AlertOutlined,
  LineChartOutlined,
  BoxPlotOutlined,
  LogoutOutlined,
  UserOutlined,
  CloudServerOutlined,
} from '@ant-design/icons'
import { useAuthStore } from './store/authStore'
import Dashboard from './pages/Dashboard'
import NodeExplorer from './pages/NodeExplorer'
import Devices from './pages/Devices'
import ThreeDView from './pages/ThreeDView'
import Telemetry from './pages/Telemetry'
import Alerts from './pages/Alerts'
import Login from './pages/Login'

const { Header, Sider, Content } = Layout
const { Text } = Typography

const menuItems = [
  { key: '/', icon: <DashboardOutlined />, label: 'Dashboard | 首页总览' },
  { key: '/nodes', icon: <NodeIndexOutlined />, label: 'OPC UA Explorer | 节点浏览' },
  { key: '/devices', icon: <DesktopOutlined />, label: 'Devices | 设备管理' },
  { key: '/3d-view', icon: <BoxPlotOutlined />, label: '3D Factory | 三维工厂' },
  { key: '/telemetry', icon: <LineChartOutlined />, label: 'Telemetry | 远程监测' },
  { key: '/alerts', icon: <AlertOutlined />, label: 'Alerts | 告警中心' },
]

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  if (!isAuthenticated) return <Navigate to="/login" replace />
  return <>{children}</>
}

function AppLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuthStore()

  const userMenuItems = [
    { key: 'profile', icon: <UserOutlined />, label: `${user?.fullName || user?.username} (${user?.role})` },
    { type: 'divider' as const },
    { key: 'logout', icon: <LogoutOutlined />, label: 'Logout', danger: true },
  ]

  const handleUserMenu = ({ key }: { key: string }) => {
    if (key === 'logout') {
      logout()
      navigate('/login')
    }
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        width={220}
        style={{ background: '#001529' }}
        breakpoint="lg"
        collapsedWidth={80}
      >
        <div
          style={{
            height: 64,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #001529 0%, #003a70 50%, #00528a 100%)',
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 6,
                background: 'linear-gradient(135deg, #1890ff, #36cfc9)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 8px rgba(24,144,255,0.35)',
              }}
            >
              <CloudServerOutlined style={{ fontSize: 18, color: '#fff' }} />
            </div>
            <div>
              <Text style={{ color: '#fff', fontSize: 14, fontWeight: 600, lineHeight: '20px', display: 'block' }}>
                OPC UA Digital Twin
              </Text>
              <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: 10, lineHeight: '14px', display: 'block' }}>
                v1.0
              </Text>
            </div>
          </div>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ borderRight: 0 }}
        />
      </Sider>
      <Layout>
        <Header
          style={{
            background: '#fff',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
            borderBottom: '2px solid transparent',
            borderImage: 'linear-gradient(90deg, #1890ff, #36cfc9, #722ed1) 1',
          }}
        >
          <Text style={{ fontSize: 16, fontWeight: 500 }}>
            {menuItems.find((m) => m.key === location.pathname)?.label || 'OPC UA Digital Twin Platform'}
          </Text>
          <Dropdown menu={{ items: userMenuItems, onClick: handleUserMenu }} placement="bottomRight">
            <Space style={{ cursor: 'pointer' }}>
              <Avatar style={{ backgroundColor: '#1890ff' }} icon={<UserOutlined />} />
              <Text>{user?.username}</Text>
            </Space>
          </Dropdown>
        </Header>
        <Content style={{ margin: 16, padding: 24, background: '#f0f2f5', minHeight: 280, overflow: 'auto' }}>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/nodes" element={<NodeExplorer />} />
            <Route path="/devices" element={<Devices />} />
            <Route path="/3d-view" element={<ThreeDView />} />
            <Route path="/telemetry" element={<Telemetry />} />
            <Route path="/alerts" element={<Alerts />} />
          </Routes>
        </Content>
      </Layout>
    </Layout>
  )
}

export default function App() {
  const { loadFromStorage, isAuthenticated } = useAuthStore()

  useEffect(() => {
    loadFromStorage()
  }, [loadFromStorage])

  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <Login />} />
      <Route
        path="/*"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      />
    </Routes>
  )
}
