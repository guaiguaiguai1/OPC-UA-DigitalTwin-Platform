import { useEffect, useState } from 'react'
import { Row, Col, Card, Statistic, Table, Tag, Spin, Typography } from 'antd'
import {
  DesktopOutlined,
  NodeIndexOutlined,
  AlertOutlined,
  HeartOutlined,
} from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'
import { getDashboardStats, getDeviceStatus, getAlertTrend, getUnhealthyDevices } from '../../api/services'

const { Title } = Typography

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

export default function Dashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [statusData, setStatusData] = useState<DeviceStatusItem[]>([])
  const [trendData, setTrendData] = useState<AlertTrendItem[]>([])
  const [unhealthyDevices, setUnhealthyDevices] = useState<DeviceItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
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
    }
    fetchData()
  }, [])

  const pieOption = {
    tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
    legend: { bottom: 0, textStyle: { color: '#333' } },
    series: [{
      type: 'pie',
      radius: ['40%', '65%'],
      center: ['50%', '45%'],
      avoidLabelOverlap: false,
      itemStyle: { borderRadius: 6, borderColor: '#fff', borderWidth: 2 },
      label: { show: false },
      emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
      data: statusData.map((item) => ({
        name: item.status.charAt(0).toUpperCase() + item.status.slice(1),
        value: item.count,
        itemStyle: { color: statusColors[item.status] || '#1890ff' },
      })),
    }],
  }

  const lineOption = {
    tooltip: { trigger: 'axis' },
    legend: { data: ['Critical', 'Warning', 'Info'], bottom: 0 },
    grid: { left: 40, right: 20, top: 20, bottom: 40 },
    xAxis: { type: 'category', data: trendData.map((d) => d.date), boundaryGap: false },
    yAxis: { type: 'value', minInterval: 1 },
    series: [
      { name: 'Critical', type: 'line', data: trendData.map((d) => d.critical), smooth: true, itemStyle: { color: '#ff4d4f' }, areaStyle: { color: 'rgba(255,77,79,0.1)' } },
      { name: 'Warning', type: 'line', data: trendData.map((d) => d.warning), smooth: true, itemStyle: { color: '#faad14' }, areaStyle: { color: 'rgba(250,173,20,0.1)' } },
      { name: 'Info', type: 'line', data: trendData.map((d) => d.info), smooth: true, itemStyle: { color: '#1890ff' }, areaStyle: { color: 'rgba(24,144,255,0.1)' } },
    ],
  }

  const columns = [
    { title: 'Device', dataIndex: 'name', key: 'name', render: (t: string) => <strong>{t}</strong> },
    { title: 'Type', dataIndex: 'type', key: 'type' },
    {
      title: 'Status', dataIndex: 'status', key: 'status',
      render: (s: string) => <Tag color={statusColors[s]}>{s.toUpperCase()}</Tag>,
    },
    {
      title: 'Health', dataIndex: 'healthScore', key: 'healthScore',
      render: (v: number) => (
        <span style={{ color: v < 60 ? '#ff4d4f' : v < 80 ? '#faad14' : '#52c41a', fontWeight: 600 }}>
          {v.toFixed(1)}%
        </span>
      ),
    },
    { title: 'Location', dataIndex: 'location', key: 'location' },
  ]

  if (loading) return <Spin size="large" style={{ display: 'block', margin: '100px auto' }} />

  return (
    <div>
      <Title level={4} style={{ marginBottom: 24 }}>Platform Overview</Title>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Statistic title="Total Devices" value={stats?.totalDevices} prefix={<DesktopOutlined style={{ color: '#1890ff' }} />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Statistic title="OPC UA Nodes" value={stats?.totalOpcNodes} prefix={<NodeIndexOutlined style={{ color: '#722ed1' }} />} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Statistic title="Active Alerts" value={stats?.activeAlerts} prefix={<AlertOutlined style={{ color: '#ff4d4f' }} />} valueStyle={{ color: (stats?.activeAlerts ?? 0) > 5 ? '#ff4d4f' : undefined }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card hoverable>
            <Statistic title="Avg Health Score" value={stats?.avgHealthScore} suffix="%" prefix={<HeartOutlined style={{ color: '#52c41a' }} />} precision={1} />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} lg={12}>
          <Card title="Device Status Distribution">
            <ReactECharts option={pieOption} style={{ height: 300 }} />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card title="Alert Trend (7 Days)">
            <ReactECharts option={lineOption} style={{ height: 300 }} />
          </Card>
        </Col>
      </Row>

      <Card title="Top 5 Unhealthy Devices" style={{ marginTop: 16 }}>
        <Table
          columns={columns}
          dataSource={unhealthyDevices}
          rowKey="id"
          pagination={false}
          size="small"
        />
      </Card>
    </div>
  )
}
