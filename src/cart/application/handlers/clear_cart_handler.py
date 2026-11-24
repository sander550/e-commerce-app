import logging
from core.application.providers.repo_provider import RepoProvider
from cart.application.use_cases.clear_cart import ClearCartUseCase
from core.infrastructure.database import async_session_factory

logger = logging.getLogger(__name__)


async def clear_cart_handler(event):
    # Build use case manually because you cant use Depends in non routes
    user_id = int(event.user_id)
    logger.info("Handling payment.completed event for user_id=%d (clear cart)", user_id)

    async with async_session_factory() as session:
        provider = RepoProvider(session)
        use_case = ClearCartUseCase(provider.cart_repo)
        await use_case.execute(user_id)
    logger.info("Clear cart handler completed for user_id=%d", user_id)