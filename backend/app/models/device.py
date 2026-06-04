from sqlalchemy import Column, Integer, String, Float, ForeignKey
from sqlalchemy.orm import relationship
from app.core.database import Base


class Device(Base):
    __tablename__ = "devices"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), nullable=False)
    type = Column(String(100), nullable=False, comment="CNC Machine, Hydraulic Press, Conveyor, Industrial Robot, Industrial Oven")
    manufacturer = Column(String(255), nullable=True)
    model = Column(String(255), nullable=True)
    location = Column(String(255), nullable=True, comment="Workshop and line location")
    opc_node_id = Column(Integer, ForeignKey("opc_nodes.id"), nullable=True)
    status = Column(String(50), nullable=False, default="online", comment="online, offline, warning, error, maintenance")
    health_score = Column(Float, nullable=False, default=95.0, comment="0-100 health score")

    opc_node = relationship("OpcNode", foreign_keys=[opc_node_id])
    telemetry = relationship("TelemetryData", back_populates="device", lazy="dynamic")
    alerts = relationship("Alert", back_populates="device", lazy="dynamic")

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "type": self.type,
            "manufacturer": self.manufacturer,
            "model": self.model,
            "location": self.location,
            "opcNodeId": self.opc_node_id,
            "status": self.status,
            "healthScore": self.health_score,
        }
