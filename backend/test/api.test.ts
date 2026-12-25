import { applyD1Migrations } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

const SAMPLE_ORDER = {
  piNo: "PI-2026-1001",
  orderDate: "2026-12-25",
  completionDate: "2026-12-29",
  articleNo: "ART-2045",
  colour: "Navy Blue",
  teamName: "Murugan Cutting Unit",
  contactNo: "9876543210",
  address: "14 Sengunthapuram Main Rd, Karur",
  fabricQuality: "20s Cotton Twill, 180 GSM",
  fabricWidth: 60,
  endCondition: "Clean selvedge",
  pcsRate: 12.5,
  rows: [
    {
      cuttingSize: "40 x 60 cm",
      sizeTolerance: "±0.5 cm",
      pieces: 250,
    },
  ],
};

async function api(
  path: string,
  init?: RequestInit
): Promise<Response> {
  return exports.default.fetch(
    new Request(`http://localhost:8787${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        ...init?.headers,
      },
    })
  );
}

describe("Cutting API (Cloudflare Workers + D1)", () => {
  beforeAll(async () => {
    await applyD1Migrations(
      env.DB,
      (
        env as unknown as {
          TEST_MIGRATIONS: Array<{ name: string; queries: string[] }>;
        }
      ).TEST_MIGRATIONS
    );
  });

  beforeEach(async () => {
    await env.DB.batch([
      env.DB.prepare("DELETE FROM cutting_job_events"),
      env.DB.prepare("DELETE FROM cutting_job_items"),
      env.DB.prepare("DELETE FROM cutting_job_orders"),
      env.DB.prepare("DELETE FROM job_order_sequences"),
    ]);
  });

  it("reports healthy status with live D1 check", async () => {
    const res = await api("/api/health");
    expect(res.status).toBe(200);
    const body = await res.json<{ ok: boolean; service: string }>();
    expect(body.ok).toBe(true);
    expect(body.service).toBe("aarupadai-cutting-api");
  });

  it("previews next Job No without consuming sequence", async () => {
    const r1 = await api("/api/cutting/next-job-no?year=2026");
    expect(r1.status).toBe(200);
    expect(await r1.json()).toEqual({ jobOrderNo: "CUT-2026-0001" });

    const r2 = await api("/api/cutting/next-job-no?year=2026");
    expect(await r2.json()).toEqual({ jobOrderNo: "CUT-2026-0001" });
  });

  it("rejects invalid payloads with field-level 400 errors", async () => {
    const res = await api("/api/cutting/jobs", {
      method: "POST",
      body: JSON.stringify({
        piNo: "",
        orderDate: "2026-12-25",
        completionDate: "2026-12-20",
        articleNo: "",
        colour: "",
        teamName: "",
        contactNo: "12345",
        fabricQuality: "",
        pcsRate: 0,
        rows: [{ cuttingSize: "", pieces: 12.5 }],
      }),
    });

    expect(res.status).toBe(400);
    const body = await res.json<{
      error: string;
      fieldErrors: Record<string, string>;
    }>();
    expect(body.fieldErrors.piNo).toBeDefined();
    expect(body.fieldErrors.completionDate).toContain("before");
    expect(body.fieldErrors.contactNo).toContain("10-digit");
    expect(body.fieldErrors.pcsRate).toContain("above 0");
    expect(body.fieldErrors["rows.0.cuttingSize"]).toBeDefined();
    expect(body.fieldErrors["rows.0.pieces"]).toBeDefined();
  });

  it("enforces D1 CHECK constraints at the database level", async () => {
    await expect(
      env.DB.prepare(
        `INSERT INTO cutting_job_orders (
          job_order_no, pi_no, order_date, completion_date, article_no, colour,
          team_name, contact_no, address, fabric_quality, fabric_width, end_condition,
          pcs_rate, total_pcs, total_amount, status, voucher_issued_at, created_at, updated_at
        ) VALUES ('CUT-2026-9999', 'PI', '2026-12-25', '2026-12-20', 'ART', 'Blue',
          'Team', '9876543210', '', 'Cotton', 60, '', 10, 10, 100, 'pending', NULL,
          '2026-12-25T00:00:00.000Z', '2026-12-25T00:00:00.000Z')`
      ).run()
    ).rejects.toThrow();

    await expect(
      env.DB.prepare(
        `INSERT INTO cutting_job_orders (
          job_order_no, pi_no, order_date, completion_date, article_no, colour,
          team_name, contact_no, address, fabric_quality, fabric_width, end_condition,
          pcs_rate, total_pcs, total_amount, status, voucher_issued_at, created_at, updated_at
        ) VALUES ('CUT-2026-9998', 'PI', '2026-12-25', '2026-12-28', 'ART', 'Blue',
          'Team', '12345', '', 'Cotton', 60, '', 10, 10, 100, 'pending', NULL,
          '2026-12-25T00:00:00.000Z', '2026-12-25T00:00:00.000Z')`
      ).run()
    ).rejects.toThrow();
  });

  it("creates orders with sequential Job Nos, computes totals server-side, and logs events", async () => {
    const create1 = await api("/api/cutting/jobs", {
      method: "POST",
      body: JSON.stringify({
        ...SAMPLE_ORDER,
        // Tampered values must be ignored by the server
        totalPcs: 99999,
        totalAmount: 1,
      }),
    });
    expect(create1.status).toBe(201);
    const job1 = await create1.json<{
      jobOrderNo: string;
      totalPcs: number;
      totalAmount: number;
      status: string;
      voucherIssuedAt: string | null;
      stitchingHandoffUrl: string;
      events: Array<{ eventType: string }>;
    }>();

    expect(job1.jobOrderNo).toBe("CUT-2026-0001");
    expect(job1.totalPcs).toBe(250);
    expect(job1.totalAmount).toBe(3125);
    expect(job1.status).toBe("pending");
    expect(job1.voucherIssuedAt).toBeNull();
    expect(job1.stitchingHandoffUrl).toContain("jobOrder=CUT-2026-0001");
    expect(job1.events[0]?.eventType).toBe("CREATED");

    const create2 = await api("/api/cutting/jobs", {
      method: "POST",
      body: JSON.stringify({
        ...SAMPLE_ORDER,
        piNo: "PI-2026-1002",
        orderDate: "2026-12-24",
        completionDate: "2026-12-28",
        articleNo: "ART-501",
        colour: "Natural White",
        pcsRate: 15,
        rows: [{ cuttingSize: "45 x 70 cm", sizeTolerance: "±0.5 in", pieces: 100 }],
      }),
    });
    expect(create2.status).toBe(201);
    const job2 = await create2.json<{ jobOrderNo: string; totalAmount: number }>();
    expect(job2.jobOrderNo).toBe("CUT-2026-0002");
    expect(job2.totalAmount).toBe(1500);

    const nextRes = await api("/api/cutting/next-job-no?year=2026");
    expect(await nextRes.json()).toEqual({ jobOrderNo: "CUT-2026-0003" });
  });

  it("supports search, facets, summary, issue/reopen, update preserving status, voucher payload, and cascading delete", async () => {
    await api("/api/cutting/jobs", {
      method: "POST",
      body: JSON.stringify(SAMPLE_ORDER),
    });
    await api("/api/cutting/jobs", {
      method: "POST",
      body: JSON.stringify({
        ...SAMPLE_ORDER,
        piNo: "PI-2026-2002",
        orderDate: "2026-12-24",
        completionDate: "2026-12-28",
        articleNo: "ART-501",
        colour: "Red",
        pcsRate: 20,
        rows: [{ cuttingSize: "XL", sizeTolerance: "", pieces: 50 }],
      }),
    });

    // Issue voucher for CUT-2026-0002
    const issueRes = await api("/api/cutting/jobs/CUT-2026-0002/issue", {
      method: "POST",
      body: JSON.stringify({ note: "Issued to shift A" }),
    });
    expect(issueRes.status).toBe(200);
    const issued = await issueRes.json<{
      status: string;
      voucherIssuedAt: string;
    }>();
    expect(issued.status).toBe("confirmed");
    expect(issued.voucherIssuedAt).toBeTruthy();

    // Update preserves issued status & recomputes totals
    const updRes = await api("/api/cutting/jobs/CUT-2026-0002", {
      method: "PUT",
      body: JSON.stringify({
        ...SAMPLE_ORDER,
        piNo: "PI-2026-2002",
        orderDate: "2026-12-24",
        completionDate: "2026-12-28",
        articleNo: "ART-501",
        colour: "Red",
        pcsRate: 20,
        rows: [{ cuttingSize: "XL", sizeTolerance: "±1 cm", pieces: 80 }],
      }),
    });
    expect(updRes.status).toBe(200);
    const updated = await updRes.json<{
      status: string;
      voucherIssuedAt: string;
      totalPcs: number;
      totalAmount: number;
    }>();
    expect(updated.status).toBe("confirmed");
    expect(updated.voucherIssuedAt).toBe(issued.voucherIssuedAt);
    expect(updated.totalPcs).toBe(80);
    expect(updated.totalAmount).toBe(1600);

    // Search & filter
    const listRes = await api("/api/cutting/jobs?colour=Red&status=confirmed");
    expect(listRes.status).toBe(200);
    const list = await listRes.json<{
      total: number;
      items: Array<{ jobOrderNo: string }>;
      facets: { colours: string[]; articleNos: string[] };
    }>();
    expect(list.total).toBe(1);
    expect(list.items[0]?.jobOrderNo).toBe("CUT-2026-0002");
    expect(list.facets.colours).toEqual(["Navy Blue", "Red"]);

    // Summary for 2026-12-25
    const sumRes = await api("/api/cutting/summary?date=2026-12-25");
    expect(sumRes.status).toBe(200);
    const summary = await sumRes.json<{
      totalJobs: number;
      todaysOrders: number;
      pendingCount: number;
      confirmedCount: number;
      totalPieces: number;
      totalAmount: number;
    }>();
    expect(summary.totalJobs).toBe(2);
    expect(summary.todaysOrders).toBe(1);
    expect(summary.pendingCount).toBe(1);
    expect(summary.confirmedCount).toBe(1);
    expect(summary.totalPieces).toBe(330);
    expect(summary.totalAmount).toBe(4725);

    // Printable voucher endpoint
    const voucherRes = await api("/api/cutting/jobs/CUT-2026-0002/voucher");
    expect(voucherRes.status).toBe(200);
    const voucher = await voucherRes.json<{
      voucherTitle: string;
      totalAmount: number;
      stitchingHandoffUrl: string;
    }>();
    expect(voucher.voucherTitle).toContain("Aarupadai Exports");
    expect(voucher.totalAmount).toBe(1600);
    expect(voucher.stitchingHandoffUrl).toContain("article=ART-501");

    // Reopen back to pending
    const reopenRes = await api("/api/cutting/jobs/CUT-2026-0002/unissue", {
      method: "POST",
    });
    expect(reopenRes.status).toBe(200);
    const reopened = await reopenRes.json<{
      status: string;
      voucherIssuedAt: string | null;
    }>();
    expect(reopened.status).toBe("pending");
    expect(reopened.voucherIssuedAt).toBeNull();

    // Delete cascades items and events
    const delRes = await api("/api/cutting/jobs/CUT-2026-0001", {
      method: "DELETE",
    });
    expect(delRes.status).toBe(200);

    const remainingItems = await env.DB.prepare(
      "SELECT COUNT(*) AS count FROM cutting_job_items WHERE job_order_no = 'CUT-2026-0001'"
    ).first<{ count: number }>();
    expect(remainingItems?.count).toBe(0);

    const missingRes = await api("/api/cutting/jobs/CUT-2026-0001");
    expect(missingRes.status).toBe(404);
  });

  it("returns 400 for malformed Job No and applies CORS allowlist", async () => {
    const badRes = await api("/api/cutting/jobs/INVALID-ID");
    expect(badRes.status).toBe(400);

    const corsRes = await api("/api/health", {
      headers: { Origin: "http://localhost:5173" },
    });
    expect(corsRes.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:5173"
    );

    const deniedRes = await api("/api/health", {
      headers: { Origin: "https://evil.example.com" },
    });
    expect(deniedRes.headers.get("access-control-allow-origin")).toBeNull();
  });
});
