import { ABROAD_STAGE_LABEL, ABROAD_STAGES, type Student } from '@ela/shared';

export function StudyAbroadPipeline({
  students,
  onOpen,
}: {
  students: Student[];
  onOpen: (studentId: string) => void;
}) {
  if (students.length === 0) {
    return (
      <div className="px-5 py-11 text-center">
        <div className="font-display text-xl font-semibold tracking-tight">
          No study abroad students yet
        </div>
        <p className="m-0 mt-2 text-sm text-muted">
          Register one from a study abroad enquiry to see the pipeline.
        </p>
      </div>
    );
  }

  const unstaged = students.filter((s) => !s.abroadStage);

  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {ABROAD_STAGES.map((stage) => {
        const inStage = students.filter((s) => s.abroadStage === stage);
        return (
          <div key={stage} className="w-[220px] flex-none">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-xs font-bold uppercase tracking-wide text-muted">
                {ABROAD_STAGE_LABEL[stage]}
              </span>
              <span className="font-mono text-xs text-muted">{inStage.length}</span>
            </div>
            <div className="flex min-h-[60px] flex-col gap-2">
              {inStage.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => onOpen(s.id)}
                  className="rounded-card border border-line bg-surface p-3 text-left shadow-card backdrop-blur-glass hover:border-brand"
                >
                  <div className="text-sm font-semibold">{s.name}</div>
                  <div className="mt-0.5 text-xs text-muted">
                    {s.countries.join(', ') || 'No country yet'}
                  </div>
                </button>
              ))}
            </div>
          </div>
        );
      })}

      {unstaged.length > 0 && (
        <div className="w-[220px] flex-none">
          <div className="mb-2 flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wide text-muted">
              No stage set
            </span>
            <span className="font-mono text-xs text-muted">{unstaged.length}</span>
          </div>
          <div className="flex flex-col gap-2">
            {unstaged.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onOpen(s.id)}
                className="rounded-card border border-line bg-surface p-3 text-left shadow-card backdrop-blur-glass hover:border-brand"
              >
                <div className="text-sm font-semibold">{s.name}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
