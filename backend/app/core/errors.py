import logging
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException

log = logging.getLogger("app.error")


class ApiError(Exception):
    def __init__(self, status: int, code: str, details: dict[str, Any] | None = None):
        super().__init__(code)
        self.status = status
        self.code = code
        self.details = details or {}


def not_found() -> ApiError:
    return ApiError(404, "not_found")


def body(code: str, details: dict[str, Any] | None = None) -> dict[str, Any]:
    return {"code": code, "message_key": f"error.{code}", "details": details or {}}


def install_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(ApiError)
    async def _api(_: Request, exc: ApiError) -> JSONResponse:
        headers = {}
        if "retry_after" in exc.details:
            headers["Retry-After"] = str(exc.details["retry_after"])
        return JSONResponse(body(exc.code, exc.details), exc.status, headers)

    @app.exception_handler(RequestValidationError)
    async def _validation(_: Request, exc: RequestValidationError) -> JSONResponse:
        # Kiritilgan qiymat qaytarilmaydi: u telefon yoki tibbiy ma'lumot bo'lishi mumkin.
        fields = [{"field": ".".join(map(str, e["loc"][1:])), "type": e["type"]} for e in exc.errors()]
        return JSONResponse(body("validation_error", {"fields": fields}), 422)

    @app.exception_handler(HTTPException)
    async def _http(_: Request, exc: HTTPException) -> JSONResponse:
        code = {404: "not_found", 405: "method_not_allowed"}.get(exc.status_code, "http_error")
        return JSONResponse(body(code), exc.status_code)

    @app.exception_handler(Exception)
    async def _unexpected(_: Request, exc: Exception) -> JSONResponse:
        # Xato matnida SQL parametrlari bo'lishi mumkin, shuning uchun faqat turi yoziladi.
        log.error("unhandled %s", type(exc).__name__)
        return JSONResponse(body("internal_error"), 500)
