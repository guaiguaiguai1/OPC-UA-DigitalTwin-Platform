from fastapi import APIRouter
from app.api.v1.auth import router as auth_router
from app.api.v1.opc_nodes import router as opc_nodes_router
from app.api.v1.devices import router as devices_router
from app.api.v1.telemetry import router as telemetry_router
from app.api.v1.alerts import router as alerts_router
from app.api.v1.dashboard import router as dashboard_router

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(auth_router)
api_router.include_router(opc_nodes_router)
api_router.include_router(devices_router)
api_router.include_router(telemetry_router)
api_router.include_router(alerts_router)
api_router.include_router(dashboard_router)
