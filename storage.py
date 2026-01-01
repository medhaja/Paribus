"""
In-memory storage for batch data
"""
from typing import Dict, List, Optional
from datetime import datetime
from threading import Lock


class InMemoryStorage:
    """Thread-safe in-memory storage for batch data"""
    
    def __init__(self):
        self.batches: Dict[str, Dict] = {}
        self.lock = Lock()
    
    def create_batch(self, batch_id: str, total_hospitals: int) -> Dict:
        """Create a new batch record"""
        with self.lock:
            batch = {
                "batch_id": batch_id,
                "status": "processing",
                "total_hospitals": total_hospitals,
                "processed_hospitals": 0,
                "failed_hospitals": 0,
                "processing_time_seconds": None,
                "batch_activated": False,
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
                "hospitals": []
            }
            self.batches[batch_id] = batch
            return batch
    
    def update_batch(self, batch_id: str, updates: Dict) -> Optional[Dict]:
        """Update batch record"""
        with self.lock:
            if batch_id not in self.batches:
                return None
            
            self.batches[batch_id].update(updates)
            self.batches[batch_id]["updated_at"] = datetime.utcnow()
            return self.batches[batch_id]
    
    def get_batch(self, batch_id: str) -> Optional[Dict]:
        """Get batch by ID"""
        with self.lock:
            return self.batches.get(batch_id)
    
    def list_batches(self) -> List[Dict]:
        """List all batches"""
        with self.lock:
            return list(self.batches.values())
    
    def add_hospital_record(self, batch_id: str, hospital_record: Dict):
        """Add hospital record to batch"""
        with self.lock:
            if batch_id in self.batches:
                self.batches[batch_id]["hospitals"].append(hospital_record)
    
    def update_hospital_record(self, batch_id: str, row: int, updates: Dict):
        """Update specific hospital record"""
        with self.lock:
            if batch_id in self.batches:
                for hospital in self.batches[batch_id]["hospitals"]:
                    if hospital["row"] == row:
                        hospital.update(updates)
                        break
