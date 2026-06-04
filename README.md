# OPC UA Digital Twin Platform

![Python](https://img.shields.io/badge/Python-3.12-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-green)
![React](https://img.shields.io/badge/React-18-61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6)
![License](https://img.shields.io/badge/License-MIT-yellow)

An industrial web platform for browsing OPC UA information models, managing device digital twins, monitoring real-time telemetry, and visualizing device topology in 3D. Inspired by the OPCFoundation/UA-CloudViewer project.

## Features

- **OPC UA Address Space Browser** - Navigate the full OPC UA node hierarchy (Root > Objects > Factory > Workshops > Lines > Devices > Variables) with proper OPC UA attributes (NodeId, BrowseName, NodeClass, DataType)
- **Device Digital Twin Management** - Monitor 20+ industrial devices including CNC machines, hydraulic presses, conveyors, robots, and industrial ovens
- **Real-Time Telemetry Dashboard** - Live-updating gauges and trend charts for temperature, vibration, pressure, RPM, current, and power
- **3D Factory Visualization** - Interactive 3D factory floor with devices color-coded by status across 3 workshops
- **Alert Management** - Severity-based alert system with critical, warning, and info levels; filter and resolve capabilities
- **Dashboard Analytics** - Device status distribution, alert trends, health scores, and top unhealthy devices

## OPC UA Information Model

The platform implements a realistic OPC UA address space structure:

```
Root (i=85)
├── Objects (i=86)
│   └── SmartFactory (ns=2;s=SmartFactory)
│       ├── ServerStatus
│       ├── FactoryMetrics (OEE, Production, Energy)
│       ├── Workshop-A (Machining)
│       │   ├── Line-A1 → CNC-Lathe-001, CNC-Mill-002
│       │   ├── Line-A2 → CNC-Lathe-003, CNC-Mill-004, CNC-EDM-005
│       │   └── Line-A3 → Grind-Surface-006, Grind-Cyl-007
│       ├── Workshop-B (Assembly)
│       │   ├── Line-B1 → Press-Hyd-008, Press-Hyd-009, Press-Mech-010
│       │   └── Line-B2 → Conv-Belt-011..013, Robot-ABB/KUKA/FANUC
│       └── Workshop-C (Finishing)
│           └── Line-C1 → Oven-Batch/Cont/Vacuum-017..020
├── Types (ns=1;s=Types)
└── Views (ns=1;s=Views)
```

Each device node contains Variable children: Temperature, Vibration, Pressure, RPM, Current, Power, Status, RunHours.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (React + TS)                 │
│  ┌──────────┬──────────┬──────────┬──────────┬────────┐ │
│  │Dashboard │OPC UA    │Devices   │3D View   │Telemetry│ │
│  │(ECharts) │Explorer  │(Table)   │(Three.js)│(Gauges) │ │
│  └──────────┴──────────┴──────────┴──────────┴────────┘ │
│                         │ HTTP/REST                      │
├─────────────────────────┼───────────────────────────────┤
│                    Backend (FastAPI)                      │
│  ┌──────────┬──────────┬──────────┬──────────┬────────┐ │
│  │Auth      │OPC Nodes │Devices   │Telemetry │Alerts  │ │
│  │JWT/OAuth2│Tree API  │CRUD      │Time-series│CRUD   │ │
│  └──────────┴──────────┴──────────┴──────────┴────────┘ │
│                         │                                │
│              ┌──────────┴──────────┐                     │
│              │   SQLAlchemy ORM    │                     │
│              │   SQLite Database   │                     │
│              └─────────────────────┘                     │
└─────────────────────────────────────────────────────────┘
```

## Tech Stack

### Backend
- **Python 3.12** + **FastAPI** - High-performance async API
- **SQLAlchemy** + **SQLite** - ORM with embedded database
- **JWT Authentication** - Role-based access (admin, engineer, operator)

### Frontend
- **React 18** + **TypeScript** - Type-safe UI
- **Vite** - Fast development server with proxy
- **Ant Design 5** - Professional UI components
- **ECharts** - Industrial charts and gauges
- **Three.js** + **React Three Fiber** - 3D factory visualization
- **Zustand** - Lightweight state management

## Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+

### Backend

```bash
cd backend
python -m venv venv
# Windows
venv\Scripts\activate
# Linux/Mac
source venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

The backend will auto-create the SQLite database and seed it with demo data on first run.
API docs available at: http://localhost:8000/docs

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

### Demo Accounts

| Username | Password | Role |
|----------|----------|------|
| admin | admin123 | Admin |
| engineer | engineer123 | Engineer |
| operator | operator123 | Operator |

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/login` | JWT login |
| GET | `/api/v1/auth/me` | Current user profile |
| GET | `/api/v1/opc-nodes/tree/antd` | Full OPC UA tree (Ant Design format) |
| GET | `/api/v1/opc-nodes/{id}` | Node details with children |
| GET | `/api/v1/devices/` | List devices with filters |
| GET | `/api/v1/devices/{id}/detail` | Device detail + latest telemetry |
| GET | `/api/v1/telemetry/` | Telemetry time-series data |
| GET | `/api/v1/telemetry/stats` | Telemetry statistics |
| GET | `/api/v1/alerts/` | List alerts with filters |
| POST | `/api/v1/alerts/{id}/resolve` | Resolve an alert |
| GET | `/api/v1/dashboard/stats` | Dashboard KPIs |
| GET | `/api/v1/dashboard/device-status` | Status distribution |
| GET | `/api/v1/dashboard/alert-trend` | Alert trend data |

## Docker Deployment

```bash
docker-compose up --build
```

- Frontend: http://localhost
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

## Seed Data

On first startup, the platform seeds:
- **180+ OPC UA nodes** forming a complete factory address space
- **20 industrial devices** across 3 workshops and 6 production lines
- **3,360 telemetry records** (7 days of hourly data per device)
- **15+ alerts** with mixed severity levels
- **3 user accounts** with different roles

## License

MIT License - see [LICENSE](LICENSE) for details.
