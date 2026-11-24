import logging
import httpx
from core.config.settings import settings

logger = logging.getLogger(__name__)


class PayPalService:
    def __init__(self):
        self.base_url = (
            "https://api-m.sandbox.paypal.com"
            if settings.PAYPAL_MODE == "sandbox"
            else "https://api-m.paypal.com"
        )
        self.client_id = settings.PAYPAL_CLIENT_ID
        self.secret = settings.PAYPAL_SECRET

    async def get_access_token(self):
        logger.debug("Requesting PayPal access token")
        async with httpx.AsyncClient() as client:
            res = await client.post(
                f"{self.base_url}/v1/oauth2/token",
                auth=(self.client_id, self.secret),
                data={"grant_type": "client_credentials"},
                headers={"Content-Type": "application/x-www-form-urlencoded"},
            )
            logger.debug("PayPal access token retrieved")
            return res.json()["access_token"]

    async def create_order(self, amount: float):
        logger.info("Creating PayPal order for amount=%.2f", amount)
        token = await self.get_access_token()

        async with httpx.AsyncClient() as client:
            res = await client.post(
                f"{self.base_url}/v2/checkout/orders",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json",
                    "Prefer": "return=representation",
                },
                json={
                    "intent": "CAPTURE",
                    "purchase_units": [
                        {
                            "amount": {
                                "currency_code": "EUR",
                                "value": str(amount)
                            }
                        }
                    ],
                    "application_context": {
                        "return_url": settings.PAYPAL_RETURN_URL,
                        "cancel_url": settings.PAYPAL_CANCEL_URL,
                    },
                },
            )
            logger.info("PayPal order created successfully")
            return res.json()

    async def capture_order(self, order_id: str):
        logger.info("Capturing PayPal order for order_id=%s", order_id)
        token = await self.get_access_token()

        async with httpx.AsyncClient() as client:
            res = await client.post(
                f"{self.base_url}/v2/checkout/orders/{order_id}/capture",
                headers={
                    "Authorization": f"Bearer {token}",
                    "Content-Type": "application/json",
                    "Prefer": "return=representation",
                },
            )
            logger.info("PayPal order captured for order_id=%s", order_id)
            return res.json()


paypal_service = PayPalService()