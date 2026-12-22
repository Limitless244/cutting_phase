import type { CuttingJobOrder } from "@/types/cuttingJobOrder";

/**
 * Isolated storage layer for Cutting Job Orders.
 * Currently backed by browser localStorage so the page works standalone.
 * When merging into Aarupadai Exports ERP, replace the internals of these
 * functions with the real backend API calls without changing any UI component.
 */

const ORDERS_KEY = "aarupadai_cutting_job_orders_v1";
const SEQUENCE_KEY = "aarupadai_cutting_job_order_seq_v1";
const PREFIX = "CUT";

function getCurrentYear(): number {
  return new Date().getFullYear();
}

function formatJobOrderNo(year: number, seq: number): string {
  return `${PREFIX}-${year}-${String(seq).padStart(4, "0")}`;
}

function readSequenceMap(): Record<string, number> {
  try {
    const raw = window.localStorage.getItem(SEQUENCE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function writeSequenceMap(map: Record<string, number>): void {
  try {
    window.localStorage.setItem(SEQUENCE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

function parseSequenceFromOrderNo(orderNo: string, year: number): number {
  const match = new RegExp(`^${PREFIX}-${year}-(\\d+)$`).exec(orderNo);
  return match ? Number.parseInt(match[1], 10) : 0;
}

/**
 * Load all saved Cutting Job Orders (most recently updated first).
 */
export function loadCuttingJobOrders(): CuttingJobOrder[] {
  try {
    const raw = window.localStorage.getItem(ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.sort((a, b) =>
      String(b.updatedAt ?? b.createdAt ?? "").localeCompare(
        String(a.updatedAt ?? a.createdAt ?? "")
      )
    );
  } catch {
    return [];
  }
}

/**
 * Load a single saved Cutting Job Order by its Job Order No.
 */
export function loadCuttingJobOrderByNo(
  jobOrderNo: string
): CuttingJobOrder | null {
  const orders = loadCuttingJobOrders();
  return orders.find((o) => o.jobOrderNo === jobOrderNo) ?? null;
}

/**
 * Preview the next Job Order No (e.g. CUT-2026-0001) without reserving it.
 */
export function peekNextJobOrderNo(year: number = getCurrentYear()): string {
  const seqMap = readSequenceMap();
  const storedSeq = Number(seqMap[String(year)] ?? 0);
  const maxExisting = loadCuttingJobOrders().reduce((max, order) => {
    return Math.max(max, parseSequenceFromOrderNo(order.jobOrderNo, year));
  }, 0);
  const nextSeq = Math.max(storedSeq, maxExisting) + 1;
  return formatJobOrderNo(year, nextSeq);
}

/**
 * Save (create or update) a Cutting Job Order and advance the sequence
 * when creating a new order number.
 */
export function saveCuttingJobOrder(
  order: Omit<CuttingJobOrder, "createdAt" | "updatedAt">
): CuttingJobOrder {
  const orders = loadCuttingJobOrders();
  const now = new Date().toISOString();
  const existingIndex = orders.findIndex(
    (o) => o.jobOrderNo === order.jobOrderNo
  );

  const saved: CuttingJobOrder = {
    ...order,
    voucherIssuedAt:
      existingIndex >= 0
        ? orders[existingIndex].voucherIssuedAt
        : order.voucherIssuedAt,
    createdAt:
      existingIndex >= 0 ? orders[existingIndex].createdAt : now,
    updatedAt: now,
  };

  if (existingIndex >= 0) {
    orders[existingIndex] = saved;
  } else {
    orders.unshift(saved);
  }

  window.localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));

  // Keep sequence in sync with the highest saved order number for the year
  const match = new RegExp(`^${PREFIX}-(\\d{4})-(\\d+)$`).exec(order.jobOrderNo);
  if (match) {
    const [, yearStr, numStr] = match;
    const seqMap = readSequenceMap();
    const num = Number.parseInt(numStr, 10);
    if (num > Number(seqMap[yearStr] ?? 0)) {
      seqMap[yearStr] = num;
      writeSequenceMap(seqMap);
    }
  }

  return saved;
}

/**
 * Mark a Cutting Job Order's voucher as issued and return the updated order.
 */
export function markCuttingVoucherIssued(
  jobOrderNo: string
): CuttingJobOrder | null {
  const orders = loadCuttingJobOrders();
  const index = orders.findIndex((o) => o.jobOrderNo === jobOrderNo);
  if (index < 0) return null;

  const now = new Date().toISOString();
  const updated: CuttingJobOrder = {
    ...orders[index],
    voucherIssuedAt: orders[index].voucherIssuedAt ?? now,
    updatedAt: now,
  };
  orders[index] = updated;
  window.localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  return updated;
}

/**
 * Delete a saved Cutting Job Order by its Job Order No.
 */
export function deleteCuttingJobOrder(jobOrderNo: string): CuttingJobOrder[] {
  const remaining = loadCuttingJobOrders().filter(
    (o) => o.jobOrderNo !== jobOrderNo
  );
  window.localStorage.setItem(ORDERS_KEY, JSON.stringify(remaining));
  return remaining;
}
