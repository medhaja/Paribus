"""
Batch processing logic
"""
import uuid
import time
from typing import List, Dict
from models import BulkUploadResponse, HospitalRecord
from hospital_api import create_hospital, activate_batch
from storage import InMemoryStorage


class BatchProcessor:
    """Handles batch processing of hospital records"""
    
    def __init__(self, storage: InMemoryStorage):
        self.storage = storage
    
    async def process_batch(self, hospitals: List[Dict]) -> BulkUploadResponse:
        """
        Process a batch of hospitals
        
        Workflow:
        1. Generate unique batch ID
        2. Create batch record in storage
        3. Process each hospital via Hospital Directory API
        4. Activate batch if all succeed
        5. Return comprehensive results
        
        Args:
            hospitals: List of hospital dictionaries from CSV
            
        Returns:
            BulkUploadResponse with processing results
        """
        start_time = time.time()
        batch_id = str(uuid.uuid4())
        
        # Create batch record
        self.storage.create_batch(batch_id, len(hospitals))
        
        # Process each hospital
        processed_count = 0
        failed_count = 0
        results = []
        
        for idx, hospital in enumerate(hospitals, start=1):
            # Add initial record
            hospital_record = {
                "row": idx,
                "hospital_id": None,
                "name": hospital["name"],
                "address": hospital["address"],
                "phone": hospital.get("phone"),
                "status": "pending",
                "error": None
            }
            self.storage.add_hospital_record(batch_id, hospital_record)
            
            try:
                # Call Hospital Directory API
                response = await create_hospital(
                    name=hospital["name"],
                    address=hospital["address"],
                    phone=hospital.get("phone"),
                    creation_batch_id=batch_id
                )
                
                # Update record with success
                self.storage.update_hospital_record(
                    batch_id,
                    idx,
                    {
                        "hospital_id": response["id"],
                        "status": "created_and_activated"
                    }
                )
                
                processed_count += 1
                results.append(HospitalRecord(
                    row=idx,
                    hospital_id=response["id"],
                    name=hospital["name"],
                    address=hospital["address"],
                    phone=hospital.get("phone"),
                    status="created_and_activated"
                ))
                
            except Exception as e:
                # Update record with failure
                error_message = str(e)
                self.storage.update_hospital_record(
                    batch_id,
                    idx,
                    {
                        "status": "failed",
                        "error": error_message
                    }
                )
                
                failed_count += 1
                results.append(HospitalRecord(
                    row=idx,
                    hospital_id=None,
                    name=hospital["name"],
                    address=hospital["address"],
                    phone=hospital.get("phone"),
                    status="failed",
                    error=error_message
                ))
        
        # Activate batch if all succeeded
        batch_activated = False
        if failed_count == 0:
            try:
                await activate_batch(batch_id)
                batch_activated = True
            except Exception as e:
                print(f"Warning: Failed to activate batch {batch_id}: {e}")
        
        # Calculate processing time
        processing_time = time.time() - start_time
        
        # Determine final status
        if failed_count == 0:
            status = "completed"
        elif failed_count == len(hospitals):
            status = "failed"
        else:
            status = "partial"
        
        # Update batch with final results
        self.storage.update_batch(batch_id, {
            "status": status,
            "processed_hospitals": processed_count,
            "failed_hospitals": failed_count,
            "processing_time_seconds": round(processing_time, 2),
            "batch_activated": batch_activated
        })
        
        return BulkUploadResponse(
            batch_id=batch_id,
            total_hospitals=len(hospitals),
            processed_hospitals=processed_count,
            failed_hospitals=failed_count,
            processing_time_seconds=round(processing_time, 2),
            batch_activated=batch_activated,
            hospitals=results
        )
