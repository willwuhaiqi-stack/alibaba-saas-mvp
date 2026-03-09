from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from datetime import datetime, timedelta
from app.api import deps
from app.core.config import settings
from app.models.tenant import Tenant
import httpx
import json

router = APIRouter()

# Alibaba Open Platform Endpoints
AUTH_BASE_URL = "https://open-api.alibaba.com/oauth/authorize"
TOKEN_API_URL = "https://open-api.alibaba.com/rest/auth/token/create"

@router.get("/url")
def get_auth_url(
    current_user = Depends(deps.get_current_active_user),
):
    """
    Generate the authorization URL for Alibaba.com
    """
    if settings.MOCK_ALIBABA_API:
        # Return a local callback URL with a mock code
        # This bypasses Alibaba's login screen for local dev/testing
        mock_code = "mock_auth_code_12345"
        # The frontend will redirect to this URL
        # We need to construct the full frontend callback URL?
        # No, the frontend code does: window.location.href = data.url
        # The frontend callback route is usually handled by React Router if it exists, 
        # but here we are redirecting to the same page with query params?
        # Frontend App.tsx checks: const code = query.get('code');
        # So we can just redirect to the frontend root or current page with ?code=...
        # Let's redirect to the frontend URL.
        # Assuming frontend is at origin of the request? Or hardcoded?
        # The ALIBABA_REDIRECT_URI in config is "https://127.0.0.1:3000/auth/alibaba/callback"
        # Let's use that but ensure it matches frontend route handling.
        # Frontend handles code on root "/" in App.tsx: 
        # const query = new URLSearchParams(window.location.search);
        # So we should redirect to https://127.0.0.1:3000/?code=...
        # Or if the config URI is used, does frontend handle /auth/alibaba/callback?
        # Frontend App.tsx is mapped to root. 
        # If user visits /auth/..., Vite might serve index.html (SPA fallback), 
        # but App.tsx mounts on root.
        # Let's check frontend routing. We don't have react-router.
        # App.tsx is just one component.
        # So we should redirect to "https://127.0.0.1:3000/?code=..."
        return {"url": "https://127.0.0.1:3000/?code=mock_auth_code_12345"}

    # Note: Using 'code' flow. force_auth=true ensures login screen appears.
    url = f"{AUTH_BASE_URL}?response_type=code&force_auth=true&redirect_uri={settings.ALIBABA_REDIRECT_URI}&client_id={settings.ALIBABA_APP_KEY}"
    return {"url": url}

@router.post("/callback")
def auth_callback(
    code: str,
    db: Session = Depends(deps.get_db),
    current_user = Depends(deps.get_current_active_user),
):
    """
    Exchange the authorization code for an access token
    """
    # NOTE: In a real production scenario, we should use the IOP SDK or construct the signature manually if required by the endpoint.
    # However, for /auth/token/create, standard parameters are usually code, app_key, app_secret.
    # Let's verify if we need to sign this request. 
    # According to docs, we can call it via REST API.
    
    # Using IOP SDK logic (simplified here using httpx for async compatibility if needed, but sync for now)
    # The official SDK does signing. Let's try to direct call first.
    
    params = {
        "code": code,
        "grant_type": "authorization_code",
        "client_id": settings.ALIBABA_APP_KEY,
        "client_secret": settings.ALIBABA_APP_SECRET,
        "redirect_uri": settings.ALIBABA_REDIRECT_URI
    }
    
    # Note: Alibaba's documentation (referenced in system prompt) mentions a specific way to call /auth/token/create using IOP protocol.
    # Let's try to use the IOP SDK we copied.
    try:
        # Mock Response handling
        if settings.MOCK_ALIBABA_API and code.startswith("mock_"):
             # Simulate successful token exchange
             data = {
                 "access_token": "mock_access_token_123",
                 "refresh_token": "mock_refresh_token_123",
                 "resource_owner": "mock_user_1001",
                 "expires_in": 7200
             }
        else:
            from app.iop.base import IopClient, IopRequest
            
            # Initialize Client
        # Based on docs: https://open.alibaba.com/doc/doc.htm?docId=107343
        # The URL for token create is: https://open-api.alibaba.com/rest/auth/token/create
        # We must use this exact URL as the server URL in IOP SDK because IOP SDK appends parameters to it.
        # But wait, IOP SDK puts api_name in 'method' param.
        # Let's try to use the REST style URL directly as the base.
        token_url = "https://open-api.alibaba.com/rest/auth/token/create"
        client = IopClient(token_url, settings.ALIBABA_APP_KEY, settings.ALIBABA_APP_SECRET)
        
        # For this specific endpoint, the API name is often passed as part of the URL path in REST style,
        # but the SDK might still add it as a 'method' param.
        # Let's check the Java example again: String apiName = "/auth/token/create";
        request = IopRequest("/auth/token/create", "POST")
        request.add_api_param("code", code)
        
        # The SDK execute method handles signing and request sending
        # Note: token create doesn't need access_token, so we pass None or omit
        try:
            # SDK's execute signature: execute(self, request, access_token=None)
            # But wait, looking at SDK code, it puts parameters into sign_parameter.
            # And it uses requests.post(api_url, sign_parameter...)
            # This seems correct for IOP style calls.
            # However, execute() adds ? to URL, so we should ensure base doesn't end with slash or param
            response = client.execute(request)
        except Exception as e:
             # SDK might raise error on network issues
             raise HTTPException(status_code=500, detail=f"Alibaba SDK Error: {str(e)}")

        # SDK returns IopResponse object
        # Check if it has error code
        # Note: SDK code: if P_TYPE in jsonobj: response.type = jsonobj[P_TYPE]
        # Successful response for token create usually doesn't have 'type' or 'code' field in root, 
        # or it has code=0.
        # But wait, token response is special, it returns access_token directly in root json usually?
        # Let's check docs or assume standard OAuth.
        # If response.type is not None, it's likely an error wrapper.
        
        if response.type is not None and response.type != "nil":
             # SDK sets type for errors (ISP, ISV, SYSTEM)
             raise HTTPException(status_code=400, detail=f"Alibaba API Error: {response.message} ({response.type})")
        
        # Parse response body
        data = response.body
        
        if "access_token" not in data:
             # Sometimes error is in body even if type is None?
             raise HTTPException(status_code=400, detail=f"Failed to retrieve access token: {data}")

        # Update Tenant
        tenant = db.query(Tenant).filter(Tenant.id == current_user.tenant_id).first()
        if not tenant:
             raise HTTPException(status_code=404, detail="Tenant not found")
        
        tenant.alibaba_access_token = data.get("access_token")
        tenant.alibaba_refresh_token = data.get("refresh_token")
        tenant.alibaba_user_id = data.get("resource_owner") or data.get("havana_id")
        
        # Calculate expiry
        expires_in = int(data.get("expires_in", 0))
        tenant.alibaba_token_expires_at = datetime.utcnow() + timedelta(seconds=expires_in)
        
        db.commit()
        
        return {"status": "success", "user_id": tenant.alibaba_user_id}
        
    except ImportError:
        # Fallback if SDK import fails
        raise HTTPException(status_code=500, detail="SDK not found")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
