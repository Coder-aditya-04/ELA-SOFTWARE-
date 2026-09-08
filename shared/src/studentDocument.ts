export type StudentDocType =
  | 'passport'
  | 'marksheet_10'
  | 'marksheet_12'
  | 'degree'
  | 'ielts_trf'
  | 'sop'
  | 'lor'
  | 'application_receipt'
  | 'offer_letter'
  | 'visa'
  | 'other';

export const STUDENT_DOC_TYPE_LABEL: Record<StudentDocType, string> = {
  passport: 'Passport',
  marksheet_10: '10th marksheet',
  marksheet_12: '12th marksheet',
  degree: 'Degree certificate',
  ielts_trf: 'IELTS TRF',
  sop: 'Statement of Purpose',
  lor: 'Letter of Recommendation',
  application_receipt: 'University application receipt',
  offer_letter: 'Offer letter',
  visa: 'Visa',
  other: 'Other',
};

export interface StudentDocument {
  id: string;
  type: StudentDocType;
  label: string;
  storagePath: string;
  sizeBytes: number;
  contentType: string;
  verified: boolean;
  uploadedBy: string;
  uploadedByName: string;
  uploadedAt: string;
}
