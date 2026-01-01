import { describe, expect, it, vi, beforeEach } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

// Mock dependencies
vi.mock("./csvParser");
vi.mock("./batchProcessor");
vi.mock("./db");

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAuthContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "test-user",
    email: "test@example.com",
    name: "Test User",
    loginMethod: "manus",
    role: "user",
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {
      clearCookie: vi.fn(),
    } as unknown as TrpcContext["res"],
  };
}

describe("Hospital tRPC Procedures", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("hospitals.validateCSV", () => {
    it("should validate correct CSV format", async () => {
      const { validateCSVFormat } = await import("./csvParser");
      vi.mocked(validateCSVFormat).mockReturnValue({
        valid: true,
      });

      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.hospitals.validateCSV({
        content: "name,address,phone\nHospital,123 Main St,555-1234",
      });

      expect(result.valid).toBe(true);
      expect(validateCSVFormat).toHaveBeenCalledWith("name,address,phone\nHospital,123 Main St,555-1234");
    });

    it("should return validation errors for invalid CSV", async () => {
      const { validateCSVFormat } = await import("./csvParser");
      vi.mocked(validateCSVFormat).mockReturnValue({
        valid: false,
        errors: ["Missing required column: name"],
      });

      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.hospitals.validateCSV({
        content: "address,phone\n123 Main St,555-1234",
      });

      expect(result.valid).toBe(false);
      expect(result.errors).toContain("Missing required column: name");
    });
  });

  describe("hospitals.bulkUpload", () => {
    it("should process valid CSV and return batch results", async () => {
      const { parseCSV } = await import("./csvParser");
      const { processBatch } = await import("./batchProcessor");

      vi.mocked(parseCSV).mockReturnValue({
        success: true,
        data: [
          { name: "Hospital 1", address: "123 Main St", phone: "555-1234" },
          { name: "Hospital 2", address: "456 Oak Ave", phone: "555-5678" },
        ],
      });

      vi.mocked(processBatch).mockResolvedValue({
        batch_id: "test-batch-123",
        total_hospitals: 2,
        processed_hospitals: 2,
        failed_hospitals: 0,
        processing_time_seconds: 5,
        batch_activated: true,
        hospitals: [
          {
            row: 1,
            hospital_id: 101,
            name: "Hospital 1",
            status: "created_and_activated",
          },
          {
            row: 2,
            hospital_id: 102,
            name: "Hospital 2",
            status: "created_and_activated",
          },
        ],
      });

      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.hospitals.bulkUpload({
        csvContent: "name,address,phone\nHospital 1,123 Main St,555-1234\nHospital 2,456 Oak Ave,555-5678",
      });

      expect(result.batch_id).toBe("test-batch-123");
      expect(result.total_hospitals).toBe(2);
      expect(result.processed_hospitals).toBe(2);
      expect(result.batch_activated).toBe(true);
      expect(processBatch).toHaveBeenCalledWith(1, [
        { name: "Hospital 1", address: "123 Main St", phone: "555-1234" },
        { name: "Hospital 2", address: "456 Oak Ave", phone: "555-5678" },
      ]);
    });

    it("should throw error for invalid CSV", async () => {
      const { parseCSV } = await import("./csvParser");

      vi.mocked(parseCSV).mockReturnValue({
        success: false,
        errors: ["Invalid CSV format"],
      });

      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.hospitals.bulkUpload({
          csvContent: "invalid csv content",
        })
      ).rejects.toThrow("Invalid CSV format");
    });
  });

  describe("hospitals.getBatch", () => {
    it("should return batch details for valid batch ID", async () => {
      const { getBatchStatus } = await import("./batchProcessor");

      vi.mocked(getBatchStatus).mockResolvedValue({
        batch_id: "test-batch-123",
        status: "completed",
        total_hospitals: 2,
        processed_hospitals: 2,
        failed_hospitals: 0,
        processing_time_seconds: 5,
        batch_activated: true,
        created_at: new Date("2025-01-01T00:00:00Z"),
        updated_at: new Date("2025-01-01T00:00:05Z"),
        hospitals: [
          {
            row: 1,
            hospital_id: 101,
            name: "Hospital 1",
            address: "123 Main St",
            phone: "555-1234",
            status: "created_and_activated",
            error: null,
          },
        ],
      });

      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.hospitals.getBatch({
        batchId: "test-batch-123",
      });

      expect(result.batch_id).toBe("test-batch-123");
      expect(result.status).toBe("completed");
      expect(result.hospitals).toHaveLength(1);
    });

    it("should throw error for non-existent batch", async () => {
      const { getBatchStatus } = await import("./batchProcessor");

      vi.mocked(getBatchStatus).mockResolvedValue(null);

      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      await expect(
        caller.hospitals.getBatch({
          batchId: "non-existent-batch",
        })
      ).rejects.toThrow("Batch not found");
    });
  });

  describe("hospitals.listBatches", () => {
    it("should return all batches for current user", async () => {
      const { getAllBatches } = await import("./db");

      vi.mocked(getAllBatches).mockResolvedValue([
        {
          id: 1,
          batchId: "batch-1",
          userId: 1,
          status: "completed",
          totalHospitals: 5,
          processedHospitals: 5,
          failedHospitals: 0,
          processingTimeSeconds: 10,
          batchActivated: 1,
          errorMessage: null,
          createdAt: new Date("2025-01-01T00:00:00Z"),
          updatedAt: new Date("2025-01-01T00:00:10Z"),
        },
        {
          id: 2,
          batchId: "batch-2",
          userId: 1,
          status: "partial",
          totalHospitals: 3,
          processedHospitals: 2,
          failedHospitals: 1,
          processingTimeSeconds: 8,
          batchActivated: 0,
          errorMessage: null,
          createdAt: new Date("2025-01-02T00:00:00Z"),
          updatedAt: new Date("2025-01-02T00:00:08Z"),
        },
      ]);

      const ctx = createAuthContext();
      const caller = appRouter.createCaller(ctx);

      const result = await caller.hospitals.listBatches();

      expect(result).toHaveLength(2);
      expect(result[0]?.batchId).toBe("batch-1");
      expect(result[1]?.batchId).toBe("batch-2");
      expect(getAllBatches).toHaveBeenCalledWith(1);
    });
  });
});
