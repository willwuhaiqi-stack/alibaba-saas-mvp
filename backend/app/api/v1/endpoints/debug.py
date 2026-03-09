from fastapi import APIRouter
import httpx

router = APIRouter()

@router.get("/egress-ip")
def get_egress_ip():
    with httpx.Client(timeout=5.0, verify=False) as client:
        ip_json = client.get("https://api.ipify.org?format=json").json()
    return {"egress_ip": ip_json.get("ip")}

