import apiClient from './client'

// Auth
export const login = (username: string, password: string) => {
  const formData = new URLSearchParams()
  formData.append('username', username)
  formData.append('password', password)
  return apiClient.post('/auth/login', formData, {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  })
}
export const getMe = () => apiClient.get('/auth/me')

// Dashboard
export const getDashboardStats = () => apiClient.get('/dashboard/stats')
export const getDeviceStatus = () => apiClient.get('/dashboard/device-status')
export const getAlertTrend = (days = 7) => apiClient.get(`/dashboard/alert-trend?days=${days}`)
export const getUnhealthyDevices = (limit = 5) => apiClient.get(`/dashboard/unhealthy-devices?limit=${limit}`)
export const getDeviceTypes = () => apiClient.get('/dashboard/device-types')

// OPC UA Nodes
export const getNodeTree = () => apiClient.get('/opc-nodes/tree/antd')
export const getNode = (id: number) => apiClient.get(`/opc-nodes/${id}`)
export const listNodes = (params: Record<string, string | number>) => apiClient.get('/opc-nodes/', { params })

// Devices
export const listDevices = (params?: Record<string, string | number>) => apiClient.get('/devices/', { params })
export const getDevice = (id: number) => apiClient.get(`/devices/${id}`)
export const getDeviceDetail = (id: number) => apiClient.get(`/devices/${id}/detail`)

// Telemetry
export const getTelemetry = (params: Record<string, string | number>) => apiClient.get('/telemetry/', { params })
export const getLatestTelemetry = (deviceId: number) => apiClient.get(`/telemetry/latest?device_id=${deviceId}`)
export const getTelemetryStats = (deviceId: number, hours = 24) =>
  apiClient.get(`/telemetry/stats?device_id=${deviceId}&hours=${hours}`)

// Alerts
export const listAlerts = (params?: Record<string, string | number | boolean>) => apiClient.get('/alerts/', { params })
export const resolveAlert = (id: number) => apiClient.post(`/alerts/${id}/resolve`)
