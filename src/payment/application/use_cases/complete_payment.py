import logging
from cart.domain.interfaces.cart_repo import ICartRepository
from payment.domain.interfaces.payment_repo import IPaymentRepository
from payment.domain.entities.payment import PaymentStatus

from core.events.event_bus import event_bus
from core.events.payment_completed_event import PaymentCompletedEvent
from payment.domain.entities.payment import Payment

logger = logging.getLogger(__name__)


class CompletePaymentUseCase:
    def __init__(
        self,
        payment_repo: IPaymentRepository,
        cart_repo: ICartRepository,
    ):
        self.payment_repo = payment_repo
        self.cart_repo = cart_repo

    async def execute(self, payment: Payment, user_id: int, status: PaymentStatus):
        logger.info("Completing payment for payment_id=%d, user_id=%d, status=%s", payment.id, user_id, status)
        # Ownership check
        if payment.user_id != user_id:
            logger.warning("Ownership check failed for payment_id=%d, user_id=%d", payment.id, user_id)
            raise PermissionError("Not your payment")

        # Correct enum assignment
        payment.status = status
        await self.payment_repo.update(payment)

        # Correct enum comparison
        if payment.status == PaymentStatus.SUCCESS:
            event = PaymentCompletedEvent.create(
                payment_id=payment.id,
                order_id=payment.order_id,
                user_id=payment.user_id,
                amount=payment.amount
            )
            await event_bus.publish(event)
            logger.info("Payment completed event published for payment_id=%d", payment.id)

        return payment