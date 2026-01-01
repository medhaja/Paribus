export interface HospitalRow {
  name: string;
  address: string;
  phone?: string;
}

export interface ParseResult {
  success: boolean;
  data?: HospitalRow[];
  errors?: string[];
}

/**
 * Parse and validate CSV content
 * Expected format: name,address,phone (phone is optional)
 */
export function parseCSV(content: string): ParseResult {
  const errors: string[] = [];
  const data: HospitalRow[] = [];

  try {
    // Split into lines and remove empty lines
    const lines = content
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(line => line.length > 0);

    if (lines.length === 0) {
      return {
        success: false,
        errors: ["CSV file is empty"],
      };
    }

    // Check header
    const header = lines[0]?.toLowerCase();
    if (!header?.includes("name") || !header?.includes("address")) {
      errors.push(
        "CSV must have 'name' and 'address' columns. Expected format: name,address,phone"
      );
      return { success: false, errors };
    }

    // Determine column indices
    const headerParts = lines[0]!.split(",").map(h => h.trim().toLowerCase());
    const nameIndex = headerParts.indexOf("name");
    const addressIndex = headerParts.indexOf("address");
    const phoneIndex = headerParts.indexOf("phone");

    if (nameIndex === -1 || addressIndex === -1) {
      errors.push("Could not find required columns 'name' and 'address'");
      return { success: false, errors };
    }

    // Parse data rows
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      if (!line) continue;

      // Simple CSV parsing (handles basic cases, not complex quoted fields)
      const parts = line.split(",").map(p => p.trim());

      const name = parts[nameIndex]?.trim();
      const address = parts[addressIndex]?.trim();
      const phone = phoneIndex !== -1 ? parts[phoneIndex]?.trim() : undefined;

      // Validate required fields
      if (!name) {
        errors.push(`Row ${i + 1}: Missing hospital name`);
        continue;
      }

      if (!address) {
        errors.push(`Row ${i + 1}: Missing hospital address`);
        continue;
      }

      data.push({
        name,
        address,
        phone: phone && phone.length > 0 ? phone : undefined,
      });
    }

    // Check maximum limit
    if (data.length > 20) {
      return {
        success: false,
        errors: [`CSV contains ${data.length} hospitals. Maximum allowed is 20.`],
      };
    }

    if (data.length === 0) {
      return {
        success: false,
        errors: ["No valid hospital records found in CSV"],
      };
    }

    if (errors.length > 0) {
      return {
        success: false,
        errors,
      };
    }

    return {
      success: true,
      data,
    };
  } catch (error) {
    return {
      success: false,
      errors: [`Failed to parse CSV: ${error instanceof Error ? error.message : "Unknown error"}`],
    };
  }
}

/**
 * Validate CSV format without full parsing
 */
export function validateCSVFormat(content: string): { valid: boolean; errors?: string[] } {
  const errors: string[] = [];

  if (!content || content.trim().length === 0) {
    return { valid: false, errors: ["CSV file is empty"] };
  }

  const lines = content.split(/\r?\n/).filter(line => line.trim().length > 0);

  if (lines.length === 0) {
    return { valid: false, errors: ["CSV file is empty"] };
  }

  const header = lines[0]?.toLowerCase();
  if (!header?.includes("name") || !header?.includes("address")) {
    errors.push("CSV must have 'name' and 'address' columns");
  }

  const dataRows = lines.length - 1;
  if (dataRows === 0) {
    errors.push("CSV has no data rows");
  }

  if (dataRows > 20) {
    errors.push(`CSV contains ${dataRows} rows. Maximum allowed is 20.`);
  }

  return {
    valid: errors.length === 0,
    errors: errors.length > 0 ? errors : undefined,
  };
}
