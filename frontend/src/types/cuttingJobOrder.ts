export interface CuttingDetailRow {
  id: string;
  cuttingSize: string;
  sizeTolerance: string;
  pieces: string;
}

export interface CuttingJobOrderFormData {
  jobOrderNo: string;
  piNo: string;
  orderDate: string;
  articleNo: string;
  completionDate: string;
  teamName: string;
  contactNo: string;
  address: string;
  fabricQuality: string;
  colour: string;
  fabricWidth: string;
  endCondition: string;
  rows: CuttingDetailRow[];
  pcsRate: string;
}

export interface CuttingJobOrder {
  jobOrderNo: string;
  piNo?: string;
  orderDate: string;
  articleNo: string;
  completionDate: string;
  teamName: string;
  contactNo: string;
  address: string;
  fabricQuality: string;
  colour: string;
  fabricWidth: number | null;
  endCondition: string;
  rows: Array<{
    id: string;
    cuttingSize: string;
    sizeTolerance: string;
    pieces: number;
  }>;
  pcsRate?: number;
  totalPcs: number;
  totalAmount?: number;
  voucherIssuedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RowValidationError {
  cuttingSize?: string;
  pieces?: string;
}

export interface CuttingJobOrderValidationErrors {
  piNo?: string;
  orderDate?: string;
  articleNo?: string;
  completionDate?: string;
  teamName?: string;
  contactNo?: string;
  fabricQuality?: string;
  colour?: string;
  fabricWidth?: string;
  rows?: string;
  rowErrors: Record<string, RowValidationError>;
  pcsRate?: string;
}
