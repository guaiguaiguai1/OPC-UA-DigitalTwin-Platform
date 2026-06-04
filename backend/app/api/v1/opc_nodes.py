from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import Optional
from app.core.database import get_db
from app.models.opc_node import OpcNode

router = APIRouter(prefix="/opc-nodes", tags=["OPC UA Nodes"])


@router.get("/tree")
def get_node_tree(root_id: Optional[int] = None, db: Session = Depends(get_db)):
    """Get OPC UA node tree. If root_id is None, returns roots (nodes with no parent)."""
    if root_id is not None:
        node = db.query(OpcNode).filter(OpcNode.id == root_id).first()
        if not node:
            raise HTTPException(status_code=404, detail="Node not found")
        children = db.query(OpcNode).filter(OpcNode.parent_id == root_id).all()
        return {
            "node": node.to_dict(),
            "children": [c.to_dict() for c in children],
        }
    roots = db.query(OpcNode).filter(OpcNode.parent_id.is_(None)).all()
    return {"roots": [r.to_dict() for r in roots]}


@router.get("/tree/antd")
def get_antd_tree(db: Session = Depends(get_db)):
    """Get the full OPC UA node tree in Ant Design Tree format for the frontend."""
    all_nodes = db.query(OpcNode).all()
    node_map = {}
    for n in all_nodes:
        node_map[n.id] = {
            "key": str(n.id),
            "title": f"{n.browse_name} ({n.node_class})",
            "nodeId": n.node_id,
            "browseName": n.browse_name,
            "displayName": n.display_name,
            "nodeClass": n.node_class,
            "dataType": n.data_type,
            "value": n.value,
            "description": n.description,
            "children": [],
        }
    tree = []
    for n in all_nodes:
        entry = node_map[n.id]
        if n.parent_id is not None and n.parent_id in node_map:
            node_map[n.parent_id]["children"].append(entry)
        else:
            tree.append(entry)

    def sort_tree(nodes):
        nodes.sort(key=lambda x: x["browseName"])
        for node in nodes:
            sort_tree(node["children"])

    sort_tree(tree)
    return tree


@router.get("/{node_id}")
def get_node(node_id: int, db: Session = Depends(get_db)):
    node = db.query(OpcNode).filter(OpcNode.id == node_id).first()
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")
    children = db.query(OpcNode).filter(OpcNode.parent_id == node_id).all()
    parent = None
    if node.parent_id:
        p = db.query(OpcNode).filter(OpcNode.id == node.parent_id).first()
        if p:
            parent = p.to_dict()
    return {
        "node": node.to_dict(),
        "parent": parent,
        "children": [c.to_dict() for c in children],
        "childCount": len(children),
    }


@router.get("/by-node-id/{opc_node_id:path}")
def get_node_by_opc_id(opc_node_id: str, db: Session = Depends(get_db)):
    """Lookup a node by its OPC UA NodeId string, e.g. ns=2;s=Device1."""
    node = db.query(OpcNode).filter(OpcNode.node_id == opc_node_id).first()
    if not node:
        raise HTTPException(status_code=404, detail="OPC UA Node not found")
    return node.to_dict()


@router.get("/")
def list_nodes(
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=1000),
    node_class: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(OpcNode)
    if node_class:
        query = query.filter(OpcNode.node_class == node_class)
    if search:
        query = query.filter(OpcNode.browse_name.ilike(f"%{search}%"))
    total = query.count()
    nodes = query.offset(skip).limit(limit).all()
    return {"total": total, "items": [n.to_dict() for n in nodes]}
