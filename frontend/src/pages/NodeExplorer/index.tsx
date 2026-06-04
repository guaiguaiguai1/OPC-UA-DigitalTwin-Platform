import { useEffect, useState, useCallback, useMemo } from 'react'
import { Row, Col, Card, Tree, Descriptions, Tag, Typography, Spin, Empty, Badge, Space, Input, Button, message, Divider } from 'antd'
import {
  ApartmentOutlined,
  DatabaseOutlined,
  SettingOutlined,
  FunctionOutlined,
  TableOutlined,
  NumberOutlined,
  FileTextOutlined,
  SearchOutlined,
  CopyOutlined,
} from '@ant-design/icons'
import type { DataNode } from 'antd/es/tree'
import { getNodeTree, getNode } from '../../api/services'

const { Title, Text } = Typography

interface AntdTreeNode {
  key: string
  title: string
  nodeId: string
  browseName: string
  displayName: string
  nodeClass: string
  dataType: string | null
  value: string | null
  description: string | null
  children: AntdTreeNode[]
}

interface NodeDetail {
  node: {
    id: number
    nodeId: string
    browseName: string
    displayName: string
    nodeClass: string
    dataType: string | null
    value: string | null
    description: string | null
  }
  parent: { nodeId: string; browseName: string } | null
  children: Array<{ nodeId: string; browseName: string; nodeClass: string }>
  childCount: number
}

const nodeClassIcons: Record<string, React.ReactNode> = {
  Object: <ApartmentOutlined style={{ color: '#1890ff' }} />,
  Variable: <DatabaseOutlined style={{ color: '#52c41a' }} />,
  Method: <FunctionOutlined style={{ color: '#722ed1' }} />,
  ObjectType: <SettingOutlined style={{ color: '#fa8c16' }} />,
  VariableType: <TableOutlined style={{ color: '#13c2c2' }} />,
  ReferenceType: <NumberOutlined style={{ color: '#eb2f96' }} />,
  DataType: <FileTextOutlined style={{ color: '#f5222d' }} />,
}

const nodeClassColors: Record<string, string> = {
  Object: 'blue',
  Variable: 'green',
  Method: 'purple',
  ObjectType: 'orange',
  VariableType: 'cyan',
  ReferenceType: 'magenta',
  DataType: 'red',
}

const nodeClassStripColors: Record<string, string> = {
  Object: '#1890ff',
  Variable: '#52c41a',
  Method: '#722ed1',
  ObjectType: '#fa8c16',
  VariableType: '#13c2c2',
  ReferenceType: '#eb2f96',
  DataType: '#f5222d',
}

// Fallback tree data for when API is unavailable
const fallbackTree: AntdTreeNode[] = [
  {
    key: '1', title: 'Root (Object)', nodeId: 'i=85', browseName: 'Root', displayName: 'Root',
    nodeClass: 'Object', dataType: null, value: null, description: 'OPC UA Root node',
    children: [
      {
        key: '2', title: 'Objects (Object)', nodeId: 'i=86', browseName: 'Objects', displayName: 'Objects',
        nodeClass: 'Object', dataType: null, value: null, description: 'Standard OPC UA Objects folder',
        children: [
          {
            key: '5', title: 'SmartFactory (Object)', nodeId: 'ns=2;s=SmartFactory', browseName: 'SmartFactory',
            displayName: 'Smart Factory - Digital Twin', nodeClass: 'Object', dataType: null, value: null,
            description: 'Main smart factory digital twin representation',
            children: [
              {
                key: '6', title: 'FactoryMetrics (Object)', nodeId: 'ns=2;s=FactoryMetrics', browseName: 'FactoryMetrics',
                displayName: 'Factory Metrics', nodeClass: 'Object', dataType: null, value: null,
                description: 'Aggregated factory-level KPIs',
                children: [
                  { key: '7', title: 'OEE (Variable)', nodeId: 'ns=2;s=FactoryMetrics/OEE', browseName: 'OEE', displayName: 'Overall Equipment Effectiveness', nodeClass: 'Variable', dataType: 'Double', value: '87.3', description: 'Overall Equipment Effectiveness percentage', children: [] },
                  { key: '8', title: 'TotalProduction (Variable)', nodeId: 'ns=2;s=FactoryMetrics/TotalProduction', browseName: 'TotalProduction', displayName: 'Total Production Count', nodeClass: 'Variable', dataType: 'UInt64', value: '158432', description: 'Total units produced across all lines', children: [] },
                ],
              },
              {
                key: '10', title: 'Workshop-A (Object)', nodeId: 'ns=2;s=Workshop-A', browseName: 'Workshop-A',
                displayName: 'Workshop A - Machining', nodeClass: 'Object', dataType: null, value: null,
                description: 'Primary machining and CNC operations',
                children: [
                  {
                    key: '12', title: 'Line-A1 (Object)', nodeId: 'ns=2;s=Line-A1', browseName: 'Line-A1',
                    displayName: 'CNC Machining Line 1', nodeClass: 'Object', dataType: null, value: null,
                    description: 'High-precision CNC turning and milling',
                    children: [
                      {
                        key: '20', title: 'CNC-Lathe-001 (Object)', nodeId: 'ns=2;s=CNC-Lathe-001', browseName: 'CNC-Lathe-001',
                        displayName: 'CNC-Lathe-001 (Mazak)', nodeClass: 'Object', dataType: null, value: null,
                        description: 'Mazak QTN-200MY - CNC Machine at Workshop-A / Line-A1',
                        children: [
                          { key: '21', title: 'Temperature (Variable)', nodeId: 'ns=2;s=CNC-Lathe-001/Temperature', browseName: 'Temperature', displayName: 'Temperature (Celsius)', nodeClass: 'Variable', dataType: 'Double', value: '45.2', description: 'Current operating temperature for CNC-Lathe-001', children: [] },
                          { key: '22', title: 'Vibration (Variable)', nodeId: 'ns=2;s=CNC-Lathe-001/Vibration', browseName: 'Vibration', displayName: 'Vibration (mm/s)', nodeClass: 'Variable', dataType: 'Double', value: '3.8', description: 'Vibration velocity measurement for CNC-Lathe-001', children: [] },
                          { key: '23', title: 'Pressure (Variable)', nodeId: 'ns=2;s=CNC-Lathe-001/Pressure', browseName: 'Pressure', displayName: 'Pressure (bar)', nodeClass: 'Variable', dataType: 'Double', value: '6.2', description: 'System hydraulic/pneumatic pressure for CNC-Lathe-001', children: [] },
                          { key: '24', title: 'RPM (Variable)', nodeId: 'ns=2;s=CNC-Lathe-001/RPM', browseName: 'RPM', displayName: 'RPM (rev/min)', nodeClass: 'Variable', dataType: 'Double', value: '3200', description: 'Spindle or motor rotational speed for CNC-Lathe-001', children: [] },
                          { key: '25', title: 'Status (Variable)', nodeId: 'ns=2;s=CNC-Lathe-001/Status', browseName: 'Status', displayName: 'Status', nodeClass: 'Variable', dataType: 'String', value: 'Running', description: 'Operational status for CNC-Lathe-001', children: [] },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        key: '3', title: 'Types (Object)', nodeId: 'ns=1;s=Types', browseName: 'Types', displayName: 'Types',
        nodeClass: 'Object', dataType: null, value: null, description: 'OPC UA Types folder', children: [],
      },
      {
        key: '4', title: 'Views (Object)', nodeId: 'ns=1;s=Views', browseName: 'Views', displayName: 'Views',
        nodeClass: 'Object', dataType: null, value: null, description: 'OPC UA Views folder', children: [],
      },
    ],
  },
]

function highlightText(text: string, search: string): React.ReactNode {
  if (!search) return text
  const index = text.toLowerCase().indexOf(search.toLowerCase())
  if (index === -1) return text
  return (
    <span>
      {text.slice(0, index)}
      <span style={{ background: '#ffd666', borderRadius: 2, padding: '0 1px' }}>
        {text.slice(index, index + search.length)}
      </span>
      {text.slice(index + search.length)}
    </span>
  )
}

function convertToTreeData(nodes: AntdTreeNode[], searchValue: string): DataNode[] {
  return nodes.map((node) => ({
    key: node.key,
    title: (
      <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        <div
          style={{
            width: 3,
            height: 20,
            borderRadius: 2,
            background: nodeClassStripColors[node.nodeClass] || '#d9d9d9',
            flexShrink: 0,
          }}
        />
        {nodeClassIcons[node.nodeClass] || <ApartmentOutlined />}
        <span>{highlightText(node.browseName, searchValue)}</span>
        <Tag color={nodeClassColors[node.nodeClass] || 'default'} style={{ fontSize: 10, lineHeight: '16px', padding: '0 4px' }}>
          {node.nodeClass}
        </Tag>
      </div>
    ),
    children: node.children.length > 0 ? convertToTreeData(node.children, searchValue) : undefined,
    isLeaf: node.children.length === 0,
  }))
}

function findNodeByKey(nodes: AntdTreeNode[], key: string): AntdTreeNode | null {
  for (const node of nodes) {
    if (node.key === key) return node
    if (node.children.length > 0) {
      const found = findNodeByKey(node.children, key)
      if (found) return found
    }
  }
  return null
}

function getAllKeys(nodes: AntdTreeNode[]): string[] {
  const keys: string[] = []
  for (const node of nodes) {
    keys.push(node.key)
    if (node.children.length > 0) {
      keys.push(...getAllKeys(node.children))
    }
  }
  return keys
}

function collectNodeClassCounts(nodes: AntdTreeNode[]): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const node of nodes) {
    counts[node.nodeClass] = (counts[node.nodeClass] || 0) + 1
    if (node.children.length > 0) {
      const childCounts = collectNodeClassCounts(node.children)
      for (const [cls, count] of Object.entries(childCounts)) {
        counts[cls] = (counts[cls] || 0) + count
      }
    }
  }
  return counts
}

export default function NodeExplorer() {
  const [treeData, setTreeData] = useState<AntdTreeNode[]>([])
  const [selectedNode, setSelectedNode] = useState<AntdTreeNode | null>(null)
  const [nodeDetail, setNodeDetail] = useState<NodeDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [detailLoading, setDetailLoading] = useState(false)
  const [expandedKeys, setExpandedKeys] = useState<string[]>(['1', '2', '5', '6', '10', '12'])
  const [searchValue, setSearchValue] = useState('')
  const [messageApi, contextHolder] = message.useMessage()

  useEffect(() => {
    const fetchTree = async () => {
      try {
        const res = await getNodeTree()
        setTreeData(res.data)
      } catch {
        setTreeData(fallbackTree)
      } finally {
        setLoading(false)
      }
    }
    fetchTree()
  }, [])

  const treeViewData = useMemo(
    () => convertToTreeData(treeData, searchValue),
    [treeData, searchValue]
  )

  const nodeClassCounts = useMemo(
    () => collectNodeClassCounts(treeData),
    [treeData]
  )

  const totalNodes = useMemo(
    () => Object.values(nodeClassCounts).reduce((sum, c) => sum + c, 0),
    [nodeClassCounts]
  )

  const handleSelect = useCallback(async (selectedKeys: React.Key[]) => {
    if (selectedKeys.length === 0) return
    const key = selectedKeys[0] as string
    const node = findNodeByKey(treeData, key)
    if (!node) return
    setSelectedNode(node)
    setDetailLoading(true)
    try {
      const res = await getNode(parseInt(key))
      setNodeDetail(res.data)
    } catch {
      // Use local tree data as fallback
      setNodeDetail({
        node: {
          id: parseInt(key),
          nodeId: node.nodeId,
          browseName: node.browseName,
          displayName: node.displayName,
          nodeClass: node.nodeClass,
          dataType: node.dataType,
          value: node.value,
          description: node.description,
        },
        parent: null,
        children: node.children.map((c) => ({ nodeId: c.nodeId, browseName: c.browseName, nodeClass: c.nodeClass })),
        childCount: node.children.length,
      })
    } finally {
      setDetailLoading(false)
    }
  }, [treeData])

  const handleSearch = (value: string) => {
    setSearchValue(value)
    if (value) {
      const allKeys = getAllKeys(treeData)
      const matching = allKeys.filter((key) => {
        const node = findNodeByKey(treeData, key)
        return node && (
          node.browseName.toLowerCase().includes(value.toLowerCase()) ||
          node.nodeId.toLowerCase().includes(value.toLowerCase())
        )
      })
      // Expand parents of matching nodes
      const parentKeys = new Set<string>()
      for (const key of matching) {
        const parts = key.split('.')
        for (let i = 1; i < parts.length; i++) {
          parentKeys.add(parts.slice(0, i).join('.'))
        }
      }
      setExpandedKeys([...new Set([...expandedKeys, ...matching, ...Array.from(parentKeys)])])
    }
  }

  const handleCopyNodeId = useCallback(() => {
    if (nodeDetail?.node.nodeId) {
      navigator.clipboard.writeText(nodeDetail.node.nodeId).then(() => {
        messageApi.success('NodeId copied to clipboard')
      }).catch(() => {
        messageApi.error('Failed to copy')
      })
    }
  }, [nodeDetail, messageApi])

  return (
    <div>
      {contextHolder}
      <Title level={4} style={{ marginBottom: 16 }}>
        <ApartmentOutlined style={{ marginRight: 8, color: '#1890ff' }} />
        OPC UA Address Space Browser | 节点浏览器
      </Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        Browse the OPC UA information model of the factory digital twin. Navigate the node hierarchy to inspect objects, variables, and their attributes.
      </Text>
      <Row gutter={16}>
        <Col xs={24} lg={10} xl={8}>
          <Card
            title={
              <Space>
                <ApartmentOutlined />
                <span>Node Hierarchy | 节点树</span>
                <Badge count={totalNodes} style={{ backgroundColor: '#1890ff' }} overflowCount={999} />
              </Space>
            }
            bodyStyle={{ padding: 0, maxHeight: 'calc(100vh - 260px)', overflow: 'auto' }}
            extra={
              <Input
                placeholder="Search nodes..."
                prefix={<SearchOutlined />}
                size="small"
                style={{ width: 160 }}
                onChange={(e) => handleSearch(e.target.value)}
                value={searchValue}
                allowClear
              />
            }
          >
            {loading ? (
              <Spin style={{ display: 'block', margin: '40px auto' }} />
            ) : (
              <Tree
                showLine={{ showLeafIcon: false }}
                showIcon
                defaultExpandAll={false}
                expandedKeys={expandedKeys}
                onExpand={(keys) => setExpandedKeys(keys as string[])}
                selectedKeys={selectedNode ? [selectedNode.key] : []}
                onSelect={handleSelect}
                treeData={treeViewData}
                style={{ padding: '8px 0' }}
              />
            )}
          </Card>

          <Card
            title={<span>Node Statistics | 节点统计</span>}
            size="small"
            style={{ marginTop: 16 }}
            bodyStyle={{ padding: '12px 16px' }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {Object.entries(nodeClassCounts)
                .sort(([, a], [, b]) => b - a)
                .map(([nodeClass, count]) => (
                  <div
                    key={nodeClass}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 6,
                      padding: '4px 10px',
                      background: '#fafafa',
                      borderRadius: 6,
                      border: '1px solid #f0f0f0',
                    }}
                  >
                    {nodeClassIcons[nodeClass] || <ApartmentOutlined />}
                    <Text style={{ fontSize: 12 }}>{nodeClass}</Text>
                    <Badge
                      count={count}
                      style={{
                        backgroundColor: nodeClassStripColors[nodeClass] || '#d9d9d9',
                        fontSize: 10,
                      }}
                      overflowCount={999}
                    />
                  </div>
                ))}
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={14} xl={16}>
          <Card
            title={
              <Space>
                <DatabaseOutlined />
                <span>Node Details | 节点详情</span>
                {selectedNode && <Tag color={nodeClassColors[selectedNode.nodeClass]}>{selectedNode.nodeClass}</Tag>}
              </Space>
            }
            bodyStyle={{ minHeight: 400 }}
          >
            {!selectedNode ? (
              <Empty
                description={
                  <span>
                    Select a node from the tree to view its OPC UA attributes
                    <br />
                    <Text type="secondary">Navigate the address space using the hierarchy on the left</Text>
                  </span>
                }
                style={{ marginTop: 80 }}
              />
            ) : detailLoading ? (
              <Spin style={{ display: 'block', margin: '80px auto' }} />
            ) : nodeDetail ? (
              <div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
                  <Button
                    size="small"
                    icon={<CopyOutlined />}
                    onClick={handleCopyNodeId}
                  >
                    Copy NodeId
                  </Button>
                </div>
                <Descriptions column={{ xs: 1, sm: 2 }} bordered size="small">
                  <Descriptions.Item label="NodeId">
                    <Text code copyable>{nodeDetail.node.nodeId}</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="BrowseName">
                    <Text strong>{nodeDetail.node.browseName}</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="DisplayName">{nodeDetail.node.displayName}</Descriptions.Item>
                  <Descriptions.Item label="NodeClass">
                    <Tag color={nodeClassColors[nodeDetail.node.nodeClass]} icon={nodeClassIcons[nodeDetail.node.nodeClass]}>
                      {nodeDetail.node.nodeClass}
                    </Tag>
                  </Descriptions.Item>
                  {nodeDetail.node.dataType && (
                    <Descriptions.Item label="DataType">
                      <Tag color="geekblue">{nodeDetail.node.dataType}</Tag>
                    </Descriptions.Item>
                  )}
                  {nodeDetail.node.value !== null && nodeDetail.node.value !== undefined && (
                    <Descriptions.Item label="Value">
                      <Text strong style={{ color: '#1890ff', fontSize: 16 }}>{nodeDetail.node.value}</Text>
                    </Descriptions.Item>
                  )}
                  {nodeDetail.node.description && (
                    <Descriptions.Item label="Description" span={2}>
                      {nodeDetail.node.description}
                    </Descriptions.Item>
                  )}
                  {nodeDetail.parent && (
                    <Descriptions.Item label="Parent Node" span={2}>
                      <Space>
                        <ApartmentOutlined />
                        <Text>{nodeDetail.parent.browseName}</Text>
                        <Text type="secondary" code>{nodeDetail.parent.nodeId}</Text>
                      </Space>
                    </Descriptions.Item>
                  )}
                </Descriptions>

                {nodeDetail.children.length > 0 && (
                  <div style={{ marginTop: 16 }}>
                    <Title level={5}>
                      <Badge count={nodeDetail.childCount} style={{ backgroundColor: '#1890ff', marginRight: 8 }} />
                      Children ({nodeDetail.childCount})
                    </Title>
                    <div style={{ maxHeight: 200, overflow: 'auto', border: '1px solid #f0f0f0', borderRadius: 6 }}>
                      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                          <tr style={{ background: '#fafafa' }}>
                            <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '1px solid #f0f0f0' }}>BrowseName</th>
                            <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '1px solid #f0f0f0' }}>NodeId</th>
                            <th style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '1px solid #f0f0f0' }}>NodeClass</th>
                          </tr>
                        </thead>
                        <tbody>
                          {nodeDetail.children.map((child, idx) => (
                            <tr key={idx} style={{ borderBottom: '1px solid #f0f0f0' }}>
                              <td style={{ padding: '6px 12px' }}>
                                <Space size={4}>
                                  <div
                                    style={{
                                      width: 3,
                                      height: 16,
                                      borderRadius: 2,
                                      background: nodeClassStripColors[child.nodeClass] || '#d9d9d9',
                                    }}
                                  />
                                  {nodeClassIcons[child.nodeClass]}
                                  {child.browseName}
                                </Space>
                              </td>
                              <td style={{ padding: '6px 12px' }}><Text code>{child.nodeId}</Text></td>
                              <td style={{ padding: '6px 12px' }}><Tag color={nodeClassColors[child.nodeClass]}>{child.nodeClass}</Tag></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </Card>
        </Col>
      </Row>
    </div>
  )
}
