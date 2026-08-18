export type AttendanceMark = 'P' | 'A';

export interface AttendanceDay {
  id: string; // `${date}_${batchId}`
  batchId: string;
  batchName: string;
  date: string; // ISO yyyy-MM-dd
  records: Record<string, AttendanceMark>; // studentId -> mark
  presentCount: number;
  absentCount: number;
  markedBy: string;
  markedByName: string;
  markedAt: string;
  updatedAt: string;
}
