import { useEffect, useState, useRef, useCallback } from 'react'
import { Row, Col, Card, Table, Tag, Spin, Typography, Space, Progress } from 'antd'
import {
  DesktopOutlined,
  NodeIndexOutlined,
  AlertOutlined,
  HeartOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  CloseCircleOutlined,
  PauseCircleOutlined,
  ToolOutlined,
} from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'
import { getDashboardStats, getDeviceStatus, getAlertTrend, getUnhealthyDevices } from '../../api/services'

const { Title, Text } = Typography

interface DashboardStats {
  totalDevices: number
  totalOpcNodes: number
  activeAlerts: number
  avgHealthScore: number
}

interface DeviceStatusItem {
  status: string
  count: number
}

interface AlertTrendItem {
  date: string
  critical: number
  warning: number
  info: number
}

interface DeviceItem {
  id: number
  name: string
  type: string
  status: string
  healthScore: number
  location: string
}

const statusColors: Record<string, string> = {
  online: '#52c41a',
  warning: '#faad14',
  error: '#ff4d4f',
  offline: '#8c8c8c',
  maintenance: '#1890ff',
}

const statusLabels: Record<string, string> = {
  online: 'Online | 在线',
  warning: 'Warning | 告警',
  error: 'Error | 故障',
  offline: 'Offline | 离线',
  maintenance: 'Maintenance | 维护',
}

const statusIcons: Record<string, React.ReactNode> = {
  online: <CheckCircleOutlined />,
  warning: <WarningOutlined />,
  error: <CloseCircleOutlined />,
  offline: <PauseCircleOutlined />,
  maintenance: <ToolOutlined />,
}

interface StatCardProps {
  title: string
  value: number
  suffix?: string
  precision?: number
  gradient: string
  icon: React.ReactNode
}

function AnimatedNumber({ target, precision = 0 }: { target: number; precision?: number }) {
  const [display, setDisplay] = useState(0)
  const ref = useRef<number>(0)
  const frameRef = useRef<number>(0)

  useEffect(() => {
    const start = ref.current
    const diff = target - start
    const duration = 1200
    const startTime = performance.now()

    const animate = (now: number) => {
      const elapsed = now - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      const current = start + diff * eased
      setDisplay(current)

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(animate)
      } else {
        ref.current = target
      }
    }

    frameRef.current = requestAnimationFrame(animate)
    return () => cancelAnimationFrame(frameRef.current)
  }, [target])

  return <>{precision > 0 ? display.toFixed(precision) : Math.round(display)}</>
}

function StatCard({ title, value, suffix, precision, gradient, icon }: StatCardProps) {
  return (
    <Card
      hoverable
      bordered={false}
      style={{
        background: gradient,
        borderRadius: 12,
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        overflow: 'hidden',
        position: 'relative',
      }}
      bodyStyle={{ padding: '20px 24px' }}
    >
      <div
        style={{
          position: 'absolute',
          top: -20,
          right: -20,
          width: 80,
          height: 80,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.1)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: -30,
          right: 20,
          width: 60,
          height: 60,
          borderRadius: '50%',
          background: 'rgba(255,255,255,0.06)',
        }}
      />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 13, display: 'block', marginBottom: 8 }}>
            {title}
          </Text>
          <div style={{ color: '#fff', fontSize: 32, fontWeight: 700, lineHeight: 1 }}>
            <AnimatedNumber target={value} precision={precision} />
            {suffix && <span style={{ fontSize: 16, marginLeft: 4, fontWeight: 400 }}>{suffix}</span>}
          </div>
        </div>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: 'rgba(255,255,255,0.2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 24,
            color: '#fff',
          }}
        >
          {icon}
        </div>
      </div>
    </Card>
  )
}

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [statusData, setStatusData] = useState<DeviceStatusItem[]>([])
  const [trendData, setTrendData] = useState<AlertTrendItem[]>([])
  const [unhealthyDevices, setUnhealthyDevices] = useState<DeviceItem[]>([])
  const [loading, setLoading] = useState(true)

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, statusRes, trendRes, unhealthyRes] = await Promise.all([
        getDashboardStats(),
        getDeviceStatus(),
        getAlertTrend(7),
        getUnhealthyDevices(5),
      ])
      setStats(statsRes.data)
      setStatusData(statusRes.data)
      setTrendData(trendRes.data)
      setUnhealthyDevices(unhealthyRes.data)
    } catch {
      // Fallback mock data
      setStats({ totalDevices: 20, totalOpcNodes: 180, activeAlerts: 8, avgHealthScore: 78.5 })
      setStatusData([
        { status: 'online', count: 12 },
        { status: 'warning', count: 3 },
        { status: 'error', count: 2 },
        { status: 'offline', count: 1 },
        { status: 'maintenance', count: 2 },
      ])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const pieOption = {
    tooltip: { trigger: 'item' as const, formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0, textStyle: { color: '#555', fontSize: 12 } },
    series: [{
      type: 'pie' as const,
      radius: ['42%', '68%'],
      center: ['50%', '42%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 8, borderColor: '#fff', borderWidth: 3 },
      label: { show: false },
      emphasis: {
        label: { show: true, fontSize: 14, fontWeight: 'bold' as const },
        itemStyle: { shadowBlur: 10, shadowOffsetX: 0, shadowColor: 'rgba(0,0,0,0.2)' },
      },
      data: statusData.map((item) => ({
        name: statusLabels[item.status] || item.status.charAt(0).toUpperCase() + item.status.slice(1),
        value: item.count,
        itemStyle: { color: statusColors[item.status] || '#1890ff' },
      })),
    }],
  }

  const lineOption = {
    tooltip: {
      trigger: 'axis' as const,
      backgroundColor: 'rgba(255,255,255,0.95)',
      borderColor: '#e8e8e8',
      borderWidth: 1,
      textStyle: { color: '#333' },
    },
    legend: {
      data: ['Critical | 严重', 'Warning | 警告', 'Info | 信息'],
      bottom: 0,
      textStyle: { color: '#555', fontSize: 12 },
    },
    grid: { left: 50, right: 20, top: 20, bottom: 45 },
    xAxis: {
      type: 'category' as const,
      data: trendData.map((d) => d.date),
      boundaryGap: false,
      axisLine: { lineStyle: { color: '#d9d9d9' } },
      axisLabel: { color: '#888' },
    },
    yAxis: {
      type: 'value' as const,
      minInterval: 1,
      axisLine: { show: false },
      splitLine: { lineStyle: { color: '#f0f0f0', type: 'dashed' as const } },
      axisLabel: { color: '#888' },
    },
    series: [
      {
        name: 'Critical | 严重',
        type: 'line' as const,
        data: trendData.map((d) => d.critical),
        smooth: true,
        itemStyle: { color: '#ff4d4f' },
        lineStyle: { width: 2.5 },
        areaStyle: {
          color: {
            type: 'linear' as const,
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(255,77,79,0.25)' },
              { offset: 1, color: 'rgba(255,77,79,0.02)' },
            ],
          },
        },
      },
      {
        name: 'Warning | 警告',
        type: 'line' as const,
        data: trendData.map((d) => d.warning),
        smooth: true,
        itemStyle: { color: '#faad14' },
        lineStyle: { width: 2.5 },
        areaStyle: {
          color: {
            type: 'linear' as const,
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(250,173,20,0.2)' },
              { offset: 1, color: 'rgba(250,173,20,0.02)' },
            ],
          },
        },
      },
      {
        name: 'Info | 信息',
        type: 'line' as const,
        data: trendData.map((d) => d.info),
        smooth: true,
        itemStyle: { color: '#1890ff' },
        lineStyle: { width: 2.5 },
        areaStyle: {
          color: {
            type: 'linear' as const,
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(24,144,255,0.2)' },
              { offset: 1, color: 'rgba(24,144,255,0.02)' },
            ],
          },
        },
      },
    ],
  }

  const columns = [
    { title: 'Device', dataIndex: 'name', key: 'name', render: (t: string) => <strong>{t}</strong> },
    { title: 'Type', dataIndex: 'type', key: 'type' },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (s: string) => <Tag color={statusColors[s]}>{s.toUpperCase()}</Tag>,
    },
    {
      title: 'Health',
      dataIndex: 'healthScore',
      key: 'healthScore',
      render: (v: number) => (
        <Space size={8}>
          <Progress
            percent={v}
            size="small"
            strokeColor={v < 60 ? '#ff4d4f' : v < 80 ? '#faad14' : '#52c41a'}
            style={{ width: 80, marginBottom: 0 }}
            showInfo={false}
          />
          <span style={{ color: v < 60 ? '#ff4d4f' : v < 80 ? '#faad14' : '#52c41a', fontWeight: 600, fontSize: 13 }}>
            {v.toFixed(1)}%
          </span>
        </Space>
      ),
    },
    { title: 'Location', dataIndex: 'location', key: 'location' },
  ]

  const totalDevices = statusData.reduce((sum, item) => sum + item.count, 0)

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>
        Platform Overview | 平台总览
      </Title>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="Total Devices | 设备总数"
            value={stats?.totalDevices ?? 0}
            gradient="linear-gradient(135deg, #1890ff 0%, #40a9ff 100%)"
            icon={<DesktopOutlined />}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="OPC UA Nodes | UA节点"
            value={stats?.totalOpcNodes ?? 0}
            gradient="linear-gradient(135deg, #722ed1 0%, #9254de 100%)"
            icon={<NodeIndexOutlined />}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="Active Alerts | 活跃告警"
            value={stats?.activeAlerts ?? 0}
            gradient="linear-gradient(135deg, #ff4d4f 0%, #ff7875 100%)"
            icon={<AlertOutlined />}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <StatCard
            title="Avg Health Score | 平均健康度"
            value={stats?.avgHealthScore ?? 0}
            suffix="%"
            precision={1}
            gradient="linear-gradient(135deg, #52c41a 0%, #73d13d 100%)"
            icon={<HeartOutlined />}
          />
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={16}>
          <Card
            title={<span>Alert Trend | 告警趋势 (7 Days)</span>}
            bordered={false}
            style={{ borderRadius: 12 }}
          >
            <ReactECharts option={lineOption} style={{ height: 300 }} />
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card
            title={<span>Device Status | 设备状态</span>}
            bordered={false}
            style={{ borderRadius: 12 }}
          >
            <ReactECharts option={pieOption} style={{ height: 300 }} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={10}>
          <Card
            title={<span>Factory Overview | 工厂概览</span>}
            bordered={false}
            style={{ borderRadius: 12 }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {statusData.map((item) => (
                <div
                  key={item.status}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 14px',
                    background: '#fafafa',
                    borderRadius: 8,
                    border: '1px solid #f0f0f0',
                  }}
                >
                  <div
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 8,
                      background: statusColors[item.status] + '18',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: statusColors[item.status],
                      fontSize: 16,
                    }}
                  >
                    {statusIcons[item.status]}
                  </div>
                  <div style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13, display: 'block' }}>
                      {statusLabels[item.status] || item.status}
                    </Text>
                    <Text type="secondary" style={{ fontSize: 11 }}>
                      {totalDevices > 0 ? ((item.count / totalDevices) * 100).toFixed(0) : 0}% of total
                    </Text>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <Text strong style={{ fontSize: 20, color: statusColors[item.status] }}>
                      {item.count}
                    </Text>
                    <Text type="secondary" style={{ fontSize: 11, display: 'block' }}>
                      devices
                    </Text>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={14}>
          <Card
            title={<span>Top 5 Unhealthy Devices | 健康度最低设备</span>}
            bordered={false}
            style={{ borderRadius: 12 }}
          >
            <Table
              columns={columns}
              dataSource={unhealthyDevices}
              rowKey="id"
              pagination={false}
              size="small"
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}
