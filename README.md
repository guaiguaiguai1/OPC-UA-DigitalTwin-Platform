# OPC UA Digital Twin Platform

![Python](https://img.shields.io/badge/Python-3.12-3776AB?logo=python&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-r169-049EF4?logo=three.js&logoColor=white)
![OPC UA](https://img.shields.io/badge/OPC_UA-1.04-003366?logo=data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iI2ZmZiIgZD0iTTEyIDJMMyA3djEwbDkgNSA5LTVIN0wxMiAyeiIvPjwvc3ZnPg==)
![License](https://img.shields.io/badge/License-MIT-yellow?logo=open-source-initiative&logoColor=white)

An industrial web platform for browsing OPC UA information models, managing device digital twins, monitoring real-time telemetry, and visualizing device topology in 3D. Inspired by the [OPCFoundation/UA-CloudViewer](https://github.com/OPCFoundation/UA-CloudViewer) project.

---

## Architecture

```
+================================================================+
|                    OPC UA Digital Twin Platform                  |
+================================================================+
|                                                                  |
|  +---------------------------+  +-----------------------------+  |
|  |     Frontend (React+TS)   |  |      Backend (FastAPI)      |  |
|  +---------------------------+  +-----------------------------+  |
|  |                           |  |                             |  |
|  |  +--------+ +----------+  |  |  +--------+ +-----------+  |  |
|  |  |Dashboard| |OPC UA    |  |  |  |Auth    | |OPC Nodes  |  |  |
|  |  |(ECharts)| |Explorer  |  |  |  |JWT     | |Tree API   |  |  |
|  |  +--------+ +----------+  |  |  +--------+ +-----------+  |  |
|  |  +--------+ +----------+  |  |  +--------+ +-----------+  |  |
|  |  |Devices | |3D View   |  |  |  |Devices | |Telemetry  |  |  |
|  |  |(Table) | |(Three.js)|  |  |  |CRUD    | |Time-series|  |  |
|  |  +--------+ +----------+  |  |  +--------+ +-----------+  |  |
|  |  +--------+ +----------+  |  |  +--------+               |  |
|  |  |Telemetry| |Alerts   |  |  |  |Alerts  |               |  |
|  |  |(Gauges) | |(CRUD)   |  |  |  |CRUD    |               |  |
|  |  +--------+ +----------+  |  |  +--------+               |  |
|  |                           |  |                             |  |
|  +------------|--------------+  +-------------|---------------+  |
|               |  HTTP/REST                    |                  |
|               +-------------------------------+                  |
|                               |                                  |
|                +--------------+---------------+                  |
|                |       SQLAlchemy ORM         |                  |
|                |       SQLite Database        |                  |
|                +------------------------------+                  |
+==================================================================+
```

## Page Previews

### Dashboard
Gradient stat cards (blue/purple/red/green) with animated counters showing total devices, OPC UA nodes, active alerts, and average health score. Includes a 7-day alert trend line chart, device status donut chart, factory overview panel with mini status indicators, and a table of the top 5 unhealthy devices.

### OPC UA Explorer
Split-panel layout with a searchable OPC UA node tree on the left (color-coded by NodeClass with indicator strips) and a detailed attribute panel on the right. Includes a "Copy NodeId" button and a Node Statistics section showing counts by NodeClass.

### Devices
Tabular view of all 20+ industrial devices with filtering by status, type, and workshop. Each row shows device name, type, status tag, health score, and location. Click to view detailed telemetry and device information.

### 3D Factory View
Interactive Three.js scene rendering three workshops (Machining, Assembly, Finishing) with device boxes color-coded by status. Warning and error devices pulse with a glowing emissive effect. Features a semi-transparent factory floor with grid lines, workshop separator walls, and a reset camera button. Side panel shows device details with a health score progress bar.

### Telemetry
Real-time gauges and trend charts for temperature, vibration, pressure, RPM, current, and power across all devices. Supports time range selection and device filtering.

### Alerts
Severity-based alert management with critical, warning, and info levels. Filter by severity, status, and device. Resolve alerts with a single click.

---

## Quick Start

### Option 1: Docker (Recommended)

```bash
git clone https://github.com/your-org/OPC-UA-DigitalTwin-Platform.git
cd OPC-UA-DigitalTwin-Platform
docker-compose up --build
```

- Frontend: http://localhost
- Backend API: http://localhost:8000
- API Docs: http://localhost:8000/docs

### Option 2: Local Development

**Prerequisites:** Python 3.10+, Node.js 18+

```bash
# Backend
cd backend
python -m venv venv
source venv/bin/activate  # or venv\Scripts\activate on Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000

# Frontend (new terminal)
cd frontend
npm install
npm run dev
```

Open http://localhost:5173

### Option 3: Demo Mode

The platform auto-seeds demo data on first startup. Just log in with any demo account below -- no configuration needed.

### Demo Accounts

| Username | Password | Role |
|----------|----------|------|
| admin | admin123 | Admin |
| engineer | engineer123 | Engineer |
| operator | operator123 | Operator |

---

## OPC UA Information Model

The platform implements a realistic OPC UA address space structure:

```
Root (i=85)
+-- Objects (i=86)
|   +-- SmartFactory (ns=2;s=SmartFactory)
|       +-- ServerStatus
|       +-- FactoryMetrics (OEE, Production, Energy)
|       +-- Workshop-A (Machining)
|       |   +-- Line-A1 -> CNC-Lathe-001, CNC-Mill-002
|       |   +-- Line-A2 -> CNC-Lathe-003, CNC-Mill-004, CNC-EDM-005
|       |   +-- Line-A3 -> Grind-Surface-006, Grind-Cyl-007
|       +-- Workshop-B (Assembly)
|       |   +-- Line-B1 -> Press-Hyd-008, Press-Hyd-009, Press-Mech-010
|       |   +-- Line-B2 -> Conv-Belt-011..013, Robot-ABB/KUKA/FANUC
|       +-- Workshop-C (Finishing)
|           +-- Line-C1 -> Oven-Batch/Cont/Vacuum-017..020
+-- Types (ns=1;s=Types)
+-- Views (ns=1;s=Views)
```

Each device node contains Variable children: Temperature, Vibration, Pressure, RPM, Current, Power, Status, RunHours.

---

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/auth/login` | JWT login |
| `GET` | `/api/v1/auth/me` | Current user profile |
| `GET` | `/api/v1/opc-nodes/tree/antd` | Full OPC UA tree (Ant Design format) |
| `GET` | `/api/v1/opc-nodes/{id}` | Node details with children |
| `GET` | `/api/v1/devices/` | List devices with filters |
| `GET` | `/api/v1/devices/{id}/detail` | Device detail + latest telemetry |
| `GET` | `/api/v1/telemetry/` | Telemetry time-series data |
| `GET` | `/api/v1/telemetry/stats` | Telemetry statistics |
| `GET` | `/api/v1/alerts/` | List alerts with filters |
| `POST` | `/api/v1/alerts/{id}/resolve` | Resolve an alert |
| `GET` | `/api/v1/dashboard/stats` | Dashboard KPIs |
| `GET` | `/api/v1/dashboard/device-status` | Status distribution |
| `GET` | `/api/v1/dashboard/alert-trend` | Alert trend data |

Full interactive API documentation is available at http://localhost:8000/docs (Swagger UI).

---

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

---

## Seed Data

On first startup, the platform seeds:
- **180+ OPC UA nodes** forming a complete factory address space
- **20 industrial devices** across 3 workshops and 6 production lines
- **3,360 telemetry records** (7 days of hourly data per device)
- **15+ alerts** with mixed severity levels
- **3 user accounts** with different roles

---

## Contributing

Contributions are welcome. Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- **Backend**: Follow PEP 8, add type hints, write docstrings for new endpoints
- **Frontend**: Use TypeScript strict mode, follow the existing component structure, ensure WCAG 2.1 AA accessibility
- **Testing**: Add tests for new API endpoints and critical UI interactions
- **Commits**: Use conventional commit messages (`feat:`, `fix:`, `docs:`, etc.)

---

## Acknowledgments

- [OPCFoundation/UA-CloudViewer](https://github.com/OPCFoundation/UA-CloudViewer) - Inspiration for OPC UA visualization
- [OPC Foundation](https://opcfoundation.org/) - OPC UA specification
- [Ant Design](https://ant.design/) - UI component library
- [Three.js](https://threejs.org/) - 3D rendering engine
- [React Three Fiber](https://docs.pmnd.rs/react-three-fiber/) - React renderer for Three.js

---

## License

MIT License - see [LICENSE](LICENSE) for details.
