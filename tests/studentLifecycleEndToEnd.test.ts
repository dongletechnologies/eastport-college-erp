import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { DataPoolingService } from '../src/services/dataPoolingService';
import { AlumniService } from '../src/services/alumniService';
import { EastportCollegeDatabase } from '../src/db';
import { getCourseCodeAbbreviation, getNextReceiptNumber } from '../src/utils/idFormatter';
import { Gender, StudentStatus, type GraduationPosting } from '../src/types';

const rootDir = process.cwd();

describe('Eastport Full Student Lifecycle End-to-End Verification (Application -> Graduation)', () => {
  it('Stage 1: Online Application posts atomically to POST /api/public/apply and broadcasts to Admissions', () => {
    const serverTs = fs.readFileSync(path.join(rootDir, 'server.ts'), 'utf8');
    const portalTsx = fs.readFileSync(path.join(rootDir, 'src/components/PublicOnlineApplicationPortal.tsx'), 'utf8');

    assert.match(serverTs, /app\.post\("\/api\/public\/apply"/);
    assert.match(serverTs, /saveToVpsPostgres\("applicants"/);
    assert.match(serverTs, /io\.emit\("online_application_submitted"/);
    assert.match(portalTsx, /await fetch\("\/api\/public\/apply"/);
    assert.doesNotMatch(portalTsx, /status:\s*"Approved",\s*\/\/ Ready for instant admissions/);
  });

  it('Stage 2 & 5: Course code standardization (PC) and shortened receipt format (EITC-YYMM-SEQ)', () => {
    assert.strictEqual(getCourseCodeAbbreviation('Computer Packages'), 'PC');
    assert.strictEqual(getCourseCodeAbbreviation('Diploma in Perioperative Theatre Technology'), 'DPTT');
    const nextRec = getNextReceiptNumber([{ receiptNumber: 'EITC-2612-041' }], 2026, 12);
    assert.strictEqual(nextRec, 'EITC-2612-042');
  });

  it('Stage 3 & 5: First-time login syncs students & M-Pesa C2B / STK / Bank IPN auto-credit fee bills with SMS receipts', () => {
    const serverTs = fs.readFileSync(path.join(rootDir, 'server.ts'), 'utf8');
    assert.match(serverTs, /Synchronize student record if user is a student/);
    assert.match(serverTs, /function matchStudentByAccountRef/);
    assert.match(serverTs, /async function processIncomingStudentPayment/);
    assert.match(serverTs, /pendingStkRequests\.set\(/);
    assert.match(serverTs, /app\.post\("\/api\/ncba\/ipn", handleBankIpnWebhook\)/);
    assert.match(serverTs, /app\.post\("\/api\/bank\/ipn", handleBankIpnWebhook\)/);
    assert.match(serverTs, /EASTPORT COLLEGE: Confirmed\. Received KES/);
    assert.match(serverTs, /OnfonSmsService\.sendSms/);
  });

  it('Stage 2 -> 6 Full Chain: Enrol Student -> Settle Fees -> Post to Graduation List -> Approve -> Confer -> Alumni & Clearance', () => {
    // Isolate test collections in memory (no server push)
    EastportCollegeDatabase.save('students', [], { skipServerPush: true });
    EastportCollegeDatabase.save('fee_bills', [], { skipServerPush: true });
    EastportCollegeDatabase.save('fee_receipts', [], { skipServerPush: true });
    EastportCollegeDatabase.save('graduation_postings', [], { skipServerPush: true });
    EastportCollegeDatabase.save('graduation_list_entries', [], { skipServerPush: true });
    EastportCollegeDatabase.save('alumni_records', [], { skipServerPush: true });
    EastportCollegeDatabase.save('student_clearance_records', [], { skipServerPush: true });

    // 1. Enrol student from approved online application with full payment settled
    const enrolResult = DataPoolingService.poolNewStudentEnrollment({
      fullName: 'Mercy Chebet Langat',
      gender: Gender.FEMALE,
      dateOfBirth: '2003-04-18',
      classId: 'HLTH-D-PTT',
      streamId: 'HLTH-D-PTT-M',
      guardianName: 'Joseph Langat',
      guardianPhone: '0712345678',
      studentPhone: '0798765432',
      studentEmail: 'mercy.langat@example.com',
      nationalIdNo: '39123456',
      currentStudents: [],
      currentParents: [],
      currentFeeBills: [],
      currentReceipts: [],
      activeYearId: '2026',
      activeTermId: 'Y2026-T1',
      customTuitionFee: 28000,
      billingScope: 'SINGLE_TERM',
      initialPaymentAmount: 50000, // Fully clears single-term tuition + levies invoice
      paymentMethod: 'M-Pesa Paybill 888880',
      paymentReference: 'QJK8899001',
      paymentDate: '2026-12-08'
    });

    const student = enrolResult.newStudent;
    assert.match(student.admissionNo, /^EITC\/DPTT\/\d{3,4}\/026$/);
    assert.strictEqual(student.balance, 0, 'Fully paid student must have KES 0 balance');
    assert.ok((student as any).courseName.toLowerCase().includes('perioperative'), 'Student carries full courseName');
    assert.ok(enrolResult.newReceipts.length >= 1, 'Receipt generated for initial payment');
    assert.match(enrolResult.newReceipts[0].receiptNumber || '', /^EITC-2612-\d{3,4}$/, 'Shortened EITC-YYMM-SEQ receipt format');
    assert.ok(enrolResult.newStudentUserAccount?.admissionNo === student.admissionNo, 'Portal user account auto-provisioned');

    EastportCollegeDatabase.save('students', enrolResult.updatedStudents, { skipServerPush: true });

    // 2. Create Graduation Posting
    const posting: GraduationPosting = {
      id: 'GRAD-E2E-2026',
      title: '6th Annual TVETA Graduation Congregation - Class of 2026',
      graduationYear: 2026,
      graduationDate: '2026-12-18',
      venue: 'Eastport Main Pavilion, Kericho',
      status: 'Final List Published',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    AlumniService.saveGraduationPosting(posting);

    // 3. Post Student to Graduation List & Bulk Approve Fee-Cleared
    const posted = AlumniService.postStudentsToGraduationList(posting.id, [student], {
      defaultClassification: 'Distinction',
      overrideAwardLevel: 'AUTO',
      defaultListStatus: 'Provisional',
      defaultGownSize: 'M',
      postedBy: 'Registrar'
    });
    assert.strictEqual(posted.added, 1);

    const approved = AlumniService.bulkApproveClearedCandidates(posting.id, [student], 'Principal Mutai');
    assert.strictEqual(approved.approvedCount, 1);

    // 4. Confer Approved Graduands -> Student becomes GRADUATED, Alumni & 6-Dept e-Clearance created
    const conferRes = AlumniService.conferGraduationPostingList(posting, [student], 'Principal Mutai');
    assert.strictEqual(conferRes.conferredCount, 1);
    assert.strictEqual(conferRes.alumni.length, 1);
    assert.strictEqual(conferRes.alumni[0].awardLevel, 'Diploma');
    assert.strictEqual(conferRes.alumni[0].finalGrade, 'Distinction');

    const finalStudent = conferRes.updatedStudents.find(s => s.id === student.id);
    assert.strictEqual(finalStudent?.status, StudentStatus.GRADUATED);
    assert.strictEqual(AlumniService.getGraduationPostings()[0].status, 'Conferred');
    assert.strictEqual(AlumniService.getGraduationListEntries(posting.id)[0].listStatus, 'Conferred');
    assert.ok(AlumniService.getClearanceRecords().some(c => c.studentId === student.id), 'e-Clearance record created');
  });
});
