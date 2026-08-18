import { useEffect, useState } from 'react';
import { PROGRAM_LABEL, type Student, type StudentDocument } from '@ela/shared';
import { useAuth } from '../../context/AuthContext';
import { getStudent } from '../../lib/students';
import { listStudentDocuments } from '../../lib/documents';
import { AbroadStageTracker } from '../../components/AbroadStageTracker';
import { DocumentUploader } from '../../components/DocumentUploader';
import { DocumentList } from '../../components/DocumentList';

export function PortalHome() {
  const { studentId } = useAuth();
  const [student, setStudent] = useState<Student | null | undefined>(undefined);
  const [documents, setDocuments] = useState<StudentDocument[]>([]);

  async function reload() {
    if (!studentId) return;
    const [s, docs] = await Promise.all([
      getStudent(studentId),
      listStudentDocuments(studentId),
    ]);
    setStudent(s);
    setDocuments(docs);
  }

  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  if (student === undefined) {
    return <div className="p-8 text-center text-sm text-muted">Loading…</div>;
  }
  if (student === null || !studentId) {
    return (
      <div className="rounded-card border border-line bg-surface p-8 text-center shadow-card">
        Couldn't find your file. Please contact ELA Nashik Centre.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4" data-screen-label="Student portal">
      <div className="rounded-card border border-line border-b-[3px] border-b-brand bg-surface p-5 shadow-card backdrop-blur-glass">
        <h1 className="m-0 font-display text-2xl font-bold tracking-tight">
          Hi {student.name.split(' ')[0]} 👋
        </h1>
        <p className="m-0 mt-1.5 text-sm text-muted">
          {PROGRAM_LABEL[student.program]}
          {student.countries.length > 0 ? ` — ${student.countries.join(', ')}` : ''}
        </p>
      </div>

      <div className="rounded-card border border-line border-b-[3px] border-b-brand bg-surface p-5 shadow-card backdrop-blur-glass">
        <div className="mb-4 font-display text-xl font-semibold tracking-tight">
          Your application stage
        </div>
        <AbroadStageTracker stage={student.abroadStage} notes={student.abroadNotes} editable={false} />
      </div>

      <div className="rounded-card border border-line border-b-[3px] border-b-brand bg-surface p-5 shadow-card backdrop-blur-glass">
        <div className="mb-1 font-display text-xl font-semibold tracking-tight">
          Your documents
        </div>
        <p className="m-0 mb-4 text-sm text-muted">
          Upload your passport, marksheets, and other paperwork here — the office can see and
          download anything you add.
        </p>
        <DocumentUploader studentId={student.id} onUploaded={reload} />
        <div className="mt-4">
          <DocumentList
            studentId={student.id}
            documents={documents}
            canManage={false}
            onChanged={reload}
          />
        </div>
      </div>
    </div>
  );
}
