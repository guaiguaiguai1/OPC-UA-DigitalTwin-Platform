from sqlalchemy import Column, Integer, String, Text, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base


class OpcNode(Base):
    __tablename__ = "opc_nodes"

    id = Column(Integer, primary_key=True, index=True)
    node_id = Column(String(255), unique=True, nullable=False, index=True, comment="OPC UA NodeId, e.g. ns=2;s=Device1")
    browse_name = Column(String(255), nullable=False, comment="OPC UA BrowseName")
    display_name = Column(String(255), nullable=False, comment="OPC UA DisplayName")
    node_class = Column(String(50), nullable=False, default="Object", comment="Object, Variable, Method, ObjectType, VariableType, ReferenceType, DataType")
    data_type = Column(String(100), nullable=True, comment="DataType for Variables, e.g. Double, String, Boolean")
    value = Column(String(500), nullable=True, comment="Current value for Variable nodes")
    parent_id = Column(Integer, ForeignKey("opc_nodes.id"), nullable=True)
    description = Column(Text, nullable=True)
    children = relationship("OpcNode", backref="parent", remote_side=[id], lazy="select")

    def to_dict(self):
        return {
            "id": self.id,
            "nodeId": self.node_id,
            "browseName": self.browse_name,
            "displayName": self.display_name,
            "nodeClass": self.node_class,
            "dataType": self.data_type,
            "value": self.value,
            "parentId": self.parent_id,
            "description": self.description,
        }
