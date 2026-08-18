export type StudentStatus = 'enquiry' | 'registered' | 'dropped';
export type Program = 'english_speaking' | 'ielts' | 'study_abroad';
export type Mode = 'online' | 'offline';
export type FeeMode = 'one_time' | 'installment';
export type AbroadStage =
  | 'documents'
  | 'exams'
  | 'applications'
  | 'offer'
  | 'visa'
  | 'departed';

export interface Installment {
  dueDate: string; // ISO yyyy-MM-dd
  amount: number;
  paid: boolean;
}

export interface StudentNote {
  text: string;
  at: string; // ISO timestamp
  by: string;
}

/** An enquiry and a registered student are the same document; only `status` changes. */
export interface Student {
  id: string;
  status: StudentStatus;

  name: string;
  contact: string;
  parentContact: string;
  email: string | null;
  qualification: string;
  city: string;
  state: string;

  program: Program;
  mode: Mode | null;
  countries: string[];
  batchId: string | null;
  batchName: string | null;

  enquiryDate: string; // ISO yyyy-MM-dd
  enrollmentDate: string | null;

  totalFee: number;
  feeMode: FeeMode;
  installments: Installment[];

  paidAmount: number;
  pendingAmount: number;

  counsellorId: string;
  counsellorName: string;

  abroadStage: AbroadStage | null;
  abroadNotes: Array<{ stage: string; note: string; date: string; by: string }>;

  /** Set once a counsellor/director creates this student's own portal login. */
  portalUid: string | null;
  portalEmail: string | null;

  notes: StudentNote[];
  lastReminderAt: string | null;
}

export const PROGRAM_LABEL: Record<Program, string> = {
  english_speaking: 'English Speaking',
  ielts: 'IELTS',
  study_abroad: 'Study Abroad',
};

export const ABROAD_STAGES: AbroadStage[] = [
  'documents',
  'exams',
  'applications',
  'offer',
  'visa',
  'departed',
];

export const ABROAD_STAGE_LABEL: Record<AbroadStage, string> = {
  documents: 'Documents',
  exams: 'Exams',
  applications: 'Applications',
  offer: 'Offer',
  visa: 'Visa',
  departed: 'Departed',
};

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Andaman and Nicobar Islands',
  'Chandigarh',
  'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi',
  'Jammu and Kashmir',
  'Ladakh',
  'Lakshadweep',
  'Puducherry',
] as const;

export const STUDY_ABROAD_COUNTRIES = [
  'UK',
  'Canada',
  'USA',
  'Australia',
  'Germany',
  'Ireland',
] as const;
