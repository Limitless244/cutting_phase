import { Hono } from "hono";
import { cors } from "hono/cors";
import {
  createJobOrder,
  deleteJobOrder,
  getFacets,
  getJobOrderByNo,
  getSummary,
  issueVoucher,
  listJobOrders,
  peekNextJobOrderNo,
  reopenVoucher,
  updateJobOrder,
} from "./db";
import {
  createCuttingJobOrderSchema,
  jobOrderNoSchema,
  listJobsQuerySchema,
  nextJobNoQuerySchema,
  summaryQuerySchema,
  updateCuttingJobOrderSchema,
  voucherActionSchema,
} from "./schemas";

const app = new Hono<{ Bindings: Env }>();

function formatZodIssues(
  issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>
) {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? issue.path.join(".") : "_root";
    if (!fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}

// Structured JSON request logging
app.use("*", async (c, next) => {
  const start = Date.now();
  await next();
  console.log(
    JSON.stringify({
      message: "http_request",
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      durationMs: Date.now() - start,
    })
  );
});

// Explicit CORS allowlist (configured in wrangler.jsonc vars.ALLOWED_ORIGINS)
app.use(
  "/api/*",
  cors({
    origin: (origin, c) => {
      if (!origin) return origin;
      const raw = c.env.ALLOWED_ORIGINS ?? "";
      const allowed = raw
        .split(",")
        .map((s: string) => s.trim())
        .filter(Boolean);
      return allowed.includes(origin) ? origin : null;
    },
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
    maxAge: 86400,
  })
);

app.onError((err, c) => {
  console.error(
    JSON.stringify({
      message: "unhandled_error",
      path: c.req.path,
      method: c.req.method,
      error: err instanceof Error ? err.message : String(err),
    })
  );
  return c.json({ error: "Internal server error" }, 500);
});

app.notFound((c) => {
  return c.json({ error: "Endpoint not found", path: c.req.path }, 404);
});

// Health check verifying Worker + D1 connectivity
app.get("/api/health", async (c) => {
  const row = await c.env.DB.prepare("SELECT 1 AS ok").first<{ ok: number }>();
  return c.json({
    ok: row?.ok === 1,
    service: "aarupadai-cutting-api",
    timestamp: new Date().toISOString(),
  });
});

// Overview dashboard summary & today's jobs
app.get("/api/cutting/summary", async (c) => {
  const parsed = summaryQuerySchema.safeParse(c.req.query());
  if (!parsed.success) {
    return c.json(
      {
        error: "Invalid query parameters",
        fieldErrors: formatZodIssues(parsed.error.issues),
      },
      400
    );
  }
  const summary = await getSummary(c.env.DB, parsed.data.date);
  return c.json(summary);
});

// Preview next auto-generated Job No (does not consume sequence)
app.get("/api/cutting/next-job-no", async (c) => {
  const parsed = nextJobNoQuerySchema.safeParse(c.req.query());
  if (!parsed.success) {
    return c.json(
      {
        error: "Invalid year parameter",
        fieldErrors: formatZodIssues(parsed.error.issues),
      },
      400
    );
  }
  const jobOrderNo = await peekNextJobOrderNo(c.env.DB, parsed.data.year);
  return c.json({ jobOrderNo });
});

// Distinct autocomplete values for Search filters
app.get("/api/cutting/jobs/facets", async (c) => {
  const facets = await getFacets(c.env.DB);
  return c.json(facets);
});

// List & search Cutting Job Orders
app.get("/api/cutting/jobs", async (c) => {
  const parsed = listJobsQuerySchema.safeParse(c.req.query());
  if (!parsed.success) {
    return c.json(
      {
        error: "Invalid search parameters",
        fieldErrors: formatZodIssues(parsed.error.issues),
      },
      400
    );
  }
  const result = await listJobOrders(c.env.DB, parsed.data);
  return c.json(result);
});

// Create a new Cutting Job Order (auto-generates Job No atomically)
app.post("/api/cutting/jobs", async (c) => {
  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Request body must be valid JSON." }, 400);
  }

  const parsed = createCuttingJobOrderSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors = formatZodIssues(parsed.error.issues);
    if (
      body &&
      typeof body === "object" &&
      "orderDate" in body &&
      "completionDate" in body &&
      typeof body.orderDate === "string" &&
      typeof body.completionDate === "string" &&
      body.orderDate &&
      body.completionDate &&
      !fieldErrors.orderDate &&
      !fieldErrors.completionDate &&
      body.completionDate < body.orderDate
    ) {
      fieldErrors.completionDate =
        "Completion date cannot be before the order date.";
    }
    return c.json(
      {
        error: "Validation failed",
        fieldErrors,
      },
      400
    );
  }

  const created = await createJobOrder(c.env.DB, parsed.data);
  return c.json(created, 201);
});

// Get single Cutting Job Order with line items, audit events, and Stitching handoff URL
app.get("/api/cutting/jobs/:jobOrderNo", async (c) => {
  const idParsed = jobOrderNoSchema.safeParse(c.req.param("jobOrderNo"));
  if (!idParsed.success) {
    return c.json({ error: "Invalid Job No format." }, 400);
  }

  const order = await getJobOrderByNo(c.env.DB, idParsed.data);
  if (!order) {
    return c.json({ error: "Cutting job order not found." }, 404);
  }
  return c.json(order);
});

// Update existing Cutting Job Order (recomputes totals server-side, preserves issued status)
app.put("/api/cutting/jobs/:jobOrderNo", async (c) => {
  const idParsed = jobOrderNoSchema.safeParse(c.req.param("jobOrderNo"));
  if (!idParsed.success) {
    return c.json({ error: "Invalid Job No format." }, 400);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Request body must be valid JSON." }, 400);
  }

  const parsed = updateCuttingJobOrderSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors = formatZodIssues(parsed.error.issues);
    if (
      body &&
      typeof body === "object" &&
      "orderDate" in body &&
      "completionDate" in body &&
      typeof body.orderDate === "string" &&
      typeof body.completionDate === "string" &&
      body.orderDate &&
      body.completionDate &&
      !fieldErrors.orderDate &&
      !fieldErrors.completionDate &&
      body.completionDate < body.orderDate
    ) {
      fieldErrors.completionDate =
        "Completion date cannot be before the order date.";
    }
    return c.json(
      {
        error: "Validation failed",
        fieldErrors,
      },
      400
    );
  }

  const updated = await updateJobOrder(c.env.DB, idParsed.data, parsed.data);
  if (!updated) {
    return c.json({ error: "Cutting job order not found." }, 404);
  }
  return c.json(updated);
});

// Delete Cutting Job Order (cascades items and audit events)
app.delete("/api/cutting/jobs/:jobOrderNo", async (c) => {
  const idParsed = jobOrderNoSchema.safeParse(c.req.param("jobOrderNo"));
  if (!idParsed.success) {
    return c.json({ error: "Invalid Job No format." }, 400);
  }

  const deleted = await deleteJobOrder(c.env.DB, idParsed.data);
  if (!deleted) {
    return c.json({ error: "Cutting job order not found." }, 404);
  }
  return c.json({ deleted: true, jobOrderNo: idParsed.data });
});

// Confirm & Issue Cutting Voucher
app.post("/api/cutting/jobs/:jobOrderNo/issue", async (c) => {
  const idParsed = jobOrderNoSchema.safeParse(c.req.param("jobOrderNo"));
  if (!idParsed.success) {
    return c.json({ error: "Invalid Job No format." }, 400);
  }

  let body: unknown = undefined;
    // Empty body is valid for /issue (note is optional)
    const rawText = await c.req.text();
    if (rawText.trim()) {
      try {
        body = JSON.parse(rawText);
      } catch {
        return c.json({ error: "Request body must be valid JSON." }, 400);
      }
    }

  const parsed = voucherActionSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      {
        error: "Validation failed",
        fieldErrors: formatZodIssues(parsed.error.issues),
      },
      400
    );
  }

  const updated = await issueVoucher(c.env.DB, idParsed.data, parsed.data.note);
  if (!updated) {
    return c.json({ error: "Cutting job order not found." }, 404);
  }
  return c.json(updated);
});

// Reopen a confirmed voucher back to pending
app.post("/api/cutting/jobs/:jobOrderNo/unissue", async (c) => {
  const idParsed = jobOrderNoSchema.safeParse(c.req.param("jobOrderNo"));
  if (!idParsed.success) {
    return c.json({ error: "Invalid Job No format." }, 400);
  }

  let body: unknown = undefined;
    // Empty body is valid for /issue (note is optional)
    const rawText = await c.req.text();
    if (rawText.trim()) {
      try {
        body = JSON.parse(rawText);
      } catch {
        return c.json({ error: "Request body must be valid JSON." }, 400);
      }
    }

  const parsed = voucherActionSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      {
        error: "Validation failed",
        fieldErrors: formatZodIssues(parsed.error.issues),
      },
      400
    );
  }

  const updated = await reopenVoucher(c.env.DB, idParsed.data, parsed.data.note);
  if (!updated) {
    return c.json({ error: "Cutting job order not found." }, 404);
  }
  return c.json(updated);
});

// Voucher payload optimized for A4 PDF printing & Stitching handoff
app.get("/api/cutting/jobs/:jobOrderNo/voucher", async (c) => {
  const idParsed = jobOrderNoSchema.safeParse(c.req.param("jobOrderNo"));
  if (!idParsed.success) {
    return c.json({ error: "Invalid Job No format." }, 400);
  }

  const order = await getJobOrderByNo(c.env.DB, idParsed.data);
  if (!order) {
    return c.json({ error: "Cutting job order not found." }, 404);
  }

  return c.json({
    voucherTitle: "Aarupadai Exports | Cutting Job Order Voucher",
    jobOrderNo: order.jobOrderNo,
    piNo: order.piNo,
    orderDate: order.orderDate,
    completionDate: order.completionDate,
    articleNo: order.articleNo,
    colour: order.colour,
    teamName: order.teamName,
    contactNo: order.contactNo,
    address: order.address,
    fabricQuality: order.fabricQuality,
    fabricWidth: order.fabricWidth,
    endCondition: order.endCondition,
    rows: order.rows,
    pcsRate: order.pcsRate,
    totalPcs: order.totalPcs,
    totalAmount: order.totalAmount,
    status: order.status,
    voucherIssuedAt: order.voucherIssuedAt,
    stitchingHandoffUrl: order.stitchingHandoffUrl,
  });
});

export default {
  fetch: app.fetch,
} satisfies ExportedHandler<Env>;
