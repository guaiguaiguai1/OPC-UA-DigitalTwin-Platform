import { useEffect, useState, useRef, Suspense } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, Text, Html, Environment } from '@react-three/drei'
import { Card, Typography, Descriptions, Tag, Spin, Space } from 'antd'
import { BoxPlotOutlined } from '@ant-design/icons'
import * as THREE from 'three'
import { listDevices } from '../../api/services'

const { Title, Text: AText } = Typography

interface Device3D {
  id: number
  name: string
  type: string
  status: string
  healthScore: number
  location: string
  position: [number, number, number]
}

const statusColors: Record<string, string> = {
  online: '#52c41a',
  warning: '#faad14',
  error: '#ff4d4f',
  offline: '#8c8c8c',
  maintenance: '#1890ff',
}

function assignPositions(devices: Device3D[]): Device3D[] {
  const workshopPositions: Record<string, [number, number, number]> = {
    'Workshop-A': [-6, 0, -4],
    'Workshop-B': [0, 0, -4],
    'Workshop-C': [6, 0, -4],
  }

  return devices.map((d, i) => {
    const wsKey = Object.keys(workshopPositions).find((k) => d.location?.startsWith(k))
    const base = wsKey ? workshopPositions[wsKey] : [0, 0, 0]
    const offset = i % 5
    return {
      ...d,
      position: [
        base[0] + (offset - 2) * 1.8,
        base[1] + 0.5,
        base[2] + Math.floor(offset / 3) * 2,
      ] as [number, number, number],
    }
  })
}

function DeviceBox({ device, onClick }: { device: Device3D; onClick: (d: Device3D) => void }) {
  const meshRef = useRef<THREE.Mesh>(null)
  const [hovered, setHovered] = useState(false)

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.003
    }
  })

  const color = statusColors[device.status] || '#1890ff'

  return (
    <group position={device.position}>
      <mesh
        ref={meshRef}
        onClick={(e) => { e.stopPropagation(); onClick(device) }}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <boxGeometry args={[0.8, 0.6, 0.8]} />
        <meshStandardMaterial color={hovered ? '#ffffff' : color} transparent opacity={0.85} />
      </mesh>
      <Text
        position={[0, 0.6, 0]}
        fontSize={0.2}
        color={hovered ? '#1890ff' : '#333'}
        anchorX="center"
        anchorY="bottom"
        maxWidth={2}
      >
        {device.name}
      </Text>
    </group>
  )
}

function WorkshopFloor({ position, label }: { position: [number, number, number]; label: string }) {
  return (
    <group position={position}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[7, 5]} />
        <meshStandardMaterial color="#e8e8e8" transparent opacity={0.5} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[7.1, 5.1]} />
        <meshStandardMaterial color="#bfbfbf" transparent opacity={0.3} />
      </mesh>
      <Text position={[0, 0.01, -2.8]} fontSize={0.35} color="#595959" anchorX="center">
        {label}
      </Text>
    </group>
  )
}

function GridFloor() {
  return (
    <gridHelper args={[30, 30, '#d9d9d9', '#f0f0f0']} position={[0, -0.03, 0]} />
  )
}

function Scene({ devices, onSelect }: { devices: Device3D[]; onSelect: (d: Device3D) => void }) {
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 15, 10]} intensity={0.8} castShadow />
      <pointLight position={[-5, 10, -5]} intensity={0.3} />
      <Environment preset="city" />
      <GridFloor />
      <WorkshopFloor position={[-6, 0, -4]} label="Workshop A - Machining" />
      <WorkshopFloor position={[0, 0, -4]} label="Workshop B - Assembly" />
      <WorkshopFloor position={[6, 0, -4]} label="Workshop C - Finishing" />
      {devices.map((d) => (
        <DeviceBox key={d.id} device={d} onClick={onSelect} />
      ))}
      <OrbitControls enablePan enableZoom enableRotate maxPolarAngle={Math.PI / 2.2} />
    </>
  )
}

const fallbackDevices: Device3D[] = [
  { id: 1, name: 'CNC-Lathe-001', type: 'CNC Machine', status: 'online', healthScore: 95, location: 'Workshop-A / Line-A1', position: [-7.8, 0.5, -4] },
  { id: 2, name: 'CNC-Mill-002', type: 'CNC Machine', status: 'online', healthScore: 88, location: 'Workshop-A / Line-A1', position: [-6, 0.5, -4] },
  { id: 3, name: 'CNC-Lathe-003', type: 'CNC Machine', status: 'warning', healthScore: 72, location: 'Workshop-A / Line-A2', position: [-4.2, 0.5, -4] },
  { id: 4, name: 'Press-Hyd-008', type: 'Hydraulic Press', status: 'online', healthScore: 91, location: 'Workshop-B / Line-B1', position: [-1.8, 0.5, -4] },
  { id: 5, name: 'Press-Hyd-009', type: 'Hydraulic Press', status: 'error', healthScore: 45, location: 'Workshop-B / Line-B1', position: [0, 0.5, -4] },
  { id: 6, name: 'Conv-Belt-011', type: 'Conveyor', status: 'online', healthScore: 93, location: 'Workshop-B / Line-B2', position: [1.8, 0.5, -4] },
  { id: 7, name: 'Robot-ABB-014', type: 'Industrial Robot', status: 'online', healthScore: 88, location: 'Workshop-B / Line-B2', position: [3.6, 0.5, -4] },
  { id: 8, name: 'Oven-Batch-017', type: 'Industrial Oven', status: 'maintenance', healthScore: 55, location: 'Workshop-C / Line-C1', position: [4.2, 0.5, -4] },
  { id: 9, name: 'Oven-Cont-018', type: 'Industrial Oven', status: 'online', healthScore: 82, location: 'Workshop-C / Line-C1', position: [6, 0.5, -4] },
  { id: 10, name: 'Oven-Vacuum-020', type: 'Industrial Oven', status: 'offline', healthScore: 30, location: 'Workshop-C / Line-C1', position: [7.8, 0.5, -4] },
]

export default function ThreeDView() {
  const [devices, setDevices] = useState<Device3D[]>([])
  const [selected, setSelected] = useState<Device3D | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchDevices = async () => {
      try {
        const res = await listDevices({ limit: 100 })
        const items = res.data.items || []
        setDevices(assignPositions(items))
      } catch {
        setDevices(assignPositions(fallbackDevices))
      } finally {
        setLoading(false)
      }
    }
    fetchDevices()
  }, [])

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>
        <BoxPlotOutlined style={{ marginRight: 8 }} /> 3D Factory Floor
      </Title>
      <Card bodyStyle={{ padding: 0 }}>
        <div style={{ display: 'flex', height: 'calc(100vh - 260px)' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            {loading ? (
              <Spin size="large" style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
            ) : (
              <Canvas camera={{ position: [0, 12, 12], fov: 50 }}>
                <Suspense fallback={null}>
                  <Scene devices={devices} onSelect={setSelected} />
                </Suspense>
              </Canvas>
            )}
            <div style={{ position: 'absolute', bottom: 12, left: 12, background: 'rgba(255,255,255,0.9)', padding: '8px 12px', borderRadius: 6 }}>
              <Space>
                {Object.entries(statusColors).map(([status, color]) => (
                  <Space key={status} size={4}>
                    <div style={{ width: 12, height: 12, borderRadius: 2, background: color }} />
                    <AText style={{ fontSize: 11 }}>{status}</AText>
                  </Space>
                ))}
              </Space>
            </div>
          </div>
          {selected && (
            <div style={{ width: 300, borderLeft: '1px solid #f0f0f0', padding: 16, overflow: 'auto' }}>
              <Title level={5}>{selected.name}</Title>
              <Descriptions column={1} size="small" bordered>
                <Descriptions.Item label="Type">{selected.type}</Descriptions.Item>
                <Descriptions.Item label="Location">{selected.location}</Descriptions.Item>
                <Descriptions.Item label="Status">
                  <Tag color={statusColors[selected.status]}>{selected.status.toUpperCase()}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Health">{selected.healthScore}%</Descriptions.Item>
              </Descriptions>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
