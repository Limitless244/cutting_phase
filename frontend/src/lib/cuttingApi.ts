import type { CuttingJobOrder } from "@/types/cuttingJobOrder";

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");

export interface CuttingJobEvent {
  id: string;
  eventType: "CREATED" | "UPDATED" | "VOUCHER_ISSUED" | "VOUCHER_REOPENED";
  note: string;
  createdAt: string;
}

export interface CuttingJobOrderDetail extends CuttingJobOrder {
  status: "pending" | "confirmed";
  events: CuttingJobEvent[];
  stitchingHandoffUrl: string;
}

export interface CuttingFacets {
  piNos: string[];
  articleNos: string[];
  colours: string[];
  teamNames: string[];
  fabricQualities: string[];
}

export interface CuttingListResponse {
  items: CuttingJobOrder[];
  total: number;
  limit: number;
  offset: number;
  facets: CuttingFacets;
}

export interface CuttingSummaryResponse {
  date: string;
  totalJobs: number;
  todaysOrders: number;
  pendingCount: number;
  confirmedCount: number;
  totalPieces: number;
  totalAmount: number;
  todaysJobs: CuttingJobOrder[];
}

export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;

  constructor(
    message: string,
    status: number,
    fieldErrors?: Record<string, string>
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const errObj =
      payload && typeof payload === "object"
        ? (payload as { error?: string; fieldErrors?: Record<string, string> })
        : {};
    throw new ApiError(
      errObj.error ?? `Request failed (${response.status})`,
      response.status,
      errObj.fieldErrors
    );
  }
  return payload as T;
}

export interface CuttingJobWritePayload {
  piNo: string;
  orderDate: string;
  completionDate: string;
  articleNo: string;
  colour: string;
  teamName: string;
  contactNo: string;
  address: string;
  fabricQuality: string;
  fabricWidth: number | null;
  endCondition: string;
  pcsRate: number;
  rows: Array<{
    id?: string;
    cuttingSize: string;
    sizeTolerance: string;
    pieces: number;
  }>;
}

export function fetchCuttingSummary(
  date?: string
): Promise<CuttingSummaryResponse> {
  const qs = date ? `?date=${encodeURIComponent(date)}` : "";
  return requestJson<CuttingSummaryResponse>(`/api/cutting/summary${qs}`);
}

export function fetchNextJobOrderNo(
  year?: number
): Promise<{ jobOrderNo: string }> {
  const qs = year ? `?year=${encodeURIComponent(String(year))}` : "";
  return requestJson<{ jobOrderNo: string }>(`/api/cutting/next-job-no${qs}`);
}

export function fetchCuttingJobs(filters?: {
  q?: string;
  piNo?: string;
  articleNo?: string;
  colour?: string;
  status?: "all" | "pending" | "confirmed";
  orderDate?: string;
  limit?: number;
  offset?: number;
}): Promise<CuttingListResponse> {
  const params = new URLSearchParams();
  if (filters?.q) params.set("q", filters.q);
  if (filters?.piNo) params.set("piNo", filters.piNo);
  if (filters?.articleNo) params.set("articleNo", filters.articleNo);
  if (filters?.colour) params.set("colour", filters.colour);
  if (filters?.status && filters.status !== "all") {
    params.set("status", filters.status);
  }
  if (filters?.orderDate) params.set("orderDate", filters.orderDate);
  if (filters?.limit !== undefined) params.set("limit", String(filters.limit));
  if (filters?.offset !== undefined) {
    params.set("offset", String(filters.offset));
  }
  const qs = params.toString();
  return requestJson<CuttingListResponse>(
    `/api/cutting/jobs${qs ? `?${qs}` : ""}`
  );
}

export function fetchCuttingJobByNo(
  jobOrderNo: string
): Promise<CuttingJobOrderDetail> {
  return requestJson<CuttingJobOrderDetail>(
    `/api/cutting/jobs/${encodeURIComponent(jobOrderNo)}`
  );
}

export function createCuttingJobApi(
  payload: CuttingJobWritePayload
): Promise<CuttingJobOrderDetail> {
  return requestJson<CuttingJobOrderDetail>("/api/cutting/jobs", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateCuttingJobApi(
  jobOrderNo: string,
  payload: CuttingJobWritePayload
): Promise<CuttingJobOrderDetail> {
  return requestJson<CuttingJobOrderDetail>(
    `/api/cutting/jobs/${encodeURIComponent(jobOrderNo)}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );
}

export function deleteCuttingJobApi(
  jobOrderNo: string
): Promise<{ deleted: true; jobOrderNo: string }> {
  return requestJson<{ deleted: true; jobOrderNo: string }>(
    `/api/cutting/jobs/${encodeURIComponent(jobOrderNo)}`,
    { method: "DELETE" }
  );
}

export function issueCuttingVoucherApi(
  jobOrderNo: string,
  note?: string
): Promise<CuttingJobOrderDetail> {
  return requestJson<CuttingJobOrderDetail>(
    `/api/cutting/jobs/${encodeURIComponent(jobOrderNo)}/issue`,
    {
      method: "POST",
      body: JSON.stringify({ note: note ?? "" }),
    }
  );
}

export function reopenCuttingVoucherApi(
  jobOrderNo: string,
  note?: string
): Promise<CuttingJobOrderDetail> {
  return requestJson<CuttingJobOrderDetail>(
    `/api/cutting/jobs/${encodeURIComponent(jobOrderNo)}/unissue`,
    {
      method: "POST",
      body: JSON.stringify({ note: note ?? "" }),
    }
  );
}
