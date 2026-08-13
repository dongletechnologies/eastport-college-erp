import express from "express";
import http from "http";
import path from "path";
import { Server } from "socket.io";
import { createServer as createViteServer } from "vite";
import { testVpsDatabaseConnection } from "./src/db/vpsPostgres";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Create HTTP Server for Socket.io attachment
  const server = http.createServer(app);

  // Initialize Socket.io Real-Time Engine for Multi-User Access
  const io = new Server(server, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"]
    }
  });

  app.use(express.json());

  // real-time active users counter
  let activeConnectedUsers = 0;

  io.on("connection", (socket) => {
    activeConnectedUsers++;
    console.log(`[Socket.io Realtime] Client connected: ${socket.id}. Active users: ${activeConnectedUsers}`);

    // Broadcast connected user count
    io.emit("active_users_count", activeConnectedUsers);

    // Join Role-based channel rooms (Teachers, Bursars, Administrators, Parents, Librarians, Security Guards, Nurses, Store Managers, Transport, Hostel Wardens, Auditors)
    socket.on("join_role_room", (data: { role: string; userId?: string; classId?: string }) => {
      if (data.role) {
        // Sanitize role name for room identifier (e.g. "Librarian" -> "role:librarian")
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

  // API Route for automatic server-side admissions migration and ID generation
  app.post("/api/admissions/migrate-student", (req, res) => {
    try {
      const { applicant, existingStudentsCount } = req.body;
      if (!applicant) {
        return res.status(400).json({ error: "Applicant data is required" });
      }

      // Generate IDs server-side
      const randomIdSuffix = Math.floor(10000 + Math.random() * 90000);
      const studentId = `S-${randomIdSuffix}`;
      
      const count = typeof existingStudentsCount === "number" ? existingStudentsCount : 3;
      const nextAdmNo = "MS-0" + (100 + count + 1);

      const finalClassId = applicant.classApplied;
      const finalStreamId = applicant.streamApplied || `${finalClassId}-N`;

      // Structure real student database record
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

      // Broadcast live new admission event via Socket.io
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

  // Serve Vite in development, static files in production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Listen on the HTTP server attached to Socket.io
  server.listen(PORT, "0.0.0.0", () => {
    console.log(`[Express + Socket.io Server] Running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
