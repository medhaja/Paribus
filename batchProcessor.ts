import { nanoid } from "nanoid";
import {
  createBatch,
  createHospitalRecord,
  getBatchByBatchId,
  updateBatch,
  updateHospitalRecord,
  getHospitalRecordsByBatchId,
} from "./db";
import { createHospital, activateBatch } from "./hospitalDirectoryApi";
import { HospitalRow } from "./csvParser";

export interface ProcessingResult {
  batch_id: string;
  total_hospitals: number;
  processed_hospitals: number;
  failed_hospitals: number;
  processing_time_seconds: number;
  batch_activated: boolean;
  hospitals: Array<{
    row: number;
    hospital_id: number | null;
    name: string;
    status: string;
    error?: string;
  }>;
}

/**
 * Process a batch of hospitals by:
 * 1. Creating a batch record
 * 2. Creating hospital records in our DB
 * 3. Calling Hospital Directory API for each hospital
 * 4. Activating the batch if all succeed
 * 5. Returning comprehensive results
 */
export async function processBatch(
  userId: number,
  hospitals: HospitalRow[]
): Promise<ProcessingResult> {
  const startTime = Date.now();
  const batchId = nanoid();

  // Create batch record
  await createBatch({
    batchId,
    userId,
    status: "processing",
    totalHospitals: hospitals.length,
    processedHospitals: 0,
    failedHospitals: 0,
    batchActivated: 0,
  });

  // Create hospital records
  const recordIds: number[] = [];
  for (let i = 0; i < hospitals.length; i++) {
    const hospital = hospitals[i]!;
    const result = await createHospitalRecord({
      batchId,
      rowNumber: i + 1,
      name: hospital.name,
      address: hospital.address,
      phone: hospital.phone,
      status: "pending",
    });
    recordIds.push(result[0]!.insertId);
  }

  // Process each hospital
  let processedCount = 0;
  let failedCount = 0;
  const results: ProcessingResult["hospitals"] = [];

  for (let i = 0; i < hospitals.length; i++) {
    const hospital = hospitals[i]!;
    const recordId = recordIds[i]!;

    try {
      // Call Hospital Directory API
      const response = await createHospital({
        name: hospital.name,
        address: hospital.address,
        phone: hospital.phone,
        creation_batch_id: batchId,
      });

      // Update our record with success
      await updateHospitalRecord(recordId, {
        hospitalId: response.id,
        status: "created_and_activated",
      });

      processedCount++;
      results.push({
        row: i + 1,
        hospital_id: response.id,
        name: hospital.name,
        status: "created_and_activated",
      });
    } catch (error) {
      // Update our record with failure
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      await updateHospitalRecord(recordId, {
        status: "failed",
        errorMessage,
      });

      failedCount++;
      results.push({
        row: i + 1,
        hospital_id: null,
        name: hospital.name,
        status: "failed",
        error: errorMessage,
      });
    }
  }

  // Activate batch if all succeeded
  let batchActivated = false;
  if (failedCount === 0) {
    try {
      await activateBatch(batchId);
      batchActivated = true;
    } catch (error) {
      console.error("Failed to activate batch:", error);
      // Don't fail the entire operation if activation fails
    }
  }

  // Calculate processing time
  const processingTimeSeconds = Math.round((Date.now() - startTime) / 1000);

  // Update batch record with final status
  const finalStatus =
    failedCount === 0 ? "completed" : failedCount === hospitals.length ? "failed" : "partial";

  await updateBatch(batchId, {
    status: finalStatus,
    processedHospitals: processedCount,
    failedHospitals: failedCount,
    processingTimeSeconds,
    batchActivated: batchActivated ? 1 : 0,
  });

  return {
    batch_id: batchId,
    total_hospitals: hospitals.length,
    processed_hospitals: processedCount,
    failed_hospitals: failedCount,
    processing_time_seconds: processingTimeSeconds,
    batch_activated: batchActivated,
    hospitals: results,
  };
}

/**
 * Get batch status and details
 */
export async function getBatchStatus(batchId: string) {
  const batch = await getBatchByBatchId(batchId);
  if (!batch) {
    return null;
  }

  const hospitals = await getHospitalRecordsByBatchId(batchId);

  return {
    batch_id: batch.batchId,
    status: batch.status,
    total_hospitals: batch.totalHospitals,
    processed_hospitals: batch.processedHospitals,
    failed_hospitals: batch.failedHospitals,
    processing_time_seconds: batch.processingTimeSeconds,
    batch_activated: batch.batchActivated === 1,
    created_at: batch.createdAt,
    updated_at: batch.updatedAt,
    hospitals: hospitals.map(h => ({
      row: h.rowNumber,
      hospital_id: h.hospitalId,
      name: h.name,
      address: h.address,
      phone: h.phone,
      status: h.status,
      error: h.errorMessage,
    })),
  };
}
