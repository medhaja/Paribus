"""
Comprehensive test suite for Hospital Bulk Processing API
"""
import pytest
from fastapi.testclient import TestClient
from main import app, storage, batch_processor
from csv_parser import parse_csv, validate_csv_format
import io


client = TestClient(app)


# CSV Parser Tests
class TestCSVParser:
    """Test CSV parsing and validation"""
    
    def test_parse_valid_csv(self):
        """Test parsing valid CSV with all fields"""
        csv_content = """name,address,phone
General Hospital,123 Main St,555-1234
City Medical Center,456 Oak Ave,555-5678"""
        
        result = parse_csv(csv_content)
        
        assert result["success"] is True
        assert len(result["data"]) == 2
        assert result["data"][0]["name"] == "General Hospital"
        assert result["data"][0]["address"] == "123 Main St"
        assert result["data"][0]["phone"] == "555-1234"
    
    def test_parse_csv_without_phone(self):
        """Test parsing CSV without phone column"""
        csv_content = """name,address
General Hospital,123 Main St
City Medical Center,456 Oak Ave"""
        
        result = parse_csv(csv_content)
        
        assert result["success"] is True
        assert len(result["data"]) == 2
        assert result["data"][0]["phone"] is None
    
    def test_parse_csv_missing_name(self):
        """Test parsing CSV with missing name column"""
        csv_content = """address,phone
123 Main St,555-1234"""
        
        result = parse_csv(csv_content)
        
        assert result["success"] is False
        assert "name" in str(result["errors"]).lower()
    
    def test_parse_csv_missing_address(self):
        """Test parsing CSV with missing address column"""
        csv_content = """name,phone
General Hospital,555-1234"""
        
        result = parse_csv(csv_content)
        
        assert result["success"] is False
        assert "address" in str(result["errors"]).lower()
    
    def test_parse_csv_exceeds_limit(self):
        """Test parsing CSV with more than 20 hospitals"""
        csv_content = "name,address,phone\n"
        for i in range(21):
            csv_content += f"Hospital {i},Address {i},555-{i:04d}\n"
        
        result = parse_csv(csv_content)
        
        assert result["success"] is False
        assert "20" in str(result["errors"])
    
    def test_parse_empty_csv(self):
        """Test parsing empty CSV"""
        csv_content = ""
        
        result = parse_csv(csv_content)
        
        assert result["success"] is False
    
    def test_validate_csv_format(self):
        """Test CSV format validation"""
        csv_content = """name,address,phone
General Hospital,123 Main St,555-1234"""
        
        result = validate_csv_format(csv_content)
        
        assert result["valid"] is True
        assert result.get("errors") is None


# API Endpoint Tests
class TestAPIEndpoints:
    """Test FastAPI endpoints"""
    
    def test_root_endpoint(self):
        """Test root endpoint"""
        response = client.get("/")
        
        assert response.status_code == 200
        assert "name" in response.json()
        assert "Hospital Bulk Processing API" in response.json()["name"]
    
    def test_health_check(self):
        """Test health check endpoint"""
        response = client.get("/health")
        
        assert response.status_code == 200
        assert response.json()["status"] == "healthy"
    
    def test_validate_endpoint_valid_csv(self):
        """Test validation endpoint with valid CSV"""
        csv_content = """name,address,phone
General Hospital,123 Main St,555-1234"""
        
        files = {"file": ("test.csv", csv_content, "text/csv")}
        response = client.post("/hospitals/validate", files=files)
        
        assert response.status_code == 200
        assert response.json()["valid"] is True
    
    def test_validate_endpoint_invalid_csv(self):
        """Test validation endpoint with invalid CSV"""
        csv_content = """phone
555-1234"""
        
        files = {"file": ("test.csv", csv_content, "text/csv")}
        response = client.post("/hospitals/validate", files=files)
        
        assert response.status_code == 200
        assert response.json()["valid"] is False
        assert response.json()["errors"] is not None
    
    def test_list_batches_empty(self):
        """Test listing batches when none exist"""
        # Clear storage
        storage.batches.clear()
        
        response = client.get("/hospitals/batches")
        
        assert response.status_code == 200
        assert isinstance(response.json(), list)
    
    def test_get_batch_not_found(self):
        """Test getting non-existent batch"""
        response = client.get("/hospitals/batch/non-existent-id")
        
        assert response.status_code == 404
        assert "not found" in response.json()["detail"].lower()


# Integration Tests
class TestIntegration:
    """Integration tests for complete workflows"""
    
    @pytest.mark.asyncio
    async def test_bulk_upload_workflow(self):
        """Test complete bulk upload workflow (mocked)"""
        # Note: This test would require mocking the Hospital Directory API
        # For now, we test the CSV parsing and validation flow
        
        csv_content = """name,address,phone
Test Hospital,123 Test St,555-0000"""
        
        files = {"file": ("test.csv", csv_content, "text/csv")}
        
        # Test validation first
        validate_response = client.post("/hospitals/validate", files=files)
        assert validate_response.status_code == 200
        assert validate_response.json()["valid"] is True
        
        # Note: Actual bulk upload would require mocking external API
        # or integration test environment


# Storage Tests
class TestStorage:
    """Test in-memory storage"""
    
    def test_create_batch(self):
        """Test creating a batch"""
        from storage import InMemoryStorage
        
        test_storage = InMemoryStorage()
        batch = test_storage.create_batch("test-batch-123", 5)
        
        assert batch["batch_id"] == "test-batch-123"
        assert batch["total_hospitals"] == 5
        assert batch["status"] == "processing"
    
    def test_get_batch(self):
        """Test retrieving a batch"""
        from storage import InMemoryStorage
        
        test_storage = InMemoryStorage()
        test_storage.create_batch("test-batch-456", 3)
        
        batch = test_storage.get_batch("test-batch-456")
        
        assert batch is not None
        assert batch["batch_id"] == "test-batch-456"
    
    def test_update_batch(self):
        """Test updating a batch"""
        from storage import InMemoryStorage
        
        test_storage = InMemoryStorage()
        test_storage.create_batch("test-batch-789", 2)
        
        updated = test_storage.update_batch("test-batch-789", {
            "status": "completed",
            "processed_hospitals": 2
        })
        
        assert updated["status"] == "completed"
        assert updated["processed_hospitals"] == 2
    
    def test_add_hospital_record(self):
        """Test adding hospital record to batch"""
        from storage import InMemoryStorage
        
        test_storage = InMemoryStorage()
        test_storage.create_batch("test-batch-101", 1)
        
        hospital_record = {
            "row": 1,
            "name": "Test Hospital",
            "status": "created"
        }
        test_storage.add_hospital_record("test-batch-101", hospital_record)
        
        batch = test_storage.get_batch("test-batch-101")
        assert len(batch["hospitals"]) == 1
        assert batch["hospitals"][0]["name"] == "Test Hospital"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
