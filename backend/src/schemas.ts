import { z } from "zod";

const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const JOB_ORDER_NO_REGEX = /^CUT-\d{4}-\d{4,}$/;
const TEN_DIGITS_REGEX = /^\d{10}$/;

function isValidIsoDate(value: string): boolean {
  if (!ISO_DATE_REGEX.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export const isoDateSchema = z
  .string()
  .trim()
  .refine(isValidIsoDate, "Enter a valid date in YYYY-MM-DD format.");

export const jobOrderNoSchema = z
  .string()
  .trim()
  .regex(JOB_ORDER_NO_REGEX, "Invalid Job No format (expected CUT-YYYY-NNNN).");

export const cuttingDetailItemInputSchema = z.object({
  id: z.string().trim().min(1).max(100).optional(),
  cuttingSize: z
    .string()
    .trim()
    .min(1, "Cutting size is required.")
    .max(120, "Cutting size is too long."),
  sizeTolerance: z.string().trim().max(120).optional().default(""),
  pieces: z
    .number()
    .int("Pieces must be a whole number.")
    .positive("Pieces must be above 0.")
    .max(10_000_000, "Pieces value is too large."),
});

export const cuttingJobOrderBaseSchema = z
  .object({
    piNo: z
      .string()
      .trim()
      .min(1, "PI No is required.")
      .max(100, "PI No is too long."),
    orderDate: isoDateSchema,
    completionDate: isoDateSchema,
    articleNo: z
      .string()
      .trim()
      .min(1, "Article No is required.")
      .max(100, "Article No is too long."),
    colour: z
      .string()
      .trim()
      .min(1, "Colour is required.")
      .max(100, "Colour is too long."),
    teamName: z
      .string()
      .trim()
      .min(1, "Cutting team name is required.")
      .max(150, "Team name is too long."),
    contactNo: z
      .string()
      .trim()
      .regex(TEN_DIGITS_REGEX, "Enter a valid 10-digit contact number."),
    address: z.string().trim().max(500).optional().default(""),
    fabricQuality: z
      .string()
      .trim()
      .min(1, "Fabric quality is required.")
      .max(200, "Fabric quality is too long."),
    fabricWidth: z
      .number()
      .positive("Fabric width must be above 0.")
      .max(500, "Fabric width is too large.")
      .nullable()
      .optional()
      .default(null),
    endCondition: z.string().trim().max(300).optional().default(""),
    pcsRate: z
      .number()
      .positive("PCS rate must be above 0.")
      .max(1_000_000, "PCS rate is too large."),
    rows: z
      .array(cuttingDetailItemInputSchema)
      .min(1, "At least one cutting detail row is required.")
      .max(100, "Too many cutting detail rows."),
  })
  .superRefine((data, ctx) => {
    if (data.completionDate < data.orderDate) {
      ctx.addIssue({
        code: "custom",
        path: ["completionDate"],
        message: "Completion date cannot be before the order date.",
      });
    }
  });

export const createCuttingJobOrderSchema = cuttingJobOrderBaseSchema;
export const updateCuttingJobOrderSchema = cuttingJobOrderBaseSchema;

export const listJobsQuerySchema = z.object({
  q: z.string().trim().max(150).optional(),
  piNo: z.string().trim().max(100).optional(),
  articleNo: z.string().trim().max(100).optional(),
  colour: z.string().trim().max(100).optional(),
  status: z.enum(["all", "pending", "confirmed"]).optional().default("all"),
  orderDate: isoDateSchema.optional(),
  limit: z.coerce.number().int().min(1).max(200).optional().default(100),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

export const nextJobNoQuerySchema = z.object({
  year: z.coerce.number().int().min(2020).max(2100).optional(),
});

export const summaryQuerySchema = z.object({
  date: isoDateSchema.optional(),
});

export const voucherActionSchema = z
  .object({
    note: z.string().trim().max(300).optional().default(""),
  })
  .optional()
  .default({ note: "" });

export type CreateCuttingJobOrderInput = z.infer<
  typeof createCuttingJobOrderSchema
>;
export type UpdateCuttingJobOrderInput = z.infer<
  typeof updateCuttingJobOrderSchema
>;
export type ListJobsQuery = z.infer<typeof listJobsQuerySchema>;
