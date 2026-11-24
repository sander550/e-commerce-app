import logging
from payment.domain.interfaces.payment_repo import IPaymentRepository
from payment.domain.entities.payment import PaymentStatus

logger = logging.getLogger(__name__)


class UpdatePaymentStatusUseCase:
    def __init__(self, payment_repo: IPaymentRepository):
        self.payment_repo = payment_repo

    async def execute(self, payment_id: int, user_id: int, status: PaymentStatus):
        logger.info("Updating payment status for payment_id=%d, user_id=%d, status=%s", payment_id, user_id, status)
        payment = await self.payment_repo.get_by_id(payment_id)
        if not payment:
            logger.warning("Payment not found for id=%d", payment_id)
            raise ValueError("Payment not found")

        # Ownership check
        if payment.user_id != user_id:
            logger.warning("Ownership check failed for payment_id=%d, user_id=%d", payment_id, user_id)
            raise PermissionError("Not your payment")

        payment.status = status
        await self.payment_repo.update(payment)
        logger.info("Payment status updated for payment_id=%d to %s", payment_id, status)

        return payment