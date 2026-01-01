"""
Pydantic models for request/response validation
"""
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime


class HospitalRecord(BaseModel):
    """Individual hospital record from CSV"""
    row: int
    hospital_id: Optional[int] = None
    name: str
    address: str
    phone: Optional[str] = None
    status: str
    error: Optional[str] = None


class BulkUploadResponse(BaseModel):
    """Response from bulk upload endpoint"""
    batch_id: str
    total_hospitals: int
    processed_hospitals: int
    failed_hospitals: int
    processing_time_seconds: float
    batch_activated: bool
    hospitals: List[HospitalRecord]


class BatchStatusResponse(BaseModel):
    """Response from batch status endpoint"""
    batch_id: str
    status: str
    total_hospitals: int
    processed_hospitals: int
    failed_hospitals: int
    processing_time_seconds: Optional[float] = None
    batch_activated: bool
    created_at: datetime
    updated_at: datetime
    hospitals: List[HospitalRecord]


class BatchListResponse(BaseModel):
    """Summary response for batch list"""
    batch_id: str
    status: str
    total_hospitals: int
    processed_hospitals: int
    failed_hospitals: int
    batch_activated: bool
    created_at: datetime


class ValidationResponse(BaseModel):
    """Response from CSV validation endpoint"""
    valid: bool
    errors: Optional[List[str]] = None


class HospitalInput(BaseModel):
    """Hospital data from CSV"""
    name: str
    address: str
    phone: Optional[str] = None
