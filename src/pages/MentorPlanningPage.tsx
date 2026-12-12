import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Calendar, ArrowRight } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiClient } from "@/api/client";
import type { Intern } from "@/types/domain";
import { InternStatusBadge } from "@/components/common/StatusBadges";
import { TableSkeleton, ErrorState, EmptyState } from "@/components/common/AsyncStates";

export function MentorPlanningPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [interns, setInterns] = useState<Intern[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiClient.getInterns();
      setInterns(
        user?.mentorId
          ? list.filter((i) => i.mentorId === user.mentorId || i.pendingMentorId === user.mentorId)
          : list
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки графика планирования");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <TableSkeleton rows={4} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-[28px] font-bold text-black">Планирование</h1>
        <p className="text-sm text-[#737373] mt-1">
          График прохождения практики закреплённых студентов и контроль сроков по этапам.
        </p>
      </div>

      {interns.length === 0 ? (
        <EmptyState
          title="Нет запланированных практик"
          description="После согласования кандидатов здесь отобразится календарь их практики."
        />
      ) : (
        <div className="figma-card p-6 sm:p-7 space-y-4">
          {interns.map((intern) => {
            const pct = Math.min(100, Math.round((intern.practice.currentStage / 5) * 100));
            return (
              <div
                key={intern.id}
                onClick={() => navigate(`/interns/${intern.id}?tab=practice`)}
                className="rounded-xl border border-[#f1f1f4] p-4 hover:bg-[#f9fafc] transition-colors cursor-pointer space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-black">{intern.fullName}</p>
                    <p className="text-xs text-[#aaabb9]">
                      {intern.university} · {intern.practiceType} ({intern.practiceFormat})
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <InternStatusBadge status={intern.status} />
                    <ArrowRight className="size-4 text-[#aaabb9]" />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#737373]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="size-3.5 text-[#155dfc]" />
                    {intern.periodStart} – {intern.periodEnd}
                  </span>
                  <span className="font-medium text-black">
                    Этап {Math.min(intern.practice.currentStage, 5)} из 5 ({pct}%)
                  </span>
                </div>

                <div className="h-2 rounded-full bg-[#f1f1f4] overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      intern.practice.isFinished ? "bg-[#00a63e]" : "bg-[#155dfc]"
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
