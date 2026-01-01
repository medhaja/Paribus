import axios from "axios";

const HOSPITAL_API_BASE_URL = "https://hospital-directory.onrender.com";

export interface CreateHospitalRequest {
  name: string;
  address: string;
  phone?: string;
  creation_batch_id: string;
}

export interface Hospital {
  id: number;
  name: string;
  address: string;
  phone: string | null;
  creation_batch_id: string;
  active: boolean;
  created_at: string;
}

export interface CreateHospitalResponse extends Hospital {}

export interface ActivateBatchResponse {
  message: string;
  batch_id: string;
  activated_count: number;
}

export interface DeleteBatchResponse {
  message: string;
  batch_id: string;
  deleted_count: number;
}

/**
 * Create a single hospital in the Hospital Directory API
 */
export async function createHospital(data: CreateHospitalRequest): Promise<CreateHospitalResponse> {
  try {
    const response = await axios.post<CreateHospitalResponse>(
      `${HOSPITAL_API_BASE_URL}/hospitals/`,
      data,
      {
        headers: {
          "Content-Type": "application/json",
        },
        timeout: 30000, // 30 seconds timeout
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        `Failed to create hospital: ${error.response?.data?.detail || error.message}`
      );
    }
    throw error;
  }
}

/**
 * Get all hospitals by batch ID
 */
export async function getHospitalsByBatchId(batchId: string): Promise<Hospital[]> {
  try {
    const response = await axios.get<Hospital[]>(
      `${HOSPITAL_API_BASE_URL}/hospitals/batch/${batchId}`,
      {
        timeout: 30000,
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        `Failed to get hospitals: ${error.response?.data?.detail || error.message}`
      );
    }
    throw error;
  }
}

/**
 * Activate all hospitals in a batch
 */
export async function activateBatch(batchId: string): Promise<ActivateBatchResponse> {
  try {
    const response = await axios.patch<ActivateBatchResponse>(
      `${HOSPITAL_API_BASE_URL}/hospitals/batch/${batchId}/activate`,
      {},
      {
        timeout: 30000,
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        `Failed to activate batch: ${error.response?.data?.detail || error.message}`
      );
    }
    throw error;
  }
}

/**
 * Delete all hospitals in a batch
 */
export async function deleteBatch(batchId: string): Promise<DeleteBatchResponse> {
  try {
    const response = await axios.delete<DeleteBatchResponse>(
      `${HOSPITAL_API_BASE_URL}/hospitals/batch/${batchId}`,
      {
        timeout: 30000,
      }
    );
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(
        `Failed to delete batch: ${error.response?.data?.detail || error.message}`
      );
    }
    throw error;
  }
}
