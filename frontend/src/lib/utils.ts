import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat("en-IN").format(
    Number.isFinite(value) ? value : 0
  );
}

export function formatDisplayDate(isoDate?: string): string {
  const cleaned = (isoDate ?? "").trim();
  if (!cleaned) return "—";
  const parts = cleaned.split("-");
  if (parts.length !== 3) return cleaned;
  const [y, m, d] = parts;
  return `${d}/${m}/${y}`;
}

export function buildStitchingHandoffUrl(order: {
  jobOrderNo: string;
  piNo?: string;
  articleNo: string;
  colour: string;
  totalPcs: number;
  completionDate: string;
}): string {
  const params = new URLSearchParams({
    section: "voucher",
    jobOrder: order.jobOrderNo,
    pi: order.piNo ?? "",
    article: order.articleNo,
    colour: order.colour,
    pcs: String(order.totalPcs),
    completionDate: order.completionDate,
  });
  return `/stitching?${params.toString()}`;
}
