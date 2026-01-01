"""
Hospital Directory API client
"""
import httpx
from typing import Dict, Optional


HOSPITAL_API_BASE_URL = "https://hospital-directory.onrender.com"
TIMEOUT = 30.0


async def create_hospital(
    name: str,
    address: str,
    phone: Optional[str],
    creation_batch_id: str
) -> Dict:
    """
    Create a hospital in the Hospital Directory API
    
    Args:
        name: Hospital name
        address: Hospital address
        phone: Hospital phone (optional)
        creation_batch_id: Batch ID for tracking
        
    Returns:
        Hospital data from API response
        
    Raises:
        Exception: If API call fails
    """
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        payload = {
            "name": name,
            "address": address,
            "creation_batch_id": creation_batch_id
        }
        
        if phone:
            payload["phone"] = phone
        
        try:
            response = await client.post(
                f"{HOSPITAL_API_BASE_URL}/hospitals/",
                json=payload
            )
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            error_detail = e.response.json().get("detail", str(e)) if e.response else str(e)
            raise Exception(f"Hospital API error: {error_detail}")
        except Exception as e:
            raise Exception(f"Failed to create hospital: {str(e)}")


async def activate_batch(batch_id: str) -> Dict:
    """
    Activate all hospitals in a batch
    
    Args:
        batch_id: Batch ID to activate
        
    Returns:
        Activation response from API
        
    Raises:
        Exception: If API call fails
    """
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        try:
            response = await client.patch(
                f"{HOSPITAL_API_BASE_URL}/hospitals/batch/{batch_id}/activate"
            )
            response.raise_for_status()
            return response.json()
        except httpx.HTTPStatusError as e:
            error_detail = e.response.json().get("detail", str(e)) if e.response else str(e)
            raise Exception(f"Batch activation error: {error_detail}")
        except Exception as e:
            raise Exception(f"Failed to activate batch: {str(e)}")


async def get_batch_hospitals(batch_id: str) -> list:
    """
    Get all hospitals in a batch
    
    Args:
        batch_id: Batch ID
        
    Returns:
        List of hospitals
    """
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        try:
            response = await client.get(
                f"{HOSPITAL_API_BASE_URL}/hospitals/batch/{batch_id}"
            )
            response.raise_for_status()
            return response.json()
        except Exception as e:
            raise Exception(f"Failed to get batch hospitals: {str(e)}")
