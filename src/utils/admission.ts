import { generateStudentAdmissionNo } from "./idFormatter";

export function generateEITCAdmissionNo(
  sequenceNumber: number,
  courseOrClass?: string,
  year: number | string = 2026
): string {
  return generateStudentAdmissionNo(sequenceNumber, courseOrClass, year);
}

export { generateStudentAdmissionNo };
