import logging

logger = logging.getLogger(__name__)


class LogoutUseCase:
    def __init__(self, token_repo):
        self.token_repo = token_repo

    async def execute(self, raw_refresh_token: str):
        if not raw_refresh_token:
            logger.info("Logout: no refresh token provided")
            return

        logger.info("Logout: revoking refresh token")
        db_token = await self.token_repo.get_by_token(raw_refresh_token)

        if not db_token:
            logger.info("Logout: token not found or already revoked")
            return

        # Revoke ONLY this session's token
        await self.token_repo.revoke(db_token.id)
        logger.info("Logout: token revoked for user_id=%d", db_token.user_id)