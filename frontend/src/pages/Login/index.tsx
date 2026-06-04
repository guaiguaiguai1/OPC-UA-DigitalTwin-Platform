import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Form, Input, Button, Card, Typography, Space, message, Alert } from 'antd'
import { UserOutlined, LockOutlined, CloudServerOutlined } from '@ant-design/icons'
import { useAuthStore } from '../../store/authStore'
import { login } from '../../api/services'

const { Title, Text } = Typography

export default function Login() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const onFinish = async (values: { username: string; password: string }) => {
    setLoading(true)
    setError('')
    try {
      const res = await login(values.username, values.password)
      setAuth(res.data.access_token, res.data.user)
      message.success('Login successful')
      navigate('/')
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail || 'Login failed'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #001529 0%, #003a70 50%, #0958d9 100%)',
    }}>
      <Card style={{ width: 420, borderRadius: 12, boxShadow: '0 8px 32px rgba(0,0,0,0.3)' }}>
        <Space direction="vertical" size="large" style={{ width: '100%', textAlign: 'center' }}>
          <div>
            <CloudServerOutlined style={{ fontSize: 48, color: '#1890ff' }} />
            <Title level={3} style={{ marginTop: 12, marginBottom: 4 }}>OPC UA Digital Twin</Title>
            <Text type="secondary">Industrial Information Model Platform</Text>
          </div>

          {error && <Alert message={error} type="error" showIcon closable onClose={() => setError('')} />}

          <Form layout="vertical" onFinish={onFinish} autoComplete="off" style={{ textAlign: 'left' }}>
            <Form.Item name="username" rules={[{ required: true, message: 'Please enter username' }]}>
              <Input prefix={<UserOutlined />} placeholder="Username" size="large" />
            </Form.Item>
            <Form.Item name="password" rules={[{ required: true, message: 'Please enter password' }]}>
              <Input.Password prefix={<LockOutlined />} placeholder="Password" size="large" />
            </Form.Item>
            <Form.Item>
              <Button type="primary" htmlType="submit" loading={loading} block size="large">
                Sign In
              </Button>
            </Form.Item>
          </Form>

          <div style={{ textAlign: 'left' }}>
            <Text type="secondary" style={{ fontSize: 12 }}>Demo Accounts:</Text>
            <div style={{ marginTop: 4 }}>
              <Text code style={{ fontSize: 11 }}>admin / admin123</Text>
              <Text type="secondary"> | </Text>
              <Text code style={{ fontSize: 11 }}>engineer / engineer123</Text>
              <Text type="secondary"> | </Text>
              <Text code style={{ fontSize: 11 }}>operator / operator123</Text>
            </div>
          </div>
        </Space>
      </Card>
    </div>
  )
}
