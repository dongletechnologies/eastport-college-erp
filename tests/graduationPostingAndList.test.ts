import { describe, it } from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { AlumniService, deduceAwardLevel } from '../src/services/alumniService';
import { EastportCollegeDatabase } from '../src/db';
import { Gender, StudentStatus, type Student, type GraduationPosting } from '../src/types';

describe('Graduation Posting & Official Graduation List Engine', () => {
  it('1. Correctly deduces Eastport award levels from course names', () => {
    assert.strictEqual(deduceAwardLevel('Diploma in Perioperative Theatre Technology'), 'Diploma');
    assert.strictEqual(deduceAwardLevel('Computer Packages', 'CLS-PC-2026'), 'Short Course');
    assert.strictEqual(deduceAwardLevel('Certified Nurse Assistant / Caregiving', 'C12-CNA'), 'Craft Certificate');
    assert.strictEqual(deduceAwardLevel('Higher Diploma in Business Administration'), 'Higher Diploma');
    assert.strictEqual(deduceAwardLevel('Artisan in Electrical Installation'), 'Artisan');
  });

  it('2. Creates Graduation Posting, posts students without duplicates, and bulk-approves only fee-cleared candidates', () => {
    EastportCollegeDatabase.save('graduation_postings', [], { skipServerPush: true });
    EastportCollegeDatabase.save('graduation_list_entries', [], { skipServerPush: true });

    const posting: GraduationPosting = {
      id: 'GRAD-POST-TEST-2026',
      title: '6th Annual TVETA Graduation Congregation - Class of 2026',
      graduationYear: 2026,
      graduationDate: '2026-12-04',
      venue: 'Eastport International Training College Main Pavilion',
      status: 'Provisional List Open',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const savedPostings = AlumniService.saveGraduationPosting(posting);
    assert.strictEqual(savedPostings.length, 1);
    assert.strictEqual(AlumniService.getGraduationPostings()[0].id, 'GRAD-POST-TEST-2026');

    const sampleStudents: Student[] = [
      {
        id: 'S-GRAD-TEST-1',
        admissionNo: 'EITC/CG/901/026',
        fullName: 'Alice Chepkoech',
        gender: Gender.FEMALE,
        classId: 'C12-CNA',
        streamId: 'STR-1',
        status: StudentStatus.ACTIVE,
        admissionDate: '2026-01-12',
        dateOfBirth: '2001-05-10',
        balance: 0
      },
      {
        id: 'S-GRAD-TEST-2',
        admissionNo: 'EITC/PC/902/026',
        fullName: 'Brian Kiprotich',
        gender: Gender.MALE,
        classId: 'CLS-PC-2026',
        streamId: 'STR-1',
        status: StudentStatus.ACTIVE,
        admissionDate: '2026-01-12',
        dateOfBirth: '2002-08-14',
        balance: 1500
      }
    ];

    const firstPost = AlumniService.postStudentsToGraduationList(posting.id, sampleStudents, {
      defaultClassification: 'Distinction',
      overrideAwardLevel: 'AUTO',
      defaultListStatus: 'Provisional',
      defaultGownSize: 'M',
      postedBy: 'Registrar Test'
    });
    assert.strictEqual(firstPost.added, 2);
    assert.strictEqual(firstPost.skipped, 0);

    // Re-posting same students must skip duplicates
    const dupPost = AlumniService.postStudentsToGraduationList(posting.id, sampleStudents, {
      defaultClassification: 'Distinction',
      overrideAwardLevel: 'AUTO',
      defaultListStatus: 'Provisional',
      postedBy: 'Registrar Test'
    });
    assert.strictEqual(dupPost.added, 0);
    assert.strictEqual(dupPost.skipped, 2);

    // Bulk approve fee-cleared candidates: Alice (bal 0) approved, Brian (bal 1500) stays Provisional
    const bulkRes = AlumniService.bulkApproveClearedCandidates(posting.id, sampleStudents, 'Principal Mutai');
    assert.strictEqual(bulkRes.approvedCount, 1);

    const listed = AlumniService.getGraduationListEntries(posting.id);
    const alice = listed.find(e => e.studentId === 'S-GRAD-TEST-1');
    const brian = listed.find(e => e.studentId === 'S-GRAD-TEST-2');
    assert.strictEqual(alice?.listStatus, 'Cleared & Approved');
    assert.strictEqual(brian?.listStatus, 'Provisional');
  });

  it('3. Server protects graduation_postings and graduation_list_entries in PROTECTED_ARRAY_STORES', () => {
    const serverTs = fs.readFileSync(path.join(process.cwd(), 'server.ts'), 'utf8');
    assert.match(serverTs, /"graduation_postings"/);
    assert.match(serverTs, /"graduation_list_entries"/);
  });
});
