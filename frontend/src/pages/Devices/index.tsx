import { useEffect, useState } from 'react'
import { Table, Tag, Card, Typography, Space, Progress, Input, Select, Button, Drawer, Descriptions, Spin } from 'antd'
import { SearchOutlined, ReloadOutlined, DesktopOutlined, LineChartOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import ReactECharts from 'echarts-for-react'
import { listDevices, getDeviceDetail, getTelemetry } from '../../api/services'

const { Title, Text } = Typography

interface Device {
  id: number
  name: string
  type: string
  manufacturer: string
  model: string
  location: string
  status: string
  healthScore: number
}

const statusColors: Record<string, string> = {
  online: 'success',
  warning: 'warning',
  error: 'error',
  offline: 'default',
  maintenance: 'processing',
}

export default function Devices() {
  const navigate = useNavigate()
  const [devices, setDevices] = useState<Device[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [telemetryChart, setTelemetryChart] = useState<Record<string, unknown> | null>(null)

  const fetchDevices = async () => {
    setLoading(true)
    try {
      const params: Record<string, string | number> = {}
      if (search) params.search = search
      if (statusFilter) params.status = statusFilter
      const res = await listDevices(params)
      setDevices(res.data.items)
    } catch {
      setDevices([
        { id: 1, name: 'CNC-Lathe-001', type: 'CNC Machine', manufacturer: 'Mazak', model: 'QTN-200MY', location: 'Workshop-A / Line-A1', status: 'online', healthScore: 95.2 },
        { id: 2, name: 'Press-Hyd-008', type: 'Hydraulic Press', manufacturer: 'Schuler', model: 'MCP-200', location: 'Workshop-B / Line-B1', status: 'warning', healthScore: 72.4 },
        { id: 3, name: 'Robot-ABB-014', type: 'Industrial Robot', manufacturer: 'ABB', model: 'IRB-6700', location: 'Workshop-B / Line-B2', status: 'online', healthScore: 88.1 },
        { id: 4, name: 'Oven-Batch-017', type: 'Industrial Oven', manufacturer: 'Despatch', model: 'RAD-A-66', location: 'Workshop-C / Line-C1', status: 'error', healthScore: 45.8 },
        { id: 5, name: 'Conv-Belt-011', type: 'Conveyor', manufacturer: 'Siemens', model: 'SIMOVE-CV1', location: 'Workshop-B / Line-B2', status: 'online', healthScore: 91.3 },
      ])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchDevices() }, [search, statusFilter])

  const openDeviceDetail = async (device: Device) => {
    setSelectedDevice(device)
    setDrawerOpen(true)
    setDetailLoading(true)
    try {
      const [detailRes, teleRes] = await Promise.all([
        getDeviceDetail(device.id),
        getTelemetry({ device_id: device.id, hours: 24, limit: 100 }),
      ])
      const teleData = teleRes.data.items || []
      setTelemetryChart({
        tooltip: { trigger: 'axis' },
        legend: { data: ['Temperature', 'Vibration', 'Pressure'], bottom: 0 },
        grid: { left: 50, right: 20, top: 20, bottom: 40 },
        xAxis: { type: 'category', data: teleData.map((t: Record<string, string>) => new Date(t.timestamp).toLocaleTimeString()).reverse() },
        yAxis: [
          { type: 'value', name: 'Temp/Vib', position: 'left' },
          { type: 'value', name: 'Pressure', position: 'right' },
        ],
        series: [
          { name: 'Temperature', type: 'line', data: teleData.map((t: Record<string, number>) => t.temperature).reverse(), smooth: true, itemStyle: { color: '#ff4d4f' } },
          { name: 'Vibration', type: 'line', data: teleData.map((t: Record<string, number>) => t.vibration).reverse(), smooth: true, itemStyle: { color: '#faad14' } },
          { name: 'Pressure', type: 'line', yAxisIndex: 1, data: teleData.map((t: Record<string, number>) => t.pressure).reverse(), smooth: true, itemStyle: { color: '#1890ff' } },
        ],
      })
      setSelectedDevice({ ...device, ...detailRes.data.device })
    } catch {
      // Keep drawer open with basic info
    } finally {
      setDetailLoading(false)
    }
  }

  const columns = [
    {
      title: 'Device', dataIndex: 'name', key: 'name',
      render: (text: string, record: Device) => (
        <Space>
          <DesktopOutlined style={{ color: '#1890ff' }} />
          <a onClick={() => openDeviceDetail(record)} style={{ fontWeight: 500 }}>{text}</a>
        </Space>
      ),
    },
    { title: 'Type', dataIndex: 'type', key: 'type' },
    { title: 'Manufacturer', dataIndex: 'manufacturer', key: 'manufacturer' },
    {
      title: 'Status', dataIndex: 'status', key: 'status',
      render: (s: string) => <Tag color={statusColors[s]}>{s.toUpperCase()}</Tag>,
    },
    {
      title: 'Health Score', dataIndex: 'healthScore', key: 'healthScore',
      render: (v: number) => (
        <Progress
          percent={Math.round(v)}
          size="small"
          status={v < 60 ? 'exception' : v < 80 ? 'active' : 'normal'}
          style={{ width: 120 }}
        />
      ),
    },
    { title: 'Location', dataIndex: 'location', key: 'location' },
    {
      title: 'Action', key: 'action',
      render: (_: unknown, record: Device) => (
        <Button type="link" icon={<LineChartOutlined />} onClick={() => navigate(`/telemetry?deviceId=${record.id}`)}>
          Telemetry
        </Button>
      ),
    },
  ]

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>
        <DesktopOutlined style={{ marginRight: 8 }} /> Device Management
      </Title>
      <Card>
        <Space style={{ marginBottom: 16 }} wrap>
          <Input
            placeholder="Search devices..."
            prefix={<SearchOutlined />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 250 }}
            allowClear
          />
          <Select
            placeholder="Filter by status"
            value={statusFilter || undefined}
            onChange={(v) => setStatusFilter(v || '')}
            style={{ width: 160 }}
            allowClear
            options={[
              { value: 'online', label: 'Online' },
              { value: 'warning', label: 'Warning' },
              { value: 'error', label: 'Error' },
              { value: 'offline', label: 'Offline' },
              { value: 'maintenance', label: 'Maintenance' },
            ]}
          />
          <Button icon={<ReloadOutlined />} onClick={fetchDevices}>Refresh</Button>
        </Space>
        <Table columns={columns} dataSource={devices} rowKey="id" loading={loading} pagination={{ pageSize: 10 }} />
      </Card>

      <Drawer
        title={selectedDevice?.name || 'Device Details'}
        width={720}
        open={drawerOpen}
        onClose={() => { setDrawerOpen(false); setTelemetryChart(null); }}
      >
        {detailLoading ? (
          <Spin style={{ display: 'block', margin: '60px auto' }} />
        ) : selectedDevice ? (
          <div>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="Name">{selectedDevice.name}</Descriptions.Item>
              <Descriptions.Item label="Type">{selectedDevice.type}</Descriptions.Item>
              <Descriptions.Item label="Manufacturer">{selectedDevice.manufacturer}</Descriptions.Item>
              <Descriptions.Item label="Model">{selectedDevice.model}</Descriptions.Item>
              <Descriptions.Item label="Location">{selectedDevice.location}</Descriptions.Item>
              <Descriptions.Item label="Status"><Tag color={statusColors[selectedDevice.status]}>{selectedDevice.status?.toUpperCase()}</Tag></Descriptions.Item>
              <Descriptions.Item label="Health Score" span={2}>
                <Progress percent={Math.round(selectedDevice.healthScore)} status={selectedDevice.healthScore < 60 ? 'exception' : 'normal'} />
              </Descriptions.Item>
            </Descriptions>
            {telemetryChart && (
              <div style={{ marginTop: 16 }}>
                <Title level={5}>24-Hour Telemetry Trend</Title>
                <ReactECharts option={telemetryChart} style={{ height: 280 }} />
              </div>
            )}
          </div>
        ) : null}
      </Drawer>
    </div>
  )
}
