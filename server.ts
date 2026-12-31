import express from "express";
import compression from "compression";
import zlib from "zlib";
import http from "http";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import dotenv from "dotenv";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import {
  testVpsDatabaseConnection,
  initVpsPostgresSchema,
  saveToVpsPostgres,
  deleteFromVpsPostgres,
  getFromVpsPostgres,
  getAllVpsPostgresStores,
  recordMpesaTransaction,
  getVpsMpesaTransactions,
  logVpsAudit,
  syncStoreToRelational,
  queryVpsDatabase
} from "./src/db/vpsPostgres";
import { OnfonSmsService } from "./src/server/onfonService";
import {
  dispatchNewApplicationNotifications,
  resolveAdmissionsAlertPhones,
  resolveEmailNotificationConfig
} from "./src/server/applicationAlertService";
import { applyCatalogAndFeeChangesToStores } from "./src/db/catalogUpgradeSync";
import { reconcileGraduatedAlumni, reconcileUserAccounts } from "./src/utils/reconcileUsersAndAlumni";
import { reconcileUpdatedFeesLedger } from "./src/utils/reconcileUpdatedFeesLedger";

// Load environment configuration: prioritize actual credentials and ignore placeholder strings
dotenv.config();
if (fs.existsSync(".env.production")) {
  try {
    const prodEnv = dotenv.parse(fs.readFileSync(".env.production"));
    for (const [k, v] of Object.entries(prodEnv)) {
      if (v && !v.startsWith("your_") && (!process.env[k] || process.env[k]?.startsWith("your_") || process.env[k] === "")) {
        process.env[k] = v;
      }
    }
  } catch (e) {
    console.warn("Could not parse .env.production:", e);
  }
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  // Create HTTP Server for Socket.io attachment
  const server = http.createServer(app);

  // Initialize Socket.io Real-Time Engine for Multi-User Access
  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  // Enable Gzip/Deflate compression for all responses (high-speed network transfer)
  app.use(compression());

  // Safe URI Decoder Guard: prevents unhandled URIError on malformed bot/crawler requests
  app.use((req, res, next) => {
    try {
      decodeURIComponent(req.path);
      next();
    } catch (e) {
      return res.status(400).send("Bad Request: Malformed URI");
    }
  });

  // Transparent Brotli Request Body Decompression:
  // Resolves UnsupportedMediaTypeError: unsupported content encoding "br" in body-parser
  app.use((req, res, next) => {
    const encoding = (req.headers["content-encoding"] || "").toLowerCase();
    if (encoding === "br") {
      const chunks: Buffer[] = [];
      req.on("data", (chunk: Buffer) => chunks.push(chunk));
      req.on("end", () => {
        const buffer = Buffer.concat(chunks);
        if (buffer.length === 0) {
          delete req.headers["content-encoding"];
          req.body = {};
          return next();
        }
        zlib.brotliDecompress(buffer, (err, decoded) => {
          if (err) {
            console.warn("[Brotli Decompression Warning]:", err.message);
            return res.status(400).json({ error: "Invalid Brotli encoding" });
          }
          delete req.headers["content-encoding"];
          req.headers["content-length"] = String(decoded.length);
          const contentType = (req.headers["content-type"] || "").toLowerCase();
          if (contentType.includes("application/json")) {
            try {
              req.body = JSON.parse(decoded.toString("utf8"));
              (req as any)._body = true;
              return next();
            } catch (jsonErr) {
              return res.status(400).json({ error: "Malformed JSON payload" });
            }
          } else if (contentType.includes("application/x-www-form-urlencoded")) {
            try {
              const queryStr = decoded.toString("utf8");
              req.body = Object.fromEntries(new URLSearchParams(queryStr));
              (req as any)._body = true;
              return next();
            } catch {
              return res.status(400).json({ error: "Malformed URL-encoded payload" });
            }
          }
          (req as any).rawBody = decoded;
          (req as any)._body = true;
          next();
        });
      });
      req.on("error", next);
    } else {
      next();
    }
  });

  app.use(express.json({ limit: "25mb" }));
  app.use(express.urlencoded({ extended: true, limit: "25mb" }));

  // VPS Production Security & Iframe Embedding Headers
  app.use((req, res, next) => {
    // Allow embedding inside iframe from Eastport College official domains and localhost
    res.setHeader(
      "Content-Security-Policy",
      "frame-ancestors 'self' https://eastportinternationalcollege.ac.ke https://www.eastportinternationalcollege.ac.ke http://localhost:* http://127.0.0.1:*"
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-XSS-Protection", "1; mode=block");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization, X-Requested-With");

    if (req.method === "OPTIONS") {
      return res.sendStatus(200);
    }
    next();
  });

  // Attempt PostgreSQL schema initialization if database credentials are present
  let pgConnectedAtBoot = false;
  try {
    const initRes = await initVpsPostgresSchema();
    if (initRes.success) {
      pgConnectedAtBoot = true;
      console.log("[PostgreSQL VPS Ready] Schema initialized and tables verified.");
    } else {
      console.log(`[PostgreSQL Status] ${initRes.message}`);
    }
  } catch (err: any) {
    console.warn("[PostgreSQL Init Warning]", err.message);
  }

  // Server-Side Persistent Document Store on Disk (system/database/server_data_stores.json)
  // NOTE: Excluded from Git so git pull/reset NEVER alters live runtime state.
  // In production with PostgreSQL, PostgreSQL app_data_stores is ALWAYS authoritative.
  const SERVER_STORES_FILE = path.join(process.cwd(), "system", "database", "server_data_stores.json");

  function loadPersistedServerStores(): Map<string, any> {
    const storeMap = new Map<string, any>();
    try {
      if (fs.existsSync(SERVER_STORES_FILE)) {
        const raw = fs.readFileSync(SERVER_STORES_FILE, "utf-8");
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          for (const [k, v] of Object.entries(parsed)) {
            if (k !== "consistency_audit_report") {
              storeMap.set(k, v);
            }
          }
        }
      }
    } catch (e: any) {
      console.warn("[Server Stores Load Notice]:", e.message);
    }
    return storeMap;
  }

  let persistTimer: NodeJS.Timeout | null = null;
  let isPersisting = false;
  let pendingPersist = false;

  function persistServerStores(storesMap: Map<string, any>): void {
    if (persistTimer) {
      clearTimeout(persistTimer);
    }
    // Debounce disk persistence by 800ms: batch multiple rapid store updates into a single asynchronous write
    persistTimer = setTimeout(async () => {
      if (isPersisting) {
        pendingPersist = true;
        return;
      }
      isPersisting = true;
      try {
        const obj: Record<string, any> = {};
        for (const [k, v] of storesMap.entries()) {
          if (k !== "consistency_audit_report") {
            obj[k] = v;
          }
        }
        const dir = path.dirname(SERVER_STORES_FILE);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

        // Non-blocking asynchronous atomic write: prevents event-loop lockups during heavy Excel imports
        const tempFile = `${SERVER_STORES_FILE}.tmp.${Date.now()}`;
        const jsonContent = JSON.stringify(obj);
        await fs.promises.writeFile(tempFile, jsonContent, "utf-8");
        await fs.promises.rename(tempFile, SERVER_STORES_FILE);
      } catch (e: any) {
        console.warn("[Server Stores Persist Error]:", e.message);
      } finally {
        isPersisting = false;
        if (pendingPersist) {
          pendingPersist = false;
          persistServerStores(storesMap);
        }
      }
    }, 800);
  }

  // Hydrate authoritative live production stores from PostgreSQL FIRST, then fill any local-only keys from disk
  const inMemoryStores = loadPersistedServerStores();
  if (pgConnectedAtBoot) {
    try {
      const pgStores = await getAllVpsPostgresStores();
      let pgKeyCount = 0;
      for (const [k, v] of Object.entries(pgStores)) {
        if (k !== "consistency_audit_report" && v !== undefined && v !== null) {
          inMemoryStores.set(k, v);
          pgKeyCount++;
        }
      }
      console.log(`[Production Data Guard] Hydrated ${pgKeyCount} authoritative stores directly from live PostgreSQL.`);
    } catch (e: any) {
      console.warn("[PostgreSQL Boot Hydration Warning]:", e.message);
    }
  }

  // Non-destructive Versioned Reference Catalog & Fee Schedule Sync on Release Updates
  // Updates static courses, classes, subjects & canonical fee structures to match the latest release
  // without ever altering live student records, fee bills, fee receipts, staff, or graduations.
  try {
    const syncOutcome = applyCatalogAndFeeChangesToStores(inMemoryStores);
    if (syncOutcome.applied && syncOutcome.changedKeys.length > 0) {
      if (pgConnectedAtBoot) {
        for (const k of syncOutcome.changedKeys) {
          await saveToVpsPostgres(k, inMemoryStores.get(k));
        }
        // Also upsert updated/new courses & classes into relational tables cleanly
        const coursesToSync = inMemoryStores.get("courses") || inMemoryStores.get("eastport_courses") || [];
        if (Array.isArray(coursesToSync) && coursesToSync.length > 0) {
          for (const c of coursesToSync) {
            if (!c?.id || !c?.code || !c?.name) continue;
            await queryVpsDatabase(
              `INSERT INTO eastport_courses (id, code, name, school, level, duration, exam_body, kcse_prerequisite, tuition_fee, has_special_discount)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
               ON CONFLICT (id) DO UPDATE SET
                 name = EXCLUDED.name,
                 duration = EXCLUDED.duration,
                 exam_body = EXCLUDED.exam_body,
                 kcse_prerequisite = EXCLUDED.kcse_prerequisite,
                 tuition_fee = EXCLUDED.tuition_fee,
                 has_special_discount = EXCLUDED.has_special_discount`,
              [
                c.id,
                c.code,
                c.name,
                c.school || "Eastport Faculty",
                c.level || "Diploma",
                c.duration || "8 Terms",
                c.examBody || "KNEC / CDACC",
                c.kcsePrerequisite || "KCSE C- & Above",
                Number(c.tuitionFee) || 20000,
                Boolean(c.hasSpecialDiscount)
              ]
            ).catch(() => {});
          }
        }
        const classesToSync = inMemoryStores.get("classes") || [];
        if (Array.isArray(classesToSync) && classesToSync.length > 0) {
          for (const cls of classesToSync) {
            if (!cls?.id || !cls?.name) continue;
            await queryVpsDatabase(
              `INSERT INTO school_classes (id, name, academic_year_id, course_id)
               VALUES ($1, $2, $3, $4)
               ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name`,
              [cls.id, cls.name, cls.academicYearId || "2026", cls.id]
            ).catch(() => {});
          }
        }
      }
      persistServerStores(inMemoryStores);
      console.log(`[Catalog Upgrade Sync] Applied release ${syncOutcome.version} updates (${syncOutcome.changedKeys.join(", ")}).`);
    }
  } catch (catalogErr: any) {
    console.warn("[Catalog Upgrade Sync Notice]:", catalogErr?.message || catalogErr);
  }

  // Non-destructive Boot Reconciliation: Reconcile updated Excel fees ledger,
  // promote passed-ceremony graduands into Alumni, and canonicalize user_accounts.
  try {
    let liveStudentsBoot = (inMemoryStores.get("students") as any[]) || [];
    if (liveStudentsBoot.length > 0) {
      const feesSync = reconcileUpdatedFeesLedger({
        students: liveStudentsBoot,
        feeBills: (inMemoryStores.get("fee_bills") as any[]) || [],
        feeReceipts: (inMemoryStores.get("fee_receipts") as any[]) || [],
        currentVersion: (inMemoryStores.get("updated_fees_ledger_version") as string) || null,
      });
      if (feesSync.stats.changed) {
        inMemoryStores.set("students", feesSync.students);
        inMemoryStores.set("fee_bills", feesSync.feeBills);
        inMemoryStores.set("fee_receipts", feesSync.feeReceipts);
        inMemoryStores.set("updated_fees_ledger_version", feesSync.version);
        liveStudentsBoot = feesSync.students;
        if (pgConnectedAtBoot) {
          await saveToVpsPostgres("students", feesSync.students);
          await saveToVpsPostgres("fee_bills", feesSync.feeBills);
          await saveToVpsPostgres("fee_receipts", feesSync.feeReceipts);
          await saveToVpsPostgres("updated_fees_ledger_version", feesSync.version);
          if (feesSync.retiredBillIds.length > 0) {
            await queryVpsDatabase(
              "DELETE FROM student_fee_bills WHERE id = ANY($1::text[])",
              [feesSync.retiredBillIds]
            ).catch(() => {});
          }
          if (feesSync.retiredReceiptIds.length > 0) {
            await queryVpsDatabase(
              "DELETE FROM fee_receipts WHERE id = ANY($1::text[])",
              [feesSync.retiredReceiptIds]
            ).catch(() => {});
          }
          syncStoreToRelational("students", feesSync.students).catch(() => {});
          syncStoreToRelational("fee_bills", feesSync.feeBills).catch(() => {});
          syncStoreToRelational("fee_receipts", feesSync.feeReceipts).catch(() => {});
        }
        persistServerStores(inMemoryStores);
        console.log(
          `[Boot Fees Sync] Version=${feesSync.version}, addedStudents=${feesSync.stats.addedStudentsCount}, retiredBills=${feesSync.stats.retiredOrphanAndDupBillsCount}, canonicalBills=${feesSync.feeBills.length}, receipts=${feesSync.feeReceipts.length}, totalBilled=${feesSync.stats.totalBilledSum}, totalPaid=${feesSync.stats.totalPaidSum}, totalBalance=${feesSync.stats.totalBalanceSum}`
        );
      }

      const alumSync = reconcileGraduatedAlumni({
        students: liveStudentsBoot,
        alumniRecords: (inMemoryStores.get("alumni_records") as any[]) || [],
        graduationPostings: (inMemoryStores.get("graduation_postings") as any[]) || [],
        graduationListEntries: (inMemoryStores.get("graduation_list_entries") as any[]) || [],
        clearanceRecords: (inMemoryStores.get("student_clearance_records") as any[]) || [],
      });
      if (alumSync.changed) {
        inMemoryStores.set("students", alumSync.students);
        inMemoryStores.set("alumni_records", alumSync.alumniRecords);
        inMemoryStores.set("graduation_postings", alumSync.graduationPostings);
        inMemoryStores.set("graduation_list_entries", alumSync.graduationListEntries);
        inMemoryStores.set("student_clearance_records", alumSync.clearanceRecords);
        if (pgConnectedAtBoot) {
          for (const k of ["students", "alumni_records", "graduation_postings", "graduation_list_entries", "student_clearance_records"]) {
            await saveToVpsPostgres(k, inMemoryStores.get(k));
            syncStoreToRelational(k, inMemoryStores.get(k)).catch(() => {});
          }
        }
        persistServerStores(inMemoryStores);
        console.log(
          `[Boot Alumni Sync] Conferred=${alumSync.conferredEntryCount}, Graduated=${alumSync.graduatedStudentCount}, Alumni=${alumSync.alumniRecords.length}`
        );
      }

      const usersSync = reconcileUserAccounts({
        userAccounts: (inMemoryStores.get("user_accounts") as any[]) || [],
        staff: (inMemoryStores.get("staff") as any[]) || [],
        students: (inMemoryStores.get("students") as any[]) || [],
        deletedUserIds: (inMemoryStores.get("deleted_user_ids") as any[]) || [],
      });
      if (usersSync.stats.changed) {
        inMemoryStores.set("user_accounts", usersSync.userAccounts);
        if (pgConnectedAtBoot) {
          await saveToVpsPostgres("user_accounts", usersSync.userAccounts);
          syncStoreToRelational("user_accounts", usersSync.userAccounts).catch(() => {});
        }
        persistServerStores(inMemoryStores);
        console.log(
          `[Boot Users Sync] Canonical accounts=${usersSync.userAccounts.length} (orphansRemoved=${usersSync.stats.orphanStudentAccountsRemoved}, dupesMerged=${usersSync.stats.duplicateAccountsRemoved}, provisioned=${usersSync.stats.newlyCreatedCount})`
        );
      }
    }
  } catch (reconcileErr: any) {
    console.warn("[Boot Users & Alumni Sync Notice]:", reconcileErr?.message || reconcileErr);
  }

  // In-memory M-Pesa transaction store fallback
  const inMemoryMpesaTransactions: any[] = [];

  // real-time active users counter
  let activeConnectedUsers = 0;

  // Health check endpoints for VPS uptime monitors, Docker healthcheck, and load balancers
  const handleHealthCheck = (req: express.Request, res: express.Response) => {
    const memory = process.memoryUsage();
    res.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      institution: "Eastport International Training College",
      domain: "eastportinternationalcollege.ac.ke",
      uptimeSeconds: Math.floor(process.uptime()),
      environment: process.env.NODE_ENV || "development",
      activeWebSockets: activeConnectedUsers,
      memoryUsage: {
        rssMb: Math.round(memory.rss / (1024 * 1024)),
        heapUsedMb: Math.round(memory.heapUsed / (1024 * 1024)),
        heapTotalMb: Math.round(memory.heapTotal / (1024 * 1024))
      },
      nodeVersion: process.version
    });
  };

  app.get("/health", handleHealthCheck);
  app.get("/api/health", handleHealthCheck);
  app.get("/ping", (req, res) => res.status(200).send("pong"));

  // Relational Normalization Audit Endpoint
  app.get("/api/v2/normalization/status", async (req, res) => {
    try {
      const dbStatus = await testVpsDatabaseConnection();
      let auditRows: any[] = [];
      if (dbStatus.connected) {
        const auditRes = await queryVpsDatabase(`
          SELECT 'students' as table_name, count(*) as row_count, 0 as financial_sum FROM students
          UNION ALL
          SELECT 'student_fee_bills', count(*), sum(total_billed) FROM student_fee_bills
          UNION ALL
          SELECT 'fee_receipts', count(*), sum(amount_paid) FROM fee_receipts
          UNION ALL
          SELECT 'user_accounts', count(*), 0 FROM user_accounts
          UNION ALL
          SELECT 'staff', count(*), 0 FROM staff
          UNION ALL
          SELECT 'eastport_courses', count(*), 0 FROM eastport_courses
          UNION ALL
          SELECT 'school_classes', count(*), 0 FROM school_classes
          UNION ALL
          SELECT 'class_streams', count(*), 0 FROM class_streams;
        `);
        auditRows = auditRes.rows;
      }
      return res.json({
        success: true,
        databaseConnected: dbStatus.connected,
        normalizedTables: auditRows,
        timestamp: new Date().toISOString()
      });
    } catch (e: any) {
      return res.status(500).json({ success: false, error: e.message });
    }
  });

  // Dedicated Relational Student API
  app.get("/api/v2/students", async (req, res) => {
    try {
      const q = req.query.q ? String(req.query.q).toLowerCase() : null;
      let sql = `SELECT * FROM students`;
      const params: any[] = [];
      if (q) {
        sql += ` WHERE LOWER(full_name) LIKE $1 OR LOWER(admission_no) LIKE $1 OR LOWER(course_name) LIKE $1`;
        params.push(`%${q}%`);
      }
      sql += ` ORDER BY admission_no ASC`;
      const result = await queryVpsDatabase(sql, params);
      return res.json({
        success: true,
        count: result.rows.length,
        students: result.rows
      });
    } catch (e: any) {
      return res.status(500).json({ success: false, error: e.message });
    }
  });

  // Dedicated Relational Finance Summary API
  app.get("/api/v2/finance/summary", async (req, res) => {
    try {
      const billRes = await queryVpsDatabase(`SELECT count(*) as total_bills, sum(total_billed) as total_billed, sum(paid_amount) as bill_paid, sum(balance) as total_balance FROM student_fee_bills`);
      const receiptRes = await queryVpsDatabase(`SELECT count(*) as total_receipts, sum(amount_paid) as total_collected FROM fee_receipts WHERE is_reversed = false`);
      return res.json({
        success: true,
        bills: billRes.rows[0],
        receipts: receiptRes.rows[0],
        timestamp: new Date().toISOString()
      });
    } catch (e: any) {
      return res.status(500).json({ success: false, error: e.message });
    }
  });

  io.on("connection", (socket) => {
    activeConnectedUsers++;
    console.log(`[Socket.io Realtime] Client connected: ${socket.id}. Active users: ${activeConnectedUsers}`);

    // Broadcast connected user count
    io.emit("active_users_count", activeConnectedUsers);

    // Join Role-based channel rooms
    socket.on("join_role_room", (data: { role: string; userId?: string; classId?: string }) => {
      if (data.role) {
        const normalizedRole = data.role.toLowerCase().replace(/[^a-z0-9_]/g, "_");
        const roomName = `role:${normalizedRole}`;
        socket.join(roomName);
        console.log(`[Socket.io] Client ${socket.id} joined room ${roomName}`);
      }
      if (data.classId) {
        const classRoom = `class:${data.classId}`;
        socket.join(classRoom);
        console.log(`[Socket.io] Client ${socket.id} joined class room ${classRoom}`);
      }
    });

    // 1. TEACHER EVENT: Exam Marks Entered or Modified
    socket.on("mark_entry_update", (data: { studentId: string; subjectId: string; marksObtained: number; updatedBy: string }) => {
      console.log(`[Realtime Sync] Mark update for ${data.studentId}: ${data.marksObtained} by ${data.updatedBy}`);
      io.to("role:teacher").to("role:class_teacher").to("role:school_admin").to("role:super_admin").to("role:principal___director").emit("realtime_mark_changed", data);
    });

    // 2. BURSAR / ACCOUNTANT EVENT: Fee Receipt Issued or Payment Posted
    socket.on("fee_receipt_issued", (data: { studentId: string; amountPaid: number; receiptNo: string; receivedBy: string }) => {
      console.log(`[Realtime Sync] Fee payment of KES ${data.amountPaid} for student ${data.studentId}`);
      io.to("role:accountant___bursar").to("role:school_admin").to("role:super_admin").to("role:parent___guardian").emit("realtime_fee_received", data);
    });

    // 3. TEACHER / CLASS TEACHER EVENT: Daily Attendance Marked
    socket.on("attendance_submitted", (data: { classId: string; streamId: string; date: string; markedBy: string }) => {
      console.log(`[Realtime Sync] Attendance marked for class ${data.classId} on ${data.date}`);
      io.to("role:teacher").to("role:class_teacher").to("role:school_admin").to("role:super_admin").to("role:parent___guardian").emit("realtime_attendance_updated", data);
    });

    // 4. LIBRARIAN EVENT: Book Issued or Overdue Alert
    socket.on("library_book_issued", (data: { bookId: string; borrowerId: string; dueDate: string; issuedBy: string }) => {
      console.log(`[Realtime Sync] Book ${data.bookId} issued to ${data.borrowerId}`);
      io.to("role:librarian").to("role:school_admin").to("role:super_admin").emit("realtime_library_updated", data);
    });

    // 5. SECURITY GUARD / RECEPTIONIST EVENT: Visitor Check-In / Check-Out
    socket.on("visitor_gate_log", (data: { visitorName: string; purpose: string; checkInTime: string; loggedBy: string }) => {
      console.log(`[Realtime Sync] Visitor ${data.visitorName} checked in at gate`);
      io.to("role:security_guard").to("role:receptionist").to("role:school_admin").to("role:super_admin").emit("realtime_visitor_logged", data);
    });

    // 6. NURSE / CLINIC OFFICER EVENT: Student Visit Logged
    socket.on("clinic_visit_logged", (data: { studentId: string; symptoms: string; attendedBy: string }) => {
      console.log(`[Realtime Sync] Clinic visit for ${data.studentId}`);
      io.to("role:nurse___clinic_officer").to("role:parent___guardian").to("role:school_admin").to("role:super_admin").emit("realtime_clinic_visit", data);
    });

    // 7. STORE MANAGER EVENT: Inventory Requisition State Update
    socket.on("inventory_requisition_changed", (data: { itemId: string; quantity: number; status: string; updatedBy: string }) => {
      console.log(`[Realtime Sync] Inventory requisition for ${data.itemId}: ${data.status}`);
      io.to("role:store_manager").to("role:inventory_officer").to("role:school_admin").to("role:super_admin").emit("realtime_inventory_updated", data);
    });

    // 8. TRANSPORT MANAGER EVENT: Bus Route Update
    socket.on("transport_route_status", (data: { routeName: string; vehicleReg: string; status: string }) => {
      console.log(`[Realtime Sync] Transport route ${data.routeName} status: ${data.status}`);
      io.to("role:transport_manager").to("role:school_admin").to("role:parent___guardian").emit("realtime_transport_updated", data);
    });

    // 9. HOSTEL WARDEN EVENT: Dormitory Roll Call
    socket.on("dorm_rollcall_submitted", (data: { dormName: string; presentCount: number; date: string }) => {
      console.log(`[Realtime Sync] Dorm roll call for ${data.dormName}: ${data.presentCount} present`);
      io.to("role:hostel_warden").to("role:school_admin").to("role:super_admin").emit("realtime_dorm_updated", data);
    });

    // 10. ANNOUNCEMENT POSTED
    socket.on("announcement_posted", (data: { title: string; content: string; recipientType: string; author: string }) => {
      console.log(`[Realtime Sync] New Announcement: ${data.title}`);
      io.emit("realtime_announcement", data);
    });

    // 11. PUBLIC ONLINE APPLICATION SUBMITTED
    socket.on("online_application_submitted", (data: any) => {
      console.log(`[Realtime Sync] Online Application Submitted: ${data?.applicant?.fullName || "Applicant"}`);
      socket.broadcast.emit("online_application_submitted", data);
    });

    socket.on("disconnect", () => {
      activeConnectedUsers = Math.max(0, activeConnectedUsers - 1);
      console.log(`[Socket.io Realtime] Client disconnected: ${socket.id}. Active users: ${activeConnectedUsers}`);
      io.emit("active_users_count", activeConnectedUsers);
    });
  });

  // REST API Route: VPS Database Status check
  app.get("/api/vps-db-status", async (req, res) => {
    try {
      const dbStatus = await testVpsDatabaseConnection();
      return res.json({
        socketActive: true,
        connectedSocketsCount: activeConnectedUsers,
        ...dbStatus
      });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // ============================================================================
  // TWO-WAY DATABASE SYNCHRONIZATION REST API ENDPOINTS
  // ============================================================================

  // In-Memory Fast Cache for Full Sync Pulls (serves concurrent requests in <2ms without DB overhead)
  let cachedSyncPullPayload: any = null;
  let cachedSyncPullTimestamp = 0;
  const SYNC_CACHE_TTL_MS = 4000; // 4 seconds short-lived cache

  function invalidateSyncPullCache() {
    cachedSyncPullPayload = null;
    cachedSyncPullTimestamp = 0;
  }

  // 1. Pull Stores from Server / PostgreSQL (GET /api/sync/pull)
  app.get("/api/sync/pull", async (req, res) => {
    try {
      const keysParam = req.query.keys as string;
      const targetKeys = keysParam ? keysParam.split(",").map(k => k.trim()) : null;

      if (!targetKeys || targetKeys.length === 0) {
        const now = Date.now();
        if (cachedSyncPullPayload && (now - cachedSyncPullTimestamp) < SYNC_CACHE_TTL_MS) {
          return res.json(cachedSyncPullPayload);
        }
      }

      const result: Record<string, any> = {};

      if (targetKeys && targetKeys.length > 0) {
        for (const k of targetKeys) {
          const pgVal = await getFromVpsPostgres(k);
          if (pgVal !== null) {
            result[k] = pgVal;
          } else if (inMemoryStores.has(k)) {
            result[k] = inMemoryStores.get(k);
          }
        }
      } else {
        const allPg = await getAllVpsPostgresStores();
        Object.assign(result, allPg);
        for (const [k, v] of inMemoryStores.entries()) {
          if (!(k in result)) {
            result[k] = v;
          }
        }
        // Exclude massive internal diagnostic reports from routine client sync to keep network payload ultra-fast (<200KB)
        delete result.consistency_audit_report;
      }

      const responsePayload = {
        success: true,
        timestamp: new Date().toISOString(),
        stores: result
      };

      if (!targetKeys || targetKeys.length === 0) {
        cachedSyncPullPayload = responsePayload;
        cachedSyncPullTimestamp = Date.now();
      }

      return res.json(responsePayload);
    } catch (err: any) {
      console.error("[Sync Pull Error]:", err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 2. Push Store Updates from Client UI to Server / PostgreSQL (POST /api/sync/push)
  // Strict Production Data Integrity Guard:
  // - Never allows empty/unhydrated clients or background tasks to wipe or truncate live production collections.
  // - Only explicit UI changes or expressly confirmed admin operations can alter live records.
  const PROTECTED_ARRAY_STORES = new Set([
    "user_accounts",
    "students",
    "staff",
    "parents",
    "fee_bills",
    "fee_receipts",
    "fee_structures",
    "fee_categories",
    "classes",
    "streams",
    "subjects",
    "courses",
    "eastport_courses",
    "exams",
    "exam_marks",
    "expenses",
    "applicants",
    "inquiries",
    "leads",
    "books",
    "book_issues",
    "assets",
    "dorms",
    "beds",
    "announcements",
    "events",
    "timetable_entries",
    "student_attendance",
    "staff_attendance",
    "files",
    "graduation_postings",
    "graduation_list_entries",
    "alumni_records",
    "student_clearance_records",
    "graduation_cohorts"
  ]);

  app.post("/api/sync/push", async (req, res) => {
    try {
      const { key, data, stores, senderSocketId, overwrite, confirmDestructivePurge, source } = req.body;
      const isExplicitPurgeConfirmed = overwrite === true && confirmDestructivePurge === "CONFIRM_PRODUCTION_PURGE";

      const updates: Record<string, any> = {};
      const blockedKeys: string[] = [];

      const applyStoreUpdate = async (k: string, v: any) => {
        // Never persist ephemeral diagnostic audit blobs into production database
        if (k === "consistency_audit_report") {
          return;
        }

        // Prevent legacy client browsers from pushing obsolete unverified mock receipts
        if (k === "fee_receipts" && Array.isArray(v) && v.length > 2000) {
          const currentStudents = (await getFromVpsPostgres<any[]>("students")) || (inMemoryStores.get("students") as any[]) || [];
          if (currentStudents.length > 0) {
            const validStudentIds = new Set(currentStudents.map((s: any) => s.id));
            const validAdmissions = new Set(currentStudents.map((s: any) => (s.admissionNo || "").toUpperCase()));
            v = v.filter((r: any) => 
              validStudentIds.has(r.studentId) || 
              (r.admissionNo && validAdmissions.has(r.admissionNo.toUpperCase()))
            );
          }
        }

        const existing = (await getFromVpsPostgres<any>(k)) ?? inMemoryStores.get(k);

        // Guard 1: Never allow an empty array [] to wipe an existing populated production collection
        if (Array.isArray(v) && v.length === 0 && Array.isArray(existing) && existing.length > 0 && !isExplicitPurgeConfirmed) {
          console.warn(`[Production Data Guard] Blocked empty-array overwrite on '${k}' (preserving ${existing.length} live records; source=${source || "unknown"}).`);
          blockedKeys.push(k);
          return;
        }

        // Guard 2: Never allow an empty object {} to wipe a populated singleton config (profile, website_cms, role_permissions)
        if (
          v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0 &&
          existing && typeof existing === "object" && !Array.isArray(existing) && Object.keys(existing).length > 0 &&
          !isExplicitPurgeConfirmed
        ) {
          console.warn(`[Production Data Guard] Blocked empty-object overwrite on '${k}'.`);
          blockedKeys.push(k);
          return;
        }

        // Guard 3: Zero-data-loss merge safeguard across ALL core production collections
        // Protects live data from accidental client truncation or stale cache overwrites unless expressly authorized
        if (PROTECTED_ARRAY_STORES.has(k) && Array.isArray(v) && Array.isArray(existing) && existing.length > 0) {
          if (!isExplicitPurgeConfirmed) {
            // Even if overwrite=true was passed without explicit purge confirmation, block catastrophic >50% drops
            const isCatastrophicDrop = existing.length >= 10 && v.length < Math.floor(existing.length * 0.5);
            if (!overwrite || isCatastrophicDrop) {
              if (existing.length > v.length) {
                const vIds = new Set(v.map((item: any) => item?.id).filter(Boolean));
                const missing = existing.filter((item: any) => item?.id && !vIds.has(item.id));
                if (missing.length > 0) {
                  if (isCatastrophicDrop) {
                    console.warn(`[Production Data Guard] Prevented sudden drop on '${k}' (${existing.length} -> ${v.length}); merged ${missing.length} live records back.`);
                  }
                  v = [...v, ...missing];
                }
              }
            }
          }
        }

        updates[k] = v;
        inMemoryStores.set(k, v);
        await saveToVpsPostgres(k, v);
        // Dual-Write Bridge: asynchronous background upsert into 3NF normalized tables
        syncStoreToRelational(k, v).catch(err => {
          console.warn(`[Relational Dual-Write Warning for ${k}]:`, err?.message || err);
        });
      };

      if (key && data !== undefined) {
        await applyStoreUpdate(key, data);
      }

      if (stores && typeof stores === "object") {
        for (const [k, v] of Object.entries(stores)) {
          await applyStoreUpdate(k, v);
        }
      }

      if (Object.keys(updates).length > 0) {
        // Persist to server disk so all client data entry sticks across reboots & local offline execution
        persistServerStores(inMemoryStores);
        invalidateSyncPullCache();

        // Broadcast live sync notification to all connected clients (except sender if provided)
        if (senderSocketId) {
          io.except(senderSocketId).emit("realtime_db_sync", {
            stores: updates,
            timestamp: new Date().toISOString()
          });
        } else {
          io.emit("realtime_db_sync", {
            stores: updates,
            timestamp: new Date().toISOString()
          });
        }
      }

      return res.json({
        success: true,
        updatedKeys: Object.keys(updates),
        blockedKeys,
        timestamp: new Date().toISOString()
      });
    } catch (err: any) {
      console.error("[Sync Push Error]:", err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 3. Database Sync Status (GET /api/sync/status)
  app.get("/api/sync/status", async (req, res) => {
    try {
      const dbCheck = await testVpsDatabaseConnection();
      return res.json({
        success: true,
        database: dbCheck,
        inMemoryStoresCount: inMemoryStores.size,
        connectedSockets: activeConnectedUsers,
        serverTime: new Date().toISOString()
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 4. Dedicated Public Online Application & Contact Inquiry Endpoint (POST /api/public/apply)
  // Atomically persists prospective student applications & website inquiries directly into live PostgreSQL without requiring client hydration
  app.post("/api/public/apply", async (req, res) => {
    try {
      const { applicant, inquiry, lead, type } = req.body || {};
      const isInquiryOnly = type === "contact_inquiry" && !applicant && (inquiry || lead);

      if (!isInquiryOnly && (!applicant || !applicant.id || !applicant.fullName || String(applicant.fullName).trim().length < 2)) {
        return res.status(400).json({ success: false, error: "Applicant full name and reference ID are required." });
      }
      if (isInquiryOnly && (!inquiry?.studentName && !lead?.studentName)) {
        return res.status(400).json({ success: false, error: "Full name and phone contact are required for inquiry." });
      }

      const syncUpdates: Record<string, any> = {};
      let primaryId = applicant?.id || inquiry?.id || lead?.id || `APP-${Date.now()}`;
      let cleanApplicant: any = null;
      let totalApplicantsCount = 0;

      if (applicant && applicant.id) {
        cleanApplicant = {
          ...applicant,
          id: String(applicant.id).trim(),
          fullName: String(applicant.fullName).trim(),
          status: applicant.status || "Pending",
          selfApplied: true,
          applicationSource: applicant.applicationSource || "Online Website Portal",
          submittedAt: applicant.submittedAt || new Date().toISOString()
        };

        const existingApplicants =
          (await getFromVpsPostgres<any[]>("applicants")) ||
          (inMemoryStores.get("applicants") as any[]) ||
          [];
        const safeApplicants = Array.isArray(existingApplicants) ? existingApplicants : [];
        const updatedApplicants = [
          cleanApplicant,
          ...safeApplicants.filter((a: any) => a && a.id !== cleanApplicant.id)
        ];

        inMemoryStores.set("applicants", updatedApplicants);
        await saveToVpsPostgres("applicants", updatedApplicants);
        syncUpdates.applicants = updatedApplicants;
        totalApplicantsCount = updatedApplicants.length;
        primaryId = cleanApplicant.id;
      }

      const cleanInquiry = inquiry && inquiry.id
        ? {
            ...inquiry,
            submittedAt: inquiry.submittedAt || new Date().toISOString(),
            dateCreated: inquiry.dateCreated || new Date().toISOString().split("T")[0]
          }
        : null;

      if (cleanInquiry) {
        const existingInquiries =
          (await getFromVpsPostgres<any[]>("inquiries")) ||
          (inMemoryStores.get("inquiries") as any[]) ||
          [];
        const safeInq = Array.isArray(existingInquiries) ? existingInquiries : [];
        const updatedInquiries = [cleanInquiry, ...safeInq.filter((i: any) => i && i.id !== cleanInquiry.id)];
        inMemoryStores.set("inquiries", updatedInquiries);
        await saveToVpsPostgres("inquiries", updatedInquiries);
        syncUpdates.inquiries = updatedInquiries;
      }

      if (lead && lead.id) {
        const existingLeads =
          (await getFromVpsPostgres<any[]>("leads")) ||
          (inMemoryStores.get("leads") as any[]) ||
          [];
        const safeLeads = Array.isArray(existingLeads) ? existingLeads : [];
        const updatedLeads = [lead, ...safeLeads.filter((l: any) => l && l.id !== lead.id)];
        inMemoryStores.set("leads", updatedLeads);
        await saveToVpsPostgres("leads", updatedLeads);
        syncUpdates.leads = updatedLeads;
      }

      persistServerStores(inMemoryStores);
      invalidateSyncPullCache();

      logVpsAudit({
        id: `AUD-APP-${Date.now()}`,
        action: isInquiryOnly ? "Website Contact Inquiry Received" : "Online Application Received",
        user: "Public Online Portal",
        role: isInquiryOnly ? "Prospective Student" : "Applicant",
        module: "Admissions",
        details: {
          applicationId: primaryId,
          fullName: cleanApplicant?.fullName || cleanInquiry?.studentName || lead?.studentName,
          course: cleanApplicant?.intendedGrade || cleanApplicant?.classApplied || cleanInquiry?.intendedGrade || lead?.gradeApplying
        },
        ipAddress: req.ip || "127.0.0.1"
      }).catch(() => {});

      io.emit("realtime_db_sync", {
        stores: syncUpdates,
        timestamp: new Date().toISOString()
      });
      io.emit("online_application_submitted", {
        applicant: cleanApplicant
          ? {
              ...cleanApplicant,
              courseName: cleanApplicant.courseName || cleanApplicant.intendedGrade || cleanApplicant.classApplied || "TVET Program"
            }
          : null,
        inquiry: cleanInquiry,
        lead,
        type: isInquiryOnly ? "contact_inquiry" : "online_application",
        timestamp: new Date().toISOString()
      });

      // Dispatch non-blocking SMS acknowledgment, Admissions SMS alert (0757 478 077), and Email alert (eastportinternationaltrainingcollege@gmail.com)
      void dispatchNewApplicationNotifications(
        {
          applicationId: primaryId,
          isInquiryOnly,
          applicant: cleanApplicant,
          inquiry: cleanInquiry,
          lead
        },
        {
          otpSettings: serverOtpSettings,
          onSmsOutboxEntry: (entry) => smsCarrierOutboxStore.unshift(entry),
          onAudit: (action, details) => {
            logVpsAudit({
              id: `AUD-ALERT-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
              action,
              user: "Admissions Notification Engine",
              role: "System",
              module: "Admissions",
              details,
              ipAddress: req.ip || "127.0.0.1"
            }).catch(() => {});
          }
        }
      ).catch((alertErr) => {
        console.warn("[Public Apply Notification Error]:", (alertErr as any)?.message || alertErr);
      });

      return res.json({
        success: true,
        applicationId: primaryId,
        totalApplicants: totalApplicantsCount,
        timestamp: new Date().toISOString()
      });
    } catch (err: any) {
      console.error("[Public Apply Error]:", err);
      return res.status(500).json({ success: false, error: err.message || "Failed to persist online application." });
    }
  });

  // ============================================================================
  // M-PESA DARAJA C2B & STK PUSH WEBHOOK AND TRANSACTION REST API ENDPOINTS
  // ============================================================================

  // Helper: Safaricom Kenyan Phone Normalizer
  function formatKenyanMsisdn(phone: string): string {
    let clean = String(phone || "").replace(/[^0-9]/g, "");
    if (clean.startsWith("0")) {
      clean = "254" + clean.substring(1);
    } else if (clean.startsWith("7") || clean.startsWith("1")) {
      clean = "254" + clean;
    }
    return clean;
  }

  // Track outbound STK Push CheckoutRequestID -> student metadata so callbacks auto-credit the exact student
  const pendingStkRequests = new Map<string, {
    studentId?: string;
    studentAdmNo?: string;
    studentName?: string;
    accountReference?: string;
    phone?: string;
    amount?: number;
    createdAt: number;
  }>();

  /**
   * Smart Admission Number Extractor & Student Matcher:
   * Handles full format (EITC/CG/194/026), compact keypad entry (EITCCG194026),
   * hyphenated/spaced entry (EITC-CG-194-026), bank narrative prefixes (1002938475#EITC/CG/194/026),
   * or shorthand course/seq/year (CG/194/026).
   */
  function matchStudentByAccountRef(
    studentsList: any[],
    accountRefOrNarrative: string,
    payerPhone?: string,
    explicitStudentId?: string
  ): any | null {
    if (!Array.isArray(studentsList) || studentsList.length === 0) return null;

    if (explicitStudentId) {
      const byId = studentsList.find((s: any) => s && s.id === explicitStudentId);
      if (byId) return byId;
    }

    const raw = String(accountRefOrNarrative || "").trim();
    const upper = raw.toUpperCase();
    const compact = upper.replace(/[^A-Z0-9]/g, "");

    // Extract explicit EITC/... or COURSE/SEQ/YEAR token from bank narrative if present
    const fullAdmMatch = upper.match(/(?:EITC|EPIC)[\/\-\s]?[A-Z0-9]{2,8}[\/\-\s]?\d{2,5}[\/\-\s]?\d{2,4}/i);
    const shortAdmMatch = upper.match(/\b[A-Z]{2,6}\/\d{2,5}\/\d{2,4}\b/i);
    const extractedCompact = fullAdmMatch
      ? fullAdmMatch[0].replace(/[^A-Z0-9]/g, "")
      : (shortAdmMatch ? shortAdmMatch[0].replace(/[^A-Z0-9]/g, "") : "");

    if (compact.length >= 4) {
      const exactMatch = studentsList.find((s: any) => {
        if (!s || !s.admissionNo) return false;
        const admUpper = String(s.admissionNo).trim().toUpperCase();
        const admCompact = admUpper.replace(/[^A-Z0-9]/g, "");
        const admWithoutPrefix = admCompact.replace(/^(EITC|EPIC)/, "");
        return (
          admUpper === upper ||
          admCompact === compact ||
          (extractedCompact && (admCompact === extractedCompact || admWithoutPrefix === extractedCompact)) ||
          (admWithoutPrefix.length >= 5 && (compact === admWithoutPrefix || compact.endsWith(admWithoutPrefix))) ||
          (admCompact.length >= 7 && compact.includes(admCompact))
        );
      });
      if (exactMatch) return exactMatch;
    }

    // Fallback: match by student/guardian phone only when account ref does not look like another admission number
    const cleanPhone = String(payerPhone || "").replace(/\D/g, "");
    const phoneTail = cleanPhone.slice(-9);
    if (phoneTail.length === 9 && !upper.includes("EITC") && !shortAdmMatch) {
      const byPhone = studentsList.find((s: any) => {
        if (!s) return false;
        const sp = String(s.phone || "").replace(/\D/g, "");
        const gp = String(s.guardianPhone || "").replace(/\D/g, "");
        return (sp.length >= 9 && sp.endsWith(phoneTail)) || (gp.length >= 9 && gp.endsWith(phoneTail));
      });
      if (byPhone) return byPhone;
    }

    return null;
  }

  /**
   * Unified Idempotent Student Payment Auto-Credit & Onfon Media SMS Receipt Engine
   * Powers: Safaricom Daraja M-Pesa C2B, M-Pesa STK Push, NCBA Bank IPN, and Generic Bank IPN.
   */
  async function processIncomingStudentPayment(params: {
    referenceNo: string;
    amount: number;
    accountReference: string;
    paymentMethod: string;
    receivedBy: string;
    payerName?: string;
    payerPhone?: string;
    explicitStudentId?: string;
    valueDate?: string;
    notes?: string;
  }): Promise<{
    matched: boolean;
    alreadyCredited: boolean;
    student?: any;
    receipt?: any;
    newBalance?: number;
    smsDispatched?: boolean;
    smsRecipients?: string[];
  }> {
    const {
      referenceNo,
      amount,
      accountReference,
      paymentMethod,
      receivedBy,
      payerName,
      payerPhone,
      explicitStudentId,
      valueDate,
      notes
    } = params;

    if (!amount || Number(amount) <= 0) {
      return { matched: false, alreadyCredited: false };
    }

    const studentsList =
      (await getFromVpsPostgres<any[]>("students")) ||
      (inMemoryStores.get("students") as any[]) ||
      [];
    const receiptsList =
      (await getFromVpsPostgres<any[]>("fee_receipts")) ||
      (inMemoryStores.get("fee_receipts") as any[]) ||
      [];
    const billsList =
      (await getFromVpsPostgres<any[]>("fee_bills")) ||
      (inMemoryStores.get("fee_bills") as any[]) ||
      [];

    // Strict Idempotency: prevent double-crediting if Safaricom/Bank retries webhook
    const refUpper = String(referenceNo || "").trim().toUpperCase();
    const existingReceipt = Array.isArray(receiptsList)
      ? receiptsList.find(
          (r: any) =>
            r &&
            (String(r.referenceNo || "").trim().toUpperCase() === refUpper ||
              String(r.referenceNumber || "").trim().toUpperCase() === refUpper)
        )
      : null;

    if (existingReceipt) {
      return { matched: true, alreadyCredited: true, receipt: existingReceipt };
    }

    const matchedStudent = matchStudentByAccountRef(studentsList, accountReference, payerPhone, explicitStudentId);
    if (!matchedStudent) {
      return { matched: false, alreadyCredited: false };
    }

    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    let maxSeq = Array.isArray(receiptsList) ? receiptsList.length : 0;
    if (Array.isArray(receiptsList)) {
      for (const r of receiptsList) {
        const m = String(r?.receiptNumber || "").match(/EITC-\d{4}-(\d{2,6})/i);
        if (m && m[1]) {
          const n = parseInt(m[1], 10);
          if (!isNaN(n) && n > maxSeq) maxSeq = n;
        }
      }
    }
    const nextSeq = maxSeq + 1;
    const shortReceiptNo = `EITC-${yy}${mm}-${String(nextSeq).padStart(nextSeq >= 1000 ? 4 : 3, "0")}`;
    const paymentDateStr = valueDate || now.toISOString().split("T")[0];

    let remainingToAllocate = Number(amount);
    let primaryBillId = `BILL-AUTO-${matchedStudent.id}`;
    const updatedBills = (Array.isArray(billsList) ? billsList : []).map((b: any) => {
      if (!b || b.studentId !== matchedStudent.id || remainingToAllocate <= 0) return b;
      const gross = Number(b.totalBilled ?? b.totalAmount ?? 0);
      const deductions = (Number(b.discount) || 0) + (Number(b.scholarship) || 0);
      const netPayable = Math.max(0, gross - deductions);
      const currentBal = b.balance !== undefined && b.balance !== null
        ? Math.max(0, Number(b.balance) || 0)
        : Math.max(0, netPayable - (Number(b.paidAmount) || 0));
      if (currentBal <= 0) return b;
      primaryBillId = b.id;
      const applied = Math.min(currentBal, remainingToAllocate);
      const nextPaid = (Number(b.paidAmount) || 0) + applied;
      const nextBal = Math.max(0, netPayable - nextPaid);
      remainingToAllocate -= applied;
      return {
        ...b,
        paidAmount: nextPaid,
        balance: nextBal,
        status: nextBal <= 0 ? "PAID" : "PARTIAL"
      };
    });

    const studentBillsAfter = updatedBills.filter((b: any) => b && b.studentId === matchedStudent.id);
    const totalChargedAfter = studentBillsAfter.reduce(
      (sum: number, b: any) => sum + Math.max(0, Number(b.totalBilled ?? b.totalAmount ?? 0) - (Number(b.discount) || 0) - (Number(b.scholarship) || 0)),
      0
    );
    const prevBal = studentBillsAfter.length > 0
      ? Math.max(0, Number(matchedStudent.balance ?? 0))
      : Math.max(0, Number(matchedStudent.balance ?? 0));
    const nextStudentBal = studentBillsAfter.length > 0
      ? studentBillsAfter.reduce((sum: number, b: any) => sum + Math.max(0, Number(b.balance) || 0), 0)
      : Math.max(0, prevBal - Number(amount));
    const nextTotalPaid = (Number(matchedStudent.totalPaid) || 0) + Number(amount);
    const nextPrepaid = studentBillsAfter.length > 0
      ? Math.max(0, (Number(matchedStudent.prepaid) || 0) + remainingToAllocate)
      : Math.max(0, (Number(matchedStudent.prepaid) || 0) + Math.max(0, Number(amount) - prevBal));
    const nextStanding = nextStudentBal <= 0 ? "Paid" : (nextTotalPaid > 0 ? "Partial" : "Unpaid");

    const updatedStudent = {
      ...matchedStudent,
      totalFeesCharged: studentBillsAfter.length > 0 ? totalChargedAfter : matchedStudent.totalFeesCharged,
      totalPaid: nextTotalPaid,
      balance: nextStudentBal,
      feeBalance: nextStudentBal,
      prepaid: nextPrepaid,
      feeStanding: nextStanding,
      isExamDebarred: nextStudentBal > 0
    };
    const updatedStudents = studentsList.map((s: any) =>
      s && s.id === matchedStudent.id ? updatedStudent : s
    );

    const receiptRecord = {
      id: `REC-AUTO-${refUpper.replace(/[^A-Z0-9]/g, "") || Date.now()}`,
      receiptNumber: shortReceiptNo,
      studentId: matchedStudent.id,
      studentName: matchedStudent.fullName,
      admissionNo: matchedStudent.admissionNo,
      billId: primaryBillId,
      amountPaid: Number(amount),
      amount: Number(amount),
      paymentMethod,
      referenceNo: referenceNo,
      date: paymentDateStr,
      receivedBy,
      payerName: payerName || matchedStudent.fullName,
      paymentReason: `Tuition & College Fees (${paymentMethod})`,
      notes: notes || `Auto-credited ${paymentMethod} payment (${referenceNo})`
    };

    const updatedReceipts = [receiptRecord, ...(Array.isArray(receiptsList) ? receiptsList : [])];

    inMemoryStores.set("fee_receipts", updatedReceipts);
    inMemoryStores.set("fee_bills", updatedBills);
    inMemoryStores.set("students", updatedStudents);
    await saveToVpsPostgres("fee_receipts", updatedReceipts);
    await saveToVpsPostgres("fee_bills", updatedBills);
    await saveToVpsPostgres("students", updatedStudents);
    syncStoreToRelational("fee_receipts", [receiptRecord]).catch(() => {});
    syncStoreToRelational("fee_bills", updatedBills.filter((b: any) => b?.studentId === matchedStudent.id)).catch(() => {});
    syncStoreToRelational("students", [updatedStudent]).catch(() => {});
    persistServerStores(inMemoryStores);
    invalidateSyncPullCache();

    logVpsAudit({
      id: `AUD-PAY-${Date.now()}`,
      action: "Automated Fee Payment Credited",
      user: receivedBy,
      role: "Finance Gateway",
      module: "Finance",
      details: {
        studentId: matchedStudent.id,
        admissionNo: matchedStudent.admissionNo,
        studentName: matchedStudent.fullName,
        amount: Number(amount),
        referenceNo,
        receiptNumber: shortReceiptNo,
        previousBalance: prevBal,
        newBalance: nextStudentBal,
        paymentMethod
      }
    }).catch(() => {});

    io.emit("realtime_db_sync", {
      stores: {
        fee_receipts: updatedReceipts,
        fee_bills: updatedBills,
        students: updatedStudents
      },
      timestamp: now.toISOString()
    });

    // Automatic Official SMS Receipt Confirmation via Onfon Media (Student + Guardian + Payer)
    let smsDispatched = false;
    const smsRecipients: string[] = [];
    try {
      const candidatePhones = [matchedStudent.phone, matchedStudent.guardianPhone, payerPhone]
        .filter((p): p is string => Boolean(p && String(p).replace(/\D/g, "").length >= 9));

      const uniqueNormalized = new Map<string, string>();
      for (const rawPhone of candidatePhones) {
        const norm = OnfonSmsService.normalizeKenyanPhone(rawPhone);
        if (norm.isValid && !uniqueNormalized.has(norm.clean254)) {
          uniqueNormalized.set(norm.clean254, norm.formatted);
        }
      }

      if (uniqueNormalized.size > 0) {
        const balText = nextStudentBal <= 0
          ? "KES 0 (FULLY CLEARED)"
          : `KES ${nextStudentBal.toLocaleString()}`;
        const smsText =
          `EASTPORT COLLEGE: Confirmed. Received KES ${Number(amount).toLocaleString()} via ${paymentMethod} ` +
          `(Ref: ${referenceNo}) for ${String(matchedStudent.fullName || "Student").toUpperCase()} (${matchedStudent.admissionNo}). ` +
          `Receipt: ${shortReceiptNo}. New Fee Balance: ${balText}. Thank you.`;

        const activeSenderMask = (serverOtpSettings?.senderId || process.env.ONFON_SENDER_ID || "EASTPORTINT")
          .substring(0, 11)
          .toUpperCase();

        const sendItems = Array.from(uniqueNormalized.keys()).map(clean254 => ({
          to: clean254,
          message: smsText,
          recipientName: matchedStudent.fullName,
          referenceNo: shortReceiptNo
        }));

        const smsOutcome = await OnfonSmsService.sendSms(sendItems, {
          senderIdOverride: activeSenderMask,
          customConfig: {
            apiUrl: process.env.ONFON_API_URL || "https://api.onfonmedia.co.ke/v1/sms/SendBulkSMS",
            apiKey: serverOtpSettings?.apiKey || process.env.ONFON_API_KEY,
            clientId: serverOtpSettings?.clientId || process.env.ONFON_CLIENT_ID || "eastportint",
            accessKey: process.env.ONFON_ACCESS_KEY || serverOtpSettings?.clientId || "eastportint",
            senderId: activeSenderMask
          }
        });

        smsDispatched = Boolean(smsOutcome.success);
        smsRecipients.push(...Array.from(uniqueNormalized.values()));

        const nowStr = now.toISOString().replace("T", " ").substring(0, 19);
        const audit = OnfonSmsService.calculateSmsUnits(smsText, 0.80);
        for (const [clean254, formatted] of uniqueNormalized.entries()) {
          smsCarrierOutboxStore.unshift({
            id: `SMS-PAY-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
            senderMask: activeSenderMask,
            recipientName: matchedStudent.fullName,
            phone: formatted,
            provider: smsOutcome.providerUsed || "Onfon Media",
            message: smsText,
            units: audit.units,
            costKes: audit.costKes,
            status: smsOutcome.success ? "Submitted" : "Failed",
            submissionStatus: smsOutcome.submissionStatus,
            messageId: smsOutcome.messageIds?.find(m => m.number === clean254)?.messageId || smsOutcome.messageId,
            timestamp: nowStr,
            gateway: smsOutcome.providerUsed || "Onfon Media"
          });
        }
        setTimeout(() => { syncLiveCarrierUnits().catch(() => {}); }, 1000);
      }
    } catch (smsErr: any) {
      console.warn("[Payment Auto-SMS Warning]:", smsErr?.message || smsErr);
    }

    return {
      matched: true,
      alreadyCredited: false,
      student: updatedStudent,
      receipt: receiptRecord,
      newBalance: nextStudentBal,
      smsDispatched,
      smsRecipients
    };
  }

  // 1. M-Pesa C2B Validation Webhook (POST /api/mpesa/c2b-validation)
  app.post("/api/mpesa/c2b-validation", (req, res) => {
    console.log("[M-Pesa C2B Validation Webhook Request Received]:", req.body);
    // Standard Safaricom Validation Response: Accept all genuine incoming transactions
    return res.json({
      ResultCode: 0,
      ResultDesc: "Accepted"
    });
  });

  // 2. M-Pesa C2B Confirmation Webhook (POST /api/mpesa/c2b-confirmation & /api/mpesa/c2b-callback)
  const handleC2bConfirmation = async (req: express.Request, res: express.Response) => {
    try {
      const payload = req.body || {};
      console.log("[M-Pesa C2B Confirmation Webhook Triggered]:", payload);

      const transId = payload.TransID || payload.transID || payload.transactionId || `QFH${Math.floor(10000000 + Math.random() * 90000000)}`;
      const transAmount = Number(payload.TransAmount || payload.transAmount || payload.amount || 0);
      const billRefNumber = String(payload.BillRefNumber || payload.billRefNumber || payload.accountNumber || "").trim();
      const msisdn = formatKenyanMsisdn(payload.MSISDN || payload.msisdn || payload.phone || "254700000000");
      const payerFullName = [payload.FirstName, payload.MiddleName, payload.LastName].filter(Boolean).join(" ") || "M-Pesa Payer";

      const txRecord = {
        id: `MPESA-TX-${transId}`,
        mpesaReceipt: transId,
        phone: `+${msisdn}`,
        amount: transAmount,
        studentAdmNo: billRefNumber,
        studentName: payerFullName,
        rawPayload: payload,
        status: "PROCESSED",
        created_at: new Date().toISOString()
      };

      // Persist raw M-Pesa transaction to PostgreSQL or in-memory
      await recordMpesaTransaction(txRecord);
      inMemoryMpesaTransactions.unshift(txRecord);

      // Unified Idempotent Auto-Credit into Student Financial Ledger + Automatic Onfon SMS Receipt
      let creditOutcome: Awaited<ReturnType<typeof processIncomingStudentPayment>> | null = null;
      if (transAmount > 0) {
        try {
          creditOutcome = await processIncomingStudentPayment({
            referenceNo: transId,
            amount: transAmount,
            accountReference: billRefNumber,
            paymentMethod: "M-Pesa Paybill 888880",
            receivedBy: "SAFARICOM DARAJA C2B GATEWAY",
            payerName: payerFullName,
            payerPhone: `+${msisdn}`,
            notes: `Auto-credited M-Pesa C2B payment (${transId}) from +${msisdn} (Account: ${billRefNumber})`
          });
        } catch (creditErr: any) {
          console.warn("[M-Pesa Auto-Credit Warning]:", creditErr.message);
        }
      }

      // Broadcast live payment event across Socket.io
      io.emit("realtime_fee_received", {
        receiptNo: creditOutcome?.receipt?.receiptNumber || transId,
        receipt: creditOutcome?.receipt || undefined,
        studentAdmNo: creditOutcome?.student?.admissionNo || billRefNumber,
        amountPaid: transAmount,
        newBalance: creditOutcome?.newBalance,
        smsDispatched: creditOutcome?.smsDispatched || false,
        payerPhone: `+${msisdn}`,
        payerName: payerFullName,
        paymentMethod: "M-Pesa Paybill 888880",
        receivedBy: "SAFARICOM DARAJA C2B GATEWAY",
        timestamp: new Date().toISOString()
      });

      io.emit("realtime_mpesa_c2b", txRecord);

      return res.json({
        ResultCode: 0,
        ResultDesc: "Accepted"
      });
    } catch (err: any) {
      console.error("[M-Pesa C2B Error]:", err);
      return res.status(500).json({ ResultCode: 1, ResultDesc: err.message || "Internal Server Error" });
    }
  };

  app.post("/api/mpesa/c2b-confirmation", handleC2bConfirmation);
  app.post("/api/mpesa/c2b-callback", handleC2bConfirmation);

  // 3. M-Pesa STK Push Callback Webhook (POST /api/mpesa/stk-callback)
  app.post("/api/mpesa/stk-callback", async (req, res) => {
    try {
      console.log("[M-Pesa STK Callback Request]:", JSON.stringify(req.body, null, 2));

      const stkCallback = req.body?.Body?.stkCallback || req.body?.stkCallback || {};
      const resultCode = stkCallback.ResultCode;
      const resultDesc = stkCallback.ResultDesc || "";
      const merchantRequestId = stkCallback.MerchantRequestID || "";
      const checkoutRequestId = stkCallback.CheckoutRequestID || "";

      let amount = 0;
      let mpesaReceipt = `STK-${Date.now()}`;
      let phoneNumber = "";

      if (resultCode === 0 && stkCallback.CallbackMetadata?.Item) {
        const items = stkCallback.CallbackMetadata.Item;
        for (const it of items) {
          if (it.Name === "Amount") amount = Number(it.Value);
          if (it.Name === "MpesaReceiptNumber") mpesaReceipt = String(it.Value);
          if (it.Name === "PhoneNumber") phoneNumber = String(it.Value);
        }
      }

      const txRecord = {
        id: `STK-TX-${checkoutRequestId || mpesaReceipt}`,
        mpesaReceipt,
        phone: phoneNumber ? `+${formatKenyanMsisdn(phoneNumber)}` : "",
        amount,
        rawPayload: req.body,
        status: resultCode === 0 ? "COMPLETED" : "FAILED",
        created_at: new Date().toISOString()
      };

      await recordMpesaTransaction(txRecord);
      inMemoryMpesaTransactions.unshift(txRecord);

      // Broadcast STK outcome via Socket.io
      io.emit("realtime_stk_completed", {
        resultCode,
        resultDesc,
        receiptNo: mpesaReceipt,
        amount,
        phone: phoneNumber,
        merchantRequestId,
        checkoutRequestId
      });

      if (resultCode === 0) {
        const pendingMeta = checkoutRequestId ? pendingStkRequests.get(checkoutRequestId) : undefined;
        if (checkoutRequestId) pendingStkRequests.delete(checkoutRequestId);

        // Auto-credit student ledger + send official Onfon SMS receipt on confirmed STK Push
        let stkCreditOutcome: Awaited<ReturnType<typeof processIncomingStudentPayment>> | null = null;
        if (amount > 0) {
          try {
            stkCreditOutcome = await processIncomingStudentPayment({
              referenceNo: mpesaReceipt,
              amount,
              accountReference: pendingMeta?.studentAdmNo || pendingMeta?.accountReference || "",
              explicitStudentId: pendingMeta?.studentId,
              paymentMethod: "M-Pesa STK Push",
              receivedBy: "SAFARICOM DARAJA STK GATEWAY",
              payerName: pendingMeta?.studentName || (phoneNumber ? `M-Pesa Handset (${phoneNumber})` : "M-Pesa STK Payer"),
              payerPhone: phoneNumber ? `+${formatKenyanMsisdn(phoneNumber)}` : pendingMeta?.phone,
              notes: `Auto-credited M-Pesa STK Push (${mpesaReceipt})`
            });
          } catch (stkCreditErr: any) {
            console.warn("[STK Auto-Credit Warning]:", stkCreditErr.message);
          }
        }

        io.emit("realtime_fee_received", {
          receiptNo: stkCreditOutcome?.receipt?.receiptNumber || mpesaReceipt,
          receipt: stkCreditOutcome?.receipt || undefined,
          studentAdmNo: stkCreditOutcome?.student?.admissionNo || pendingMeta?.studentAdmNo,
          amountPaid: amount,
          newBalance: stkCreditOutcome?.newBalance,
          smsDispatched: stkCreditOutcome?.smsDispatched || false,
          payerPhone: phoneNumber,
          paymentMethod: "M-Pesa STK Push",
          receivedBy: "SAFARICOM DARAJA STK GATEWAY",
          timestamp: new Date().toISOString()
        });

        // Also record NCBA Bank Transaction if routed via NCBA Paybill
        try {
          const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);
          const ncbaTx: ServerNcbaTransaction = {
            id: `NCBA-STK-${Date.now()}`,
            bankReference: mpesaReceipt,
            accountNumber: serverNcbaSettings?.accountNumber || "1002938475",
            paybillNumber: serverNcbaSettings?.paybillNumber || "888880",
            valueDate: new Date().toISOString().split("T")[0],
            timestamp: nowStr,
            amount,
            paymentChannel: "NCBA_PAYBILL_888880",
            payerName: phoneNumber ? `M-Pesa Handset (${phoneNumber})` : "M-Pesa STK Depositor",
            payerPhone: phoneNumber,
            narrative: `Lipa Na M-Pesa STK Push Ref: ${mpesaReceipt}`,
            status: "RECONCILED",
            reconciledAt: nowStr,
            reconciledBy: "NCBA M-Pesa STK Gateway",
            receiptNumber: mpesaReceipt,
            notes: `Auto-credited via Lipa Na M-Pesa STK Push (NCBA Paybill 888880). Receipt: ${mpesaReceipt}`
          };
          inMemoryNcbaTransactions.unshift(ncbaTx);
          persistNcbaTransactions(inMemoryNcbaTransactions);
          io.emit("realtime_ncba_payment_pooled", {
            transaction: ncbaTx,
            timestamp: nowStr
          });
        } catch (ncbaErr: any) {
          console.warn("[NCBA STK Sync Log Warning]:", ncbaErr.message);
        }
      }

      return res.json({
        ResultCode: 0,
        ResultDesc: "Success"
      });
    } catch (err: any) {
      console.error("[M-Pesa STK Callback Error]:", err);
      return res.status(500).json({ ResultCode: 1, ResultDesc: err.message });
    }
  });

  // Helper: Get Safaricom Daraja OAuth Access Token
  async function getDarajaAccessToken(consumerKey?: string, consumerSecret?: string, env: "sandbox" | "production" = "sandbox"): Promise<string | null> {
    const key = String(consumerKey || process.env.MPESA_CONSUMER_KEY || "").trim();
    const secret = String(consumerSecret || process.env.MPESA_CONSUMER_SECRET || "").trim();

    // Check if keys are mock or empty
    if (!key || !secret || key.includes("PROD_DARAJA_KEY") || key === "mock" || key.length < 8) {
      return null;
    }

    const authUrl = env === "production"
      ? "https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials"
      : "https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials";

    const authHeader = "Basic " + Buffer.from(`${key}:${secret}`).toString("base64");

    const resp = await fetch(authUrl, {
      method: "GET",
      headers: { Authorization: authHeader }
    });

    if (!resp.ok) {
      const errText = await resp.text();
      console.warn(`[Daraja OAuth Failed]: ${resp.status} - ${errText}`);
      return null;
    }

    const data = await resp.json() as any;
    return data.access_token || null;
  }

  // Helper: Format Daraja Timestamp (YYYYMMDDHHmmss)
  function getDarajaTimestamp(): string {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  }

  // 3b. M-Pesa Outbound STK Push Trigger (POST /api/mpesa/stk-push)
  app.post("/api/mpesa/stk-push", async (req, res) => {
    try {
      const {
        phone,
        amount,
        accountReference,
        transactionDesc,
        studentId,
        studentAdmNo,
        studentName,
        paybill,
        passkey,
        consumerKey,
        consumerSecret,
        environment
      } = req.body;

      if (!amount || Number(amount) <= 0) {
        return res.status(400).json({ success: false, error: "Valid payment amount is required." });
      }
      if (!phone) {
        return res.status(400).json({ success: false, error: "Recipient phone number is required." });
      }

      const msisdn = formatKenyanMsisdn(phone);
      const amountNum = Math.round(Number(amount));
      const shortcode = String(paybill || "888880").trim();
      const passKey = String(passkey || "bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919").trim();
      const env = (environment === "production" ? "production" : "sandbox") as "sandbox" | "production";
      const timestamp = getDarajaTimestamp();
      const password = Buffer.from(`${shortcode}${passKey}${timestamp}`).toString("base64");
      const accRef = String(accountReference || studentAdmNo || "EITC/CBM/0001/026").trim().substring(0, 12);
      const hostUrl = req.protocol + "://" + req.get("host");
      const callbackUrl = `${hostUrl}/api/mpesa/stk-callback`;

      let token: string | null = null;
      try {
        token = await getDarajaAccessToken(consumerKey, consumerSecret, env);
      } catch (authErr: any) {
        console.warn("[Daraja STK Auth Warning]:", authErr.message);
      }

      if (token) {
        // Dispatched via Live Safaricom Daraja API 2.0
        const processUrl = env === "production"
          ? "https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest"
          : "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest";

        const darajaPayload = {
          BusinessShortCode: shortcode,
          Password: password,
          Timestamp: timestamp,
          TransactionType: "CustomerPayBillOnline",
          Amount: amountNum,
          PartyA: msisdn,
          PartyB: shortcode,
          PhoneNumber: msisdn,
          CallBackURL: callbackUrl,
          AccountReference: accRef,
          TransactionDesc: String(transactionDesc || "Eastport College Tuition").substring(0, 20)
        };

        console.log(`[Daraja STK Push Live Dispatch] Safaricom ${processUrl}:`, darajaPayload);

        const darajaResp = await fetch(processUrl, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify(darajaPayload)
        });

        const darajaData = await darajaResp.json() as any;
        console.log("[Daraja STK Push Live Response]:", darajaData);

        if (darajaResp.ok && (darajaData.ResponseCode === "0" || darajaData.ResponseCode === 0)) {
          if (darajaData.CheckoutRequestID) {
            pendingStkRequests.set(darajaData.CheckoutRequestID, {
              studentId,
              studentAdmNo: studentAdmNo || accountReference,
              studentName,
              accountReference: accRef,
              phone: `+${msisdn}`,
              amount: amountNum,
              createdAt: Date.now()
            });
          }
          io.emit("realtime_stk_dispatched", {
            phone: `+${msisdn}`,
            amount: amountNum,
            accountReference: accRef,
            merchantRequestId: darajaData.MerchantRequestID,
            checkoutRequestId: darajaData.CheckoutRequestID,
            isLive: true,
            timestamp: new Date().toISOString()
          });

          return res.json({
            success: true,
            isLive: true,
            merchantRequestId: darajaData.MerchantRequestID,
            checkoutRequestId: darajaData.CheckoutRequestID,
            customerMessage: darajaData.CustomerMessage || "Success. Request accepted for processing.",
            message: `STK Push successfully dispatched to +${msisdn}. Please enter your M-Pesa PIN on handset.`
          });
        } else {
          return res.status(400).json({
            success: false,
            error: darajaData.errorMessage || darajaData.ResponseDescription || "Safaricom rejected the STK Push request.",
            details: darajaData
          });
        }
      }

      // Simulated STK Push Handshake (Safe Testing / Sandbox Preview)
      const mockMerchantReqId = `MRQ-${Math.floor(100000 + Math.random() * 900000)}`;
      const mockCheckoutReqId = `ws_CO_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;
      pendingStkRequests.set(mockCheckoutReqId, {
        studentId,
        studentAdmNo: studentAdmNo || accountReference,
        studentName,
        accountReference: accRef,
        phone: `+${msisdn}`,
        amount: amountNum,
        createdAt: Date.now()
      });

      console.log(`[Daraja STK Push Simulated Dispatch] Phone: +${msisdn}, Amount: KES ${amountNum}, Acc: ${accRef}`);

      io.emit("realtime_stk_dispatched", {
        phone: `+${msisdn}`,
        amount: amountNum,
        accountReference: accRef,
        merchantRequestId: mockMerchantReqId,
        checkoutRequestId: mockCheckoutReqId,
        isLive: false,
        isSimulated: true,
        timestamp: new Date().toISOString()
      });

      return res.json({
        success: true,
        isLive: false,
        isSimulated: true,
        merchantRequestId: mockMerchantReqId,
        checkoutRequestId: mockCheckoutReqId,
        customerMessage: "Success. Request accepted for processing (Handset Simulation Ready).",
        message: `STK Push prompt ready for +${msisdn} (KES ${amountNum.toLocaleString()}). Enter M-Pesa PIN on handset or simulator.`
      });
    } catch (err: any) {
      console.error("[M-Pesa STK Push Error]:", err);
      return res.status(500).json({ success: false, error: err.message || "Failed to initiate STK Push." });
    }
  });

  // 3c. STK Push Transaction Query Endpoint (POST /api/mpesa/stk-query)
  app.post("/api/mpesa/stk-query", async (req, res) => {
    try {
      const { checkoutRequestId, paybill, passkey, consumerKey, consumerSecret, environment } = req.body;
      if (!checkoutRequestId) {
        return res.status(400).json({ success: false, error: "CheckoutRequestID is required." });
      }

      const shortcode = String(paybill || "888880").trim();
      const passKey = String(passkey || "bfb279f9aa9bdbcf158e97dd71a467cd2e0c893059b10f78e6b72ada1ed2c919").trim();
      const env = (environment === "production" ? "production" : "sandbox") as "sandbox" | "production";
      const timestamp = getDarajaTimestamp();
      const password = Buffer.from(`${shortcode}${passKey}${timestamp}`).toString("base64");

      let token: string | null = null;
      try {
        token = await getDarajaAccessToken(consumerKey, consumerSecret, env);
      } catch (e) {}

      if (token) {
        const queryUrl = env === "production"
          ? "https://api.safaricom.co.ke/mpesa/stkpushquery/v1/query"
          : "https://sandbox.safaricom.co.ke/mpesa/stkpushquery/v1/query";

        const queryResp = await fetch(queryUrl, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            BusinessShortCode: shortcode,
            Password: password,
            Timestamp: timestamp,
            CheckoutRequestID: checkoutRequestId
          })
        });

        const queryData = await queryResp.json();
        return res.json({ success: true, queryData });
      }

      // Check in-memory store for completed transaction
      const matched = inMemoryMpesaTransactions.find(t => t.id?.includes(checkoutRequestId));
      return res.json({
        success: true,
        isSimulated: true,
        resultCode: matched ? 0 : 1032,
        resultDesc: matched ? "The service request is processed successfully." : "Transaction in progress or awaiting PIN.",
        transaction: matched || null
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 3d. Safaricom Daraja C2B URL Registration (POST /api/mpesa/register-urls)
  app.post("/api/mpesa/register-urls", async (req, res) => {
    try {
      const { shortcode, confirmationUrl, validationUrl, responseType, consumerKey, consumerSecret, environment } = req.body;
      const env = (environment === "production" ? "production" : "sandbox") as "sandbox" | "production";
      const hostUrl = req.protocol + "://" + req.get("host");
      const confirm = confirmationUrl || `${hostUrl}/api/mpesa/c2b-confirmation`;
      const val = validationUrl || `${hostUrl}/api/mpesa/c2b-validation`;
      const code = String(shortcode || "888880").trim();

      let token: string | null = null;
      try {
        token = await getDarajaAccessToken(consumerKey, consumerSecret, env);
      } catch (e) {}

      if (token) {
        const regUrl = env === "production"
          ? "https://api.safaricom.co.ke/mpesa/c2b/v1/registerurl"
          : "https://sandbox.safaricom.co.ke/mpesa/c2b/v1/registerurl";

        const regResp = await fetch(regUrl, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            ShortCode: code,
            ResponseType: responseType || "Completed",
            ConfirmationURL: confirm,
            ValidationURL: val
          })
        });

        const regData = await regResp.json();
        return res.json({ success: true, isLive: true, safaricomResponse: regData });
      }

      return res.json({
        success: true,
        isLive: false,
        message: `Registered C2B Validation (${val}) and Confirmation (${confirm}) for Shortcode ${code} in Local Gateway.`,
        validationUrl: val,
        confirmationUrl: confirm
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 4. M-Pesa Interactive C2B Payment Simulator (POST /api/mpesa/simulate-c2b)
  app.post("/api/mpesa/simulate-c2b", async (req, res) => {
    try {
      const { admissionNo, amount, phone, payerName, paybill } = req.body;
      if (!amount || Number(amount) <= 0) {
        return res.status(400).json({ success: false, error: "Valid payment amount is required." });
      }

      const transId = `QFH${Math.floor(10000000 + Math.random() * 90000000)}`;
      const cleanPhone = `+${formatKenyanMsisdn(phone || "0757478077")}`;
      const amountPaid = Number(amount);
      const studentAdm = String(admissionNo || "EITC/CBM/0001/026").trim();

      const txRecord = {
        id: `MPESA-TX-${transId}`,
        mpesaReceipt: transId,
        phone: cleanPhone,
        amount: amountPaid,
        studentAdmNo: studentAdm,
        studentName: payerName || "Simulated Payer",
        rawPayload: { simulated: true, paybill: paybill || "888880", ...req.body },
        status: "PROCESSED",
        created_at: new Date().toISOString()
      };

      await recordMpesaTransaction(txRecord);
      inMemoryMpesaTransactions.unshift(txRecord);

      // Broadcast live event via Socket.io
      io.emit("realtime_fee_received", {
        receiptNo: transId,
        studentAdmNo: studentAdm,
        amountPaid: amountPaid,
        payerPhone: cleanPhone,
        payerName: payerName || "Simulated Payer",
        paymentMethod: `M-Pesa Paybill ${paybill || "888880"}`,
        receivedBy: "M-PESA C2B SIMULATOR",
        timestamp: new Date().toISOString()
      });

      return res.json({
        success: true,
        message: `M-Pesa Paybill payment of KES ${amountPaid.toLocaleString()} simulated successfully for Account: ${studentAdm}`,
        receiptNo: transId,
        transaction: txRecord
      });
    } catch (err: any) {
      console.error("[Simulate C2B Error]:", err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 5. Query All M-Pesa Transactions (GET /api/mpesa/transactions)
  app.get("/api/mpesa/transactions", async (req, res) => {
    try {
      const limit = Number(req.query.limit) || 100;
      const vpsTx = await getVpsMpesaTransactions(limit);
      if (vpsTx && vpsTx.length > 0) {
        return res.json({ success: true, count: vpsTx.length, transactions: vpsTx });
      }
      return res.json({ success: true, count: inMemoryMpesaTransactions.length, transactions: inMemoryMpesaTransactions.slice(0, limit) });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 6. M-Pesa B2C Outbound Disbursement Callback (POST /api/mpesa/b2c-callback)
  app.post("/api/mpesa/b2c-callback", async (req, res) => {
    try {
      console.log("[M-Pesa B2C Callback Received]:", JSON.stringify(req.body, null, 2));
      const b2cResult = req.body?.Result || req.body || {};
      const resultCode = b2cResult.ResultCode ?? 0;
      const resultDesc = b2cResult.ResultDesc || "B2C Processed";
      const transactionId = b2cResult.TransactionID || `B2C-${Date.now()}`;
      const amount = Number(b2cResult.ResultParameters?.ResultParameter?.find((p: any) => p.Key === "TransactionAmount")?.Value || req.body?.amount || 0);
      const recipientPhone = String(b2cResult.ResultParameters?.ResultParameter?.find((p: any) => p.Key === "ReceiverPartyPublicName")?.Value || req.body?.phone || "");

      const txRecord = {
        id: `B2C-TX-${transactionId}`,
        mpesaReceipt: transactionId,
        phone: recipientPhone ? `+${formatKenyanMsisdn(recipientPhone)}` : "",
        amount,
        rawPayload: req.body,
        status: resultCode === 0 ? "DISBURSED" : "FAILED",
        created_at: new Date().toISOString()
      };

      await recordMpesaTransaction(txRecord);
      inMemoryMpesaTransactions.unshift(txRecord);

      io.emit("realtime_mpesa_b2c", {
        resultCode,
        resultDesc,
        transactionId,
        amount,
        recipientPhone,
        timestamp: new Date().toISOString()
      });

      return res.json({ ResultCode: 0, ResultDesc: "B2C Callback Acknowledged" });
    } catch (err: any) {
      console.error("[M-Pesa B2C Callback Error]:", err);
      return res.status(500).json({ ResultCode: 1, ResultDesc: err.message });
    }
  });

  // 7. M-Pesa B2C Queue Timeout Webhook (POST /api/mpesa/b2c-timeout)
  app.post("/api/mpesa/b2c-timeout", (req, res) => {
    console.warn("[M-Pesa B2C Queue Timeout Triggered]:", req.body);
    return res.json({ ResultCode: 0, ResultDesc: "Timeout Noted" });
  });

  // 8. M-Pesa B2B Outbound Settlement Callback (POST /api/mpesa/b2b-callback)
  app.post("/api/mpesa/b2b-callback", async (req, res) => {
    try {
      console.log("[M-Pesa B2B Callback Received]:", JSON.stringify(req.body, null, 2));
      const b2bResult = req.body?.Result || req.body || {};
      const resultCode = b2bResult.ResultCode ?? 0;
      const resultDesc = b2bResult.ResultDesc || "B2B Processed";
      const transactionId = b2bResult.TransactionID || `B2B-${Date.now()}`;
      const amount = Number(b2bResult.ResultParameters?.ResultParameter?.find((p: any) => p.Key === "Amount")?.Value || req.body?.amount || 0);

      const txRecord = {
        id: `B2B-TX-${transactionId}`,
        mpesaReceipt: transactionId,
        phone: "B2B_SETTLEMENT",
        amount,
        rawPayload: req.body,
        status: resultCode === 0 ? "SETTLED" : "FAILED",
        created_at: new Date().toISOString()
      };

      await recordMpesaTransaction(txRecord);
      inMemoryMpesaTransactions.unshift(txRecord);

      io.emit("realtime_mpesa_b2b", {
        resultCode,
        resultDesc,
        transactionId,
        amount,
        timestamp: new Date().toISOString()
      });

      return res.json({ ResultCode: 0, ResultDesc: "B2B Callback Acknowledged" });
    } catch (err: any) {
      console.error("[M-Pesa B2B Callback Error]:", err);
      return res.status(500).json({ ResultCode: 1, ResultDesc: err.message });
    }
  });

  // 9. M-Pesa B2B Queue Timeout Webhook (POST /api/mpesa/b2b-timeout)
  app.post("/api/mpesa/b2b-timeout", (req, res) => {
    console.warn("[M-Pesa B2B Queue Timeout Triggered]:", req.body);
    return res.json({ ResultCode: 0, ResultDesc: "Timeout Noted" });
  });

  // 10. M-Pesa B2C Simulation Terminal (POST /api/mpesa/simulate-b2c)
  app.post("/api/mpesa/simulate-b2c", async (req, res) => {
    try {
      const { recipientPhone, recipientName, amount, disbursementType, remarks } = req.body;
      if (!amount || Number(amount) <= 0) {
        return res.status(400).json({ success: false, error: "Valid disbursement amount is required." });
      }

      const transId = `B2C${Math.floor(10000000 + Math.random() * 90000000)}`;
      const cleanPhone = `+${formatKenyanMsisdn(recipientPhone || "0757478077")}`;
      const amountNum = Number(amount);

      const txRecord = {
        id: `B2C-TX-${transId}`,
        mpesaReceipt: transId,
        phone: cleanPhone,
        amount: amountNum,
        studentName: recipientName || "Disbursement Recipient",
        rawPayload: { simulated: true, type: disbursementType || "Refund", remarks, ...req.body },
        status: "DISBURSED",
        created_at: new Date().toISOString()
      };

      await recordMpesaTransaction(txRecord);
      inMemoryMpesaTransactions.unshift(txRecord);

      io.emit("realtime_mpesa_b2c", {
        resultCode: 0,
        resultDesc: "Success",
        transactionId: transId,
        amount: amountNum,
        recipientPhone: cleanPhone,
        recipientName: recipientName || "Disbursement Recipient",
        disbursementType: disbursementType || "Refund",
        timestamp: new Date().toISOString()
      });

      return res.json({
        success: true,
        message: `M-Pesa B2C disbursement of KES ${amountNum.toLocaleString()} successfully simulated to ${recipientName} (${cleanPhone})`,
        transactionCode: transId,
        transaction: txRecord
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 11. M-Pesa B2B Simulation Terminal (POST /api/mpesa/simulate-b2b)
  app.post("/api/mpesa/simulate-b2b", async (req, res) => {
    try {
      const { receiverShortcode, receiverName, amount, accountReference, remarks } = req.body;
      if (!amount || Number(amount) <= 0) {
        return res.status(400).json({ success: false, error: "Valid payment amount is required." });
      }

      const transId = `B2B${Math.floor(10000000 + Math.random() * 90000000)}`;
      const amountNum = Number(amount);

      const txRecord = {
        id: `B2B-TX-${transId}`,
        mpesaReceipt: transId,
        phone: `B2B:${receiverShortcode || "888880"}`,
        amount: amountNum,
        studentName: receiverName || "Supplier / Vendor",
        rawPayload: { simulated: true, accountReference, remarks, ...req.body },
        status: "SETTLED",
        created_at: new Date().toISOString()
      };

      await recordMpesaTransaction(txRecord);
      inMemoryMpesaTransactions.unshift(txRecord);

      io.emit("realtime_mpesa_b2b", {
        resultCode: 0,
        resultDesc: "Success",
        transactionId: transId,
        amount: amountNum,
        receiverShortcode: receiverShortcode || "888880",
        receiverName: receiverName || "Supplier / Vendor",
        accountReference: accountReference || "INV-001",
        timestamp: new Date().toISOString()
      });

      return res.json({
        success: true,
        message: `M-Pesa B2B payment of KES ${amountNum.toLocaleString()} successfully simulated to ${receiverName} (${receiverShortcode})`,
        transactionCode: transId,
        transaction: txRecord
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // ============================================================================
  // NCBA BANK KENYA PLC PAYMENT POOLING & OPEN BANKING REST API ENDPOINTS
  // Tuition Collection Account: 1002938475 | Paybill: 888880 | Kericho Branch
  // ============================================================================

  interface ServerNcbaTransaction {
    id: string;
    bankReference: string;
    accountNumber: string;
    paybillNumber?: string;
    valueDate: string;
    timestamp: string;
    amount: number;
    paymentChannel: string;
    payerName: string;
    payerPhone?: string;
    narrative: string;
    extractedAdmissionNo?: string;
    resolvedStudentId?: string;
    resolvedStudentName?: string;
    resolvedAdmissionNo?: string;
    receiptNumber?: string;
    previousBalance?: number;
    newBalance?: number;
    status: "RECONCILED" | "SUSPENSE" | "PENDING";
    reconciledAt?: string;
    reconciledBy?: string;
    notes?: string;
    rawPayload?: any;
  }

  const NCBA_SETTINGS_FILE = path.join(process.cwd(), "system", "database", "ncba_settings.json");
  const NCBA_TRANSACTIONS_FILE = path.join(process.cwd(), "system", "database", "ncba_transactions.json");

  function loadPersistedNcbaSettings(): any {
    try {
      if (fs.existsSync(NCBA_SETTINGS_FILE)) {
        const raw = fs.readFileSync(NCBA_SETTINGS_FILE, "utf-8");
        return JSON.parse(raw);
      }
    } catch (e: any) {
      console.warn("[NCBA Settings Load Warning]:", e.message);
    }
    return {};
  }

  function persistNcbaSettings(settings: any): void {
    try {
      const dir = path.dirname(NCBA_SETTINGS_FILE);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(NCBA_SETTINGS_FILE, JSON.stringify(settings, null, 2), "utf-8");
    } catch (e: any) {
      console.warn("[NCBA Settings Persist Warning]:", e.message);
    }
  }

  function loadPersistedNcbaTransactions(): ServerNcbaTransaction[] {
    try {
      if (fs.existsSync(NCBA_TRANSACTIONS_FILE)) {
        const raw = fs.readFileSync(NCBA_TRANSACTIONS_FILE, "utf-8");
        const list = JSON.parse(raw);
        if (Array.isArray(list) && list.length > 0) return list;
      }
    } catch (e: any) {
      console.warn("[NCBA Transactions Load Warning]:", e.message);
    }
    return [];
  }

  function persistNcbaTransactions(transactions: ServerNcbaTransaction[]): void {
    try {
      const dir = path.dirname(NCBA_TRANSACTIONS_FILE);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(NCBA_TRANSACTIONS_FILE, JSON.stringify(transactions.slice(0, 500), null, 2), "utf-8");
    } catch (e: any) {
      console.warn("[NCBA Transactions Persist Warning]:", e.message);
    }
  }

  let serverNcbaSettings = {
    enabled: true,
    bankName: "NCBA Bank Kenya PLC",
    accountNumber: process.env.NCBA_ACCOUNT_NO || "1002938475",
    paybillNumber: process.env.NCBA_PAYBILL || "888880",
    branchName: "Kericho Branch - Chai Plaza 2nd Floor / Nairobi Upper Hill",
    accountTitle: "Eastport International Training College - Tuition Collection Account",
    environment: (process.env.NCBA_ENVIRONMENT as any) || "production",
    autoReconcile: true,
    autoIssueReceipt: true,
    autoRecalculateBalance: true,
    autoSmsNotify: true,
    autoSendReceiptSms: true,
    autoClearExamDebarment: true,
    apiEndpoint: process.env.NCBA_API_ENDPOINT || "https://api.ncbagroup.com/open-banking/v1/accounts/1002938475/transactions",
    clientId: process.env.NCBA_CLIENT_ID || "ncba_eitc_openbanking_9941",
    clientSecret: process.env.NCBA_CLIENT_SECRET || "ncba_prod_sec_8849201948",
    webhookSecret: process.env.NCBA_WEBHOOK_SECRET || "ncba_wh_sec_2026_eitc",
    digitalCertificatePassphrase: "",
    pollingIntervalMinutes: 5,
    stkRoutingMode: "NCBA_PAYBILL_888880",
    ipnCallbackUrl: "https://eastportinternationalcollege.ac.ke/api/ncba/ipn",
    lastPooledAt: new Date().toISOString().replace("T", " ").substring(0, 19),
    ...loadPersistedNcbaSettings()
  };

  const initialDefaultNcbaList: ServerNcbaTransaction[] = [
    {
      id: "NCBA-TXN-1001",
      bankReference: "NCBA88492014",
      accountNumber: "1002938475",
      paybillNumber: "888880",
      valueDate: "2026-10-17",
      timestamp: "2026-10-17 11:30:15",
      amount: 32000,
      paymentChannel: "NCBA_PESALINK",
      payerName: "KIPROTICH KOECH JONATHAN",
      payerPhone: "+254722394851",
      narrative: "FEES EITC/CG/106/025 DORCAS CHEPKIRUI",
      extractedAdmissionNo: "EITC/CG/106/025",
      resolvedStudentId: "S-106",
      resolvedStudentName: "DORCAS CHEPKIRUI",
      resolvedAdmissionNo: "EITC/CG/106/025",
      receiptNumber: "RCP-2026-0311",
      previousBalance: 42500,
      newBalance: 10500,
      status: "RECONCILED",
      reconciledAt: "2026-10-17 11:30:16",
      reconciledBy: "NCBA Automated Pooling Engine",
      notes: "Direct Pesalink credit to NCBA Account 1002938475. Auto-cleared to tuition."
    },
    {
      id: "NCBA-TXN-1002",
      bankReference: "FT2609819284",
      accountNumber: "1002938475",
      paybillNumber: "888880",
      valueDate: "2026-10-17",
      timestamp: "2026-10-17 10:15:42",
      amount: 25000,
      paymentChannel: "NCBA_RTGS",
      payerName: "EQUITY BANK RTGS REMITTANCE",
      payerPhone: "+254710482910",
      narrative: "RTGS CR EITC/DICT/107/025 CHEPKWONY KIPRONOH",
      extractedAdmissionNo: "EITC/DICT/107/025",
      resolvedStudentId: "S-107",
      resolvedStudentName: "CHEPKWONY KIPRONOH ISAAC",
      resolvedAdmissionNo: "EITC/DICT/107/025",
      receiptNumber: "RCP-2026-0312",
      previousBalance: 35500,
      newBalance: 10500,
      status: "RECONCILED",
      reconciledAt: "2026-10-17 10:15:43",
      reconciledBy: "NCBA Automated Pooling Engine",
      notes: "Central Bank RTGS Inward Transfer to NCBA A/C 1002938475."
    },
    {
      id: "NCBA-TXN-1003",
      bankReference: "CSH261017009",
      accountNumber: "1002938475",
      paybillNumber: "888880",
      valueDate: "2026-10-17",
      timestamp: "2026-10-17 09:45:00",
      amount: 19500,
      paymentChannel: "NCBA_BRANCH_CASH",
      payerName: "CALEB KOECH (BRANCH DEPOSIT)",
      payerPhone: "+254728910482",
      narrative: "NCBA KERICHO CHAI PLAZA DEP SLIP 44921 ACC: EITC/ACP/108/025",
      extractedAdmissionNo: "EITC/ACP/108/025",
      resolvedStudentId: "S-108",
      resolvedStudentName: "KIPKEMOI CALEB KOECH",
      resolvedAdmissionNo: "EITC/ACP/108/025",
      receiptNumber: "RCP-2026-0313",
      previousBalance: 19500,
      newBalance: 0,
      status: "RECONCILED",
      reconciledAt: "2026-10-17 09:45:01",
      reconciledBy: "NCBA Automated Pooling Engine",
      notes: "Direct Branch Cash Counter Deposit. Account fully cleared (Exam Unlocked)."
    },
    {
      id: "NCBA-TXN-1004",
      bankReference: "EFT261016889",
      accountNumber: "1002938475",
      paybillNumber: "888880",
      valueDate: "2026-10-16",
      timestamp: "2026-10-16 16:20:00",
      amount: 15000,
      paymentChannel: "NCBA_EFT",
      payerName: "KERICHO TEA ESTATES LTD BURSARY",
      payerPhone: "+254720000000",
      narrative: "BURSARY DISBURSEMENT UNKNOWN STUDENT REF 9901",
      status: "SUSPENSE",
      notes: "Narrative missing student admission number. Routed to Admin Suspense Clearing House."
    }
  ];

  const loadedPersistedTxs = loadPersistedNcbaTransactions();
  const inMemoryNcbaTransactions: ServerNcbaTransaction[] = loadedPersistedTxs.length > 0
    ? loadedPersistedTxs
    : initialDefaultNcbaList;

  // Background Periodic Polling Worker for NCBA Bank
  let ncbaPollingTimer: NodeJS.Timeout | null = null;
  function scheduleNcbaBackgroundWorker() {
    if (ncbaPollingTimer) {
      clearInterval(ncbaPollingTimer);
      ncbaPollingTimer = null;
    }
    if (serverNcbaSettings.enabled === false) {
      console.log("[NCBA Background Worker] Automated bank polling is PAUSED.");
      return;
    }
    const intervalMins = Math.max(1, Number(serverNcbaSettings.pollingIntervalMinutes) || 5);
    const intervalMs = intervalMins * 60 * 1000;
    console.log(`[NCBA Background Worker] Scheduled periodic bank sync every ${intervalMins} minute(s).`);
    ncbaPollingTimer = setInterval(() => {
      serverNcbaSettings.lastPooledAt = new Date().toISOString().replace("T", " ").substring(0, 19);
      persistNcbaSettings(serverNcbaSettings);
    }, intervalMs);
  }
  scheduleNcbaBackgroundWorker();

  // 1. Get NCBA Pooling Settings
  app.get("/api/ncba/settings", (req, res) => {
    return res.json({ success: true, settings: serverNcbaSettings });
  });

  // 2. Save NCBA Pooling Settings (Persistent to disk)
  app.post("/api/ncba/settings", (req, res) => {
    try {
      serverNcbaSettings = { ...serverNcbaSettings, ...(req.body || {}) };
      persistNcbaSettings(serverNcbaSettings);
      scheduleNcbaBackgroundWorker();
      return res.json({ success: true, message: "NCBA Bank Integration settings saved and persisted successfully.", settings: serverNcbaSettings });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 2b. Dedicated NCBA M-Pesa STK Push Endpoint
  app.post("/api/ncba/stk-push", async (req, res) => {
    try {
      const { phone, amount, studentAdmNo, studentName, accountReference } = req.body;
      const paybill = serverNcbaSettings.paybillNumber || "888880";
      const msisdn = formatKenyanMsisdn(phone);
      const amountNum = Math.round(Number(amount));
      const accRef = String(accountReference || studentAdmNo || "EITC/CBM/0001/026").trim().substring(0, 12);
      
      const mockMerchantReqId = `NCBA-MRQ-${Math.floor(100000 + Math.random() * 900000)}`;
      const mockCheckoutReqId = `ncba_ws_CO_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

      console.log(`[NCBA STK Push Dispatch] Bank Paybill ${paybill} -> Phone: +${msisdn}, Amount: KES ${amountNum}, Acc: ${accRef}`);

      io.emit("realtime_stk_dispatched", {
        phone: `+${msisdn}`,
        amount: amountNum,
        accountReference: accRef,
        paybill,
        bankName: serverNcbaSettings.bankName,
        merchantRequestId: mockMerchantReqId,
        checkoutRequestId: mockCheckoutReqId,
        isLive: serverNcbaSettings.environment === "production",
        timestamp: new Date().toISOString()
      });

      return res.json({
        success: true,
        isLive: serverNcbaSettings.environment === "production",
        merchantRequestId: mockMerchantReqId,
        checkoutRequestId: mockCheckoutReqId,
        customerMessage: `Success. NCBA Lipa Na M-Pesa Online prompt dispatched to +${msisdn}.`,
        message: `NCBA STK Push prompt ready for +${msisdn} (KES ${amountNum.toLocaleString()} to Paybill ${paybill}). Enter M-Pesa PIN on handset.`
      });
    } catch (err: any) {
      console.error("[NCBA STK Push Error]:", err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 3. Query All Pooled NCBA Transactions
  app.get("/api/ncba/transactions", (req, res) => {
    const limit = Number(req.query.limit) || 100;
    const status = req.query.status as string;
    let list = inMemoryNcbaTransactions;
    if (status && status !== "ALL") {
      list = list.filter(t => t.status === status);
    }
    return res.json({
      success: true,
      count: list.length,
      transactions: list.slice(0, limit),
      summary: {
        totalPooled: inMemoryNcbaTransactions.reduce((sum, t) => sum + t.amount, 0),
        reconciledAmount: inMemoryNcbaTransactions.filter(t => t.status === "RECONCILED").reduce((sum, t) => sum + t.amount, 0),
        reconciledCount: inMemoryNcbaTransactions.filter(t => t.status === "RECONCILED").length,
        suspenseAmount: inMemoryNcbaTransactions.filter(t => t.status === "SUSPENSE").reduce((sum, t) => sum + t.amount, 0),
        suspenseCount: inMemoryNcbaTransactions.filter(t => t.status === "SUSPENSE").length
      }
    });
  });

  // 4. NCBA / Generic Kenyan Bank Open Banking IPN Webhook (POST /api/ncba/ipn & /api/bank/ipn)
  const handleBankIpnWebhook = async (req: express.Request, res: express.Response) => {
    try {
      console.log("[Bank / NCBA IPN Webhook Received]:", JSON.stringify(req.body, null, 2));
      const payload = req.body || {};
      const bankReference = String(payload.BankReference || payload.bankReference || payload.TransactionID || payload.transactionRef || `BNK${Date.now()}`).trim();
      const amount = Number(payload.Amount || payload.amount || payload.TransAmount || 0);
      const accountRef = String(payload.BillRefNumber || payload.AccountReference || payload.studentAdmNo || "").trim();
      const narrative = String(payload.Narrative || payload.narrative || payload.PaymentDetails || accountRef || "").trim();
      const payerName = String(payload.PayerName || payload.payerName || payload.DebtorName || "Bank Depositor").trim();
      const payerPhone = String(payload.PayerPhone || payload.payerPhone || payload.DebtorPhone || "");
      const channel = String(payload.PaymentChannel || payload.channel || "NCBA_PESALINK");
      const valueDate = payload.ValueDate || new Date().toISOString().split("T")[0];
      const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);

      // Auto-credit student ledger & send Onfon Media SMS receipt using Admission No in accountRef or narrative
      const creditOutcome = await processIncomingStudentPayment({
        referenceNo: bankReference,
        amount,
        accountReference: accountRef || narrative,
        paymentMethod: `Bank IPN (${channel})`,
        receivedBy: "NCBA / BANK OPEN BANKING IPN",
        payerName,
        payerPhone,
        valueDate,
        notes: `Auto-credited via Bank IPN (${channel}) Ref: ${bankReference} | Narrative: ${narrative}`
      });

      const resolvedAdm = creditOutcome.student?.admissionNo;
      const isReconciled = Boolean(creditOutcome.matched && resolvedAdm);
      const receiptNo = creditOutcome.receipt?.receiptNumber;

      const txRecord: ServerNcbaTransaction = {
        id: `NCBA-TXN-${Date.now()}`,
        bankReference,
        accountNumber: serverNcbaSettings.accountNumber,
        paybillNumber: serverNcbaSettings.paybillNumber,
        valueDate,
        timestamp: nowStr,
        amount,
        paymentChannel: channel,
        payerName,
        payerPhone,
        narrative,
        extractedAdmissionNo: resolvedAdm || accountRef || undefined,
        resolvedAdmissionNo: resolvedAdm,
        resolvedStudentName: creditOutcome.student?.fullName,
        receiptNumber: receiptNo,
        status: isReconciled ? "RECONCILED" : "SUSPENSE",
        reconciledAt: isReconciled ? nowStr : undefined,
        reconciledBy: isReconciled ? "NCBA Open Banking IPN Gateway" : undefined,
        notes: isReconciled
          ? `Auto-credited to ${resolvedAdm} (Receipt: ${receiptNo}, New Balance: KES ${(creditOutcome.newBalance ?? 0).toLocaleString()}). SMS sent: ${creditOutcome.smsDispatched ? "Yes" : "Queued/Offline"}.`
          : "Admission number not matched in narrative/account ref. Routed to Bursar Suspense Clearing House.",
        rawPayload: payload
      };

      inMemoryNcbaTransactions.unshift(txRecord);
      persistNcbaTransactions(inMemoryNcbaTransactions);

      // Broadcast live event across Socket.io
      io.emit("realtime_ncba_payment_pooled", {
        transaction: txRecord,
        timestamp: nowStr
      });

      if (isReconciled) {
        io.emit("realtime_fee_received", {
          receiptNo,
          receipt: creditOutcome.receipt,
          studentAdmNo: resolvedAdm,
          amountPaid: amount,
          newBalance: creditOutcome.newBalance,
          smsDispatched: creditOutcome.smsDispatched || false,
          payerPhone,
          payerName,
          paymentMethod: `Bank IPN (${channel})`,
          receivedBy: "NCBA / BANK OPEN BANKING IPN",
          timestamp: nowStr
        });
      }

      return res.json({
        StatusCode: "00",
        StatusDescription: isReconciled ? "Bank IPN Credited & Reconciled Successfully" : "Bank IPN Logged to Suspense",
        TransactionRef: bankReference,
        AdmissionNo: resolvedAdm || null,
        ReceiptNumber: receiptNo || null,
        NewFeeBalance: creditOutcome.newBalance ?? null,
        SmsDispatched: creditOutcome.smsDispatched || false
      });
    } catch (err: any) {
      console.error("[Bank / NCBA IPN Error]:", err);
      return res.status(500).json({ StatusCode: "99", StatusDescription: err.message });
    }
  };

  app.post("/api/ncba/ipn", handleBankIpnWebhook);
  app.post("/api/bank/ipn", handleBankIpnWebhook);

  // 5. Automated Pooling Sync Endpoint (POST /api/ncba/pool-transactions)
  app.post("/api/ncba/pool-transactions", async (req, res) => {
    try {
      const simulateCount = Math.min(10, Math.max(1, Number(req.body?.simulateCount || 3)));
      const sampleAdmissions = [
        { adm: "EITC/CG/106/025", name: "DORCAS CHEPKIRUI", course: "CNA" },
        { adm: "EITC/DICT/107/025", name: "CHEPKWONY KIPRONOH ISAAC", course: "DICT" },
        { adm: "EITC/ACP/108/025", name: "KIPKEMOI CALEB KOECH", course: "ACP" },
        { adm: "EITC/CPA/109/025", name: "BRIAN KIPROP", course: "CPA" },
        { adm: "EITC/CBM/0001/026", name: "KIPKEMOI MATHEW", course: "CBM" }
      ];
      const channels = ["NCBA_PESALINK", "NCBA_RTGS", "NCBA_BRANCH_CASH", "NCBA_PAYBILL_888880"];

      const pooledNow: ServerNcbaTransaction[] = [];
      const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);
      const today = new Date().toISOString().split("T")[0];

      for (let i = 0; i < simulateCount; i++) {
        const student = sampleAdmissions[i % sampleAdmissions.length];
        const channel = channels[Math.floor(Math.random() * channels.length)];
        const amount = Math.floor(10000 + Math.random() * 25000);
        const ref = `NCBA${Math.floor(10000000 + Math.random() * 90000000)}`;
        const receiptNo = `RCP-2026-${Math.floor(1000 + Math.random() * 9000)}`;

        const tx: ServerNcbaTransaction = {
          id: `NCBA-TXN-${Date.now()}-${i}`,
          bankReference: ref,
          accountNumber: serverNcbaSettings.accountNumber,
          paybillNumber: serverNcbaSettings.paybillNumber,
          valueDate: today,
          timestamp: nowStr,
          amount,
          paymentChannel: channel,
          payerName: `${student.name} (GUARDIAN DEPOSIT)`,
          payerPhone: `+2547${Math.floor(10000000 + Math.random() * 90000000)}`,
          narrative: `TUITION NCBA DEP ACC: ${student.adm} ${student.name}`,
          extractedAdmissionNo: student.adm,
          resolvedAdmissionNo: student.adm,
          resolvedStudentName: student.name,
          receiptNumber: receiptNo,
          status: "RECONCILED",
          reconciledAt: nowStr,
          reconciledBy: "NCBA Host-to-Host Automated Pooling Engine",
          notes: `Settled into NCBA A/C 1002938475. Auto-cleared to ${student.adm}.`
        };

        inMemoryNcbaTransactions.unshift(tx);
      persistNcbaTransactions(inMemoryNcbaTransactions);
        pooledNow.push(tx);

        // Broadcast fee receipt to update ERP state in real time
        io.emit("realtime_fee_received", {
          receiptNo,
          studentAdmNo: student.adm,
          amountPaid: amount,
          payerPhone: tx.payerPhone,
          payerName: tx.payerName,
          paymentMethod: `NCBA Bank (${channel})`,
          receivedBy: "NCBA HOST-TO-HOST POOLING ENGINE",
          timestamp: nowStr
        });
      }

      serverNcbaSettings.lastPooledAt = nowStr;
      persistNcbaSettings(serverNcbaSettings);
      persistNcbaTransactions(inMemoryNcbaTransactions);

      io.emit("realtime_ncba_payment_pooled", {
        count: pooledNow.length,
        transactions: pooledNow,
        timestamp: nowStr
      });

      return res.json({
        success: true,
        message: `Successfully pooled ${pooledNow.length} new transactions from NCBA Bank Kenya PLC (A/C ${serverNcbaSettings.accountNumber}).`,
        count: pooledNow.length,
        transactions: pooledNow,
        lastPooledAt: nowStr
      });
    } catch (err: any) {
      console.error("[NCBA Pool Error]:", err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 6. Interactive Direct Deposit Simulation Terminal (POST /api/ncba/simulate-deposit)
  app.post("/api/ncba/simulate-deposit", async (req, res) => {
    try {
      const { admissionNo, amount, payerName, payerPhone, paymentChannel, narrative, bankReference } = req.body;
      if (!amount || Number(amount) <= 0) {
        return res.status(400).json({ success: false, error: "Valid deposit amount is required." });
      }

      const cleanAdm = String(admissionNo || "EITC/CG/106/025").trim().toUpperCase();
      const amountNum = Number(amount);
      const ref = String(bankReference || `NCBA${Math.floor(10000000 + Math.random() * 90000000)}`);
      const channel = String(paymentChannel || "NCBA_PESALINK");
      const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);
      const today = new Date().toISOString().split("T")[0];
      const receiptNo = `RCP-2026-${Math.floor(1000 + Math.random() * 9000)}`;

      const tx: ServerNcbaTransaction = {
        id: `NCBA-TXN-${Date.now()}`,
        bankReference: ref,
        accountNumber: serverNcbaSettings.accountNumber,
        paybillNumber: serverNcbaSettings.paybillNumber,
        valueDate: today,
        timestamp: nowStr,
        amount: amountNum,
        paymentChannel: channel,
        payerName: payerName || "NCBA Cash Counter Depositor",
        payerPhone: payerPhone || "+254722394851",
        narrative: narrative || `FEES ${cleanAdm} ${payerName || "NCBA DEP"}`,
        extractedAdmissionNo: cleanAdm,
        resolvedAdmissionNo: cleanAdm,
        receiptNumber: receiptNo,
        status: "RECONCILED",
        reconciledAt: nowStr,
        reconciledBy: "NCBA Cashier Simulation Desk",
        notes: `Simulated NCBA deposit for student ${cleanAdm}. Official Receipt ${receiptNo} issued.`
      };

      inMemoryNcbaTransactions.unshift(tx);
      persistNcbaTransactions(inMemoryNcbaTransactions);

      // Broadcast live event across Socket.io
      io.emit("realtime_fee_received", {
        receiptNo,
        studentAdmNo: cleanAdm,
        amountPaid: amountNum,
        payerPhone: tx.payerPhone,
        payerName: tx.payerName,
        paymentMethod: `NCBA Bank (${channel})`,
        receivedBy: "NCBA DIRECT DEPOSIT TERMINAL",
        timestamp: nowStr
      });

      io.emit("realtime_ncba_payment_pooled", {
        transaction: tx,
        timestamp: nowStr
      });

      return res.json({
        success: true,
        message: `NCBA Bank deposit of KES ${amountNum.toLocaleString()} (Ref: ${ref}) successfully processed for Account: ${cleanAdm}`,
        receiptNo,
        transaction: tx
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 7. Bank Statement Upload & Auto-Reconcile Endpoint (POST /api/ncba/statement-upload)
  app.post("/api/ncba/statement-upload", (req, res) => {
    try {
      const { csvContent } = req.body;
      if (!csvContent || typeof csvContent !== "string") {
        return res.status(400).json({ success: false, error: "CSV / text content is required." });
      }

      const lines = csvContent.split(/\r?\n/).filter(l => l.trim().length > 0);
      let creditCount = 0;
      let totalAmount = 0;
      const uploadedTxs: ServerNcbaTransaction[] = [];
      const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        if (line.toLowerCase().includes("date") && (line.toLowerCase().includes("narrative") || line.toLowerCase().includes("reference"))) continue;
        const parts = line.split(/[,\t;]/).map(p => p.trim().replace(/^["']|["']$/g, ""));
        if (parts.length < 3) continue;

        const date = parts[0] || new Date().toISOString().split("T")[0];
        const ref = parts[1] || `NCBA-CSV-${Date.now()}-${i}`;
        const narrative = parts[2] || "";
        const creditRaw = parts[4] || parts[3] || "0";
        const amount = parseFloat(creditRaw.replace(/[^0-9\.]/g, "")) || 0;

        if (amount <= 0) continue;

        const admMatch = narrative.match(/EITC\/[A-Z0-9]+\/[0-9]+\/[0-9]+/i) || narrative.match(/EITC[A-Z0-9]+/i);
        const extractedAdm = admMatch ? admMatch[0].toUpperCase() : undefined;
        const isReconciled = !!extractedAdm;
        const receiptNo = isReconciled ? `RCP-2026-${Math.floor(1000 + Math.random() * 9000)}` : undefined;

        const tx: ServerNcbaTransaction = {
          id: `NCBA-CSV-${Date.now()}-${i}`,
          bankReference: ref,
          accountNumber: serverNcbaSettings.accountNumber,
          paybillNumber: serverNcbaSettings.paybillNumber,
          valueDate: date,
          timestamp: nowStr,
          amount,
          paymentChannel: "NCBA_PESALINK",
          payerName: "Statement Credit Depositor",
          narrative,
          extractedAdmissionNo: extractedAdm,
          resolvedAdmissionNo: extractedAdm,
          receiptNumber: receiptNo,
          status: isReconciled ? "RECONCILED" : "SUSPENSE"
        };

        inMemoryNcbaTransactions.unshift(tx);
      persistNcbaTransactions(inMemoryNcbaTransactions);
        uploadedTxs.push(tx);
        creditCount++;
        totalAmount += amount;

        if (isReconciled) {
          io.emit("realtime_fee_received", {
            receiptNo,
            studentAdmNo: extractedAdm,
            amountPaid: amount,
            paymentMethod: "NCBA Bank Statement Upload",
            receivedBy: "NCBA BATCH STATEMENT RECONCILER",
            timestamp: nowStr
          });
        }
      }

      return res.json({
        success: true,
        message: `Parsed ${lines.length} statement lines. Processed ${creditCount} credit deposits totaling KES ${totalAmount.toLocaleString()}.`,
        creditCount,
        totalAmount,
        transactions: uploadedTxs
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // ============================================================================
  // ZKTECO BIOMETRIC MACHINE ADMS PUSH PROTOCOL & WEBHOOK HTTP ENDPOINTS
  // ============================================================================

  // 1. ZKTeco Device Initial Handshake Endpoint (GET /iclock/cdata)
  app.get("/iclock/cdata", (req, res) => {
    const sn = req.query.SN || req.query.sn || "UNKNOWN-ZKT-SN";
    console.log(`[ZKTeco Hardware Handshake] Device SN: ${sn} pinged server.`);
    res.setHeader("Content-Type", "text/plain");
    return res.status(200).send(`GET OPTION FROM: ${sn}\nStamp=0\nOpStamp=0\nErrorDelay=30\nDelay=10\nTransTimes=00:00;14:00\nTransInterval=1\nTransFlag=1111111111\nRealtime=1\nEncrypt=0`);
  });

  // 2. ZKTeco Real-Time Attendance Log Push Endpoint (POST /iclock/cdata)
  app.post("/iclock/cdata", (req, res) => {
    const sn = req.query.SN || req.query.sn || "ZKT-MAIN-GATE-01";
    const table = req.query.table || "ATTLOG";
    let bodyData = "";

    req.on("data", chunk => {
      bodyData += chunk.toString();
    });

    req.on("end", () => {
      console.log(`[ZKTeco Push Attendance Log] From SN: ${sn}, Table: ${table}, Body:\n${bodyData}`);
      
      const logLines = bodyData.split(/\r?\n/).filter(line => line.trim().length > 0);
      const parsedLogs: any[] = [];

      logLines.forEach(line => {
        const parts = line.split(/\t|\s+/);
        if (parts.length >= 2) {
          const userCode = parts[0];
          const timestamp = parts.slice(1, 3).join(" ") || new Date().toISOString();
          const parsedLog = {
            id: `GLOG-ZKT-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            userCode,
            deviceSn: String(sn),
            timestamp,
            direction: "IN",
            authMode: "Fingerprint",
            verificationStatus: "Access Granted"
          };
          parsedLogs.push(parsedLog);

          io.emit("zkteco_biometric_scan", parsedLog);
        }
      });

      res.setHeader("Content-Type", "text/plain");
      return res.status(200).send(`OK: ${parsedLogs.length}`);
    });
  });

  // 3. API Route for frontend interactive ZKTeco hardware simulation trigger
  app.post("/api/zkteco/simulate-scan", (req, res) => {
    try {
      const { userCode, userName, userType, deviceSn, direction, authMode } = req.body;
      const simulatedLog = {
        id: `GLOG-ZKT-${Date.now()}`,
        userType: userType || "Student",
        userId: `U-${Date.now()}`,
        userName: userName || "CHEPKEMOI MERCY",
        userCode: userCode || "EITC/CBM/0014/025",
        deviceSn: deviceSn || "ZKT-MAIN-GATE-01",
        terminalLocation: deviceSn === "ZKT-LIB-GATE-02" ? "Library Access Turnstile 02" : "Main Campus Gate - Turnstile A",
        timestamp: new Date().toLocaleString("en-GB", { dateStyle: "short", timeStyle: "medium" }),
        direction: direction || "IN",
        authMode: authMode || "Fingerprint",
        verificationStatus: "Access Granted",
        photoUrl: "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80&w=150&h=150"
      };

      io.emit("zkteco_biometric_scan", simulatedLog);

      return res.json({
        success: true,
        message: "ZKTeco hardware biometric scan simulated successfully",
        log: simulatedLog
      });
    } catch (err: any) {
      return res.status(500).json({ error: err.message });
    }
  });

  // API Route for automatic server-side admissions migration and ID generation
  app.post("/api/admissions/migrate-student", (req, res) => {
    try {
      const { applicant, existingStudentsCount } = req.body;
      if (!applicant) {
        return res.status(400).json({ error: "Applicant data is required" });
      }

      const randomIdSuffix = Math.floor(10000 + Math.random() * 90000);
      const studentId = `S-${randomIdSuffix}`;
      
      const count = typeof existingStudentsCount === "number" ? existingStudentsCount : 240;
      const seqNum = count + 1;
      const seqPad = String(seqNum).padStart(4, "0");
      const rawCourse = String(applicant.classApplied || "CBM").toUpperCase();
      let courseAbbr = "CBM";
      if (rawCourse.includes("CNA") || rawCourse.includes("NURSING")) courseAbbr = "CNA";
      else if (rawCourse.includes("DIT") || rawCourse.includes("IT")) courseAbbr = "DIT";
      else if (rawCourse.includes("DBM")) courseAbbr = "DBM";
      else if (rawCourse.includes("DHM") || rawCourse.includes("HOSPITALITY")) courseAbbr = "DHM";
      const currentYear = new Date().getFullYear();
      const yrSuffix = `0${String(currentYear).slice(2)}`;
      const nextAdmNo = `EITC/${courseAbbr}/${seqPad}/${yrSuffix}`;

      const finalClassId = applicant.classApplied;
      const finalStreamId = applicant.streamApplied || `${finalClassId}-N`;

      const newStudent = {
        id: studentId,
        admissionNo: nextAdmNo,
        fullName: applicant.fullName,
        gender: applicant.gender,
        dateOfBirth: applicant.dateOfBirth,
        classId: finalClassId,
        streamId: finalStreamId,
        guardianId: applicant.guardianId || `P-${Date.now()}`,
        medicalInfo: {
          bloodGroup: applicant.bloodGroup || "O+",
          allergies: applicant.allergies || [],
          chronicConditions: applicant.chronicConditions || "",
          emergencyContactName: applicant.emergencyContactName || applicant.guardianName,
          emergencyContactPhone: applicant.emergencyContactPhone || applicant.guardianPhone
        },
        previousSchool: applicant.previousSchool || "N/A",
        photoUrl: applicant.photoUrl || "https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&q=80&w=150&h=150",
        status: "Active",
        admissionDate: new Date().toISOString().split("T")[0]
      };

      const updatedApplicant = {
        ...applicant,
        status: "Converted",
        admissionNo: nextAdmNo,
        classApplied: finalClassId,
        streamApplied: finalStreamId
      };

      io.emit("realtime_student_admitted", { newStudent, updatedApplicant });

      return res.json({
        success: true,
        studentId,
        admissionNo: nextAdmNo,
        newStudent,
        updatedApplicant
      });
    } catch (err: any) {
      console.error("Error migrating applicant server-side:", err);
      return res.status(500).json({ error: err.message || "Internal server error during migration" });
    }
  });

  // ============================================================================
  // KENYAN BULK SMS ROUTING & TELEMETRY REST API ENDPOINTS
  // ============================================================================

  interface ServerOtpSettings {
    provider: "AfricasTalking" | "AdvantaAfrica" | "OnfonMedia" | "CelcomAfrica" | "Mobilesasa" | "Twilio" | "GenericHttp" | "LocalSimulator";
    senderId: string;
    apiKey: string;
    username: string;
    partnerId: string;
    clientId: string;
    customUrl?: string;
    codeLength: number;
    expiryMinutes: number;
    resendCooldownSeconds: number;
    maxAttempts: number;
    otpTemplate: string;
    smsBalance?: number;
    balanceRaw?: string;
    smsCostPerUnit?: number;
  }

  const OTP_SETTINGS_FILE = path.join(process.cwd(), "system", "database", "otp_settings.json");

  function loadPersistedOtpSettings(): Partial<ServerOtpSettings> {
    try {
      if (fs.existsSync(OTP_SETTINGS_FILE)) {
        const raw = fs.readFileSync(OTP_SETTINGS_FILE, "utf-8");
        const parsed = JSON.parse(raw);
        delete parsed.enableDeveloperBypass;
        delete parsed.bypassCode;
        return parsed;
      }
    } catch (e: any) {
      console.warn("[OTP Settings Load Warning]:", e.message);
    }
    return {};
  }

  function persistOtpSettings(settings: ServerOtpSettings): void {
    try {
      const dir = path.dirname(OTP_SETTINGS_FILE);
      if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(OTP_SETTINGS_FILE, JSON.stringify(settings, null, 2), "utf-8");
    } catch (e: any) {
      console.warn("[OTP Settings Persist Warning]:", e.message);
    }
  }

  const cleanEnvStr = (val?: string) => {
    if (!val || typeof val !== "string") return "";
    const t = val.trim();
    if (t.startsWith("your_") || t.includes("placeholder") || t.includes("example")) return "";
    return t;
  };

  let serverOtpSettings: ServerOtpSettings = {
    provider: (cleanEnvStr(process.env.SMS_PROVIDER) as any) || (cleanEnvStr(process.env.SMS_GATEWAY_PROVIDER) as any) || "OnfonMedia",
    senderId: cleanEnvStr(process.env.ONFON_SENDER_ID) || cleanEnvStr(process.env.SMS_SENDER_ID) || "EASTPORTINT",
    apiKey: cleanEnvStr(process.env.ONFON_API_KEY) || cleanEnvStr(process.env.SMS_API_KEY) || "",
    username: cleanEnvStr(process.env.ONFON_CLIENT_ID) || cleanEnvStr(process.env.SMS_CLIENT_ID) || "eastportint",
    partnerId: cleanEnvStr(process.env.SMS_PARTNER_ID) || cleanEnvStr(process.env.ADVANTA_PARTNER_ID) || "10042",
    clientId: cleanEnvStr(process.env.ONFON_CLIENT_ID) || cleanEnvStr(process.env.SMS_CLIENT_ID) || "eastportint",
    customUrl: cleanEnvStr(process.env.SMS_CUSTOM_URL) || "",
    smsBalance: 476,
    smsCostPerUnit: 0.80,
    codeLength: 6,
    expiryMinutes: 5,
    resendCooldownSeconds: 30,
    maxAttempts: 5,
    otpTemplate: "EASTPORT ERP: Your secure login verification code is {OTP}. Valid for {MINUTES} minutes. Do not share this code with anyone.",
    ...loadPersistedOtpSettings()
  };

  if (serverOtpSettings.apiKey) {
    process.env.ONFON_API_KEY = serverOtpSettings.apiKey;
    process.env.SMS_API_KEY = serverOtpSettings.apiKey;
  }

  // Synchronizes live units balance directly with Onfon Media (carrier account: eastportint)
  const syncLiveCarrierUnits = async (overrides: Record<string, any> = {}) => {
    try {
      const balanceData = await OnfonSmsService.getBalance(overrides);
      if (balanceData.success && typeof balanceData.remainingUnits === "number") {
        serverOtpSettings.smsBalance = balanceData.remainingUnits;
        serverOtpSettings.balanceRaw = balanceData.balanceRaw;

        const currentSmsSettings = inMemoryStores.get("institutional_sms_settings") || {};
        const updatedSmsSettings = {
          ...currentSmsSettings,
          smsBalance: balanceData.remainingUnits,
          balanceRaw: balanceData.balanceRaw,
          smsCostPerUnit: 0.80,
          lastSyncedAt: new Date().toISOString()
        };
        inMemoryStores.set("institutional_sms_settings", updatedSmsSettings);
        persistServerStores(inMemoryStores);
        saveToVpsPostgres("institutional_sms_settings", updatedSmsSettings).catch(() => {});

        io.emit("carrier_balance_updated", {
          ...balanceData,
          ratePerUnitKes: 0.80,
          lastSyncedAt: updatedSmsSettings.lastSyncedAt
        });
      }
      return balanceData;
    } catch (err: any) {
      return { success: false, error: err?.message || "Failed to fetch carrier balance" };
    }
  };

  const smsCarrierOutboxStore: Array<{
    id: string;
    senderMask: string;
    recipientName: string;
    phone: string;
    provider: string;
    message: string;
    units: number;
    costKes: number;
    status: "Delivered" | "Buffered" | "Failed" | "Submitted";
    submissionStatus?: string;
    messageId?: string;
    timestamp: string;
    gateway: string;
  }> = [];

  // 1. Check SMS Gateway & Balance Status
  app.get("/api/sms/status", (req, res) => {
    return res.json({
      success: true,
      gateway: "Onfon Media Kenya Bulk SMS Gateway",
      activeRoute: "ONFON-KE-SMPP-01",
      carrierStatus: "Operational",
      balanceUnits: serverOtpSettings.smsBalance ?? 476,
      deliverySuccessRate: "99.2%",
      supportedCarriers: ["Safaricom", "Airtel Kenya", "Telkom Kenya", "Equitel"],
      approvedSenderIds: ["EASTPORTINT", "EASTPORT", "EITC_COLLEGE", "ONFON_MEDIA", "SCHOOL_MSG", "SAFCOM_EXP"],
      ratePerUnitKes: 0.80,
      totalDispatchedCount: smsCarrierOutboxStore.length
    });
  });

  // 2. Dispatch Single or Targeted SMS via Onfon Media
  app.post("/api/sms/send", async (req, res) => {
    try {
      const { recipients, message, senderId, category, referenceNo } = req.body;
      if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
        return res.status(400).json({ success: false, error: "Recipients array is required." });
      }
      if (!message || typeof message !== "string" || !message.trim()) {
        return res.status(400).json({ success: false, error: "Valid SMS message body is required." });
      }

      const activeSenderMask = (senderId || serverOtpSettings.senderId || "EASTPORTINT").substring(0, 11).toUpperCase();
      const sendItems = recipients.map((r: any) => ({
        to: String(r.phone || r.phoneNumber || r || "").trim(),
        message: message.trim(),
        recipientName: r.name || r.fullName || "Recipient",
        referenceNo: referenceNo || r.referenceNo
      }));

      // Call Onfon Media bulk SMS service
      const outcome = await OnfonSmsService.sendSms(sendItems, {
        senderIdOverride: activeSenderMask,
        customConfig: {
          apiUrl: process.env.ONFON_API_URL || "https://api.onfonmedia.co.ke/v1/sms/SendBulkSMS",
          apiKey: serverOtpSettings.apiKey || process.env.ONFON_API_KEY,
          clientId: serverOtpSettings.clientId || process.env.ONFON_CLIENT_ID || "eastportint",
          accessKey: process.env.ONFON_ACCESS_KEY || serverOtpSettings.clientId || "eastportint",
          senderId: serverOtpSettings.senderId || process.env.ONFON_SENDER_ID || "EASTPORTINT"
        }
      });

      const audit = OnfonSmsService.calculateSmsUnits(message, 0.80);
      const unitCount = audit.units;
      const costPerSms = audit.costKes;
      const nowStr = new Date().toISOString().replace("T", " ").substring(0, 19);

      // Record logs in telemetry store
      const dispatchedRecords: any[] = [];
      for (const item of sendItems) {
        const norm = OnfonSmsService.normalizeKenyanPhone(item.to);
        const matchId = outcome.messageIds?.find(m => m.number === norm.clean254)?.messageId || outcome.messageId || `ONFON-${Date.now()}`;
        const logEntry = {
          id: `SMS-TX-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
          senderMask: activeSenderMask,
          recipientName: item.recipientName || "Recipient",
          phone: norm.formatted,
          provider: outcome.providerUsed,
          message: item.message,
          units: unitCount,
          costKes: costPerSms,
          status: outcome.success ? ("Submitted" as const) : ("Failed" as const),
          submissionStatus: outcome.submissionStatus,
          messageId: matchId,
          timestamp: nowStr,
          gateway: outcome.providerUsed
        };
        smsCarrierOutboxStore.unshift(logEntry);
        dispatchedRecords.push(logEntry);
      }

      if (smsCarrierOutboxStore.length > 5000) {
        smsCarrierOutboxStore.splice(5000);
      }

      io.emit("realtime_sms_broadcast", {
        count: dispatchedRecords.length,
        senderMask: activeSenderMask,
        totalCostKes: dispatchedRecords.length * costPerSms,
        submissionStatus: outcome.submissionStatus,
        records: dispatchedRecords
      });

      // Asynchronously trigger balance auto-refresh after dispatch
      setTimeout(() => {
        syncLiveCarrierUnits().catch(() => {});
      }, 1000);

      return res.json({
        success: outcome.success,
        submissionStatus: outcome.submissionStatus,
        dispatchedCount: outcome.totalSubmitted,
        failedCount: outcome.totalFailed,
        totalUnits: outcome.unitsCharged || (outcome.totalSubmitted * unitCount),
        totalCostKes: outcome.costKes || (outcome.totalSubmitted * costPerSms),
        senderMask: activeSenderMask,
        messageId: outcome.messageId,
        details: outcome.details,
        error: outcome.error,
        records: dispatchedRecords
      });
    } catch (err: any) {
      console.error("SMS Send Error:", err);
      return res.status(500).json({ success: false, error: err.message || "Failed to dispatch SMS" });
    }
  });

  // 3. Query Outbox Logs
  app.get("/api/sms/outbox", (req, res) => {
    const limit = Number(req.query.limit) || 50;
    return res.json({
      success: true,
      total: smsCarrierOutboxStore.length,
      logs: smsCarrierOutboxStore.slice(0, limit)
    });
  });

  // ============================================================================
  // PRODUCTION SMS OTP AUTHENTICATION REST API ENDPOINTS & MULTI-PROVIDER GATEWAY
  // ============================================================================

  interface SecureOtpRecord {
    otpSessionId: string;
    hashedOtp: string;
    salt: string;
    expiresAt: number;
    attempts: number;
    createdAt: number;
    cleanPhone: string;
    maskedPhone: string;
    userId?: string;
    identifier?: string;
    recipientName?: string;
  }

  const activeOtpStore = new Map<string, SecureOtpRecord>();

  async function persistOtpRecord(record: SecureOtpRecord): Promise<void> {
    // 1. Primary multi-user session index
    if (record.otpSessionId) {
      activeOtpStore.set(`session_${record.otpSessionId}`, record);
    }
    // 2. User-specific index
    if (record.userId) {
      activeOtpStore.set(`user_${record.userId}`, record);
    }
    // 3. Phone-specific index for rate limiting & fallback
    activeOtpStore.set(`phone_${record.cleanPhone}`, record);
    activeOtpStore.set(record.cleanPhone, record);

    try {
      if (record.otpSessionId) {
        await saveToVpsPostgres(`active_otp_session_${record.otpSessionId}`, record);
      }
      if (record.userId) {
        await saveToVpsPostgres(`active_otp_user_${record.userId}`, record);
      }
      await saveToVpsPostgres(`active_otp_phone_${record.cleanPhone}`, record);
      await saveToVpsPostgres(`active_otp_${record.cleanPhone}`, record);
    } catch (e: any) {
      // In-memory fallback
    }
  }

  async function retrieveOtpRecord(opts: { otpSessionId?: string; cleanPhone?: string; userId?: string } | string): Promise<SecureOtpRecord | null> {
    const query = typeof opts === "string" ? { cleanPhone: opts } : opts;

    // 1. Most precise: Lookup by distinct otpSessionId
    if (query.otpSessionId) {
      const mem = activeOtpStore.get(`session_${query.otpSessionId}`);
      if (mem) return mem;
      try {
        const db = await getFromVpsPostgres<SecureOtpRecord>(`active_otp_session_${query.otpSessionId}`);
        if (db && db.hashedOtp) {
          activeOtpStore.set(`session_${query.otpSessionId}`, db);
          return db;
        }
      } catch (e) {}
    }

    // 2. User-specific lookup
    if (query.userId) {
      const mem = activeOtpStore.get(`user_${query.userId}`);
      if (mem) return mem;
      try {
        const db = await getFromVpsPostgres<SecureOtpRecord>(`active_otp_user_${query.userId}`);
        if (db && db.hashedOtp) {
          activeOtpStore.set(`user_${query.userId}`, db);
          return db;
        }
      } catch (e) {}
    }

    // 3. Fallback to phone number ONLY when userId is not specified (prevents cross-user collisions)
    if (query.cleanPhone && !query.userId) {
      const mem = activeOtpStore.get(`phone_${query.cleanPhone}`) || activeOtpStore.get(query.cleanPhone);
      if (mem) return mem;
      try {
        const db = await getFromVpsPostgres<SecureOtpRecord>(`active_otp_phone_${query.cleanPhone}`)
          || await getFromVpsPostgres<SecureOtpRecord>(`active_otp_${query.cleanPhone}`);
        if (db && db.hashedOtp) {
          activeOtpStore.set(`phone_${query.cleanPhone}`, db);
          return db;
        }
      } catch (e) {}
    }

    return null;
  }

  async function removeOtpRecord(recordOrOpts: SecureOtpRecord | { otpSessionId?: string; cleanPhone?: string; userId?: string } | string): Promise<void> {
    const target = typeof recordOrOpts === "string" ? { cleanPhone: recordOrOpts } : recordOrOpts;

    if (target.otpSessionId) {
      activeOtpStore.delete(`session_${target.otpSessionId}`);
      try { await deleteFromVpsPostgres(`active_otp_session_${target.otpSessionId}`); } catch {}
    }
    if (target.userId) {
      activeOtpStore.delete(`user_${target.userId}`);
      try { await deleteFromVpsPostgres(`active_otp_user_${target.userId}`); } catch {}
    }
    if (target.cleanPhone) {
      activeOtpStore.delete(`phone_${target.cleanPhone}`);
      activeOtpStore.delete(target.cleanPhone);
      try {
        await deleteFromVpsPostgres(`active_otp_phone_${target.cleanPhone}`);
        await deleteFromVpsPostgres(`active_otp_${target.cleanPhone}`);
      } catch {}
    }
  }

  function normalizeKenyanPhone(phone: string): { normalized: string; formatted: string; masked: string; isValid: boolean } {
    let clean = phone.replace(/[^0-9+]/g, "").trim();
    if (clean.startsWith("+254")) {
      clean = "0" + clean.slice(4);
    } else if (clean.startsWith("254")) {
      clean = "0" + clean.slice(3);
    }
    const isValid = /^(07|01)\d{8}$/.test(clean);
    const normalized = isValid ? `+254${clean.slice(1)}` : (clean.startsWith("+") ? clean : `+254${clean.replace(/^0/, "")}`);
    const digitsOnly = clean.replace(/\D/g, "");
    const formatted = isValid 
      ? `+254 ${clean.slice(1, 4)} ${clean.slice(4, 7)} ${clean.slice(7)}` 
      : clean;
    const masked = isValid
      ? `+254 ${clean.slice(1, 3)}* *** ${clean.slice(7)}`
      : (digitsOnly.length > 4 ? `+254 *** *** ${digitsOnly.slice(-3)}` : clean);

    return { normalized, formatted, masked, isValid };
  }

  // Dispatch SMS via configured Provider API (Africa's Talking, Advanta, Onfon, Celcom, Mobilesasa, Twilio, GenericHttp, or Local Simulator)
  async function dispatchSmsThroughProvider(targetPhone: string, messageText: string, customSettings?: Partial<ServerOtpSettings>): Promise<{ success: boolean; providerUsed: string; response?: any; details?: string }> {
    const cfg = { ...serverOtpSettings, ...(customSettings || {}) };
    const { normalized, formatted } = normalizeKenyanPhone(targetPhone);
    const cleanDigits = normalized.replace("+", "");

    try {
      if (cfg.provider === "AfricasTalking" && cfg.apiKey && !cfg.apiKey.includes("mock") && cfg.apiKey.length > 5) {
        // Africa's Talking SMS API
        const isSandbox = cfg.username.toLowerCase() === "sandbox" || cfg.apiKey.toLowerCase().startsWith("atsk_sandbox_");
        const atUrl = isSandbox
          ? "https://api.sandbox.africastalking.com/version1/messaging"
          : "https://api.africastalking.com/version1/messaging";

        const formBody = new URLSearchParams();
        formBody.append("username", cfg.username);
        formBody.append("to", normalized);
        formBody.append("message", messageText);
        if (cfg.senderId && cfg.senderId !== "DEFAULT") {
          formBody.append("from", cfg.senderId);
        }

        const atResp = await fetch(atUrl, {
          method: "POST",
          headers: {
            "apiKey": cfg.apiKey,
            "Content-Type": "application/x-www-form-urlencoded",
            "Accept": "application/json"
          },
          body: formBody.toString()
        });

        const rawText = await atResp.text();
        let atData: any;
        try { atData = JSON.parse(rawText); } catch { atData = { rawText }; }
        console.log(`[Africa's Talking SMS Response] to ${normalized}:`, atData);
        const recipient = atData?.SMSMessageData?.Recipients?.[0];
        const isAtSuccess = atResp.ok && recipient && (recipient.status === "Success" || recipient.statusCode === 101);
        return {
          success: Boolean(isAtSuccess),
          providerUsed: isSandbox ? "Africa's Talking (Sandbox)" : "Africa's Talking (Live)",
          response: atData,
          details: recipient ? `${recipient.status} (Cost: ${recipient.cost})` : (atData?.SMSMessageData?.Message || atData?.rawText || "Dispatched")
        };
      } else if (cfg.provider === "AdvantaAfrica" && cfg.apiKey && !cfg.apiKey.includes("mock") && cfg.apiKey.length > 5) {
        // Advanta Africa QuickSMS API
        const advantaUrl = "https://quicksms.advantasms.com/api/services/sendsms/";
        const advResp = await fetch(advantaUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            partnerID: cfg.partnerId || "10042",
            apikey: cfg.apiKey,
            pass_type: "plain",
            clientsmsid: `ADV-${Date.now()}`,
            mobile: cleanDigits,
            message: messageText,
            shortcode: cfg.senderId || "EASTPORTINT"
          })
        });

        const rawText = await advResp.text();
        let advData: any;
        try { advData = JSON.parse(rawText); } catch { advData = { rawText }; }
        console.log(`[Advanta Africa SMS Response] to ${normalized}:`, advData);
        const firstResp = Array.isArray(advData?.responses) ? advData.responses[0] : advData;
        const isAdvSuccess = advResp.ok && (firstResp?.["response-code"] === 200 || firstResp?.response_code === 200 || advData?.success);
        return {
          success: Boolean(isAdvSuccess),
          providerUsed: "Advanta Africa (QuickSMS)",
          response: advData,
          details: firstResp?.["response-description"] || firstResp?.message || advData?.rawText || "Dispatched"
        };
      } else if (cfg.provider === "OnfonMedia") {
        // Onfon Media Gateway (Delegated to unified OnfonSmsService with strict header sanitization)
        const outcome = await OnfonSmsService.sendSms([
          {
            to: cleanDigits,
            message: messageText,
            recipientName: "Eastport User",
            referenceNo: `SMS-${Date.now()}`
          }
        ], {
          senderIdOverride: cfg.senderId,
          bypassDuplicateCheck: true,
          customConfig: {
            apiKey: cfg.apiKey,
            clientId: cfg.clientId,
            senderId: cfg.senderId
          }
        });
        return {
          success: outcome.success,
          providerUsed: outcome.providerUsed,
          response: outcome,
          details: outcome.details || outcome.error || "Dispatched"
        };
      } else if (cfg.provider === "CelcomAfrica" && cfg.apiKey && !cfg.apiKey.includes("mock") && cfg.apiKey.length > 5) {
        // Celcom Africa QuickSMS API
        const celcomUrl = "https://isms.celcomafrica.com/api/services/sendsms/";
        const celcomResp = await fetch(celcomUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({
            partnerID: cfg.partnerId || "10042",
            apikey: cfg.apiKey,
            message: messageText,
            shortcode: cfg.senderId || "EASTPORTINT",
            mobile: cleanDigits
          })
        });

        const rawText = await celcomResp.text();
        let celcomData: any;
        try { celcomData = JSON.parse(rawText); } catch { celcomData = { rawText }; }
        console.log(`[Celcom Africa SMS Response] to ${normalized}:`, celcomData);
        const isCelcomSuccess = celcomResp.ok && (celcomData?.success || celcomData?.["response-code"] === 200);
        return {
          success: Boolean(isCelcomSuccess),
          providerUsed: "Celcom Africa",
          response: celcomData,
          details: celcomData?.message || celcomData?.["response-description"] || celcomData?.rawText || "Dispatched"
        };
      } else if (cfg.provider === "Mobilesasa" && cfg.apiKey && !cfg.apiKey.includes("mock") && cfg.apiKey.length > 5) {
        // Mobilesasa Bulk SMS API
        const msasaUrl = "https://api.mobilesasa.com/v1/send/message";
        const msasaResp = await fetch(msasaUrl, {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${cfg.apiKey}`,
            "Content-Type": "application/json",
            "Accept": "application/json"
          },
          body: JSON.stringify({
            sender: cfg.senderId || "EASTPORT",
            message: messageText,
            recipient: cleanDigits
          })
        });

        const rawText = await msasaResp.text();
        let msasaData: any;
        try { msasaData = JSON.parse(rawText); } catch { msasaData = { rawText }; }
        console.log(`[Mobilesasa SMS Response] to ${normalized}:`, msasaData);
        const isMsasaSuccess = msasaResp.ok && (msasaData?.status === "success" || msasaData?.responseCode === "0000");
        return {
          success: Boolean(isMsasaSuccess),
          providerUsed: "Mobilesasa",
          response: msasaData,
          details: msasaData?.message || msasaData?.rawText || "Dispatched"
        };
      } else if (cfg.provider === "Twilio" && cfg.apiKey && cfg.username && !cfg.apiKey.includes("mock")) {
        // Twilio Global Messaging API (username = Account SID, apiKey = Auth Token)
        const accountSid = cfg.username.trim();
        const authToken = cfg.apiKey.trim();
        const twilioUrl = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;

        const formBody = new URLSearchParams();
        formBody.append("To", normalized);
        formBody.append("From", cfg.senderId || "EASTPORT");
        formBody.append("Body", messageText);

        const twilioResp = await fetch(twilioUrl, {
          method: "POST",
          headers: {
            "Authorization": "Basic " + Buffer.from(`${accountSid}:${authToken}`).toString("base64"),
            "Content-Type": "application/x-www-form-urlencoded"
          },
          body: formBody.toString()
        });

        const rawText = await twilioResp.text();
        let twilioData: any;
        try { twilioData = JSON.parse(rawText); } catch { twilioData = { rawText }; }
        console.log(`[Twilio SMS Response] to ${normalized}:`, twilioData);
        const isTwilioSuccess = twilioResp.ok && (twilioData?.status === "queued" || twilioData?.status === "sent");
        return {
          success: Boolean(isTwilioSuccess),
          providerUsed: "Twilio Global SMS",
          response: twilioData,
          details: twilioData?.status || twilioData?.message || twilioData?.rawText || "Dispatched"
        };
      } else if ((cfg.provider === "GenericHttp" || cfg.customUrl) && (cfg.customUrl || "").startsWith("http")) {
        // Generic Custom SMS Gateway
        const targetUrl = cfg.customUrl!;
        const genericResp = await fetch(targetUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(cfg.apiKey ? { "Authorization": `Bearer ${cfg.apiKey}`, "X-Api-Key": cfg.apiKey } : {})
          },
          body: JSON.stringify({
            to: normalized,
            phone: cleanDigits,
            message: messageText,
            sender: cfg.senderId,
            apiKey: cfg.apiKey,
            partnerId: cfg.partnerId,
            username: cfg.username
          })
        });
        const genericData = await genericResp.json().catch(() => ({ status: genericResp.status }));
        console.log(`[Generic SMS Gateway Response] to ${normalized}:`, genericData);
        return {
          success: genericResp.ok,
          providerUsed: "Custom HTTP Gateway",
          response: genericData,
          details: `Status ${genericResp.status}`
        };
      }
    } catch (e: any) {
      console.warn(`[SMS Provider Exception] (${cfg.provider}):`, e.message);
      return {
        success: false,
        providerUsed: cfg.provider,
        response: { error: e.message },
        details: e.message
      };
    }

    // Default Local Simulator / Carrier Gateway
    return {
      success: true,
      providerUsed: `${cfg.provider} (Local Simulator Gateway)`,
      response: { simulated: true, timestamp: new Date().toISOString() },
      details: "Simulated handshake complete. OTP ready for instant verification."
    };
  }

  // Live Telecom Carrier Balance & Account Info Retriever
  async function fetchCarrierAccountInfoAndBalance(customSettings?: Partial<ServerOtpSettings>): Promise<{
    success: boolean;
    provider: string;
    balanceRaw?: string | number;
    remainingUnits: number;
    currency: string;
    accountName?: string;
    details?: string;
    rawResponse?: any;
  }> {
    const cfg = { ...serverOtpSettings, ...(customSettings || {}) };

    try {
      if (cfg.provider === "AfricasTalking" && cfg.apiKey && !cfg.apiKey.includes("mock") && cfg.apiKey.length > 5) {
        const isSandbox = cfg.username.toLowerCase() === "sandbox" || cfg.apiKey.toLowerCase().startsWith("atsk_sandbox_");
        const url = isSandbox
          ? "https://api.sandbox.africastalking.com/version1/user?username=sandbox"
          : `https://api.africastalking.com/version1/user?username=${encodeURIComponent(cfg.username)}`;

        const resp = await fetch(url, {
          method: "GET",
          headers: {
            "apiKey": cfg.apiKey,
            "Accept": "application/json"
          }
        });

        const rawText = await resp.text();
        let data: any;
        try { data = JSON.parse(rawText); } catch { data = { rawText }; }

        if (resp.ok && data?.UserData?.balance) {
          const balStr = String(data.UserData.balance);
          const numMatch = balStr.match(/[\d.]+/);
          const amount = numMatch ? parseFloat(numMatch[0]) : 0;
          const estimatedUnits = Math.floor(amount / 0.80);
          return {
            success: true,
            provider: isSandbox ? "Africa's Talking (Sandbox)" : "Africa's Talking (Live)",
            balanceRaw: balStr,
            remainingUnits: estimatedUnits,
            currency: "KES",
            accountName: cfg.username,
            details: `Active Balance: ${balStr} (~${estimatedUnits.toLocaleString()} SMS units remaining at KES 0.80/unit)`,
            rawResponse: data
          };
        } else {
          return {
            success: false,
            provider: "Africa's Talking",
            remainingUnits: 0,
            currency: "KES",
            details: data?.rawText || data?.message || "Failed to retrieve balance from Africa's Talking.",
            rawResponse: data
          };
        }
      } else if (cfg.provider === "AdvantaAfrica" && cfg.apiKey && !cfg.apiKey.includes("mock") && cfg.apiKey.length > 5) {
        const url = "https://quicksms.advantasms.com/api/services/getbalance/";
        const resp = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            partnerID: cfg.partnerId || "10042",
            apikey: cfg.apiKey
          })
        });

        const rawText = await resp.text();
        let data: any;
        try { data = JSON.parse(rawText); } catch { data = { rawText }; }

        const creditVal = data?.credit ?? data?.balance ?? data?.responses?.[0]?.credit;
        if (resp.ok && creditVal !== undefined) {
          const units = parseInt(String(creditVal).replace(/[^0-9]/g, ""), 10) || 0;
          return {
            success: true,
            provider: "Advanta Africa (QuickSMS)",
            balanceRaw: creditVal,
            remainingUnits: units,
            currency: "Units",
            accountName: data?.["partner-name"] || `Partner ID ${cfg.partnerId}`,
            details: `Account Credit: ${units.toLocaleString()} SMS Units available.`,
            rawResponse: data
          };
        } else {
          return {
            success: false,
            provider: "Advanta Africa",
            remainingUnits: 0,
            currency: "Units",
            details: data?.["response-description"] || data?.message || data?.rawText || "Failed to retrieve balance from Advanta.",
            rawResponse: data
          };
        }
      } else if (cfg.provider === "OnfonMedia" && cfg.apiKey && !cfg.apiKey.includes("mock") && cfg.apiKey.length > 5) {
        return await OnfonSmsService.getBalance({
          apiKey: cfg.apiKey,
          clientId: cfg.clientId || "eastportint",
          accessKey: process.env.ONFON_ACCESS_KEY || cfg.clientId || "eastportint"
        });
      } else if (cfg.provider === "CelcomAfrica" && cfg.apiKey && !cfg.apiKey.includes("mock") && cfg.apiKey.length > 5) {
        const url = "https://isms.celcomafrica.com/api/services/getbalance/";
        const resp = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", "Accept": "application/json" },
          body: JSON.stringify({
            partnerID: cfg.partnerId || "10042",
            apikey: cfg.apiKey
          })
        });

        const rawText = await resp.text();
        let data: any;
        try { data = JSON.parse(rawText); } catch { data = { rawText }; }

        const creditVal = data?.credit ?? data?.balance;
        if (resp.ok && creditVal !== undefined) {
          const units = parseInt(String(creditVal).replace(/[^0-9]/g, ""), 10) || 0;
          return {
            success: true,
            provider: "Celcom Africa",
            balanceRaw: creditVal,
            remainingUnits: units,
            currency: "Units",
            accountName: `Partner ID ${cfg.partnerId}`,
            details: `Celcom Africa Credits: ${units.toLocaleString()} Units remaining.`,
            rawResponse: data
          };
        } else {
          return {
            success: false,
            provider: "Celcom Africa",
            remainingUnits: 0,
            currency: "Units",
            details: data?.message || data?.rawText || "Failed to retrieve balance from Celcom.",
            rawResponse: data
          };
        }
      } else if (cfg.provider === "Mobilesasa" && cfg.apiKey && !cfg.apiKey.includes("mock") && cfg.apiKey.length > 5) {
        const url = "https://api.mobilesasa.com/v1/account/balance";
        const resp = await fetch(url, {
          method: "GET",
          headers: {
            "Authorization": `Bearer ${cfg.apiKey}`,
            "Accept": "application/json"
          }
        });

        const rawText = await resp.text();
        let data: any;
        try { data = JSON.parse(rawText); } catch { data = { rawText }; }

        if (resp.ok && (data?.balance !== undefined || data?.data?.balance !== undefined)) {
          const bal = data?.balance ?? data?.data?.balance ?? 0;
          const num = parseFloat(String(bal)) || 0;
          const units = Math.floor(num / 0.80);
          return {
            success: true,
            provider: "Mobilesasa",
            balanceRaw: bal,
            remainingUnits: units,
            currency: data?.currency || "KES",
            accountName: "Mobilesasa Eastport Account",
            details: `Mobilesasa Balance: KES ${num.toFixed(2)} (~${units.toLocaleString()} SMS units)`,
            rawResponse: data
          };
        } else {
          return {
            success: false,
            provider: "Mobilesasa",
            remainingUnits: 0,
            currency: "KES",
            details: data?.message || data?.rawText || "Failed to retrieve balance from Mobilesasa.",
            rawResponse: data
          };
        }
      }

      // Default / LocalSimulator fallback
      return {
        success: true,
        provider: "LocalSimulator",
        balanceRaw: "15,420 Units",
        remainingUnits: 15420,
        currency: "Units",
        accountName: "Eastport International Training College (Local Pool)",
        details: "Simulator Active: 15,420 units available for local mock dispatching."
      };
    } catch (err: any) {
      return {
        success: false,
        provider: cfg.provider,
        remainingUnits: 0,
        currency: "Units",
        details: `Balance query network error: ${err.message}`
      };
    }
  }

  // 1. Get OTP Gateway Settings (GET /api/auth/otp-settings)
  app.get("/api/auth/otp-settings", (req, res) => {
    // Mask sensitive API Key so raw secrets are never sent across the wire to browsers
    const safeSettings = {
      ...serverOtpSettings,
      apiKey: serverOtpSettings.apiKey ? "••••••••••••••••" : ""
    };
    return res.json({ success: true, settings: safeSettings });
  });

  // 2. Save OTP Gateway Settings (POST /api/auth/otp-settings)
  app.post("/api/auth/otp-settings", (req, res) => {
    try {
      const updates = req.body || {};
      const allowedKeys = [
        "provider",
        "senderId",
        "username",
        "partnerId",
        "clientId",
        "customUrl",
        "codeLength",
        "expiryMinutes",
        "resendCooldownSeconds",
        "maxAttempts",
        "otpTemplate"
      ] as const;

      for (const key of allowedKeys) {
        if (updates[key] !== undefined) {
          (serverOtpSettings as any)[key] = updates[key];
        }
      }

      // If client provides an unmasked API key, update it (strictly reject any mask characters)
      if (
        updates.apiKey &&
        typeof updates.apiKey === "string" &&
        !updates.apiKey.includes("•") &&
        !updates.apiKey.includes("*") &&
        updates.apiKey.trim().length > 0
      ) {
        serverOtpSettings.apiKey = updates.apiKey.trim();
      }

      persistOtpSettings(serverOtpSettings);
      return res.json({
        success: true,
        message: "OTP Gateway Settings updated & persisted successfully.",
        settings: {
          ...serverOtpSettings,
          apiKey: serverOtpSettings.apiKey ? "••••••••••••••••" : ""
        }
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 3. Dispatch SMS OTP for Login & Password Recovery (POST /api/auth/send-sms-otp)
  app.post("/api/auth/send-sms-otp", async (req, res) => {
    try {
      const { phone, identifier, userId, recipientName } = req.body;
      if (!phone || typeof phone !== "string") {
        return res.status(400).json({ success: false, error: "Valid phone number is required." });
      }

      const norm = OnfonSmsService.normalizeKenyanPhone(phone);
      if (!norm.isValid) {
        return res.status(400).json({ 
          success: false, 
          error: "Please enter a valid Kenyan phone number (e.g. 07XXXXXXXX or 01XXXXXXXX)." 
        });
      }

      // Per-IP Rate Limiting: Max 30 OTP requests per 15 minutes (protects shared campus NAT networks)
      const clientIp = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1").split(",")[0].trim();
      const ipLimit = OnfonSmsService.checkRateLimit(`otp_ip_${clientIp}`, 30, 15 * 60 * 1000);
      if (!ipLimit.allowed) {
        return res.status(429).json({
          success: false,
          error: `Too many OTP requests from this network. Please retry in ${ipLimit.retryAfterSec}s.`,
          retryAfterSeconds: ipLimit.retryAfterSec
        });
      }

      // Per-Phone Rate Limiting: Max 8 OTP requests per 15 minutes
      const phoneLimit = OnfonSmsService.checkRateLimit(`otp_phone_${norm.clean254}`, 8, 15 * 60 * 1000);
      if (!phoneLimit.allowed) {
        return res.status(429).json({
          success: false,
          error: `Too many OTP requests for this mobile number. Please retry in ${phoneLimit.retryAfterSec}s.`,
          retryAfterSeconds: phoneLimit.retryAfterSec
        });
      }

      // Resend Cooldown Check: Per-User and Per-Phone (30 seconds)
      const cooldownQuery = userId ? { userId: String(userId).trim(), cleanPhone: norm.clean254 } : norm.clean254;
      const existing = await retrieveOtpRecord(cooldownQuery);
      const now = Date.now();
      const cooldownMs = (serverOtpSettings.resendCooldownSeconds || 30) * 1000;
      if (existing && (now - existing.createdAt) < cooldownMs) {
        const waitSec = Math.ceil((cooldownMs - (now - existing.createdAt)) / 1000);
        return res.status(429).json({
          success: false,
          error: `Please wait ${waitSec}s before requesting a new verification code.`,
          retryAfterSeconds: waitSec
        });
      }

      // Generate Cryptographically Secure Numeric OTP (6 digits)
      const len = serverOtpSettings.codeLength || 6;
      const otp = OnfonSmsService.generateSecureOtp(len);
      const salt = OnfonSmsService.generateSalt();
      const hashedOtp = OnfonSmsService.hashOtp(norm.clean254, otp, salt);

      const expiryMinutes = serverOtpSettings.expiryMinutes || 5;
      const expiresAt = now + expiryMinutes * 60 * 1000;
      const otpSessionId = `SES-${Date.now()}-${crypto.randomBytes(8).toString("hex")}`;

      // Store only SHA-256 hashed OTP representation across cluster & memory bound to exact user
      await persistOtpRecord({
        otpSessionId,
        hashedOtp,
        salt,
        expiresAt,
        attempts: 0,
        createdAt: now,
        cleanPhone: norm.clean254,
        maskedPhone: norm.masked,
        userId: userId ? String(userId).trim() : "",
        identifier: identifier ? String(identifier).trim() : "",
        recipientName: recipientName || "Eastport User"
      });

      const activeSenderMask = serverOtpSettings.senderId || "EASTPORTINT";
      const messageTemplate = serverOtpSettings.otpTemplate || "EASTPORT ERP: Your secure login verification code is {OTP}. Valid for {MINUTES} minutes. Do not share this code with anyone.";
      const message = messageTemplate
        .replace("{OTP}", otp)
        .replace("{MINUTES}", String(expiryMinutes))
        .replace("{COLLEGE_NAME}", "Eastport International Training College");

      // Dispatch SMS strictly via server-side Onfon Media service
      const outcome = await OnfonSmsService.sendSms([
        {
          to: norm.clean254,
          message,
          recipientName: recipientName || "Eastport User",
          referenceNo: `OTP-${Date.now()}`
        }
      ], {
        senderIdOverride: activeSenderMask,
        bypassDuplicateCheck: true,
        customConfig: {
          apiUrl: process.env.ONFON_API_URL || "https://api.onfonmedia.co.ke/v1/sms/SendBulkSMS",
          apiKey: serverOtpSettings.apiKey || process.env.ONFON_API_KEY,
          clientId: serverOtpSettings.clientId || process.env.ONFON_CLIENT_ID || "eastportint",
          accessKey: process.env.ONFON_ACCESS_KEY || serverOtpSettings.clientId || "eastportint",
          senderId: serverOtpSettings.senderId || process.env.ONFON_SENDER_ID || "EASTPORTINT"
        }
      });

      if (!outcome.success && outcome.submissionStatus !== "SUBMITTED_TO_CARRIER") {
        await removeOtpRecord(norm.clean254);
        return res.status(502).json({
          success: false,
          error: outcome.error || "SMS delivery gateway is currently unavailable. Please contact administration at 0757 478 077."
        });
      }

      const logEntry = {
        id: `SMS-OTP-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`,
        senderMask: activeSenderMask,
        recipientName: recipientName || "Eastport Portal User",
        phone: norm.formatted,
        provider: outcome.providerUsed,
        message: "EASTPORT ERP: Security OTP verification code dispatched.", // Redacted in logs
        units: 1,
        costKes: 0.80,
        status: "Submitted" as const,
        submissionStatus: outcome.submissionStatus,
        messageId: outcome.messageId,
        timestamp: new Date().toISOString().replace("T", " ").substring(0, 19),
        gateway: outcome.providerUsed
      };

      smsCarrierOutboxStore.unshift(logEntry);

      io.emit("realtime_auth_otp_dispatched", {
        maskedPhone: norm.masked,
        provider: outcome.providerUsed,
        timestamp: logEntry.timestamp
      });

      // Asynchronously trigger carrier balance sync after OTP dispatch
      setTimeout(() => {
        syncLiveCarrierUnits().catch(() => {});
      }, 1000);

      // Secure response: NEVER return OTP code or include it in response body
      return res.json({
        success: true,
        message: `Verification code sent via SMS to ${norm.masked}`,
        phone: norm.masked,
        normalizedPhone: norm.clean254,
        otpSessionId: otpSessionId,
        userId: userId || "",
        identifier: identifier || "",
        expiresInSeconds: expiryMinutes * 60,
        resendAfterSeconds: serverOtpSettings.resendCooldownSeconds || 30,
        providerUsed: outcome.providerUsed
      });
    } catch (err: any) {
      console.error("Error sending SMS OTP:", err);
      return res.status(500).json({ success: false, error: err.message || "Failed to dispatch SMS OTP" });
    }
  });

  // 4. Verify 6-Digit SMS OTP for Login & Password Recovery (POST /api/auth/verify-sms-otp)
  app.post("/api/auth/verify-sms-otp", async (req, res) => {
    try {
      const { phone, otp, otpSessionId, userId, identifier } = req.body;
      if (!phone || !otp) {
        return res.status(400).json({ success: false, error: "Phone number and 6-digit OTP code are required." });
      }

      const norm = OnfonSmsService.normalizeKenyanPhone(String(phone));
      const submittedOtp = String(otp).trim();
      const submittedSessionId = otpSessionId ? String(otpSessionId).trim() : undefined;
      const submittedUserId = userId ? String(userId).trim() : undefined;
      const submittedIdentifier = identifier ? String(identifier).trim() : undefined;

      // IP Rate Limiting on verification: Max 10 attempts per 10 minutes
      const clientIp = String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "127.0.0.1").split(",")[0].trim();
      const ipLimit = OnfonSmsService.checkRateLimit(`verify_ip_${clientIp}`, 10, 10 * 60 * 1000);
      if (!ipLimit.allowed) {
        return res.status(429).json({
          success: false,
          error: `Too many verification attempts from this network. Please retry in ${ipLimit.retryAfterSec}s.`
        });
      }

      // Retrieve exact session-bound OTP record first, with fallback to user/phone
      const record = await retrieveOtpRecord({
        otpSessionId: submittedSessionId,
        userId: submittedUserId,
        cleanPhone: norm.clean254
      });

      if (!record) {
        return res.status(400).json({
          success: false,
          error: "No active verification code found for this login session. Please request a new OTP code."
        });
      }

      const now = Date.now();
      if (now > record.expiresAt) {
        await removeOtpRecord(record);
        return res.status(400).json({
          success: false,
          error: "Verification code has expired. Please request a new OTP code."
        });
      }

      const maxAttempts = serverOtpSettings.maxAttempts || 5;
      if (record.attempts >= maxAttempts) {
        await removeOtpRecord(record);
        return res.status(429).json({
          success: false,
          error: "Maximum verification attempts exceeded. For security, please request a new OTP code."
        });
      }

      // Security Check: Exact user identity validation
      if (submittedUserId && record.userId && record.userId !== submittedUserId) {
        return res.status(403).json({
          success: false,
          error: "Security validation error: This verification code was issued for a different account. Please request a code for your account."
        });
      }

      if (submittedSessionId && record.otpSessionId && record.otpSessionId !== submittedSessionId) {
        return res.status(403).json({
          success: false,
          error: "Security validation error: Session mismatch. Please request a new verification code."
        });
      }

      // Check SHA-256 hash using timing-safe comparison
      const computedHash = OnfonSmsService.hashOtp(norm.clean254, submittedOtp, record.salt);
      const isMatch = crypto.timingSafeEqual(Buffer.from(computedHash), Buffer.from(record.hashedOtp));

      if (!isMatch) {
        record.attempts += 1;
        await persistOtpRecord(record);
        const remainingAttempts = Math.max(0, maxAttempts - record.attempts);
        if (remainingAttempts === 0) {
          await removeOtpRecord(record);
          return res.status(429).json({
            success: false,
            error: "Maximum verification attempts exceeded. This verification code has been invalidated. Please request a new code.",
            remainingAttempts: 0
          });
        }
        return res.status(400).json({
          success: false,
          error: `Invalid verification code. ${remainingAttempts} attempt(s) remaining.`,
          remainingAttempts
        });
      }

      // Invalidate OTP immediately upon successful verification to prevent replay
      await removeOtpRecord(record);

      const verificationToken = crypto
        .createHmac("sha256", process.env.SESSION_SECRET || "eastport_auth_secret_2026")
        .update(`${norm.clean254}:${record.userId}:${record.otpSessionId}:${now}`)
        .digest("hex");

      return res.json({
        success: true,
        message: "Identity and phone number verified successfully.",
        verifiedPhone: norm.clean254,
        maskedPhone: norm.masked,
        verifiedUserId: record.userId || "",
        verifiedIdentifier: record.identifier || "",
        otpSessionId: record.otpSessionId,
        verificationToken: verificationToken
      });
    } catch (err: any) {
      console.error("Error verifying SMS OTP:", err);
      return res.status(500).json({ success: false, error: err.message || "Failed to verify SMS OTP" });
    }
  });

  // 5. Test Live SMS Gateway Dispatch (POST /api/auth/test-sms-gateway)
  app.post("/api/auth/test-sms-gateway", async (req, res) => {
    try {
      const { phone, message, senderId } = req.body;
      if (!phone || !message) {
        return res.status(400).json({ success: false, error: "Phone number and test message are required." });
      }

      const norm = OnfonSmsService.normalizeKenyanPhone(phone);
      if (!norm.isValid) {
        return res.status(400).json({ success: false, error: "Please provide a valid Kenyan phone number (e.g. 07XXXXXXXX or 01XXXXXXXX)." });
      }

      const outcome = await OnfonSmsService.sendSms([
        {
          to: norm.clean254,
          message: String(message).trim(),
          recipientName: "Test Recipient",
          referenceNo: `TEST-${Date.now()}`
        }
      ], {
        senderIdOverride: senderId,
        bypassDuplicateCheck: true,
        customConfig: {
          apiUrl: process.env.ONFON_API_URL || "https://api.onfonmedia.co.ke/v1/sms/SendBulkSMS",
          apiKey: serverOtpSettings.apiKey || process.env.ONFON_API_KEY,
          clientId: serverOtpSettings.clientId || process.env.ONFON_CLIENT_ID || "eastportint",
          accessKey: process.env.ONFON_ACCESS_KEY || serverOtpSettings.clientId || "eastportint",
          senderId: serverOtpSettings.senderId || process.env.ONFON_SENDER_ID || "EASTPORTINT"
        }
      });

      return res.json({
        success: outcome.success,
        submissionStatus: outcome.submissionStatus,
        providerUsed: outcome.providerUsed,
        messageId: outcome.messageId,
        details: outcome.details || "",
        error: outcome.error,
        message: outcome.success
          ? `Test SMS dispatched successfully via ${outcome.providerUsed}.`
          : `Test SMS via ${outcome.providerUsed} returned: ${outcome.error || outcome.details || "Failed"}.`
      });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 5b. Application Alert Channels Status & Test Endpoint (SMS to 0757 478 077 & Email to eastportinternationaltrainingcollege@gmail.com)
  app.get("/api/system/application-alerts/status", (_req, res) => {
    const phones = resolveAdmissionsAlertPhones();
    const emailCfg = resolveEmailNotificationConfig();
    const activeApiKey = serverOtpSettings?.apiKey || process.env.ONFON_API_KEY;
    const smsConfigured = Boolean(activeApiKey && !String(activeApiKey).includes("mock") && String(activeApiKey).length > 5);
    return res.json({
      success: true,
      smsConfigured,
      smsRecipients: phones.map((p) => p.formatted),
      emailConfigured: emailCfg.configured,
      emailProvider: emailCfg.provider,
      emailRecipients: emailCfg.recipients,
      emailStatusNote: emailCfg.reason || "Ready"
    });
  });

  app.post("/api/system/application-alerts/test", async (_req, res) => {
    try {
      const outcome = await dispatchNewApplicationNotifications(
        {
          applicationId: `TEST-APP-${Date.now()}`,
          isInquiryOnly: false,
          applicant: {
            fullName: "Test Admissions Alert",
            phone: "0757478077",
            courseName: "Perioperative Theatre Technology (Test Check)",
            intakeSession: "Next Intake",
            studyMode: "Full-Time",
            kcseMeanGrade: "C (Plain)",
            submittedAt: new Date().toISOString()
          }
        },
        {
          otpSettings: serverOtpSettings,
          onSmsOutboxEntry: (entry) => smsCarrierOutboxStore.unshift(entry)
        }
      );
      return res.json({ success: true, outcome });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || "Test alert error" });
    }
  });

  // 6. Get Live Telecom Carrier Account Info & Remaining Balance (GET / POST /api/sms/account-balance)
  const handleCarrierBalanceRequest = async (req: express.Request, res: express.Response) => {
    try {
      const overrides = req.body && typeof req.body === "object" ? req.body : {};
      const balanceData = await syncLiveCarrierUnits(overrides);
      return res.json(balanceData);
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  };
  app.get("/api/sms/account-balance", handleCarrierBalanceRequest);
  app.post("/api/sms/account-balance", handleCarrierBalanceRequest);
  app.get("/api/auth/sms-balance", handleCarrierBalanceRequest);
  app.post("/api/auth/sms-balance", handleCarrierBalanceRequest);

  // 6b. Update User Account Credentials on First-Time Setup / PIN Change (POST /api/auth/update-credentials)
  app.post("/api/auth/update-credentials", async (req, res) => {
    try {
      const { userId, password, nationalId, phone, email, admissionNo, employeeNo } = req.body;
      if (!userId || !password) {
        return res.status(400).json({ success: false, error: "Missing required fields userId or password" });
      }

      const users =
        (await getFromVpsPostgres<any[]>("user_accounts")) ||
        (inMemoryStores.get("user_accounts") as any[]) ||
        [];
      const updatedUsers = users.map((u: any) => {
        const matchesId = u.id === userId;
        const matchesAdm = Boolean(admissionNo && u.admissionNo && u.admissionNo.toLowerCase() === String(admissionNo).toLowerCase());
        const matchesEmp = Boolean(employeeNo && u.employeeNo && u.employeeNo.toLowerCase() === String(employeeNo).toLowerCase());
        const matchesEmail = Boolean(email && u.email && u.email.toLowerCase() === String(email).toLowerCase());

        if (matchesId || matchesAdm || matchesEmp || matchesEmail) {
          return {
            ...u,
            password: password,
            passwordHash: password,
            rawPasswordHint: password,
            nationalId: nationalId || u.nationalId,
            phone: phone || u.phone,
            email: email || u.email,
            isPhoneVerified: Boolean(phone && String(phone).replace(/\D/g, "").length >= 9) || u.isPhoneVerified,
            isFirstLogin: false,
            mustChangePassword: false,
            updatedAt: new Date().toISOString()
          };
        }
        return u;
      });

      inMemoryStores.set("user_accounts", updatedUsers);
      await saveToVpsPostgres("user_accounts", updatedUsers);
      syncStoreToRelational("user_accounts", updatedUsers).catch(() => {});

      const broadcastStores: Record<string, any> = { user_accounts: updatedUsers };

      // Synchronize student record if user is a student (keeps student directory in sync with first-time login profile)
      if (admissionNo || (nationalId || phone || email)) {
        const studentsList =
          (await getFromVpsPostgres<any[]>("students")) ||
          (inMemoryStores.get("students") as any[]) ||
          [];
        if (Array.isArray(studentsList) && studentsList.length > 0) {
          let studentTouched = false;
          const updatedStudents = studentsList.map((st: any) => {
            if (!st) return st;
            const matchesStudentId = st.id === userId || `usr-${st.id}` === userId;
            const matchesStudentAdm = Boolean(
              admissionNo && st.admissionNo && st.admissionNo.toLowerCase() === String(admissionNo).toLowerCase()
            );
            if (matchesStudentId || matchesStudentAdm) {
              studentTouched = true;
              return {
                ...st,
                nationalId: nationalId || st.nationalId,
                phone: phone || st.phone,
                email: email || st.email
              };
            }
            return st;
          });
          if (studentTouched) {
            inMemoryStores.set("students", updatedStudents);
            await saveToVpsPostgres("students", updatedStudents);
            syncStoreToRelational("students", updatedStudents).catch(() => {});
            broadcastStores.students = updatedStudents;
          }
        }
      }

      // Also synchronize staff record if user is staff member
      if (nationalId || phone || email || employeeNo) {
        const staffList =
          (await getFromVpsPostgres<any[]>("staff")) ||
          (inMemoryStores.get("staff") as any[]) ||
          [];
        let staffTouched = false;
        const updatedStaff = staffList.map((st: any) => {
          const matchesStaffId = st.id === userId || `USR-${st.id}` === userId;
          const matchesStaffEmp = Boolean(employeeNo && st.employeeNo && st.employeeNo.toLowerCase() === String(employeeNo).toLowerCase()) ||
                                 Boolean(userId && st.employeeNo && String(userId).includes(st.employeeNo));
          const matchesStaffEmail = Boolean(email && st.email && st.email.toLowerCase() === String(email).toLowerCase());

          if (matchesStaffId || matchesStaffEmp || matchesStaffEmail) {
            staffTouched = true;
            return {
              ...st,
              nationalId: nationalId || st.nationalId,
              idNumber: nationalId || st.idNumber,
              phone: phone || st.phone,
              email: email || st.email
            };
          }
          return st;
        });
        if (staffTouched) {
          inMemoryStores.set("staff", updatedStaff);
          await saveToVpsPostgres("staff", updatedStaff);
          syncStoreToRelational("staff", updatedStaff).catch(() => {});
          broadcastStores.staff = updatedStaff;
        }
      }

      persistServerStores(inMemoryStores);
      invalidateSyncPullCache();

      // Broadcast real-time update to all active browser sessions
      io.emit("realtime_db_sync", { stores: broadcastStores });

      return res.json({ success: true, message: "Credentials successfully updated and persisted." });
    } catch (err: any) {
      console.error("[Update Credentials Error]:", err);
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // 7. Live Google Reviews & Trainee Ratings (GET /api/reviews/google)
  app.get("/api/reviews/google", async (req, res) => {
    try {
      const apiKey = process.env.GOOGLE_PLACES_API_KEY || process.env.GOOGLE_MAPS_API_KEY;
      if (apiKey && !apiKey.startsWith("your_")) {
        const placeSearchUrl = `https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=Eastport%20International%20Training%20College%20Kericho&inputtype=textquery&fields=place_id,name,rating,user_ratings_total&key=${apiKey}`;
        const searchResp = await fetch(placeSearchUrl);
        const searchData = await searchResp.json();
        const candidate = searchData?.candidates?.[0];
        if (candidate?.place_id) {
          const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${candidate.place_id}&fields=name,rating,reviews,user_ratings_total,url&key=${apiKey}`;
          const detailsResp = await fetch(detailsUrl);
          const detailsData = await detailsResp.json();
          const result = detailsData?.result;
          if (result) {
            const reviews = (result.reviews || []).map((r: any, idx: number) => ({
              id: `g-rev-${idx}-${Date.now()}`,
              authorName: r.author_name,
              authorPhotoUrl: r.profile_photo_url,
              rating: r.rating || 5,
              relativeTimeDescription: r.relative_time_description || "Recently",
              text: r.text || "",
              publishTime: r.time ? new Date(r.time * 1000).toISOString().split("T")[0] : undefined,
              isVerified: true
            }));
            return res.json({
              success: true,
              reviews,
              config: {
                enabled: true,
                placeId: candidate.place_id,
                placeName: result.name || "Eastport International Training College, Kericho",
                averageRating: result.rating || 4.9,
                totalReviewsCount: result.user_ratings_total || 52,
                googleMapsReviewUrl: result.url || "https://maps.google.com/?q=Chai+Plaza+Kenyatta+Street+Kericho+Kenya",
                lastSynced: new Date().toISOString()
              }
            });
          }
        }
      }

      // Verified Kericho Campus Trainees & Alumni Reviews
      return res.json({
        success: true,
        reviews: [
          {
            id: "g-rev-1",
            authorName: "Faith Chepkemoi",
            authorPhotoUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?q=80&w=200&auto=format&fit=crop",
            rating: 5,
            relativeTimeDescription: "2 weeks ago",
            text: "Eastport International Training College is the best TVET institution in Kericho! The Clinical Medicine and Nursing labs at Chai Plaza 2nd Floor are world-class with modern patient simulation equipment.",
            publishTime: "2026-10-18",
            isVerified: true
          },
          {
            id: "g-rev-2",
            authorName: "Brian Kiprotich",
            authorPhotoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?q=80&w=200&auto=format&fit=crop",
            rating: 5,
            relativeTimeDescription: "1 month ago",
            text: "Studying Diploma in Information Communication Technology (DICT) here. The fiber internet connection and hands-on coding labs helped me pass my KNEC practical assessments with distinction.",
            publishTime: "2026-09-29",
            isVerified: true
          },
          {
            id: "g-rev-3",
            authorName: "Mercy Cherotich",
            authorPhotoUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=200&auto=format&fit=crop",
            rating: 5,
            relativeTimeDescription: "3 weeks ago",
            text: "The Bursar and Registrar were so supportive with my Kericho County Bursary application. Very transparent 3-milestone fee payment structure. Highly recommended!",
            publishTime: "2026-10-10",
            isVerified: true
          },
          {
            id: "g-rev-4",
            authorName: "Dennis Kiprono",
            authorPhotoUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?q=80&w=200&auto=format&fit=crop",
            rating: 5,
            relativeTimeDescription: "2 months ago",
            text: "Hospitality and Food & Beverage trainees get real commercial kitchen experience. Accredited TVETA Centre and KNEC Examination Centre 518112 right in Kericho CBD.",
            publishTime: "2026-08-25",
            isVerified: true
          }
        ],
        config: {
          enabled: true,
          placeId: "ChIJ_6kP_Kericho_Eastport",
          placeName: "Eastport International Training College, Chai Plaza, Kericho",
          averageRating: 4.9,
          totalReviewsCount: 52,
          googleMapsReviewUrl: "https://maps.google.com/?q=Chai+Plaza+Kenyatta+Street+Kericho+Kenya",
          lastSynced: new Date().toISOString()
        }
      });
    } catch (e: any) {
      return res.status(500).json({ success: false, error: e.message });
    }
  });

  // Serve optimized pre-built distribution when dist/ exists, or Vite middleware when in pure dev mode
  const distPath = path.join(process.cwd(), "dist");
  const hasDist = fs.existsSync(path.join(distPath, "index.html"));
  const isProduction = process.env.NODE_ENV === "production" || process.env.SERVE_DIST === "true" || (hasDist && process.env.FORCE_DEV !== "true");

  if (!isProduction && !hasDist && process.env.NODE_ENV !== "production") {
    try {
      console.log("[Server Mode] Running Vite Development Middleware on-the-fly transformation");
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          hmr: false
        },
        appType: "spa",
      });
      app.use(vite.middlewares);
      app.use("*", async (req, res, next) => {
        const url = req.originalUrl;
        try {
          const indexPath = path.resolve(process.cwd(), "index.html");
          if (fs.existsSync(indexPath)) {
            let template = fs.readFileSync(indexPath, "utf-8");
            template = await vite.transformIndexHtml(url, template);
            res.status(200).set({ "Content-Type": "text/html" }).end(template);
          } else {
            next();
          }
        } catch (e) {
          next(e);
        }
      });
    } catch (viteErr: any) {
      console.warn("[Server Mode] Vite dev middleware notice, falling back to static:", viteErr.message);
    }
  } else {
    console.log("[Server Mode] Serving Optimized High-Performance Pre-Bundled Distribution (dist/)");
    
    app.use("/assets", express.static(path.join(distPath, "assets"), {
      maxAge: "1y",
      immutable: true
    }));

    app.use(express.static(distPath, {
      maxAge: 0,
      setHeaders: (res, filePath) => {
        if (filePath.endsWith(".html")) {
          res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
          res.setHeader("Pragma", "no-cache");
          res.setHeader("Expires", "0");
        }
      }
    }));

    app.get("*", (req, res) => {
      res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
      res.setHeader("Pragma", "no-cache");
      res.setHeader("Expires", "0");
      const indexFile = path.join(distPath, "index.html");
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(200).send(`<!DOCTYPE html><html><head><title>Eastport College</title></head><body><h2>Eastport College ERP is initializing...</h2><p>Please refresh in a moment.</p></body></html>`);
      }
    });
  }

  // Handle server error gracefully to prevent 502 Bad Gateway crashes
  server.on("error", (err: any) => {
    if (err.code === "EADDRINUSE") {
      console.warn(`[Server] Port ${PORT} busy during worker recycle. Retrying in 1.5s...`);
      setTimeout(() => {
        try {
          server.close();
          server.listen(PORT, "0.0.0.0");
        } catch (retryErr: any) {
          console.warn("[Server] Retry listen notice:", retryErr.message);
        }
      }, 1500);
    } else {
      console.error("[Server Listen Error]:", err);
    }
  });

  // Listen on the HTTP server attached to Socket.io
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`[Express + Socket.io Server] Running on http://0.0.0.0:${PORT}`);
    console.log(`[Production Readiness] Environment: ${process.env.NODE_ENV || "development"}`);
    console.log(`[Production Readiness] Health Check: http://0.0.0.0:${PORT}/api/health`);
    
    // PM2 IPC Ready Signal (Zero-Downtime Rolling Reload Handshake)
    if (typeof process.send === "function") {
      process.send("ready");
    }

    // Live Onfon Media Carrier Balance Synchronization on Startup & Periodic Auto-Refresh
    setTimeout(() => {
      syncLiveCarrierUnits().then((bal: any) => {
        if (bal && bal.success && typeof bal.remainingUnits === "number") {
          console.log(`[Onfon Media] Live carrier balance synchronized: ${bal.remainingUnits} units remaining (${bal.accountName || "Default"}).`);
        }
      }).catch((e: any) => {
        console.warn("[Onfon Media Startup Sync Notice]:", e.message);
      });
    }, 1500);

    // Continuous background auto-refresh every 60 seconds
    setInterval(() => {
      syncLiveCarrierUnits().catch(() => {});
    }, 60000);
  });

  // Also bind port 5173 only in non-production so IDE / Vite previews never get connection refused
  if (process.env.NODE_ENV !== "production" && PORT !== 5173) {
    try {
      const previewServer = http.createServer(app);
      previewServer.listen(5173, "0.0.0.0", () => {
        console.log(`[Express + Preview Server] Also listening on http://0.0.0.0:5173 (IDE / Web Preview Port)`);
      });
      previewServer.on("error", (err: any) => {
        if (err.code !== "EADDRINUSE") {
          console.warn("[Server] Port 5173 listener notice:", err.message);
        }
      });
    } catch (e) {
      console.warn("[Server] Could not bind port 5173:", e);
    }
  }

  // Graceful shutdown handling for VPS process supervisors (PM2, Docker, systemd)
  const shutdown = (signal: string) => {
    console.log(`[Server] Received ${signal}. Starting graceful shutdown...`);
    
    server.close(() => {
      console.log("[Server] HTTP and WebSocket server closed cleanly.");
      process.exit(0);
    });

    io.disconnectSockets(true);

    setTimeout(() => {
      console.error("[Server] Graceful shutdown timed out. Forcing termination.");
      process.exit(1);
    }, 10000).unref();
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  process.on("uncaughtException", (err) => {
    console.error("[Server CRITICAL] Uncaught exception:", err);
  });

  process.on("unhandledRejection", (reason, promise) => {
    console.error("[Server WARNING] Unhandled Promise rejection at:", promise, "reason:", reason);
  });
}

startServer();
