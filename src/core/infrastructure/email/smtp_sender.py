import logging
import aiosmtplib
from email.message import EmailMessage
from core.config.settings import settings

logger = logging.getLogger(__name__)


class SmtpSender:
    def __init__(self):
        self.host = settings.SMTP_HOST
        self.port = settings.SMTP_PORT
        self.username = settings.SMTP_USER
        self.password = settings.SMTP_PASSWORD
        self.sender = settings.SMTP_SENDER

    async def send(self, to_email: str, subject: str, body: str):
        logger.info("Sending email to=%s, subject=%s", to_email, subject)
        msg = EmailMessage()
        msg["From"] = self.sender
        msg["To"] = to_email
        msg["Subject"] = subject
        msg.set_content(body)

        try:
            await aiosmtplib.send(
                msg,
                hostname=self.host,
                port=self.port,
                username=self.username,
                password=self.password,
                start_tls=True,
                timeout=30,  # 30 second total timeout
            )
            logger.info("Email sent successfully to=%s", to_email)
        except aiosmtplib.SMTPException as e:
            logger.error("SMTP error sending to=%s: %s", to_email, str(e))
            raise
        except TimeoutError as e:
            logger.error("SMTP timeout sending to=%s after 30s: %s", to_email, str(e))
            raise
        except OSError as e:
            logger.error("Network error sending to=%s: %s", to_email, str(e))
            raise
        except Exception as e:
            logger.error("Unexpected error sending to=%s: %s", to_email, str(e))
            raise