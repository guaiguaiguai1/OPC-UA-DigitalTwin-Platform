import random
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session
from app.core.database import SessionLocal
from app.models.opc_node import OpcNode
from app.models.device import Device
from app.models.telemetry import TelemetryData
from app.models.alert import Alert
from app.models.user import User
from app.core.security import get_password_hash


def seed_database():
    db = SessionLocal()
    try:
        if db.query(OpcNode).count() > 0:
            print("Database already seeded, skipping.")
            return
        print("Seeding database...")
        _seed_users(db)
        nodes = _seed_opc_nodes(db)
        devices = _seed_devices(db, nodes)
        _seed_telemetry(db, devices)
        _seed_alerts(db, devices)
        db.commit()
        print("Database seeded successfully!")
    except Exception as e:
        db.rollback()
        print(f"Seed failed: {e}")
        raise
    finally:
        db.close()


def _seed_users(db: Session):
    users = [
        User(username="admin", email="admin@factory.com", hashed_password=get_password_hash("admin123"), full_name="System Administrator", role="admin"),
        User(username="engineer", email="engineer@factory.com", hashed_password=get_password_hash("engineer123"), full_name="Process Engineer", role="engineer"),
        User(username="operator", email="operator@factory.com", hashed_password=get_password_hash("operator123"), full_name="Line Operator", role="operator"),
    ]
    db.add_all(users)
    db.flush()


def _seed_opc_nodes(db: Session) -> dict:
    """Create OPC UA node tree: Root -> Objects -> Factory -> Workshops -> Lines -> Devices -> Variables."""
    nodes = {}

    def add_node(node_id, browse_name, display_name, node_class, data_type=None, value=None, parent_key=None, description=None):
        n = OpcNode(
            node_id=node_id,
            browse_name=browse_name,
            display_name=display_name,
            node_class=node_class,
            data_type=data_type,
            value=value,
            parent_id=nodes[parent_key].id if parent_key else None,
            description=description,
        )
        db.add(n)
        db.flush()
        key = browse_name
        nodes[key] = n
        return n

    # Root and standard OPC UA structure
    add_node("i=85", "Root", "Root", "Object", description="OPC UA Root node")
    add_node("i=86", "Objects", "Objects", "Object", parent_key="Root", description="Standard OPC UA Objects folder")
    add_node("ns=1;s=Types", "Types", "Types", "Object", parent_key="Root", description="OPC UA Types folder")
    add_node("ns=1;s=Views", "Views", "Views", "Object", parent_key="Root", description="OPC UA Views folder")

    # Factory root
    add_node("ns=2;s=SmartFactory", "SmartFactory", "Smart Factory - Digital Twin", "Object",
             parent_key="Objects", description="Main smart factory digital twin representation")

    # Server diagnostics
    add_node("ns=2;s=ServerStatus", "ServerStatus", "Server Status", "Object",
             parent_key="SmartFactory", description="OPC UA Server status information")
    add_node("ns=2;s=ServerStatus/StartTime", "StartTime", "Server Start Time", "Variable",
             data_type="DateTime", value="2026-05-28T08:00:00Z", parent_key="ServerStatus",
             description="Timestamp when the OPC UA server started")
    add_node("ns=2;s=ServerStatus/CurrentTime", "CurrentTime", "Server Current Time", "Variable",
             data_type="DateTime", value="2026-06-04T10:30:00Z", parent_key="ServerStatus",
             description="Current server timestamp")
    add_node("ns=2;s=ServerStatus/State", "State", "Server State", "Variable",
             data_type="String", value="Running", parent_key="ServerStatus",
             description="Current operational state of the server")

    # Factory-level metrics
    add_node("ns=2;s=FactoryMetrics", "FactoryMetrics", "Factory Metrics", "Object",
             parent_key="SmartFactory", description="Aggregated factory-level KPIs")
    add_node("ns=2;s=FactoryMetrics/OEE", "OEE", "Overall Equipment Effectiveness", "Variable",
             data_type="Double", value="87.3", parent_key="FactoryMetrics",
             description="Overall Equipment Effectiveness percentage")
    add_node("ns=2;s=FactoryMetrics/TotalProduction", "TotalProduction", "Total Production Count", "Variable",
             data_type="UInt64", value="158432", parent_key="FactoryMetrics",
             description="Total units produced across all lines")
    add_node("ns=2;s=FactoryMetrics/EnergyConsumption", "EnergyConsumption", "Energy Consumption (kWh)", "Variable",
             data_type="Double", value="45230.8", parent_key="FactoryMetrics",
             description="Total energy consumption in kilowatt-hours")

    # 3 Workshops
    workshops = [
        ("Workshop-A", "Workshop A - Machining", "Primary machining and CNC operations", 37.7749, -122.4194),
        ("Workshop-B", "Workshop B - Assembly", "Assembly and press operations", 37.7751, -122.4180),
        ("Workshop-C", "Workshop C - Finishing", "Heat treatment, painting, and QA", 37.7753, -122.4170),
    ]

    for ws_id, ws_name, ws_desc, lat, lon in workshops:
        add_node(f"ns=2;s={ws_id}", ws_id, ws_name, "Object",
                 parent_key="SmartFactory", description=ws_desc)
        add_node(f"ns=2;s={ws_id}/Status", f"Status", f"{ws_name} Status", "Variable",
                 data_type="String", value="Operational", parent_key=ws_id,
                 description=f"Current operational status of {ws_name}")
        add_node(f"ns=2;s={ws_id}/OperatorCount", f"OperatorCount", f"{ws_name} Operator Count", "Variable",
                 data_type="UInt16", value=str(random.randint(5, 15)), parent_key=ws_id,
                 description=f"Number of operators currently in {ws_name}")

    # Production Lines per workshop
    lines_config = {
        "Workshop-A": [
            ("Line-A1", "CNC Machining Line 1", "High-precision CNC turning and milling"),
            ("Line-A2", "CNC Machining Line 2", "Multi-axis CNC operations"),
            ("Line-A3", "Grinding Line", "Surface and cylindrical grinding"),
        ],
        "Workshop-B": [
            ("Line-B1", "Press Line 1", "Hydraulic stamping and forming"),
            ("Line-B2", "Assembly Line 1", "Automated robotic assembly"),
        ],
        "Workshop-C": [
            ("Line-C1", "Heat Treatment Line", "Industrial oven processing"),
        ],
    }

    for ws_key, lines in lines_config.items():
        for line_id, line_name, line_desc in lines:
            add_node(f"ns=2;s={line_id}", line_id, line_name, "Object",
                     parent_key=ws_key, description=line_desc)
            add_node(f"ns=2;s={line_id}/Status", "Status", f"{line_name} Status", "Variable",
                     data_type="String", value="Running", parent_key=line_id,
                     description=f"Current status of {line_name}")
            add_node(f"ns=2;s={line_id}/TargetRate", "TargetRate", f"{line_name} Target Rate", "Variable",
                     data_type="Double", value=str(random.uniform(80, 120)), parent_key=line_id,
                     description=f"Target production rate for {line_name} (units/hour)")

    # 20 Devices distributed across lines
    devices_data = [
        ("CNC-Lathe-001", "CNC Machine", "Mazak", "QTN-200MY", "Workshop-A / Line-A1", "Line-A1"),
        ("CNC-Mill-002", "CNC Machine", "DMG Mori", "DMU-50", "Workshop-A / Line-A1", "Line-A1"),
        ("CNC-Lathe-003", "CNC Machine", "Okuma", "LB3000", "Workshop-A / Line-A2", "Line-A2"),
        ("CNC-Mill-004", "CNC Machine", "Haas", "VF-2SS", "Workshop-A / Line-A2", "Line-A2"),
        ("CNC-EDM-005", "CNC Machine", "Mitsubishi", "MV-1200S", "Workshop-A / Line-A2", "Line-A2"),
        ("Grind-Surface-006", "CNC Machine", "Okamoto", "ACC-1632ST", "Workshop-A / Line-A3", "Line-A3"),
        ("Grind-Cyl-007", "CNC Machine", "Studer", "S33", "Workshop-A / Line-A3", "Line-A3"),
        ("Press-Hyd-008", "Hydraulic Press", "Schuler", "MCP-200", "Workshop-B / Line-B1", "Line-B1"),
        ("Press-Hyd-009", "Hydraulic Press", "Komatsu", "H1F-60", "Workshop-B / Line-B1", "Line-B1"),
        ("Press-Mech-010", "Hydraulic Press", "Aida", "NC1-3000", "Workshop-B / Line-B1", "Line-B1"),
        ("Conv-Belt-011", "Conveyor", "Siemens", "SIMOVE-CV1", "Workshop-B / Line-B2", "Line-B2"),
        ("Conv-Belt-012", "Conveyor", "Festo", "CONPRO-200", "Workshop-B / Line-B2", "Line-B2"),
        ("Conv-Roller-013", "Conveyor", "Hytrol", "EZLogic-500", "Workshop-B / Line-B2", "Line-B2"),
        ("Robot-ABB-014", "Industrial Robot", "ABB", "IRB-6700", "Workshop-B / Line-B2", "Line-B2"),
        ("Robot-KUKA-015", "Industrial Robot", "KUKA", "KR-210 R3100", "Workshop-B / Line-B2", "Line-B2"),
        ("Robot-FANUC-016", "Industrial Robot", "FANUC", "M-20iD/35", "Workshop-B / Line-B2", "Line-B2"),
        ("Oven-Batch-017", "Industrial Oven", "Despatch", "RAD-A-66", "Workshop-C / Line-C1", "Line-C1"),
        ("Oven-Cont-018", "Industrial Oven", "Grieve", "No.984", "Workshop-C / Line-C1", "Line-C1"),
        ("Oven-Batch-019", "Industrial Oven", "Lucifer", "GF-18-MP", "Workshop-C / Line-C1", "Line-C1"),
        ("Oven-Vacuum-020", "Industrial Oven", "Ipsen", "VF-336", "Workshop-C / Line-C1", "Line-C1"),
    ]

    device_nodes = {}
    for dev_name, dev_type, mfr, model, location, parent_line in devices_data:
        add_node(f"ns=2;s={dev_name}", dev_name, f"{dev_name} ({mfr})", "Object",
                 parent_key=parent_line, description=f"{mfr} {model} - {dev_type} at {location}")
        device_nodes[dev_name] = nodes[dev_name]

        # Add variable nodes for each device
        var_specs = [
            ("Temperature", "Double", "Celsius", "Current operating temperature"),
            ("Vibration", "Double", "mm/s", "Vibration velocity measurement"),
            ("Pressure", "Double", "bar", "System hydraulic/pneumatic pressure"),
            ("RPM", "Double", "rev/min", "Spindle or motor rotational speed"),
            ("Current", "Double", "A", "Motor current draw"),
            ("Power", "Double", "kW", "Active power consumption"),
            ("Status", "String", None, "Operational status"),
            ("RunHours", "Double", "hours", "Total accumulated running hours"),
        ]
        for var_name, dtype, unit, desc in var_specs:
            unit_str = f" ({unit})" if unit else ""
            add_node(
                f"ns=2;s={dev_name}/{var_name}",
                var_name,
                f"{var_name}{unit_str}",
                "Variable",
                data_type=dtype,
                value="0",
                parent_key=dev_name,
                description=f"{desc} for {dev_name}",
            )

    return device_nodes


def _seed_devices(db: Session, _nodes: dict) -> list:
    devices_info = [
        ("CNC-Lathe-001", "CNC Machine", "Mazak", "QTN-200MY", "Workshop-A / Line-A1"),
        ("CNC-Mill-002", "CNC Machine", "DMG Mori", "DMU-50", "Workshop-A / Line-A1"),
        ("CNC-Lathe-003", "CNC Machine", "Okuma", "LB3000", "Workshop-A / Line-A2"),
        ("CNC-Mill-004", "CNC Machine", "Haas", "VF-2SS", "Workshop-A / Line-A2"),
        ("CNC-EDM-005", "CNC Machine", "Mitsubishi", "MV-1200S", "Workshop-A / Line-A2"),
        ("Grind-Surface-006", "CNC Machine", "Okamoto", "ACC-1632ST", "Workshop-A / Line-A3"),
        ("Grind-Cyl-007", "CNC Machine", "Studer", "S33", "Workshop-A / Line-A3"),
        ("Press-Hyd-008", "Hydraulic Press", "Schuler", "MCP-200", "Workshop-B / Line-B1"),
        ("Press-Hyd-009", "Hydraulic Press", "Komatsu", "H1F-60", "Workshop-B / Line-B1"),
        ("Press-Mech-010", "Hydraulic Press", "Aida", "NC1-3000", "Workshop-B / Line-B1"),
        ("Conv-Belt-011", "Conveyor", "Siemens", "SIMOVE-CV1", "Workshop-B / Line-B2"),
        ("Conv-Belt-012", "Conveyor", "Festo", "CONPRO-200", "Workshop-B / Line-B2"),
        ("Conv-Roller-013", "Conveyor", "Hytrol", "EZLogic-500", "Workshop-B / Line-B2"),
        ("Robot-ABB-014", "Industrial Robot", "ABB", "IRB-6700", "Workshop-B / Line-B2"),
        ("Robot-KUKA-015", "Industrial Robot", "KUKA", "KR-210 R3100", "Workshop-B / Line-B2"),
        ("Robot-FANUC-016", "Industrial Robot", "FANUC", "M-20iD/35", "Workshop-B / Line-B2"),
        ("Oven-Batch-017", "Industrial Oven", "Despatch", "RAD-A-66", "Workshop-C / Line-C1"),
        ("Oven-Cont-018", "Industrial Oven", "Grieve", "No.984", "Workshop-C / Line-C1"),
        ("Oven-Batch-019", "Industrial Oven", "Lucifer", "GF-18-MP", "Workshop-C / Line-C1"),
        ("Oven-Vacuum-020", "Industrial Oven", "Ipsen", "VF-336", "Workshop-C / Line-C1"),
    ]

    statuses = ["online", "online", "online", "online", "online", "warning", "offline", "maintenance", "error"]
    devices = []
    for dev_name, dev_type, mfr, model, location in devices_info:
        opc_node = db.query(OpcNode).filter(OpcNode.node_id == f"ns=2;s={dev_name}").first()
        health = random.uniform(55, 99)
        status = random.choice(statuses) if health > 70 else random.choice(["warning", "error"])
        if dev_name in ("CNC-EDM-005", "Oven-Vacuum-020"):
            status = "maintenance"
            health = random.uniform(40, 60)
        if dev_name == "Press-Mech-010":
            status = "error"
            health = random.uniform(30, 50)
        d = Device(
            name=dev_name, type=dev_type, manufacturer=mfr, model=model,
            location=location, opc_node_id=opc_node.id if opc_node else None,
            status=status, health_score=round(health, 1),
        )
        db.add(d)
        devices.append(d)
    db.flush()
    return devices


def _seed_telemetry(db: Session, devices: list):
    now = datetime.now(timezone.utc)
    telemetry_records = []
    for device in devices:
        base_temp = {"CNC Machine": 42, "Hydraulic Press": 55, "Conveyor": 35, "Industrial Robot": 38, "Industrial Oven": 180}.get(device.type, 40)
        base_vib = {"CNC Machine": 3.5, "Hydraulic Press": 5.0, "Conveyor": 2.0, "Industrial Robot": 2.5, "Industrial Oven": 1.5}.get(device.type, 3.0)
        base_pressure = {"CNC Machine": 6.0, "Hydraulic Press": 15.0, "Conveyor": 4.0, "Industrial Robot": 5.5, "Industrial Oven": 2.0}.get(device.type, 5.0)
        base_rpm = {"CNC Machine": 3000, "Hydraulic Press": 1500, "Conveyor": 200, "Industrial Robot": 1200, "Industrial Oven": 600}.get(device.type, 1000)
        base_current = {"CNC Machine": 15.0, "Hydraulic Press": 25.0, "Conveyor": 8.0, "Industrial Robot": 12.0, "Industrial Oven": 20.0}.get(device.type, 10.0)
        base_power = {"CNC Machine": 7.5, "Hydraulic Press": 15.0, "Conveyor": 3.0, "Industrial Robot": 6.0, "Industrial Oven": 12.0}.get(device.type, 5.0)

        for hour_offset in range(168):  # 7 days * 24 hours
            ts = now - timedelta(hours=167 - hour_offset)
            hour_of_day = ts.hour
            shift_factor = 1.0 + 0.15 * (1 if 8 <= hour_of_day <= 16 else 0.5 if 16 < hour_of_day <= 22 else -0.1)
            noise = lambda: random.gauss(0, 0.05)

            telemetry_records.append(TelemetryData(
                device_id=device.id,
                timestamp=ts,
                temperature=round(base_temp * shift_factor * (1 + noise()), 2),
                vibration=round(base_vib * shift_factor * (1 + noise()), 2),
                pressure=round(base_pressure * shift_factor * (1 + noise()), 2),
                rpm=round(base_rpm * shift_factor * (1 + noise()), 1),
                current=round(base_current * shift_factor * (1 + noise()), 2),
                power=round(base_power * shift_factor * (1 + noise()), 2),
            ))

    batch_size = 500
    for i in range(0, len(telemetry_records), batch_size):
        db.add_all(telemetry_records[i:i + batch_size])
        db.flush()
    print(f"  Seeded {len(telemetry_records)} telemetry records")


def _seed_alerts(db: Session, devices: list):
    now = datetime.now(timezone.utc)
    alert_templates = [
        ("temperature_high", "critical", "Temperature exceeded {val}C - above critical threshold of 85C"),
        ("temperature_high", "warning", "Temperature elevated to {val}C - approaching warning threshold"),
        ("vibration_high", "critical", "Severe vibration detected at {val} mm/s - mechanical failure imminent"),
        ("vibration_high", "warning", "Vibration levels elevated at {val} mm/s - bearing wear suspected"),
        ("pressure_low", "warning", "System pressure dropped to {val} bar - check hydraulic lines"),
        ("pressure_high", "critical", "Pressure exceeded safety limit at {val} bar - immediate relief required"),
        ("current_high", "warning", "Motor current spike detected at {val}A - possible overload condition"),
        ("power_anomaly", "info", "Abnormal power consumption pattern detected - {val} kW baseline shift"),
        ("maintenance_due", "info", "Scheduled maintenance approaching - {val} hours until next service"),
        ("connectivity", "warning", "OPC UA connection intermittent - {val}% packet loss detected"),
    ]

    alerts = []
    for i, device in enumerate(devices):
        num_alerts = random.randint(0, 3)
        for j in range(num_alerts):
            template = random.choice(alert_templates)
            val = round(random.uniform(10, 100), 1)
            hours_ago = random.uniform(1, 168)
            is_resolved = random.random() > 0.4
            created = now - timedelta(hours=hours_ago)
            resolved = created + timedelta(hours=random.uniform(0.5, 4)) if is_resolved else None
            alerts.append(Alert(
                device_id=device.id,
                type=template[0],
                severity=template[1],
                message=template[2].format(val=val),
                is_resolved=is_resolved,
                created_at=created,
                resolved_at=resolved,
            ))

    # Ensure at least 15 alerts total
    while len(alerts) < 15:
        device = random.choice(devices)
        template = random.choice(alert_templates)
        val = round(random.uniform(10, 100), 1)
        hours_ago = random.uniform(1, 168)
        alerts.append(Alert(
            device_id=device.id,
            type=template[0],
            severity=template[1],
            message=template[2].format(val=val),
            is_resolved=random.random() > 0.5,
            created_at=now - timedelta(hours=hours_ago),
        ))

    db.add_all(alerts)
    db.flush()
    print(f"  Seeded {len(alerts)} alerts")
