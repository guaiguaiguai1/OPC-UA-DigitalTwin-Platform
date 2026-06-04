import { useEffect, useState, useCallback, useRef } from 'react'
import { Card, Select, Typography, Row, Col, Statistic, Space, Tag, Spin } from 'antd'
import {
  LineChartOutlined,
  ThunderboltOutlined,
  DashboardOutlined,
  FireOutlined,
  ReloadOutlined,
} from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'
import { listDevices, getTelemetry, getLatestTelemetry } from '../../api/services'

const { Title, Text } = Typography

interface TelemetryPoint {
  timestamp: string
  temperature: number
  vibration: number
  pressure: number
  rpm: number
  current: number
  power: number
}

interface DeviceOption {
  id: number
  name: string
  type: string
}

const fallbackDevices: DeviceOption[] = [
  { id: 1, name: 'CNC-Lathe-001', type: 'CNC Machine' },
  { id: 2, name: 'CNC-Mill-002', type: 'CNC Machine' },
  { id: 3, name: 'Press-Hyd-008', type: 'Hydraulic Press' },
  { id: 4, name: 'Robot-ABB-014', type: 'Industrial Robot' },
  { id: 5, name: 'Oven-Batch-017', type: 'Industrial Oven' },
]

function generateMockTelemetry(hours: number): TelemetryPoint[] {
  const data: TelemetryPoint[] = []
  const now = Date.now()
  for (let i = hours * 6; i >= 0; i--) {
    const ts = new Date(now - i * 10 * 60000)
    data.push({
      timestamp: ts.toISOString(),
      temperature: 42 + Math.sin(i / 10) * 8 + Math.random() * 3,
      vibration: 3.5 + Math.sin(i / 8) * 1.5 + Math.random() * 0.5,
      pressure: 6 + Math.sin(i / 12) * 1 + Math.random() * 0.3,
      rpm: 3000 + Math.sin(i / 6) * 500 + Math.random() * 100,
      current: 15 + Math.sin(i / 9) * 3 + Math.random() * 1,
      power: 7.5 + Math.sin(i / 7) * 2 + Math.random() * 0.5,
    })
  }
  return data
}

function GaugeChart({ value, title, min, max, unit, color }: { value: number; title: string; min: number; max: number; unit: string; color: string }) {
  const option = {
    series: [{
      type: 'gauge',
      min,
      max,
      progress: { show: true, width: 14, itemStyle: { color } },
      axisLine: { lineStyle: { width: 14, color: [[0.3, '#52c41a'], [0.7, '#faad14'], [1, '#ff4d4f']] } },
      axisTick: { show: false },
      splitLine: { length: 10, lineStyle: { width: 2, color: '#999' } },
      axisLabel: { distance: 20, fontSize: 10, color: '#666' },
      pointer: { itemStyle: { color } },
      anchor: { show: true, size: 14, itemStyle: { borderWidth: 2, borderColor: color } },
      title: { show: true, offsetCenter: [0, '70%'], fontSize: 12, color: '#333' },
      detail: { valueAnimation: true, fontSize: 20, offsetCenter: [0, '40%'], formatter: `{value} ${unit}`, color },
      data: [{ value: Math.round(value * 10) / 10, name: title }],
    }],
  }
  return <ReactECharts option={option} style={{ height: 220 }} />
}

export default function Telemetry() {
  const [devices, setDevices] = useState<DeviceOption[]>([])
  const [selectedDeviceId, setSelectedDeviceId] = useState<number | null>(null)
  const [telemetryData, setTelemetryData] = useState<TelemetryPoint[]>([])
  const [latestValues, setLatestValues] = useState<TelemetryPoint | null>(null)
  const [loading, setLoading] = useState(false)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    const fetchDevices = async () => {
      try {
        const res = await listDevices({ limit: 100 })
        setDevices(res.data.items)
        if (res.data.items.length > 0) setSelectedDeviceId(res.data.items[0].id)
      } catch {
        setDevices(fallbackDevices)
        setSelectedDeviceId(1)
      }
    }
    fetchDevices()
  }, [])

  const fetchTelemetry = useCallback(async (deviceId: number) => {
    setLoading(true)
    try {
      const res = await getTelemetry({ device_id: deviceId, hours: 24, limit: 200 })
      const items: TelemetryPoint[] = (res.data.items || []).reverse()
      setTelemetryData(items)
      if (items.length > 0) setLatestValues(items[items.length - 1])
    } catch {
      const mock = generateMockTelemetry(24)
      setTelemetryData(mock)
      setLatestValues(mock[mock.length - 1])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!selectedDeviceId) return
    fetchTelemetry(selectedDeviceId)
    // Simulate live updates every 5 seconds
    intervalRef.current = setInterval(() => {
      setTelemetryData((prev) => {
        if (prev.length === 0) return prev
        const last = prev[prev.length - 1]
        const newPoint: TelemetryPoint = {
          timestamp: new Date().toISOString(),
          temperature: last.temperature + (Math.random() - 0.5) * 2,
          vibration: Math.max(0, last.vibration + (Math.random() - 0.5) * 0.5),
          pressure: Math.max(0, last.pressure + (Math.random() - 0.5) * 0.3),
          rpm: Math.max(0, last.rpm + (Math.random() - 0.5) * 100),
          current: Math.max(0, last.current + (Math.random() - 0.5) * 1),
          power: Math.max(0, last.power + (Math.random() - 0.5) * 0.5),
        }
        setLatestValues(newPoint)
        return [...prev.slice(-199), newPoint]
      })
    }, 5000)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [selectedDeviceId, fetchTelemetry])

  const times = telemetryData.map((d) => new Date(d.timestamp).toLocaleTimeString())

  const makeLineOption = (field: keyof TelemetryPoint, name: string, color: string, unit: string) => ({
    tooltip: { trigger: 'axis', formatter: (params: Array<{ name: string; value: number }>) => `${params[0]?.name}<br/>${name}: ${params[0]?.value?.toFixed(2)} ${unit}` },
    grid: { left: 50, right: 20, top: 10, bottom: 30 },
    xAxis: { type: 'category', data: times, boundaryGap: false, axisLabel: { fontSize: 10 } },
    yAxis: { type: 'value', name: unit, nameTextStyle: { fontSize: 10 } },
    series: [{
      name,
      type: 'line',
      data: telemetryData.map((d) => d[field]),
      smooth: true,
      lineStyle: { color, width: 2 },
      areaStyle: { color: { type: 'linear', x: 0, y: 0, x2: 0, y2: 1, colorStops: [{ offset: 0, color: color + '40' }, { offset: 1, color: color + '05' }] } },
      itemStyle: { color },
      showSymbol: false,
    }],
  })

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>
        <LineChartOutlined style={{ marginRight: 8 }} /> Real-Time Telemetry Dashboard
      </Title>
      <Space style={{ marginBottom: 16 }}>
        <Select
          style={{ width: 300 }}
          placeholder="Select a device"
          value={selectedDeviceId}
          onChange={setSelectedDeviceId}
          showSearch
          optionFilterProp="label"
          options={devices.map((d) => ({ value: d.id, label: `${d.name} (${d.type})` }))}
        />
        <Tag color="processing">Live</Tag>
      </Space>

      {loading ? (
        <Spin size="large" style={{ display: 'block', margin: '60px auto' }} />
      ) : latestValues ? (
        <>
          <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
            <Col xs={12} sm={8} lg={4}>
              <Card size="small"><Statistic title="Temperature" value={latestValues.temperature} precision={1} suffix="C" prefix={<FireOutlined style={{ color: '#ff4d4f' }} />} /></Card>
            </Col>
            <Col xs={12} sm={8} lg={4}>
              <Card size="small"><Statistic title="Vibration" value={latestValues.vibration} precision={2} suffix="mm/s" prefix={<ThunderboltOutlined style={{ color: '#faad14' }} />} /></Card>
            </Col>
            <Col xs={12} sm={8} lg={4}>
              <Card size="small"><Statistic title="Pressure" value={latestValues.pressure} precision={2} suffix="bar" prefix={<DashboardOutlined style={{ color: '#1890ff' }} />} /></Card>
            </Col>
            <Col xs={12} sm={8} lg={4}>
              <Card size="small"><Statistic title="RPM" value={latestValues.rpm} precision={0} suffix="rpm" /></Card>
            </Col>
            <Col xs={12} sm={8} lg={4}>
              <Card size="small"><Statistic title="Current" value={latestValues.current} precision={2} suffix="A" /></Card>
            </Col>
            <Col xs={12} sm={8} lg={4}>
              <Card size="small"><Statistic title="Power" value={latestValues.power} precision={2} suffix="kW" /></Card>
            </Col>
          </Row>

          <Row gutter={[16, 16]}>
            <Col xs={24} lg={8}>
              <GaugeChart value={latestValues.temperature} title="Temperature" min={0} max={100} unit="C" color="#ff4d4f" />
            </Col>
            <Col xs={24} lg={8}>
              <GaugeChart value={latestValues.vibration} title="Vibration" min={0} max={10} unit="mm/s" color="#faad14" />
            </Col>
            <Col xs={24} lg={8}>
              <GaugeChart value={latestValues.pressure} title="Pressure" min={0} max={20} unit="bar" color="#1890ff" />
            </Col>
          </Row>

          <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
            <Col xs={24} lg={12}>
              <Card title="Temperature Trend" size="small">
                <ReactECharts option={makeLineOption('temperature', 'Temperature', '#ff4d4f', 'C')} style={{ height: 200 }} />
              </Card>
            </Col>
            <Col xs={24} lg={12}>
              <Card title="Vibration Trend" size="small">
                <ReactECharts option={makeLineOption('vibration', 'Vibration', '#faad14', 'mm/s')} style={{ height: 200 }} />
              </Card>
            </Col>
          </Row>
          <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
            <Col xs={24} lg={12}>
              <Card title="Pressure Trend" size="small">
                <ReactECharts option={makeLineOption('pressure', 'Pressure', '#1890ff', 'bar')} style={{ height: 200 }} />
              </Card>
            </Col>
            <Col xs={24} lg={12}>
              <Card title="Power Consumption Trend" size="small">
                <ReactECharts option={makeLineOption('power', 'Power', '#722ed1', 'kW')} style={{ height: 200 }} />
              </Card>
            </Col>
          </Row>
        </>
      ) : (
        <Card style={{ textAlign: 'center', padding: 60 }}>
          <ReloadOutlined style={{ fontSize: 48, color: '#d9d9d9' }} />
          <Title level={5} style={{ marginTop: 16 }}>Select a device to view telemetry</Title>
        </Card>
      )}
    </div>
  )
}
