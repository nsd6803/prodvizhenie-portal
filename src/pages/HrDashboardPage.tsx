import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileSpreadsheet, GraduationCap, UserPlus, ArrowRight, CheckCircle2, Clock } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiClient } from "@/api/client";
import type { Intern, Mentor } from "@/types/domain";
import { Button } from "@/components/ui/button";
import { InternStatusBadge } from "@/components/common/StatusBadges";
import { PageSkeleton, ErrorState } from "@/components/common/AsyncStates";

export function HrDashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [interns, setInterns] = useState<Intern[]>([]);
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [iList, mList] = await Promise.all([apiClient.getInterns(), apiClient.getMentors()]);
      setInterns(iList);
      setMentors(mList);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки сводки");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={() => void loadData()} />;

  const firstName = user?.fullName.split(" ")[1] || "Светлана";
  const inProgressCount = interns.filter((i) => i.status === "in_progress").length;
  const stage5Pending = interns.filter((i) => i.practice.currentStage === 5 && !i.practice.isFinished);
  const pendingMatchCount = interns.filter((i) => i.status === "pending_match").length;
  const completedCount = interns.filter((i) => i.status === "completed").length;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-[28px] font-bold text-black">
        С возвращением, {firstName}!
      </h1>

      {/* 3 Quick Action Cards matching Figma 3031:59690 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="figma-card p-6 relative overflow-hidden flex flex-col justify-between min-h-[124px]">
          <div className="relative z-10 space-y-4">
            <h2 className="text-base font-semibold text-black">Создать отчет .xls</h2>
            <Button
              onClick={() => navigate("/reports")}
              className="bg-[#155dfc] hover:bg-[#104bd4] text-white rounded-lg h-9 px-5 text-sm font-medium cursor-pointer"
            >
              Начать
            </Button>
          </div>
          <FileSpreadsheet className="size-24 text-[#f1f1f4] absolute -right-2 -bottom-3 pointer-events-none" />
        </div>

        <div className="figma-card p-6 relative overflow-hidden flex flex-col justify-between min-h-[124px]">
          <div className="relative z-10 space-y-4">
            <h2 className="text-base font-semibold text-black">Загрузить резюме</h2>
            <Button
              onClick={() => navigate("/interns?action=upload")}
              className="bg-[#155dfc] hover:bg-[#104bd4] text-white rounded-lg h-9 px-5 text-sm font-medium cursor-pointer"
            >
              Начать
            </Button>
          </div>
          <GraduationCap className="size-24 text-[#f1f1f4] absolute -right-2 -bottom-3 pointer-events-none" />
        </div>

        <div className="figma-card p-6 relative overflow-hidden flex flex-col justify-between min-h-[124px]">
          <div className="relative z-10 space-y-4">
            <h2 className="text-base font-semibold text-black">Добавить наставника</h2>
            <Button
              onClick={() => navigate("/mentors?action=add")}
              className="bg-[#155dfc] hover:bg-[#104bd4] text-white rounded-lg h-9 px-5 text-sm font-medium cursor-pointer"
            >
              Начать
            </Button>
          </div>
          <UserPlus className="size-24 text-[#f1f1f4] absolute -right-2 -bottom-3 pointer-events-none" />
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Проходят практику" value={inProgressCount} accent="text-[#00a63e]" />
        <StatCard label="Ожидают проверки (Этап 5)" value={stage5Pending.length} accent="text-[#155dfc]" />
        <StatCard label="Ожидают подбор наставника" value={pendingMatchCount} accent="text-amber-600" />
        <StatCard
          label="Завершили / Наставников"
          value={`${completedCount} / ${mentors.length}`}
          accent="text-black"
        />
      </div>

      {/* Hero overview + Active Practice Table matching Figma aesthetic */}
      <div className="figma-card p-6 sm:p-8 grid grid-cols-1 xl:grid-cols-[300px_1fr] gap-6 items-start">
        <div className="space-y-4">
          <h2 className="text-2xl sm:text-[28px] font-bold leading-tight text-[#aaabb9]">
            Новый подход к работе с молодыми специалистами
          </h2>
          <p className="text-sm text-[#737373] leading-relaxed">
            Контролируйте все этапы прохождения практики, согласуйте итоговые пакеты на Этапе 5 и
            загружайте подписанные документы для ВУЗов в едином окне.
          </p>
          <Button
            variant="outline"
            onClick={() => navigate("/interns")}
            className="rounded-lg border-[#e5e7eb] text-[#155dfc] hover:bg-blue-50 cursor-pointer"
          >
            Все практиканты
            <ArrowRight className="size-4 ml-1.5" />
          </Button>
        </div>

        <div className="space-y-3 min-w-0">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-black flex items-center gap-2">
              <Clock className="size-4 text-[#155dfc]" />
              Активные практики и приоритетные действия
            </h3>
            <span className="text-xs text-[#aaabb9]">{interns.length} всего</span>
          </div>

          <div className="rounded-xl border border-[#f1f1f4] divide-y divide-[#f1f1f4] overflow-hidden">
            {interns.slice(0, 6).map((intern) => (
              <div
                key={intern.id}
                onClick={() => navigate(`/interns/${intern.id}?tab=practice`)}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-white hover:bg-[#f9fafc] transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[#155dfc] hover:underline truncate">
                    {intern.fullName}
                  </p>
                  <p className="text-xs text-[#aaabb9] mt-0.5">
                    {intern.university} · {intern.mentorName ? `Наставник: ${intern.mentorName}` : "Наставник не назначен"}
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-xs font-medium text-[#52525b] bg-[#f5f5f5] px-2.5 py-1 rounded-md">
                    Этап {intern.practice.currentStage}
                  </span>
                  <InternStatusBadge status={intern.status} />
                </div>
              </div>
            ))}
          </div>

          {stage5Pending.length > 0 && (
            <div className="rounded-xl bg-blue-50/80 border border-blue-100 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm text-[#155dfc]">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>
                  <strong>{stage5Pending[0].fullName}</strong> ожидает итоговой проверки на Этапе 5
                </span>
              </div>
              <Button
                size="sm"
                onClick={() => navigate(`/interns/${stage5Pending[0].id}?tab=practice`)}
                className="bg-[#155dfc] hover:bg-[#104bd4] text-white rounded-lg h-8 text-xs cursor-pointer"
              >
                Проверить пакет
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: number | string; accent: string }) {
  return (
    <div className="figma-card px-5 py-4">
      <p className="text-xs text-[#aaabb9]">{label}</p>
      <p className={`text-2xl font-bold mt-1 ${accent}`}>{value}</p>
    </div>
  );
}
