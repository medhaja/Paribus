"""
Hospital Bulk Processing API
FastAPI application for bulk uploading hospital records via CSV
"""
from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Dict, Optional
import uuid
from datetime import datetime

from models import (
    BulkUploadResponse,
    BatchStatusResponse,
    HospitalRecord,
    ValidationResponse,
    BatchListResponse
)
from csv_parser import parse_csv, validate_csv_format
from batch_processor import BatchProcessor
from storage import InMemoryStorage

app = FastAPI(
    title="Hospital Bulk Processing API",
    description="API for bulk uploading and managing hospital records",
    version="1.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize storage and processor
storage = InMemoryStorage()
batch_processor = BatchProcessor(storage)


@app.get("/")
async def root():
    """Root endpoint - API information"""
    return {
        "name": "Hospital Bulk Processing API",
        "version": "1.0.0",
        "description": "API for bulk uploading hospital records via CSV",
        "endpoints": {
            "POST /hospitals/bulk": "Upload CSV file for bulk processing",
            "GET /hospitals/batch/{batch_id}": "Get batch status and details",
            "GET /hospitals/batches": "List all batches",
            "POST /hospitals/validate": "Validate CSV format before upload",
            "GET /health": "Health check endpoint"
        }
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "timestamp": datetime.utcnow().isoformat(),
        "batches_in_memory": len(storage.batches)
    }


@app.post("/hospitals/validate", response_model=ValidationResponse)
async def validate_csv(file: UploadFile = File(...)):
    """
    Validate CSV format before processing
    
    - Checks for required columns (name, address)
    - Validates row count (max 20)
    - Returns validation errors if any
    """
    try:
        content = await file.read()
        csv_text = content.decode('utf-8')
        
        validation_result = validate_csv_format(csv_text)
        
        return ValidationResponse(
            valid=validation_result["valid"],
            errors=validation_result.get("errors")
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to validate CSV: {str(e)}")


@app.post("/hospitals/bulk", response_model=BulkUploadResponse)
async def bulk_upload(file: UploadFile = File(...)):
    """
    Upload CSV file for bulk hospital processing
    
    CSV Format:
    - Required columns: name, address
    - Optional column: phone
    - Maximum 20 hospitals per file
    
    Processing workflow:
    1. Parse and validate CSV
    2. Generate unique batch ID
    3. Create hospitals via Hospital Directory API
    4. Activate batch if all succeed
    5. Return comprehensive results
    """
    try:
        # Read and parse CSV
        content = await file.read()
        csv_text = content.decode('utf-8')
        
        parse_result = parse_csv(csv_text)
        
        if not parse_result["success"]:
            raise HTTPException(
                status_code=400,
                detail=f"CSV parsing failed: {', '.join(parse_result.get('errors', []))}"
            )
        
        hospitals = parse_result["data"]
        
        # Process batch
        result = await batch_processor.process_batch(hospitals)
        
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Bulk upload failed: {str(e)}")


@app.get("/hospitals/batch/{batch_id}", response_model=BatchStatusResponse)
async def get_batch_status(batch_id: str):
    """
    Get batch status and detailed results
    
    Returns:
    - Batch metadata (ID, status, counts, timing)
    - Individual hospital processing results
    - Error messages for failed hospitals
    """
    batch = storage.get_batch(batch_id)
    
    if not batch:
        raise HTTPException(status_code=404, detail="Batch not found")
    
    return batch


@app.get("/hospitals/batches", response_model=List[BatchListResponse])
async def list_batches():
    """
    List all batches
    
    Returns summary information for all batches in memory
    """
    batches = storage.list_batches()
    
    return [
        BatchListResponse(
            batch_id=batch["batch_id"],
            status=batch["status"],
            total_hospitals=batch["total_hospitals"],
            processed_hospitals=batch["processed_hospitals"],
            failed_hospitals=batch["failed_hospitals"],
            batch_activated=batch["batch_activated"],
            created_at=batch["created_at"]
        )
        for batch in batches
    ]


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
