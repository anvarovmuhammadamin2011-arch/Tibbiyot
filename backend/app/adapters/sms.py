"""SMS adapteri. Haqiqiy provayder shartnomasi bo'lgach shu interfeys bo'yicha qo'shiladi."""

import logging
from typing import Protocol

log = logging.getLogger("app.dev_sms")


class SmsSender(Protocol):
    async def send_otp(self, phone: str, code: str) -> None: ...


class DevSmsSender:
    """Faqat dev: kod server logida chiqadi. Prod sozlamasi bu variantni rad etadi."""

    async def send_otp(self, phone: str, code: str) -> None:
        log.warning("[DEV SMS] *%s uchun kod: %s", phone[-4:], code)


def get_sms_sender() -> SmsSender:
    return DevSmsSender()
