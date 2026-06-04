from sqlalchemy import Column, Integer, String, Text, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.core.database import Base


class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(Integer, ForeignKey("devices.id"), nullable=False, index=True)
    type = Column(String(100), nullable=False, comment="temperature_high, vibration_high, pressure_low, etc.")
    severity = Column(String(50), nullable=False, default="warning", comment="critical, warning, info")
    message = Column(Text, nullable=False)
    is_resolved = Column(Boolean, nullable=False, default=False)
    created_at = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc))
    resolved_at = Column(DateTime, nullable=True)

    device = relationship("Device", back_populates="alerts")

    def to_dict(self):
        return {
            "id": self.id,
            "deviceId": self.device_id,
            "type": self.type,
            "severity": self.severity,
            "message": self.message,
            "isResolved": self.is_resolved,
            "createdAt": self.created_at.isoformat() if self.created_at else None,
            "resolvedAt": self.resolved_at.isoformat() if self.resolved_at else None,
        }
