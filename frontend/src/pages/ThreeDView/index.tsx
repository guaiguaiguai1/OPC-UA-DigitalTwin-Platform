import { useEffect, useState, useRef, Suspense, useCallback } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, Text, Html, Environment } from '@react-three/drei'
import { Card, Typography, Descriptions, Tag, Spin, Space, Button, Progress } from 'antd'
import { BoxPlotOutlined, UndoOutlined } from '@ant-design/icons'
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
  const materialRef = useRef<THREE.MeshStandardMaterial>(null)
  const [hovered, setHovered] = useState(false)

  const isAlerting = device.status === 'warning' || device.status === 'error'
  const baseColor = statusColors[device.status] || '#1890ff'

  useFrame(({ clock }) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.003
    }
    if (materialRef.current && isAlerting) {
      const t = clock.getElapsedTime()
      const pulse = (Math.sin(t * 3) + 1) / 2
      materialRef.current.emissiveIntensity = 0.3 + pulse * 0.7
      materialRef.current.emissive.set(baseColor)
    }
  })

  return (
    <group position={device.position}>
      <mesh
        ref={meshRef}
        onClick={(e) => { e.stopPropagation(); onClick(device) }}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <boxGeometry args={[0.8, 0.6, 0.8]} />
        <meshStandardMaterial
          ref={materialRef}
          color={hovered ? '#ffffff' : baseColor}
          transparent
          opacity={0.85}
          emissive={isAlerting ? baseColor : '#000000'}
          emissiveIntensity={isAlerting ? 0.5 : 0}
        />
      </mesh>
      {isAlerting && (
        <pointLight
          position={[0, 0.8, 0]}
          color={baseColor}
          intensity={1.5}
          distance={3}
          decay={2}
        />
      )}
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
        <meshStandardMaterial color="#e8e8e8" transparent opacity={0.4} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
        <planeGeometry args={[7.1, 5.1]} />
        <meshStandardMaterial color="#bfbfbf" transparent opacity={0.2} />
      </mesh>
      <Text position={[0, 0.01, -2.8]} fontSize={0.35} color="#595959" anchorX="center">
        {label}
      </Text>
    </group>
  )
}

function WorkshopWall({ position, width }: { position: [number, number, number]; width: number }) {
  return (
    <mesh position={position}>
      <boxGeometry args={[width, 2.5, 0.05]} />
      <meshStandardMaterial color="#bfbfbf" transparent opacity={0.15} />
    </mesh>
  )
}

function FactoryFloor() {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]}>
        <planeGeometry args={[30, 20]} />
        <meshStandardMaterial color="#f5f5f5" transparent opacity={0.6} />
      </mesh>
      <gridHelper args={[30, 30, '#d0d0d0', '#e8e8e8']} position={[0, -0.025, 0]} />
    </group>
  )
}

function ResetCameraButton({ onReset }: { onReset: () => void }) {
  return (
    <Html fullscreen style={{ pointerEvents: 'none' }}>
      <div style={{ position: 'absolute', top: 12, right: 12, pointerEvents: 'auto' }}>
        <Button
          size="small"
          icon={<UndoOutlined />}
          onClick={onReset}
          style={{
            background: 'rgba(255,255,255,0.9)',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            borderRadius: 6,
          }}
        >
          Reset Camera
        </Button>
      </div>
    </Html>
  )
}

function CameraController({ resetTrigger }: { resetTrigger: number }) {
  const { camera } = useThree()
  const controlsRef = useRef<any>(null)

  useEffect(() => {
    if (resetTrigger > 0) {
      camera.position.set(0, 12, 12)
      camera.lookAt(0, 0, 0)
      if (controlsRef.current) {
        controlsRef.current.reset()
      }
    }
  }, [resetTrigger, camera])

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan
      enableZoom
      enableRotate
      maxPolarAngle={Math.PI / 2.2}
    />
  )
}

function Scene({ devices, onSelect, resetTrigger }: { devices: Device3D[]; onSelect: (d: Device3D) => void; resetTrigger: number }) {
  return (
    <>
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 15, 10]} intensity={0.8} castShadow />
      <pointLight position={[-5, 10, -5]} intensity={0.3} />
      <Environment preset="city" />
      <FactoryFloor />
      <WorkshopFloor position={[-6, 0, -4]} label="Workshop A - Machining" />
      <WorkshopFloor position={[0, 0, -4]} label="Workshop B - Assembly" />
      <WorkshopFloor position={[6, 0, -4]} label="Workshop C - Finishing" />
      <WorkshopWall position={[-3, 1.25, -4]} width={5} />
      <WorkshopWall position={[3, 1.25, -4]} width={5} />
      {devices.map((d) => (
        <DeviceBox key={d.id} device={d} onClick={onSelect} />
      ))}
      <CameraController resetTrigger={resetTrigger} />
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
  const [resetTrigger, setResetTrigger] = useState(0)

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

  const handleResetCamera = useCallback(() => {
    setResetTrigger((prev) => prev + 1)
  }, [])

  const healthColor = (v: number) => v < 60 ? '#ff4d4f' : v < 80 ? '#faad14' : '#52c41a'

  return (
    <div>
      <Title level={4} style={{ marginBottom: 16 }}>
        <BoxPlotOutlined style={{ marginRight: 8 }} /> 3D Factory Floor | 三维工厂
      </Title>
      <Card bodyStyle={{ padding: 0 }}>
        <div style={{ display: 'flex', height: 'calc(100vh - 260px)' }}>
          <div style={{ flex: 1, position: 'relative' }}>
            {loading ? (
              <Spin size="large" style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)' }} />
            ) : (
              <Canvas camera={{ position: [0, 12, 12], fov: 50 }}>
                <Suspense fallback={null}>
                  <Scene devices={devices} onSelect={setSelected} resetTrigger={resetTrigger} />
                </Suspense>
                <ResetCameraButton onReset={handleResetCamera} />
              </Canvas>
            )}
            <div
              style={{
                position: 'absolute',
                bottom: 12,
                left: 12,
                background: 'rgba(255,255,255,0.92)',
                padding: '8px 12px',
                borderRadius: 8,
                boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
              }}
            >
              <Space>
                {Object.entries(statusColors).map(([status, color]) => (
                  <Space key={status} size={4}>
                    <div
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: 3,
                        background: color,
                        boxShadow: (status === 'warning' || status === 'error')
                          ? `0 0 6px ${color}`
                          : 'none',
                      }}
                    />
                    <AText style={{ fontSize: 11 }}>{status}</AText>
                  </Space>
                ))}
              </Space>
            </div>
          </div>
          {selected && (
            <div style={{ width: 320, borderLeft: '1px solid #f0f0f0', padding: 16, overflow: 'auto', background: '#fafafa' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <Title level={5} style={{ margin: 0 }}>{selected.name}</Title>
                <Tag color={statusColors[selected.status]}>{selected.status.toUpperCase()}</Tag>
              </div>

              <div style={{ marginBottom: 16, padding: '12px 16px', background: '#fff', borderRadius: 8, border: '1px solid #f0f0f0' }}>
                <AText type="secondary" style={{ fontSize: 12, display: 'block', marginBottom: 8 }}>
                  Health Score | 健康度
                </AText>
                <Progress
                  percent={selected.healthScore}
                  strokeColor={healthColor(selected.healthScore)}
                  format={(percent) => (
                    <span style={{ color: healthColor(selected.healthScore), fontWeight: 600, fontSize: 16 }}>
                      {percent}%
                    </span>
                  )}
                />
              </div>

              <Descriptions column={1} size="small" bordered>
                <Descriptions.Item label="Type">{selected.type}</Descriptions.Item>
                <Descriptions.Item label="Location">{selected.location}</Descriptions.Item>
                <Descriptions.Item label="Status">
                  <Tag color={statusColors[selected.status]}>{selected.status.toUpperCase()}</Tag>
                </Descriptions.Item>
                <Descriptions.Item label="Health">
                  <span style={{ color: healthColor(selected.healthScore), fontWeight: 600 }}>
                    {selected.healthScore}%
                  </span>
                </Descriptions.Item>
              </Descriptions>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}
