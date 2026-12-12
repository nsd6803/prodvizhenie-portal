import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Copy } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { apiClient } from "@/api/client";
import type { Intern } from "@/types/domain";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { PracticeWorkspace } from "@/components/practice/PracticeWorkspace";
import { FileCard } from "@/components/practice/FileComponents";
import { PageSkeleton, ErrorState, EmptyState } from "@/components/common/AsyncStates";
import { InternStatusBadge } from "@/components/common/StatusBadges";
import { getInitials } from "@/api/practiceEngine";

export function InternDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const initialTab = searchParams.get("tab") || "practice";
  const [activeTab, setActiveTab] = useState(initialTab);

  const [intern, setIntern] = useState<Intern | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadIntern = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getIntern(id);
      setIntern(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось загрузить профиль практиканта");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadIntern();
  }, [loadIntern]);

  useEffect(() => {
    const tabParam = searchParams.get("tab");
    if (tabParam && ["profile", "practice", "docs"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleTabChange = (val: string) => {
    setActiveTab(val);
    setSearchParams({ tab: val }, { replace: true });
  };

  const copyValue = (val: string, label: string) => {
    navigator.clipboard?.writeText(val).catch(() => undefined);
    toast.success(`${label} скопировано`);
  };

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={() => void loadIntern()} />;
  if (!intern || !user) {
    return (
      <EmptyState
        title="Практикант не найден"
        description="Возможно, запись была удалена или указан неверный идентификатор."
      />
    );
  }

  const resumeDocs = intern.practice.documents.filter((d) => d.category === "resume");
  const planDocs = intern.practice.documents.filter((d) => d.category === "plan");
  const reportDocs = intern.practice.documents.filter((d) => d.category === "report");
  const otherDocs = intern.practice.documents.filter(
    (d) => !["resume", "plan", "report"].includes(d.category)
  );

  return (
    <div className="space-y-6">
      {/* Back button matching Figma */}
      <div>
        <button
          type="button"
          onClick={() => navigate("/interns")}
          className="inline-flex items-center gap-1.5 text-sm text-[#aaabb9] hover:text-black transition-colors cursor-pointer"
        >
          <ArrowLeft className="size-4" />
          Назад
        </button>
      </div>

      {/* Intern summary card matching Figma 3789:11470 / 3789:49657 */}
      <div className="figma-card p-5 sm:px-6 sm:py-5 inline-flex flex-wrap items-center gap-4 max-w-full">
        <div className="size-14 rounded-full bg-[#aaabb9] text-white text-lg font-semibold flex items-center justify-center shrink-0">
          {getInitials(intern.fullName)}
        </div>
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-base sm:text-lg font-bold text-black">{intern.fullName}</h1>
            <InternStatusBadge status={intern.status} />
          </div>

          {user.role === "hr" && intern.mentorName ? (
            <p className="text-xs sm:text-sm text-[#737373]">
              Наставник:{" "}
              <button
                type="button"
                onClick={() => intern.mentorId && navigate(`/mentors/${intern.mentorId}`)}
                className="text-[#155dfc] hover:underline cursor-pointer"
              >
                {intern.mentorName}
              </button>
            </p>
          ) : (
            <div className="flex items-center gap-1.5 text-xs sm:text-sm text-[#aaabb9]">
              <span className="truncate">{intern.email}</span>
              <button
                type="button"
                onClick={() => copyValue(intern.email, "Почта")}
                className="hover:text-[#155dfc] cursor-pointer"
                aria-label="Скопировать почту"
              >
                <Copy className="size-3.5" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Tabs: Профиль | Практика | Документы */}
      <Tabs value={activeTab} onValueChange={handleTabChange}>
        <TabsList variant="line">
          <TabsTrigger value="profile">Профиль</TabsTrigger>
          <TabsTrigger value="practice">Практика</TabsTrigger>
          <TabsTrigger value="docs">Документы</TabsTrigger>
        </TabsList>

        {/* TAB 1: PROFILE (Figma 3739:5261) */}
        <TabsContent value="profile" className="mt-6">
          <div className="figma-card p-6 sm:p-7 max-w-[740px] space-y-6">
            <div>
              <h2 className="text-sm font-bold text-black mb-3">Навыки</h2>
              <div className="flex flex-wrap gap-2">
                {intern.skills.map((skill) => (
                  <Badge
                    key={skill}
                    variant="secondary"
                    className="rounded-full bg-[#f1f1f4] text-black font-normal text-xs px-3 py-1"
                  >
                    {skill}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="border-t border-[#f1f1f4] pt-5">
              <h2 className="text-sm font-bold text-black mb-3">Контакты</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InfoField
                  label="Почта"
                  value={intern.email}
                  onCopy={() => copyValue(intern.email, "Почта")}
                />
                <InfoField
                  label="Телефон"
                  value={intern.phone}
                  onCopy={() => copyValue(intern.phone, "Телефон")}
                />
              </div>
            </div>

            <div className="border-t border-[#f1f1f4] pt-5 space-y-3">
              <h2 className="text-sm font-bold text-black">Образование</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InfoField label="ВУЗ" value={intern.university} />
                <InfoField label="Город" value={intern.city} />
              </div>
              <InfoField
                label="Направление подготовки"
                value={`${intern.directionCode} · ${intern.department}`}
              />
              <InfoField label="Степень обучения" value={intern.degree} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InfoField label="Курс" value={String(intern.course)} />
                <InfoField label="Средний балл" value={String(intern.gpa)} />
              </div>
              <InfoField label="Опыт" value={intern.experience} />
            </div>

            <div className="border-t border-[#f1f1f4] pt-5 space-y-3">
              <h2 className="text-sm font-bold text-black">Практика</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InfoField label="Тип практики" value={intern.practiceType} />
                <InfoField
                  label="Оценка за практику"
                  value={intern.finalGrade ? String(intern.finalGrade) : "—"}
                />
              </div>
              <InfoField
                label="Номер приказа"
                value={intern.orderNumber}
                onCopy={
                  intern.orderNumber !== "—"
                    ? () => copyValue(intern.orderNumber, "Номер приказа")
                    : undefined
                }
              />
              <InfoField
                label="Период практики"
                value={`${intern.periodStart} – ${intern.periodEnd}`}
              />
            </div>
          </div>
        </TabsContent>

        {/* TAB 2: PRACTICE (Core 5/6 stages) */}
        <TabsContent value="practice" className="mt-6">
          <PracticeWorkspace
            intern={intern}
            role={user.role}
            onInternUpdated={(updated) => setIntern(updated)}
          />
        </TabsContent>

        {/* TAB 3: DOCS (Figma 3739:4871) */}
        <TabsContent value="docs" className="mt-6">
          <div className="figma-card p-6 sm:p-7 max-w-[740px] space-y-6">
            {intern.practice.documents.length === 0 && !intern.resumeFileName ? (
              <EmptyState
                title="Документы ещё не загружены"
                description="Здесь появятся резюме, план практики, отчётные документы и итоговые файлы."
              />
            ) : (
              <>
                <DocSection
                  title="Резюме"
                  docs={
                    resumeDocs.length > 0
                      ? resumeDocs
                      : intern.resumeFileName
                      ? [
                          {
                            id: "resume-meta",
                            name: intern.resumeFileName,
                            size: "240 KB",
                            status: "approved",
                          },
                        ]
                      : []
                  }
                />
                <DocSection title="План практики" docs={planDocs} />
                <DocSection title="Отчетные документы" docs={reportDocs} />
                <DocSection title="Документы ВУЗа и итоговые файлы" docs={otherDocs} />
              </>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function InfoField({
  label,
  value,
  onCopy,
}: {
  label: string;
  value: string;
  onCopy?: () => void;
}) {
  return (
    <div className="bg-[#f5f5f5] rounded-xl px-4 py-3 flex items-start justify-between gap-2">
      <div className="min-w-0">
        <p className="text-[11px] text-[#aaabb9]">{label}</p>
        <p className="text-sm text-black mt-0.5 break-words">{value}</p>
      </div>
      {onCopy && (
        <button
          type="button"
          onClick={onCopy}
          className="text-[#aaabb9] hover:text-[#155dfc] mt-1 shrink-0 cursor-pointer"
          aria-label={`Скопировать ${label}`}
        >
          <Copy className="size-3.5" />
        </button>
      )}
    </div>
  );
}

function DocSection({
  title,
  docs,
}: {
  title: string;
  docs: { id: string; name: string; size: string; status: "uploaded" | "pending_review" | "approved" | "revision_required"; comment?: string }[];
}) {
  if (docs.length === 0) return null;
  return (
    <div className="space-y-2.5">
      <h2 className="text-sm font-bold text-black">{title}</h2>
      <div className="space-y-2">
        {docs.map((doc) => (
          <FileCard key={doc.id} doc={doc} showStatus />
        ))}
      </div>
    </div>
  );
}
