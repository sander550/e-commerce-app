import logging
import json

logger = logging.getLogger(__name__)


class RedisEmailQueue:
    def __init__(self, redis_client):
        self.redis = redis_client

    async def enqueue(self, email: str, subject: str, body: str):
        logger.debug("Enqueueing email to=%s, subject=%s", email, subject)
        payload = json.dumps({
            "email": email,
            "subject": subject,
            "body": body
        })
        await self.redis.lpush("email_queue", payload)
        logger.debug("Email enqueued to=%s", email)