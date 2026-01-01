"""
CSV parsing and validation module
"""
import csv
from io import StringIO
from typing import Dict, List, Any


def parse_csv(content: str) -> Dict[str, Any]:
    """
    Parse and validate CSV content
    
    Args:
        content: CSV file content as string
        
    Returns:
        Dictionary with success status, data, and errors
    """
    errors = []
    data = []
    
    try:
        # Parse CSV
        csv_file = StringIO(content)
        reader = csv.DictReader(csv_file)
        
        # Check for required columns
        if not reader.fieldnames:
            return {
                "success": False,
                "errors": ["CSV file is empty or has no headers"]
            }
        
        fieldnames_lower = [f.lower().strip() for f in reader.fieldnames]
        
        if 'name' not in fieldnames_lower:
            errors.append("Missing required column: 'name'")
        if 'address' not in fieldnames_lower:
            errors.append("Missing required column: 'address'")
            
        if errors:
            return {"success": False, "errors": errors}
        
        # Create column mapping
        name_col = reader.fieldnames[fieldnames_lower.index('name')]
        address_col = reader.fieldnames[fieldnames_lower.index('address')]
        phone_col = reader.fieldnames[fieldnames_lower.index('phone')] if 'phone' in fieldnames_lower else None
        
        # Parse rows
        row_num = 1
        for row in reader:
            row_num += 1
            
            name = row.get(name_col, '').strip()
            address = row.get(address_col, '').strip()
            phone = row.get(phone_col, '').strip() if phone_col else None
            
            # Validate required fields
            if not name:
                errors.append(f"Row {row_num}: Missing hospital name")
                continue
            
            if not address:
                errors.append(f"Row {row_num}: Missing hospital address")
                continue
            
            data.append({
                "name": name,
                "address": address,
                "phone": phone if phone else None
            })
        
        # Check maximum limit
        if len(data) > 20:
            return {
                "success": False,
                "errors": [f"CSV contains {len(data)} hospitals. Maximum allowed is 20."]
            }
        
        if len(data) == 0:
            return {
                "success": False,
                "errors": ["No valid hospital records found in CSV"]
            }
        
        if errors:
            return {"success": False, "errors": errors}
        
        return {"success": True, "data": data}
        
    except Exception as e:
        return {
            "success": False,
            "errors": [f"Failed to parse CSV: {str(e)}"]
        }


def validate_csv_format(content: str) -> Dict[str, Any]:
    """
    Validate CSV format without full parsing
    
    Args:
        content: CSV file content as string
        
    Returns:
        Dictionary with valid status and errors
    """
    errors = []
    
    try:
        if not content or not content.strip():
            return {"valid": False, "errors": ["CSV file is empty"]}
        
        csv_file = StringIO(content)
        reader = csv.DictReader(csv_file)
        
        if not reader.fieldnames:
            return {"valid": False, "errors": ["CSV has no headers"]}
        
        fieldnames_lower = [f.lower().strip() for f in reader.fieldnames]
        
        if 'name' not in fieldnames_lower:
            errors.append("Missing required column: 'name'")
        if 'address' not in fieldnames_lower:
            errors.append("Missing required column: 'address'")
        
        # Count rows
        row_count = sum(1 for _ in reader)
        
        if row_count == 0:
            errors.append("CSV has no data rows")
        
        if row_count > 20:
            errors.append(f"CSV contains {row_count} rows. Maximum allowed is 20.")
        
        return {
            "valid": len(errors) == 0,
            "errors": errors if errors else None
        }
        
    except Exception as e:
        return {
            "valid": False,
            "errors": [f"Failed to validate CSV: {str(e)}"]
        }
