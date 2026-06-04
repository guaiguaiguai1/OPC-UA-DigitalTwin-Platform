import { useEffect, useState } from 'react'
import { Table, Tag, Card, Typography, Space, Button, Select, message, Popconfirm, Badge, Statistic, Row, Col } from 'antd'
import { AlertOutlined, CheckCircleOutlined, WarningOutlined, CloseCircleOutlined, InfoCircleOutlined, ReloadOutlined } from '@ant-design/icons'
import { listAlerts, resolveAlert } from '../../api/services'

const { Title } = Typography

interface Alert {
  id: number
  deviceId: number
  type: string
  severity: string
  message: string
  isResolved: boolean
  createdAt: string
  resolvedAt: string | null
}

const severityConfig: Record<string, { color: string; icon: React.ReactNode }> = {
  critical: { color: 'error', icon: <CloseCircleOutlined /> },
  warning: { color: 'warning', icon: <WarningOutlined /> },
  info: { color: 'processing', icon: <InfoCircleOutlined /> },
}

const fallbackAlerts: Alert[] = [
  { id: 1, deviceId: 1, type: 'temperature_high', severity: 'critical', message: 'Temperature exceeded 92C - above critical threshold', isResolved: false, createdAt: new Date(Date.now() - 3600000).toISOString(), resolvedAt: null },
  { id: 2, deviceId: 3, type: 'vibration_high', severity: 'warning', message: 'Vibration levels elevated at 5.2 mm/s - bearing wear suspected', isResolved: false, createdAt: new Date(Date.now() - 7200000).toISOString(), resolvedAt: null },
  { id: 3, deviceId: 5, type: 'pressure_low', severity: 'warning', message: 'System pressure dropped to 3.8 bar - check hydraulic lines', isResolved: true, createdAt: new Date(Date.now() - 86400000).toISOString(), resolvedAt: new Date(Date.now() - 82800000).toISOString() },
  { id: 4, deviceId: 8, type: 'current_high', severity: 'critical', message: 'Motor current spike detected at 28.5A - possible overload', isResolved: false, createdAt: new Date(Date.now() - 1800000).toISOString(), resolvedAt: null },
  { id: 5, deviceId: 10, type: 'maintenance_due', severity: 'info', message: 'Scheduled maintenance approaching - 48 hours until next service', isResolved: false, createdAt: new Date(Date.now() - 14400000).toISOString(), resolvedAt: null },
  { id: 6, deviceId: 14, type: 'power_anomaly', severity: 'info', message: 'Abnormal power consumption pattern detected - 2.3 kW baseline shift', isResolved: true, createdAt: new Date(Date.now() - 172800000).toISOString(), resolvedAt: new Date(Date.now() - 169200000).toISOString() },
]

export default function Alerts() {
  const [alerts, setAlerts] = useState<Alert[]>([])
  const [loading, setLoading] = useState(true)
  const [severityFilter, setSeverityFilter] = useState<string>('')
  const [statusFilter, setStatusFilter] = useState<string>('')

  const fetchAlerts = async () => {
    setLoading(true)
    try {
      const params: Record<string, string | number | boolean> = { limit: 100 }
      if (severityFilter) params.severity = severityFilter
      if (statusFilter === 'active') params.is_resolved = false
      if (statusFilter === 'resolved') params.is_resolved = true
      const res = await listAlerts(params)
      setAlerts(res.data.items)
    } catch {
      setAlerts(fallbackAlerts)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAlerts() }, [severityFilter, statusFilter])

  const handleResolve = async (id: number) => {
    try {
      await resolveAlert(id)
      message.success('Alert resolved')
      fetchAlerts()
    } catch {
      setAlerts((prev) => prev.map((a) => a.id === id ? { ...a, isResolved: true, resolvedAt: new Date().toISOString() } : a))
      message.success('Alert resolved (local)')
    }
  }

  const activeCount = alerts.filter((a) => !a.isResolved).length
  const criticalCount = alerts.filter((a) => !a.isResolved && a.severity === 'critical').length

  const columns = [
    {
      title: 'Severity', dataIndex: 'severity', key: 'severity', width: 120,
      render: (s: string) => {
        const cfg = severityConfig[s] || { color: 'default', icon: null }
        return <Tag color={cfg.color} icon={cfg.icon}>{s.toUpperCase()}</Tag>
      },
    },
    { title: 'Type', dataIndex: 'type', key: 'type', render: (t: string) => t.replace(/_/g, ' ') },
    { title: 'Message', dataIndex: 'message', key: 'message', ellipsis: true },
    {
      title: 'Status', dataIndex: 'isResolved', key: 'isResolved', width: 100,
      render: (v: boolean) => v
        ? <Badge status="success" text="Resolved" />
        : <Badge status="error" text="Active" />,
    },
    {
      title: 'Created', dataIndex: 'createdAt', key: 'createdAt', width: 180,
      render: (t: string) => t ? new Date(t).toLocaleString() : '-',
    },
    {
      title: 'Action', key: 'action', width: 120,
      render: (_: unknown, record: Alert) => !record.isResolved ? (
        <Popconfirm title="Mark this alert as resolved?" onConfirm={() => handleResolve(record.id)}>
          <Button type="link" icon={<CheckCircleOutlined />} size="small" style={{ color: '#52c41a' }}>
            Resolve
          </Button>
        </Popconfirm>
      ) : (
        <Tag color="success">Resolved</Tag>
      ),
    },
  ]

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>
        <AlertOutlined style={{ marginRight: 8 }} /> Alert Management
      </Title>

      <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <Card size="small"><Statistic title="Total Alerts" value={alerts.length} prefix={<AlertOutlined style={{ color: '#1890ff' }} />} /></Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small"><Statistic title="Active" value={activeCount} valueStyle={{ color: '#ff4d4f' }} prefix={<WarningOutlined />} /></Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small"><Statistic title="Critical" value={criticalCount} valueStyle={{ color: '#ff4d4f' }} prefix={<CloseCircleOutlined />} /></Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small"><Statistic title="Resolved" value={alerts.filter((a) => a.isResolved).length} valueStyle={{ color: '#52c41a' }} prefix={<CheckCircleOutlined />} /></Card>
        </Col>
      </Row>

      <Card>
        <Space style={{ marginBottom: 16 }} wrap>
          <Select
            placeholder="Severity"
            value={severityFilter || undefined}
            onChange={(v) => setSeverityFilter(v || '')}
            style={{ width: 140 }}
            allowClear
            options={[
              { value: 'critical', label: 'Critical' },
              { value: 'warning', label: 'Warning' },
              { value: 'info', label: 'Info' },
            ]}
          />
          <Select
            placeholder="Status"
            value={statusFilter || undefined}
            onChange={(v) => setStatusFilter(v || '')}
            style={{ width: 140 }}
            allowClear
            options={[
              { value: 'active', label: 'Active' },
              { value: 'resolved', label: 'Resolved' },
            ]}
          />
          <Button icon={<ReloadOutlined />} onClick={fetchAlerts}>Refresh</Button>
        </Space>
        <Table columns={columns} dataSource={alerts} rowKey="id" loading={loading} pagination={{ pageSize: 10 }} />
      </Card>
    </div>
  )
}
