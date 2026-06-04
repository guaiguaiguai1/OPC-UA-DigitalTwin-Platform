from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from app.core.database import get_db
from app.models.device import Device

router = APIRouter(prefix="/devices", tags=["Devices"])


@router.get("/")
def list_devices(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    status: Optional[str] = None,
    device_type: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Device)
    if status:
        query = query.filter(Device.status == status)
    if device_type:
        query = query.filter(Device.type == device_type)
    if search:
        query = query.filter(Device.name.ilike(f"%{search}%"))
    total = query.count()
    devices = query.offset(skip).limit(limit).all()
    return {"total": total, "items": [d.to_dict() for d in devices]}


@router.get("/{device_id}")
def get_device(device_id: int, db: Session = Depends(get_db)):
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    return device.to_dict()


@router.get("/{device_id}/detail")
def get_device_detail(device_id: int, db: Session = Depends(get_db)):
    device = db.query(Device).filter(Device.id == device_id).first()
    if not device:
        raise HTTPException(status_code=404, detail="Device not found")
    from app.models.telemetry import TelemetryData
    from app.models.alert import Alert
    latest_telemetry = (
        db.query(TelemetryData)
        .filter(TelemetryData.device_id == device_id)
        .order_by(TelemetryData.timestamp.desc())
        .first()
    )
    active_alerts = (
        db.query(Alert)
        .filter(Alert.device_id == device_id, Alert.is_resolved == False)
        .count()
    )
    return {
        "device": device.to_dict(),
        "latestTelemetry": latest_telemetry.to_dict() if latest_telemetry else None,
        "activeAlerts": active_alerts,
    }
