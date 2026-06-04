from sqlalchemy import Column, Integer, Float, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from datetime import datetime, timezone
from app.core.database import Base


class TelemetryData(Base):
    __tablename__ = "telemetry_data"

    id = Column(Integer, primary_key=True, index=True)
    device_id = Column(Integer, ForeignKey("devices.id"), nullable=False, index=True)
    timestamp = Column(DateTime, nullable=False, default=lambda: datetime.now(timezone.utc), index=True)
    temperature = Column(Float, nullable=True, comment="Temperature in Celsius")
    vibration = Column(Float, nullable=True, comment="Vibration in mm/s")
    pressure = Column(Float, nullable=True, comment="Pressure in bar")
    rpm = Column(Float, nullable=True, comment="Rotational speed in RPM")
    current = Column(Float, nullable=True, comment="Current in Amperes")
    power = Column(Float, nullable=True, comment="Power in kW")

    device = relationship("Device", back_populates="telemetry")

    def to_dict(self):
        return {
            "id": self.id,
            "deviceId": self.device_id,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "temperature": self.temperature,
            "vibration": self.vibration,
            "pressure": self.pressure,
            "rpm": self.rpm,
            "current": self.current,
            "power": self.power,
        }
