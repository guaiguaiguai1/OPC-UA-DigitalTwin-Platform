from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta, timezone
from app.core.database import get_db
from app.models.device import Device
from app.models.opc_node import OpcNode
from app.models.alert import Alert
from app.models.telemetry import TelemetryData

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats")
def get_dashboard_stats(db: Session = Depends(get_db)):
    total_devices = db.query(Device).count()
    total_nodes = db.query(OpcNode).count()
    active_alerts = db.query(Alert).filter(Alert.is_resolved == False).count()
    avg_health = db.query(func.avg(Device.health_score)).scalar() or 0
    return {
        "totalDevices": total_devices,
        "totalOpcNodes": total_nodes,
        "activeAlerts": active_alerts,
        "avgHealthScore": round(float(avg_health), 1),
    }


@router.get("/device-status")
def get_device_status_distribution(db: Session = Depends(get_db)):
    results = db.query(Device.status, func.count(Device.id)).group_by(Device.status).all()
    return [{"status": r[0], "count": r[1]} for r in results]


@router.get("/alert-trend")
def get_alert_trend(days: int = 7, db: Session = Depends(get_db)):
    since = datetime.now(timezone.utc) - timedelta(days=days)
    alerts = db.query(Alert).filter(Alert.created_at >= since).all()
    daily = {}
    for a in alerts:
        day = a.created_at.strftime("%Y-%m-%d") if a.created_at else "unknown"
        if day not in daily:
            daily[day] = {"critical": 0, "warning": 0, "info": 0}
        if a.severity in daily[day]:
            daily[day][a.severity] += 1
    result = [{"date": k, **v} for k, v in sorted(daily.items())]
    return result


@router.get("/unhealthy-devices")
def get_unhealthy_devices(limit: int = 5, db: Session = Depends(get_db)):
    devices = db.query(Device).order_by(Device.health_score.asc()).limit(limit).all()
    return [d.to_dict() for d in devices]


@router.get("/device-types")
def get_device_type_distribution(db: Session = Depends(get_db)):
    results = db.query(Device.type, func.count(Device.id)).group_by(Device.type).all()
    return [{"type": r[0], "count": r[1]} for r in results]
