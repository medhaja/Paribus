import { describe, expect, it, vi, beforeEach } from "vitest";
import { getBatchStatus } from "./batchProcessor";

// Mock the database functions
vi.mock("./db", () => ({
  createBatch: vi.fn(),
  createHospitalRecord: vi.fn(),
  getBatchByBatchId: vi.fn(),
  updateBatch: vi.fn(),
  updateHospitalRecord: vi.fn(),
  getHospitalRecordsByBatchId: vi.fn(),
}));

// Mock the Hospital Directory API
vi.mock("./hospitalDirectoryApi", () => ({
  createHospital: vi.fn(),
  activateBatch: vi.fn(),
}));

describe("Batch Processor", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getBatchStatus", () => {
    it("should return null for non-existent batch", async () => {
      const { getBatchByBatchId } = await import("./db");
      vi.mocked(getBatchByBatchId).mockResolvedValue(undefined);

      const result = await getBatchStatus("non-existent-batch-id");

      expect(result).toBeNull();
    });

    it("should return batch status with hospital records", async () => {
      const { getBatchByBatchId, getHospitalRecordsByBatchId } = await import("./db");

      const mockBatch = {
        id: 1,
        batchId: "test-batch-id",
        userId: 1,
        status: "completed" as const,
        totalHospitals: 2,
        processedHospitals: 2,
        failedHospitals: 0,
        processingTimeSeconds: 10,
        batchActivated: 1,
        errorMessage: null,
        createdAt: new Date("2025-01-01T00:00:00Z"),
        updatedAt: new Date("2025-01-01T00:00:10Z"),
      };

      const mockHospitals = [
        {
          id: 1,
          batchId: "test-batch-id",
          rowNumber: 1,
          hospitalId: 101,
          name: "General Hospital",
          address: "123 Main St",
          phone: "555-1234",
          status: "created_and_activated" as const,
          errorMessage: null,
          createdAt: new Date("2025-01-01T00:00:00Z"),
        },
        {
          id: 2,
          batchId: "test-batch-id",
          rowNumber: 2,
          hospitalId: 102,
          name: "City Medical Center",
          address: "456 Oak Ave",
          phone: "555-5678",
          status: "created_and_activated" as const,
          errorMessage: null,
          createdAt: new Date("2025-01-01T00:00:00Z"),
        },
      ];

      vi.mocked(getBatchByBatchId).mockResolvedValue(mockBatch);
      vi.mocked(getHospitalRecordsByBatchId).mockResolvedValue(mockHospitals);

      const result = await getBatchStatus("test-batch-id");

      expect(result).toBeDefined();
      expect(result?.batch_id).toBe("test-batch-id");
      expect(result?.status).toBe("completed");
      expect(result?.total_hospitals).toBe(2);
      expect(result?.processed_hospitals).toBe(2);
      expect(result?.failed_hospitals).toBe(0);
      expect(result?.batch_activated).toBe(true);
      expect(result?.hospitals).toHaveLength(2);
      expect(result?.hospitals[0]).toMatchObject({
        row: 1,
        hospital_id: 101,
        name: "General Hospital",
        status: "created_and_activated",
      });
    });

    it("should handle batch with failed hospitals", async () => {
      const { getBatchByBatchId, getHospitalRecordsByBatchId } = await import("./db");

      const mockBatch = {
        id: 1,
        batchId: "test-batch-id",
        userId: 1,
        status: "partial" as const,
        totalHospitals: 2,
        processedHospitals: 1,
        failedHospitals: 1,
        processingTimeSeconds: 10,
        batchActivated: 0,
        errorMessage: null,
        createdAt: new Date("2025-01-01T00:00:00Z"),
        updatedAt: new Date("2025-01-01T00:00:10Z"),
      };

      const mockHospitals = [
        {
          id: 1,
          batchId: "test-batch-id",
          rowNumber: 1,
          hospitalId: 101,
          name: "General Hospital",
          address: "123 Main St",
          phone: "555-1234",
          status: "created_and_activated" as const,
          errorMessage: null,
          createdAt: new Date("2025-01-01T00:00:00Z"),
        },
        {
          id: 2,
          batchId: "test-batch-id",
          rowNumber: 2,
          hospitalId: null,
          name: "City Medical Center",
          address: "456 Oak Ave",
          phone: "555-5678",
          status: "failed" as const,
          errorMessage: "API connection failed",
          createdAt: new Date("2025-01-01T00:00:00Z"),
        },
      ];

      vi.mocked(getBatchByBatchId).mockResolvedValue(mockBatch);
      vi.mocked(getHospitalRecordsByBatchId).mockResolvedValue(mockHospitals);

      const result = await getBatchStatus("test-batch-id");

      expect(result).toBeDefined();
      expect(result?.status).toBe("partial");
      expect(result?.failed_hospitals).toBe(1);
      expect(result?.batch_activated).toBe(false);
      expect(result?.hospitals[1]?.status).toBe("failed");
      expect(result?.hospitals[1]?.error).toBe("API connection failed");
    });
  });
});
