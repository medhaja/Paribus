import { describe, expect, it } from "vitest";
import { parseCSV, validateCSVFormat } from "./csvParser";

describe("CSV Parser", () => {
  describe("parseCSV", () => {
    it("should parse valid CSV with all fields", () => {
      const csv = `name,address,phone
General Hospital,123 Main St,555-1234
City Medical Center,456 Oak Ave,555-5678`;

      const result = parseCSV(csv);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(result.data?.[0]).toEqual({
        name: "General Hospital",
        address: "123 Main St",
        phone: "555-1234",
      });
      expect(result.data?.[1]).toEqual({
        name: "City Medical Center",
        address: "456 Oak Ave",
        phone: "555-5678",
      });
    });

    it("should parse CSV with optional phone field missing", () => {
      const csv = `name,address,phone
General Hospital,123 Main St,
City Medical Center,456 Oak Ave,555-5678`;

      const result = parseCSV(csv);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(result.data?.[0]?.phone).toBeUndefined();
      expect(result.data?.[1]?.phone).toBe("555-5678");
    });

    it("should parse CSV without phone column", () => {
      const csv = `name,address
General Hospital,123 Main St
City Medical Center,456 Oak Ave`;

      const result = parseCSV(csv);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(result.data?.[0]).toEqual({
        name: "General Hospital",
        address: "123 Main St",
      });
    });

    it("should reject CSV with missing name column", () => {
      const csv = `address,phone
123 Main St,555-1234`;

      const result = parseCSV(csv);

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors?.[0]).toContain("name");
    });

    it("should reject CSV with missing address column", () => {
      const csv = `name,phone
General Hospital,555-1234`;

      const result = parseCSV(csv);

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors?.[0]).toContain("address");
    });

    it("should reject empty CSV", () => {
      const csv = "";

      const result = parseCSV(csv);

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors?.[0]).toContain("empty");
    });

    it("should reject CSV with only headers", () => {
      const csv = "name,address,phone";

      const result = parseCSV(csv);

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors?.[0]).toContain("No valid hospital records");
    });

    it("should reject CSV with more than 20 hospitals", () => {
      let csv = "name,address,phone\n";
      for (let i = 1; i <= 21; i++) {
        csv += `Hospital ${i},Address ${i},555-${i.toString().padStart(4, "0")}\n`;
      }

      const result = parseCSV(csv);

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors?.[0]).toContain("Maximum allowed is 20");
    });

    it("should handle CSV with missing required fields in rows", () => {
      const csv = `name,address,phone
General Hospital,123 Main St,555-1234
,456 Oak Ave,555-5678
City Medical Center,,555-9999`;

      const result = parseCSV(csv);

      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
      expect(result.errors?.some((e) => e.includes("Missing hospital name"))).toBe(true);
      expect(result.errors?.some((e) => e.includes("Missing hospital address"))).toBe(true);
    });

    it("should handle CSV with different line endings", () => {
      const csv = "name,address,phone\r\nGeneral Hospital,123 Main St,555-1234\r\nCity Medical Center,456 Oak Ave,555-5678";

      const result = parseCSV(csv);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
    });

    it("should trim whitespace from fields", () => {
      const csv = `name,address,phone
  General Hospital  ,  123 Main St  ,  555-1234  `;

      const result = parseCSV(csv);

      expect(result.success).toBe(true);
      expect(result.data?.[0]).toEqual({
        name: "General Hospital",
        address: "123 Main St",
        phone: "555-1234",
      });
    });
  });

  describe("validateCSVFormat", () => {
    it("should validate correct CSV format", () => {
      const csv = `name,address,phone
General Hospital,123 Main St,555-1234`;

      const result = validateCSVFormat(csv);

      expect(result.valid).toBe(true);
      expect(result.errors).toBeUndefined();
    });

    it("should reject empty CSV", () => {
      const csv = "";

      const result = validateCSVFormat(csv);

      expect(result.valid).toBe(false);
      expect(result.errors).toBeDefined();
    });

    it("should reject CSV without required columns", () => {
      const csv = "phone\n555-1234";

      const result = validateCSVFormat(csv);

      expect(result.valid).toBe(false);
      expect(result.errors?.some((e) => e.includes("name"))).toBe(true);
    });

    it("should reject CSV with too many rows", () => {
      let csv = "name,address,phone\n";
      for (let i = 1; i <= 21; i++) {
        csv += `Hospital ${i},Address ${i},555-${i}\n`;
      }

      const result = validateCSVFormat(csv);

      expect(result.valid).toBe(false);
      expect(result.errors?.some((e) => e.includes("Maximum allowed is 20"))).toBe(true);
    });
  });
});
