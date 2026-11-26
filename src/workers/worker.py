import logging
import asyncio
import json

import aiosmtplib

from core.infrastructure.redis import redis_client
from core.infrastructure.email.smtp_sender import SmtpSender
from core.infrastructure.database import async_session_factory

from core.config.settings import settings
from order.infrastructure.repositories.order_repo_impl import OrderRepository
from catalog.infrastructure.repositories.product_repo_impl import ProductRepository
from catalog.infrastructure.repositories.category_repo_impl import CategoryRepository

logger = logging.getLogger(__name__)


async def main():
    logger.info("Starting workers (email_worker_loop, reservation_checker)")
    # Run both the email worker and reservation checker concurrently
    await asyncio.gather(
        email_worker_loop(),
        reservation_checker()
    )


async def email_worker_loop():
    logger.info("Email worker started")
    sender = SmtpSender()

    while True:
        data = {}

        try:
            # Blocks up to 5s instead of busy-polling every 2s.
            item = await redis_client.brpop(settings.QUEUE, timeout=5)
            if not item:
                continue

            _key, raw = item
            data = json.loads(raw)

            # Retry logic for transient SMTP failures
            for attempt in range(settings.MAX_EMAIL_SEND_ATTEMPTS):
                try:
                    await sender.send(
                        data["email"],
                        data["subject"],
                        data["body"],
                    )
                    break  # Success
                except (TimeoutError, OSError, aiosmtplib.SMTPException) as e:
                    if attempt == settings.MAX_EMAIL_SEND_ATTEMPTS - 1:
                        raise  # Last attempt failed, re-raise
                    logger.warning("SMTP send attempt %d failed for %s: %s. Retrying...", 
                                   attempt + 1, data["email"], str(e))
                    await asyncio.sleep(2 ** attempt)  # Exponential backoff: 1s, 2s

        except asyncio.CancelledError:
            raise
        except Exception as e:
            logger.error("Email worker error: %s", str(e))
            try:
                attempts = int(data.get("_attempts", 0)) + 1

                if attempts < settings.MAX_EMAIL_SEND_ATTEMPTS:
                    data["_attempts"] = attempts
                    await redis_client.lpush(settings.QUEUE, json.dumps(data))
            except Exception:
                pass

            await asyncio.sleep(2)


async def check_expired_reservations():
    # Create a new session for this check
    async with async_session_factory() as session:
        try:
            logger.debug("Checking expired reservations")
            order_repo = OrderRepository(session)
            category_repo = CategoryRepository(session)
            product_repo = ProductRepository(session, category_repo)

            orders = await order_repo.get_expired_pending_orders()

            for order in orders:
                logger.info("Processing expired order_id=%d", order.id)
                for item in order.items:
                    if item.product_id is not None:
                        product = await product_repo.get_by_id(item.product_id)

                        if product:
                            product.stock += item.quantity
                            await product_repo.update(product)
                            logger.debug("Restored stock for product_id=%d, quantity=%d", item.product_id, item.quantity)

                # Persist status change
                await order_repo.update_status(order.id, "expired")
                logger.info("Order expired for order_id=%d", order.id)

            await session.commit()

        except Exception as e:
            logger.error("Error checking expired reservations: %s", str(e))
            await session.rollback()
            raise


async def reservation_checker():
    logger.info("Reservation checker started")
    while True:
        try:
            await check_expired_reservations()

        except asyncio.CancelledError:
            raise
        except Exception as e:
            # Log error but continue running
            logger.error("Reservation checker error: %s", str(e))

        await asyncio.sleep(60)


asyncio.run(main())