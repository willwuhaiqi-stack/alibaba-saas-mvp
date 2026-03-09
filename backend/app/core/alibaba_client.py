from app.core.config import settings
from app.iop.base import IopClient, IopRequest, IopResponse
from typing import Optional, Dict, Any

class AlibabaClient:
    def __init__(self, access_token: str):
        self.client = IopClient(
            "https://open-api.alibaba.com/rest", 
            settings.ALIBABA_APP_KEY, 
            settings.ALIBABA_APP_SECRET
        )
        self.access_token = access_token

    def execute(self, api_name: str, method: str = "POST", params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        request = IopRequest(api_name, method)
        if params:
            for key, value in params.items():
                request.add_api_param(key, str(value))
        
        # Note: IopClient.execute signature in base.py is execute(self, request, access_token = None)
        # It handles adding access_token to sys_parameters
        try:
            response = self.client.execute(request, self.access_token)
        except Exception as e:
            raise Exception(f"SDK Execution Error: {str(e)}")

        if response.type is not None and response.type != "nil":
             raise Exception(f"Alibaba API Error: {response.message} ({response.type}) code: {response.code}")
        
        return response.body

class MockAlibabaClient:
    def __init__(self, access_token: str):
        pass

    def execute(self, api_name: str, method: str = "POST", params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        if api_name == "alibaba.icbu.product.list.get":
            return {
                "alibaba_icbu_product_list_get_response": {
                    "result": {
                        "products": {
                            "alibaba_product_brief_response": [
                                {
                                    "product_id": 1001,
                                    "subject": "High Quality Wireless Headphones",
                                    "main_image": {"images": ["https://picsum.photos/200"]},
                                    "f_o_b_price": "10.50 - 15.00 USD",
                                    "min_order_quantity": "100 Pieces"
                                },
                                {
                                    "product_id": 1002,
                                    "subject": "Smart Watch Series 8",
                                    "main_image": {"images": ["https://picsum.photos/201"]},
                                    "f_o_b_price": "25.00 - 30.00 USD",
                                    "min_order_quantity": "50 Pieces"
                                }
                            ]
                        }
                    }
                }
            }
        return {}
