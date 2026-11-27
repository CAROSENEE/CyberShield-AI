import re
from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, PlainSerializer, field_validator

UTCDatetime = Annotated[datetime, PlainSerializer(lambda d: d.isoformat() + "Z", return_type=str)]


class RegisterIn(BaseModel):
    email: EmailStr
    username: str = Field(min_length=3, max_length=30, pattern=r"^[A-Za-z0-9_.-]+$")
    password: str = Field(min_length=8, max_length=128)

    @field_validator("password")
    @classmethod
    def strong_enough(cls, v: str) -> str:
        if not re.search(r"[A-Za-z]", v) or not re.search(r"\d", v):
            raise ValueError("Password must contain at least one letter and one number.")
        return v


class LoginIn(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    email: str
    username: str
    is_admin: bool
    is_active: bool
    created_at: UTCDatetime


class TokenOut(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


class ScanIn(BaseModel):
    url: str = Field(min_length=1, max_length=2048)


class Reason(BaseModel):
    severity: Literal["high", "medium", "low", "info"]
    message: str


class ScanOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    url: str
    hostname: str
    risk_score: int
    classification: str
    confidence: float | None
    detection_mode: str
    features: dict
    reasons: list[Reason]
    recommendations: list[str] = []
    created_at: UTCDatetime


class ScanSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    url: str
    hostname: str
    risk_score: int
    classification: str
    detection_mode: str
    created_at: UTCDatetime


class ScanListOut(BaseModel):
    items: list[ScanSummary]
    total: int


class AdminUserOut(UserOut):
    scan_count: int = 0


class ActivityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    username: str
    action: str
    detail: str
    created_at: UTCDatetime
