import type { Mode, Program } from './student';

export interface Batch {
  id: string;
  name: string;
  program: Extract<Program, 'english_speaking' | 'ielts'>;
  mode: Mode | null;
  timing: string;
  faculty: string;
  active: boolean;
  studentCount: number;
}

export interface BatchDraft {
  name: string;
  program: Extract<Program, 'english_speaking' | 'ielts'>;
  mode: Mode | null;
  timing: string;
  faculty: string;
}
