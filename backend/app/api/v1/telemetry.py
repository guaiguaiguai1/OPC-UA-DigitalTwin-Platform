from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import Optional
from datetime import datetime, timedelta, timezone
from app.core.database import get_db
from app.models.telemetry import TelemetryData

router = APIRouter(prefix="/telemetry", tags=["Telemetry"])


@router.get("/")
def list_telemetry(
    device_id: Optional[int] = None,
    hours: int = Query(24, ge=1, le=168),
    skip: int = Query(0, ge=0),
    limit: int = Query(500, ge=1, le=5000),
    db: Session = Depends(get_db),
):
    since = datetime.now(timezone.utc) - timedelta(hours=hours)
    query = db.query(TelemetryData).filter(TelemetryData.timestamp >= since)
    if device_id:
        query = query.filter(TelemetryData.device_id == device_id)
    query = query.order_by(TelemetryData.timestamp.desc())
    total = query.count()
    data = query.offset(skip).limit(limit).all()
    return {"total": total, "items": [t.to_dict() for t in data]}


@router.get("/latest")
def get_latest_telemetry(device_id: int, db: Session = Depends(get_db)):
    latest = (
        db.query(TelemetryData)
        .filter(TelemetryData.device_id == device_id)
        .order_by(TelemetryData.timestamp.desc())
        .first()
    )
    if not latest:
        return {"device_id": device_id, "data": None}
    return {"device_id": device_id, "data": latest.to_dict()}


@router.get("/stats")
def get_telemetry_stats(
    device_id: int,
    hours: int = Query(24, ge=1, le=168),
    db: Session = Depends(get_db),
):
    since = datetime.now(timezone.utc) - timedelta(hours=hours)
    rows = (
        db.query(
            func.avg(TelemetryData.temperature).label("avg_temp"),
            func.min(TelemetryData.temperature).label("min_temp"),
            func.max(TelemetryData.temperature).label("max_temp"),
            func.avg(TelemetryData.vibration).label("avg_vibration"),
            func.min(TelemetryData.vibration).label("min_vibration"),
            func.max(TelemetryData.vibration).label("max_vibration"),
            func.avg(TelemetryData.pressure).label("avg_pressure"),
            func.avg(TelemetryData.rpm).label("avg_rpm"),
            func.avg(TelemetryData.current).label("avg_current"),
            func.avg(TelemetryData.power).label("avg_power"),
            func.count().label("count"),
        )
        .filter(TelemetryData.device_id == device_id, TelemetryData.timestamp >= since)
        .first()
    )
    return {
        "deviceId": device_id,
        "periodHours": hours,
        "sampleCount": rows.count if rows else 0,
        "temperature": {"avg": round(rows.avg_temp, 2) if rows.avg_temp else None, "min": round(rows.min_temp, 2) if rows.min_temp else None, "max": round(rows.max_temp, 2) if rows.max_temp else None},
        "vibration": {"avg": round(rows.avg_vibration, 2) if rows.avg_vibration else None, "min": round(rows.min_vibration, 2) if rows.min_vibration else None, "max": round(rows.max_vibration, 2) if rows.max_vibration else None},
        "pressure": {"avg": round(rows.avg_pressure, 2) if rows.avg_pressure else None},
        "rpm": {"avg": round(rows.avg_rpm, 2) if rows.avg_rpm else None},
        "current": {"avg": round(rows.avg_current, 2) if rows.avg_current else None},
        "power": {"avg": round(rows.avg_power, 2) if rows.avg_power else None},
    }
