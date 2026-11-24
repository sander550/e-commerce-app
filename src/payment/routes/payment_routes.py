import logging
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse

from core.security.dependencies import auth_required
from payment.application.use_cases.create_paypal_payment import CreatePayPalPaymentUseCase
from payment.application.use_cases.capture_paypal_payment import CapturePayPalPaymentUseCase
from payment.application.dtos.payment_dtos import CreatePayPalPaymentRequestDTO
from payment.application.use_cases.update_payment_status import UpdatePaymentStatusUseCase
from payment.domain.entities.payment import PaymentStatus
from core.application.use_case_factories.payment_factories import (get_create_paypal_payment_use_case,
                                                                    get_capture_paypal_payment_use_case,
                                                                    get_update_payment_status_use_case
                                                                    )

router = APIRouter(prefix="/payment")
logger = logging.getLogger(__name__)

#----------------------------------------- PAYPAL ------------------------------------------
@router.post("/create")
async def create_paypal_payment(
    dto: CreatePayPalPaymentRequestDTO,
    user=Depends(auth_required),
    use_case: CreatePayPalPaymentUseCase = Depends(get_create_paypal_payment_use_case)
):
    try:
        logger.info("Create PayPal payment request for user_id=%d, order_id=%d", user.id, dto.order_id)
        result = await use_case.execute(dto.order_id, user.id)
        logger.info("PayPal payment created successfully for user_id=%d, payment_id=%s", user.id, result.get("payment_id"))
    except Exception as e:
        logger.error("Create PayPal payment failed for user_id=%d: %s", user.id, str(e))
        raise HTTPException(status_code=400, detail=str(e))
    return JSONResponse(result)


@router.get("/success")
async def capture_paypal_payment(
    token: str,
    use_case: CapturePayPalPaymentUseCase = Depends(get_capture_paypal_payment_use_case),
    user=Depends(auth_required)
):
    try:
        logger.info("Capture PayPal payment request for user_id=%d, token=%s", user.id, token)
        result = await use_case.execute(token, user.id)
        logger.info("PayPal payment captured successfully for user_id=%d", user.id)
    except Exception as e:
        logger.error("Capture PayPal payment failed for user_id=%d: %s", user.id, str(e))
        raise HTTPException(status_code=400, detail=str(e))
    return JSONResponse(result.to_dict())


@router.post("/cancel")
async def cancel_payment(
    payment_id: int,
    user=Depends(auth_required),
    use_case: UpdatePaymentStatusUseCase = Depends(get_update_payment_status_use_case)
):
    try:
        logger.info("Cancel payment request for user_id=%d, payment_id=%d", user.id, payment_id)
        await use_case.execute(payment_id, user.id, PaymentStatus.FAILED)
        logger.info("Payment cancelled for payment_id=%d", payment_id)
        return {"status": "failed"}
    except PermissionError:
        logger.warning("Cancel payment failed: permission denied for user_id=%d, payment_id=%d", user.id, payment_id)
        raise HTTPException(status_code=403, detail="Not your payment")
    except Exception as e:
        logger.error("Cancel payment failed for user_id=%d: %s", user.id, str(e))
        raise HTTPException(status_code=400, detail=str(e))