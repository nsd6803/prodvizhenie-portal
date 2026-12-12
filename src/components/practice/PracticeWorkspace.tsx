import { useEffect, useState } from "react";
import { CheckCircle2, Download, Info } from "lucide-react";
import { toast } from "sonner";
import type { DocCategory, Intern, UserRole } from "@/types/domain";
import { apiClient } from "@/api/client";
import { useAuth } from "@/context/AuthContext";
import { useNotifications } from "@/context/NotificationContext";
import { PracticeTimeline } from "@/components/practice/PracticeTimeline";
import { ApprovalHistoryPanel } from "@/components/practice/ApprovalHistoryPanel";
import { EmptyCategorySlot, FileCard, UploadZone } from "@/components/practice/FileComponents";
import { FinalGradeCard } from "@/components/practice/FinalGradeCard";
import { Stage4EvaluationView } from "@/components/practice/StageEvaluationForms";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { downloadSimulatedFile, formatFileSize } from "@/lib/downloadUtils";

interface PracticeWorkspaceProps {
  intern: Intern;
  role: UserRole;
  onInternUpdated: (updated: Intern) => void;
}

const STAGE1_REQUIRED: { category: DocCategory; label: string }[] = [
  { category: "task", label: "Задание на практику" },
  { category: "review_form", label: "Форма отзыва-характеристики" },
  { category: "diary", label: "Дневник практики" },
  { category: "report_form", label: "Форма отчета" },
];

export function PracticeWorkspace({ intern, role, onInternUpdated }: PracticeWorkspaceProps) {
  const { user } = useAuth();
  const { refreshNotifications } = useNotifications();

  const effectiveStage = (
    role === "hr" ? intern.practice.currentStage : Math.min(intern.practice.currentStage, 5)
  ) as 1 | 2 | 3 | 4 | 5 | 6;

  const [selectedStage, setSelectedStage] = useState<1 | 2 | 3 | 4 | 5 | 6>(effectiveStage);
  const [isBusy, setIsBusy] = useState(false);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);

  // Modal states
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    description: string;
    confirmText: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  const [revisionModal, setRevisionModal] = useState<{
    title: string;
    description: string;
    onConfirm: (comment: string) => Promise<void>;
  } | null>(null);
  const [revisionComment, setRevisionComment] = useState("");
  const [revisionError, setRevisionError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedStage(effectiveStage);
    setSelectedDocIds([]);
  }, [intern.id, effectiveStage]);

  const actorName = user?.shortName || user?.fullName || "Пользователь";
  const isViewingCurrentStage = selectedStage === effectiveStage;

  const refreshIntern = async () => {
    const fresh = await apiClient.getIntern(intern.id);
    onInternUpdated(fresh);
    void refreshNotifications();
  };

  const handleUploadFile = async (
    category: DocCategory,
    file: { name: string; size: string },
    replaceDocId?: string
  ) => {
    setIsBusy(true);
    try {
      await apiClient.uploadDocument(intern.id, {
        category,
        name: file.name,
        size: file.size,
        uploadedBy: role,
        replaceDocId,
      });
      await refreshIntern();
      toast.success(replaceDocId ? `Файл заменён на «${file.name}»` : `Файл «${file.name}» загружен`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Ошибка загрузки файла");
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteFile = async (docId: string) => {
    setIsBusy(true);
    try {
      await apiClient.deleteDocument(intern.id, docId);
      setSelectedDocIds((prev) => prev.filter((id) => id !== docId));
      await refreshIntern();
      toast.success("Файл удалён");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Ошибка удаления файла");
    } finally {
      setIsBusy(false);
    }
  };

  const runAction = async (
    action: Parameters<typeof apiClient.performPracticeAction>[1],
    successMsg: string
  ) => {
    setIsBusy(true);
    try {
      const updated = await apiClient.performPracticeAction(intern.id, action);
      onInternUpdated(updated);
      void refreshNotifications();
      toast.success(successMsg);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не удалось выполнить действие");
    } finally {
      setIsBusy(false);
    }
  };

  const docsByCategory = (cat: DocCategory) =>
    intern.practice.documents.filter((d) => d.category === cat);

  // ---------------- STAGE 1 ----------------
  const renderStage1 = () => {
    const otherDocs = docsByCategory("other_uni");
    const allRequiredUploaded = STAGE1_REQUIRED.every(
      (r) => docsByCategory(r.category).length > 0
    );

    return (
      <div className="figma-card p-6 sm:p-7 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-black">Загрузка документов</h1>
          <p className="text-sm text-[#52525b] mt-1.5 leading-relaxed">
            {role === "intern"
              ? "Загрузите формы документов от ВУЗа и задание на практику. На этом этапе согласование Наставником не требуется."
              : "Практикант должен загрузить в базу формы документов от ВУЗа и задание на практику. Согласование наставника не требуется."}
          </p>
        </div>

        <div className="border-t border-[#f1f1f4] pt-6 space-y-5">
          {STAGE1_REQUIRED.map((req) => {
            const doc = docsByCategory(req.category)[0];
            return (
              <div key={req.category} className="space-y-2.5">
                <p className="text-sm font-medium text-black">{req.label}</p>
                {doc ? (
                  <FileCard
                    doc={doc}
                    canReplace={role === "intern" && isViewingCurrentStage}
                    canDelete={role === "intern" && isViewingCurrentStage}
                    onReplace={(f) =>
                      void handleUploadFile(
                        req.category,
                        { name: f.name, size: formatFileSize(f.size) },
                        doc.id
                      )
                    }
                    onDelete={() => void handleDeleteFile(doc.id)}
                  />
                ) : role === "intern" && isViewingCurrentStage ? (
                  <UploadZone
                    meta="DOC, DOCX, PDF до 10 МБ"
                    onFileSelected={(f) => void handleUploadFile(req.category, f)}
                  />
                ) : (
                  <EmptyCategorySlot />
                )}
              </div>
            );
          })}
        </div>

        <div className="border-t border-[#f1f1f4] pt-6 space-y-3">
          <div>
            <h2 className="text-base font-bold text-black">Прочие документы</h2>
            <p className="text-xs text-[#aaabb9] mt-0.5">По требованию ВУЗа, не более 4 файлов</p>
          </div>
          {otherDocs.map((doc) => (
            <FileCard
              key={doc.id}
              doc={doc}
              canReplace={role === "intern" && isViewingCurrentStage}
              canDelete={role === "intern" && isViewingCurrentStage}
              onReplace={(f) =>
                void handleUploadFile(
                  "other_uni",
                  { name: f.name, size: formatFileSize(f.size) },
                  doc.id
                )
              }
              onDelete={() => void handleDeleteFile(doc.id)}
            />
          ))}
          {role === "intern" && isViewingCurrentStage && otherDocs.length < 4 && (
            <UploadZone
              meta="DOC, DOCX, PDF до 10 МБ"
              onFileSelected={(f) => void handleUploadFile("other_uni", f)}
            />
          )}
          {role !== "intern" && otherDocs.length === 0 && <EmptyCategorySlot />}
        </div>

        {role === "intern" && isViewingCurrentStage && (
          <Button
            type="button"
            disabled={isBusy}
            onClick={() => {
              if (!allRequiredUploaded) {
                toast.warning("Загрузите все 4 обязательных документа от ВУЗа для перехода к Этапу 2");
                return;
              }
              void runAction(
                { type: "save_stage1", actorName, actorRole: role },
                "Документы сохранены! Практика перешла на Этап 2."
              );
            }}
            className="w-full h-12 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] text-white font-medium text-base cursor-pointer"
          >
            Сохранить и продолжить
          </Button>
        )}
      </div>
    );
  };

  // ---------------- STAGE 2 ----------------
  const renderStage2 = () => {
    const planDoc = docsByCategory("plan")[0];

    if (role === "intern") {
      const canSubmit =
        Boolean(planDoc) &&
        planDoc.status !== "pending_review" &&
        planDoc.status !== "approved" &&
        isViewingCurrentStage;

      return (
        <div className="figma-card p-6 sm:p-7 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-black">Согласование плана практики</h1>
            <p className="text-sm text-[#52525b] mt-1.5 leading-relaxed">
              Составьте индивидуальный план практики (ИПП) по требованиям ВУЗа и отправьте его
              Наставнику на согласование. Для примера используйте корпоративный шаблон.
            </p>
          </div>

          <div className="border-t border-[#f1f1f4] pt-6 space-y-5">
            <div className="space-y-2.5">
              <p className="text-sm font-medium text-black">Шаблон плана</p>
              <FileCard
                doc={{
                  id: "tpl-ipp",
                  name: "ИПП_ШАБЛОН_Консист.docx",
                  size: "120 KB",
                  status: "uploaded",
                }}
                onDownload={() => {
                  downloadSimulatedFile(
                    "ИПП_ШАБЛОН_Консист.docx",
                    "Корпоративный шаблон Индивидуального плана практики (ИПП) АО «Консист-ОС»\n"
                  );
                  toast.success("Шаблон ИПП скачан");
                }}
              />
            </div>

            <div className="space-y-2.5">
              <p className="text-sm font-medium text-black">
                Ваш план<span className="text-[#e7000b]">*</span>
              </p>
              {planDoc ? (
                <FileCard
                  doc={planDoc}
                  showStatus
                  canReplace={isViewingCurrentStage && planDoc.status !== "approved"}
                  canDelete={isViewingCurrentStage && planDoc.status !== "approved"}
                  onReplace={(f) =>
                    void handleUploadFile(
                      "plan",
                      { name: f.name, size: formatFileSize(f.size) },
                      planDoc.id
                    )
                  }
                  onDelete={() => void handleDeleteFile(planDoc.id)}
                />
              ) : (
                <UploadZone
                  meta="DOC, DOCX, PDF до 10 МБ"
                  disabled={!isViewingCurrentStage}
                  onFileSelected={(f) => void handleUploadFile("plan", f)}
                />
              )}
            </div>
          </div>

          {isViewingCurrentStage && (
            <Button
              type="button"
              disabled={!canSubmit || isBusy}
              onClick={() =>
                setConfirmModal({
                  title: "Отправить документы на проверку?",
                  description: "Убедитесь в корректности загруженных документов",
                  confirmText: "Отправить",
                  onConfirm: async () => {
                    await runAction(
                      { type: "submit_plan", actorName, actorRole: role },
                      "Индивидуальный план практики отправлен на согласование Наставнику"
                    );
                  },
                })
              }
              className="w-full h-12 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] disabled:bg-[#155dfc]/40 text-white font-medium text-base cursor-pointer"
            >
              {planDoc?.status === "pending_review"
                ? "Ожидает проверки Наставником"
                : planDoc?.status === "approved"
                ? "ИПП согласован — ожидает перевода на Этап 3"
                : "Отправить на согласование"}
            </Button>
          )}
        </div>
      );
    }

    // Mentor or HR viewing Stage 2 (Figma 3789:11470)
    const canAdvanceStage =
      role === "mentor" && isViewingCurrentStage && planDoc?.status === "approved";
    const canReviewPlan =
      role === "mentor" &&
      isViewingCurrentStage &&
      Boolean(planDoc) &&
      planDoc.status !== "approved";

    return (
      <div className="figma-card p-6 sm:p-7 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-black">
            Согласование индивидуального плана практики (ИПП)
          </h1>
          <p className="text-sm text-[#52525b] mt-1.5 leading-relaxed">
            Проверьте индивидуальный план практики: задачи, сроки и итоговый результат должны
            соответствовать требованиям ВУЗа и задачам подразделения.
          </p>
        </div>

        {role === "mentor" && isViewingCurrentStage && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={isBusy}
              onClick={() =>
                setConfirmModal({
                  title: "Перевести на предыдущий этап?",
                  description:
                    "Практикант вернётся на Этап 1 «Загрузка документов» и сможет обновить документы ВУЗа.",
                  confirmText: "Перевести",
                  onConfirm: async () => {
                    await runAction(
                      {
                        type: "change_stage",
                        targetStage: 1,
                        actorName,
                        actorRole: role,
                      },
                      "Практика переведена на Этап 1"
                    );
                  },
                })
              }
              className="h-11 rounded-lg font-medium cursor-pointer"
            >
              Перевести на предыдущий этап
            </Button>
            <Button
              type="button"
              disabled={!canAdvanceStage || isBusy}
              onClick={() =>
                setConfirmModal({
                  title: "Согласовать переход на Этап 3?",
                  description:
                    "После перевода Практикант приступит к выполнению задач и загрузке отчётных документов.",
                  confirmText: "Перевести на Этап 3",
                  onConfirm: async () => {
                    await runAction(
                      {
                        type: "change_stage",
                        targetStage: 3,
                        actorName,
                        actorRole: role,
                      },
                      "Практика переведена на Этап 3 «Прохождение практики»"
                    );
                  },
                })
              }
              className="h-11 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] disabled:bg-[#155dfc]/35 text-white font-medium cursor-pointer"
            >
              Согласовать на следующий этап
            </Button>
          </div>
        )}

        <div className="border-t border-[#f1f1f4] pt-5 space-y-3">
          <p className="text-sm font-medium text-black">Индивидуальный план практики</p>
          {planDoc ? (
            <FileCard doc={planDoc} showStatus />
          ) : (
            <EmptyCategorySlot text="Практикант ещё не загрузил индивидуальный план практики" />
          )}
        </div>

        {canReviewPlan && planDoc && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <Button
              type="button"
              variant="secondary"
              disabled={isBusy}
              onClick={() => {
                setRevisionComment("");
                setRevisionError(null);
                setRevisionModal({
                  title: "Отправить ИПП на доработку?",
                  description: "Укажите замечания, которые Практикант должен исправить в плане.",
                  onConfirm: async (comment) => {
                    await runAction(
                      {
                        type: "review_documents",
                        docIds: [planDoc.id],
                        decision: "revision",
                        comment,
                        actorName,
                        actorRole: role,
                      },
                      "ИПП отправлен практиканту на доработку"
                    );
                  },
                });
              }}
              className="h-11 rounded-lg font-medium cursor-pointer"
            >
              На доработку
            </Button>
            <Button
              type="button"
              disabled={isBusy}
              onClick={() =>
                void runAction(
                  {
                    type: "review_documents",
                    docIds: [planDoc.id],
                    decision: "approve",
                    actorName,
                    actorRole: role,
                  },
                  "ИПП согласован! Теперь вы можете перевести практиканта на Этап 3."
                )
              }
              className="h-11 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] text-white font-medium cursor-pointer"
            >
              Согласовать
            </Button>
          </div>
        )}
      </div>
    );
  };

  // ---------------- STAGE 3 ----------------
  const renderStage3 = () => {
    const reports = docsByCategory("report");
    const hasDraftOrRevision = reports.some(
      (r) => r.status === "uploaded" || r.status === "revision_required"
    );

    if (role === "intern") {
      return (
        <div className="figma-card p-6 sm:p-7 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-black">Прохождение практики</h1>
            <p className="text-sm text-[#52525b] mt-1.5 leading-relaxed">
              Выполняйте задачи по согласованному плану и отправляйте отчетные документы Наставнику.
            </p>
          </div>

          <div className="border-t border-[#f1f1f4] pt-6 space-y-3">
            <p className="text-sm font-medium text-black">
              Отчетные документы ({reports.length}/10)<span className="text-[#e7000b]">*</span>
            </p>

            {isViewingCurrentStage && reports.length < 10 && (
              <UploadZone
                meta="До 10 файлов · DOC, DOCX, PDF до 5 МБ"
                maxSizeMb={5}
                onFileSelected={(f) => void handleUploadFile("report", f)}
              />
            )}

            <div className="space-y-2.5">
              {reports.map((doc) => (
                <FileCard
                  key={doc.id}
                  doc={doc}
                  showStatus
                  canReplace={
                    isViewingCurrentStage &&
                    (doc.status === "revision_required" || doc.status === "uploaded")
                  }
                  canDelete={
                    isViewingCurrentStage &&
                    (doc.status === "revision_required" || doc.status === "uploaded")
                  }
                  onReplace={(f) =>
                    void handleUploadFile(
                      "report",
                      { name: f.name, size: formatFileSize(f.size) },
                      doc.id
                    )
                  }
                  onDelete={() => void handleDeleteFile(doc.id)}
                />
              ))}
              {reports.length === 0 && (
                <EmptyCategorySlot text="Отчётные документы пока не загружены" />
              )}
            </div>
          </div>

          {isViewingCurrentStage && (
            <Button
              type="button"
              disabled={!hasDraftOrRevision || isBusy}
              onClick={() =>
                setConfirmModal({
                  title: "Отправить документы на проверку?",
                  description: "Убедитесь в корректности загруженных отчётных документов.",
                  confirmText: "Отправить",
                  onConfirm: async () => {
                    await runAction(
                      { type: "submit_reports", actorName, actorRole: role },
                      "Отчётные документы направлены Наставнику на проверку"
                    );
                  },
                })
              }
              className="w-full h-12 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] disabled:bg-[#155dfc]/40 text-white font-medium text-base cursor-pointer"
            >
              Отправить на согласование
            </Button>
          )}
        </div>
      );
    }

    // Mentor / HR viewing Stage 3 (Figma 3789:23276)
    const reviewableDocs = reports.filter((d) => d.status !== "approved");
    const allApproved = reports.length > 0 && reports.every((d) => d.status === "approved");
    const allSelected =
      reviewableDocs.length > 0 && reviewableDocs.every((d) => selectedDocIds.includes(d.id));

    return (
      <div className="figma-card p-6 sm:p-7 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-black">Прохождение практики</h1>
          <p className="text-sm text-[#52525b] mt-1.5 leading-relaxed">
            Практикант должен направить на согласование отчетные документы в соответствии с
            согласованным планом.
          </p>
        </div>

        {role === "mentor" && isViewingCurrentStage && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button
              type="button"
              variant="secondary"
              disabled={isBusy}
              onClick={() =>
                setConfirmModal({
                  title: "Вернуть на Этап 2?",
                  description: "Практикант сможет заново загрузить и согласовать ИПП.",
                  confirmText: "Вернуть на Этап 2",
                  onConfirm: async () => {
                    await runAction(
                      { type: "change_stage", targetStage: 2, actorName, actorRole: role },
                      "Практика возвращена на Этап 2"
                    );
                  },
                })
              }
              className="h-11 rounded-lg font-medium cursor-pointer"
            >
              Перевести на предыдущий этап
            </Button>
            <Button
              type="button"
              disabled={!allApproved || isBusy}
              onClick={() =>
                setConfirmModal({
                  title: "Согласовать переход на Этап 4 «Оценка практики»?",
                  description:
                    "Все отчётные документы согласованы. На 4 этапе вы выставите итоговую оценку по 10 критериям.",
                  confirmText: "Перевести на Этап 4",
                  onConfirm: async () => {
                    await runAction(
                      { type: "change_stage", targetStage: 4, actorName, actorRole: role },
                      "Практика переведена на Этап 4 «Оценка практики»"
                    );
                  },
                })
              }
              className="h-11 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] disabled:bg-[#155dfc]/35 text-white font-medium cursor-pointer"
            >
              Согласовать на следующий этап
            </Button>
          </div>
        )}

        <div className="border-t border-[#f1f1f4] pt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-black">Отчетные документы</p>
            <div className="flex items-center gap-4 text-xs font-medium text-[#155dfc]">
              {role === "mentor" && isViewingCurrentStage && reviewableDocs.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setSelectedDocIds(allSelected ? [] : reviewableDocs.map((d) => d.id))
                  }
                  className="hover:underline cursor-pointer"
                >
                  {allSelected ? "Снять выбор" : "Выбрать все"}
                </button>
              )}
              {reports.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    downloadSimulatedFile(
                      `Отчеты_${intern.fullName.split(" ")[0]}.txt`,
                      reports.map((r) => `- ${r.name} (${r.size})`).join("\n")
                    );
                    toast.success("Пакет отчётных документов скачан");
                  }}
                  className="hover:underline cursor-pointer"
                >
                  Скачать все
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            {reports.map((doc) => (
              <FileCard
                key={doc.id}
                doc={doc}
                showStatus
                selectable={role === "mentor" && isViewingCurrentStage && doc.status !== "approved"}
                selected={selectedDocIds.includes(doc.id)}
                onToggleSelect={(checked) =>
                  setSelectedDocIds((prev) =>
                    checked ? [...prev, doc.id] : prev.filter((id) => id !== doc.id)
                  )
                }
              />
            ))}
            {reports.length === 0 && (
              <EmptyCategorySlot text="Практикант ещё не направил отчётные документы" />
            )}
          </div>
        </div>

        {role === "mentor" && isViewingCurrentStage && reviewableDocs.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <Button
              type="button"
              variant="secondary"
              disabled={selectedDocIds.length === 0 || isBusy}
              onClick={() => {
                setRevisionComment("");
                setRevisionError(null);
                setRevisionModal({
                  title: "Отправить выбранные документы на доработку?",
                  description: `Выбрано файлов: ${selectedDocIds.length}. Укажите, что необходимо исправить.`,
                  onConfirm: async (comment) => {
                    await runAction(
                      {
                        type: "review_documents",
                        docIds: selectedDocIds,
                        decision: "revision",
                        comment,
                        actorName,
                        actorRole: role,
                      },
                      "Документы отправлены практиканту на доработку"
                    );
                    setSelectedDocIds([]);
                  },
                });
              }}
              className="h-11 rounded-lg font-medium cursor-pointer"
            >
              На доработку
            </Button>
            <Button
              type="button"
              disabled={selectedDocIds.length === 0 || isBusy}
              onClick={async () => {
                await runAction(
                  {
                    type: "review_documents",
                    docIds: selectedDocIds,
                    decision: "approve",
                    actorName,
                    actorRole: role,
                  },
                  "Выбранные отчётные документы согласованы"
                );
                setSelectedDocIds([]);
              }}
              className="h-11 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] disabled:bg-[#155dfc]/35 text-white font-medium cursor-pointer"
            >
              Согласовать
            </Button>
          </div>
        )}
      </div>
    );
  };

  // ---------------- STAGE 5 ----------------
  const renderStage5 = () => {
    const avg = intern.practice.mentorEvaluation.averageScore || 4.3;
    const signedArchive = docsByCategory("signed_archive")[0];
    const planDoc = docsByCategory("plan")[0];
    const reports = docsByCategory("report");
    const timesheetDoc = docsByCategory("timesheet")[0];
    const hrExtras = docsByCategory("hr_extra");

    // HR Role view (Figma 3789:49657)
    if (role === "hr") {
      return (
        <div className="figma-card p-6 sm:p-7 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-black">Завершение практики</h1>
            <p className="text-sm text-[#52525b] mt-1.5">
              Проверьте итоговый пакет. Если всё в порядке — завершите практику.
            </p>
          </div>

          <Button
            type="button"
            onClick={() => {
              downloadSimulatedFile(
                `Итоговый_пакет_${intern.fullName.split(" ")[0]}.txt`,
                `Полный пакет документов практики: ${intern.fullName}\nОценка: ${avg} из 5\nДокументов: ${intern.practice.documents.length}\n`
              );
              toast.success("Итоговый пакет документов скачан");
            }}
            className="w-full h-11 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] text-white font-medium cursor-pointer"
          >
            Скачать все документы
            <Download className="size-4 ml-2" />
          </Button>

          <div className="space-y-2.5">
            <h2 className="text-base font-bold text-black">Итоговая оценка</h2>
            <FinalGradeCard averageScore={avg} filledCount={10} />
          </div>

          <div className="border-t border-[#f1f1f4] pt-5 space-y-4">
            <div className="space-y-2">
              <p className="text-sm font-medium text-black">Индивидуальный план практики</p>
              {planDoc ? <FileCard doc={planDoc} /> : <EmptyCategorySlot text="Файл не прикреплён" />}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-black">Отчетные документы</p>
              {reports.length > 0 ? (
                reports.map((d) => <FileCard key={d.id} doc={d} />)
              ) : (
                <EmptyCategorySlot text="Нет отчётных документов" />
              )}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-black">Лист оценки практиканта</p>
              <FileCard
                doc={{
                  id: "gen-eval",
                  name: "Лист_оценки_практиканта.docx",
                  size: "120 KB",
                  status: "approved",
                }}
              />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-black">Лист учета трудозатрат</p>
              {timesheetDoc ? (
                <FileCard doc={timesheetDoc} />
              ) : (
                <EmptyCategorySlot text="Лист трудозатрат не загружен" />
              )}
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-black">Анкета обратной связи практиканта</p>
              <FileCard
                doc={{
                  id: "gen-feedback",
                  name: "Анкета_обратной_связи.docx",
                  size: "98 KB",
                  status: "approved",
                }}
              />
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium text-black">Прочие документы</p>
              <UploadZone
                meta="DOC, DOCX, PDF до 10 МБ"
                onFileSelected={(f) => void handleUploadFile("hr_extra", f)}
              />
              {hrExtras.map((doc) => (
                <FileCard
                  key={doc.id}
                  doc={doc}
                  canReplace
                  canDelete
                  onReplace={(f) =>
                    void handleUploadFile(
                      "hr_extra",
                      { name: f.name, size: formatFileSize(f.size) },
                      doc.id
                    )
                  }
                  onDelete={() => void handleDeleteFile(doc.id)}
                />
              ))}
            </div>
          </div>

          {!intern.practice.isFinished && isViewingCurrentStage && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <Button
                type="button"
                variant="secondary"
                disabled={isBusy}
                onClick={() => {
                  setRevisionComment("");
                  setRevisionError(null);
                  setRevisionModal({
                    title: "Вернуть практику на доработку?",
                    description:
                      "Практикант и Наставник вернутся на Этап 3 и получат уведомления с вашим комментарием.",
                    onConfirm: async (comment) => {
                      await runAction(
                        {
                          type: "hr_return_to_stage3",
                          comment,
                          actorName,
                          actorRole: role,
                        },
                        "Практика возвращена на доработку (Этап 3). Уведомления отправлены."
                      );
                    },
                  });
                }}
                className="h-11 rounded-lg font-medium cursor-pointer"
              >
                Вернуть на доработку
              </Button>
              <Button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  setConfirmModal({
                    title: "Завершить практику?",
                    description:
                      "Итоговая оценка будет утверждена, а практикант и наставник получат уведомление о завершении практики.",
                    confirmText: "Завершить практику",
                    onConfirm: async () => {
                      await runAction(
                        { type: "hr_complete_practice", actorName, actorRole: role },
                        "Практика успешно завершена! Теперь можно загрузить подписанный пакет на Этапе 6."
                      );
                    },
                  })
                }
                className="h-11 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] text-white font-medium cursor-pointer"
              >
                Завершить практику
              </Button>
            </div>
          )}
        </div>
      );
    }

    // Intern & Mentor viewing Stage 5 (Figma 3267:67444 & 3267:67506)
    return (
      <div className="figma-card p-6 sm:p-7 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-black">
            {intern.practice.isFinished ? "Проверка пакета документов" : "Завершение практики"}
          </h1>
          <p className="text-sm text-[#52525b] mt-1.5 leading-relaxed">
            Кадровый администратор проверяет итоговый пакет документов и утверждает оценку. После
            проверки практика будет завершена, а подписанные документы появятся ниже.
          </p>
        </div>

        {intern.practice.isFinished ? (
          <div className="rounded-xl bg-[#00c951]/15 text-[#00a63e] px-4 py-3.5 flex items-start gap-3 text-sm">
            <CheckCircle2 className="size-5 shrink-0 mt-0.5" />
            <span>
              Поздравляем, практика завершена! Итоговая оценка утверждена. Если подписанные документы
              нужны ВУЗу, скачайте архив ниже (может добавиться позже).
            </span>
          </div>
        ) : (
          <div className="rounded-xl bg-[#eff6ff] text-[#155dfc] px-4 py-3.5 flex items-start gap-3 text-sm">
            <Info className="size-5 shrink-0 mt-0.5" />
            <span>
              Кадровый администратор проверяет итоговый пакет документов. Обычно это занимает 1
              рабочий день — мы пришлем уведомление, когда проверка закончится.
            </span>
          </div>
        )}

        <div className="space-y-2.5">
          <h2 className="text-base font-bold text-black">Итоговая оценка</h2>
          <FinalGradeCard averageScore={avg} filledCount={10} />
        </div>

        <div className="space-y-2.5">
          <h2 className="text-base font-bold text-black">Подписанные документы</h2>
          {signedArchive && intern.practice.signedSent ? (
            <FileCard doc={signedArchive} />
          ) : (
            <div className="rounded-xl bg-[#eff6ff] text-[#155dfc] px-4 py-3.5 flex items-center gap-3 text-sm">
              <Info className="size-4 shrink-0" />
              <span>Архив появится здесь, когда Кадровый администратор загрузит подписанные документы</span>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ---------------- STAGE 6 (HR Only — Figma 3789:49742) ----------------
  const renderStage6 = () => {
    const signedArchive = docsByCategory("signed_archive")[0];

    return (
      <div className="figma-card p-6 sm:p-7 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-black">Подписание документов</h1>
          <p className="text-sm text-[#52525b] mt-1.5 leading-relaxed">
            Практика завершена, практикант и наставник получили инструкцию по подписанию оригиналов.
            Прикрепите пакет подписанных документов ниже.
          </p>
        </div>

        <div className="border-t border-[#f1f1f4] pt-5 space-y-3">
          <p className="text-sm font-medium text-black">Подписанные документы</p>
          <UploadZone
            meta="ZIP до 10 МБ"
            accept=".zip,.rar,.pdf"
            onFileSelected={(f) => void handleUploadFile("signed_archive", f)}
          />
          {signedArchive && (
            <FileCard
              doc={signedArchive}
              canReplace
              canDelete
              onReplace={(f) =>
                void handleUploadFile(
                  "signed_archive",
                  { name: f.name, size: formatFileSize(f.size) },
                  signedArchive.id
                )
              }
              onDelete={() => void handleDeleteFile(signedArchive.id)}
            />
          )}
        </div>

        {intern.practice.signedSent && (
          <div className="rounded-xl bg-[#00c951]/15 text-[#00a63e] px-4 py-3 flex items-center gap-2.5 text-sm">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>Подписанный пакет документов отправлен практиканту и доступен для скачивания.</span>
          </div>
        )}

        <Button
          type="button"
          disabled={!signedArchive || isBusy}
          onClick={() =>
            void runAction(
              { type: "hr_send_signed", actorName, actorRole: role },
              "Подписанный комплект документов успешно отправлен практиканту!"
            )
          }
          className="w-full h-12 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] disabled:bg-[#155dfc]/40 text-white font-medium text-base cursor-pointer"
        >
          {intern.practice.signedSent ? "Отправить обновлённый архив" : "Отправить"}
        </Button>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PracticeTimeline
        role={role}
        currentStage={intern.practice.currentStage}
        selectedStage={selectedStage}
        isFinished={intern.practice.isFinished}
        onSelectStage={setSelectedStage}
      />

      {!isViewingCurrentStage && (
        <div className="rounded-xl bg-blue-50/80 border border-blue-100 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#155dfc]">
          <span>Вы просматриваете завершённый Этап {selectedStage} (режим чтения).</span>
          <button
            type="button"
            onClick={() => setSelectedStage(effectiveStage)}
            className="font-semibold underline cursor-pointer"
          >
            Вернуться к текущему этапу ({effectiveStage})
          </button>
        </div>
      )}

      <div className="flex flex-col lg:flex-row items-start gap-6">
        <div className="flex-1 min-w-0 w-full">
          {selectedStage === 1 && renderStage1()}
          {selectedStage === 2 && renderStage2()}
          {selectedStage === 3 && renderStage3()}
          {selectedStage === 4 && (
            <Stage4EvaluationView
              intern={intern}
              role={role}
              isBusy={isBusy}
              onUploadFile={(cat, f, rep) => handleUploadFile(cat, f, rep)}
              onDeleteFile={handleDeleteFile}
              onSubmitInternFeedback={async (feedback) => {
                await runAction(
                  { type: "submit_intern_feedback", feedback, actorName, actorRole: role },
                  "Анкета обратной связи успешно отправлена!"
                );
              }}
              onSubmitMentorEvaluation={async (evaluation) => {
                await runAction(
                  { type: "submit_mentor_evaluation", evaluation, actorName, actorRole: role },
                  "Оценка практики успешно отправлена!"
                );
              }}
            />
          )}
          {selectedStage === 5 && renderStage5()}
          {selectedStage === 6 && renderStage6()}
        </div>

        <ApprovalHistoryPanel events={intern.practice.history} />
      </div>

      {/* Confirmation Dialog matching Figma 3990:13563 */}
      <Dialog open={confirmModal !== null} onOpenChange={(o) => !o && setConfirmModal(null)}>
        <DialogContent className="rounded-2xl max-w-[500px] p-6">
          <DialogHeader className="text-left space-y-2">
            <DialogTitle className="text-2xl font-bold leading-snug text-black">
              {confirmModal?.title}
            </DialogTitle>
            <DialogDescription className="text-sm text-[#52525b]">
              {confirmModal?.description}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="grid grid-cols-2 gap-2.5 sm:space-x-0 mt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setConfirmModal(null)}
              className="h-11 rounded-lg font-medium cursor-pointer"
            >
              Отмена
            </Button>
            <Button
              type="button"
              disabled={isBusy}
              onClick={async () => {
                if (!confirmModal) return;
                const fn = confirmModal.onConfirm;
                setConfirmModal(null);
                await fn();
              }}
              className="h-11 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] text-white font-medium cursor-pointer"
            >
              {confirmModal?.confirmText}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revision Comment Dialog */}
      <Dialog open={revisionModal !== null} onOpenChange={(o) => !o && setRevisionModal(null)}>
        <DialogContent className="rounded-2xl max-w-[500px] p-6">
          <DialogHeader className="text-left space-y-2">
            <DialogTitle className="text-xl font-bold text-black">
              {revisionModal?.title}
            </DialogTitle>
            <DialogDescription className="text-sm text-[#52525b]">
              {revisionModal?.description}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <Label htmlFor="rev-comment">
              Комментарий к доработке<span className="text-[#e7000b]">*</span>
            </Label>
            <Textarea
              id="rev-comment"
              rows={4}
              placeholder="Опишите конкретные замечания и требования к правкам..."
              value={revisionComment}
              onChange={(e) => {
                setRevisionComment(e.target.value);
                if (revisionError) setRevisionError(null);
              }}
              className="rounded-xl resize-none"
            />
            {revisionError && <p className="text-xs text-[#e7000b]">{revisionError}</p>}
          </div>

          <DialogFooter className="grid grid-cols-2 gap-2.5 sm:space-x-0">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setRevisionModal(null)}
              className="h-11 rounded-lg font-medium cursor-pointer"
            >
              Отмена
            </Button>
            <Button
              type="button"
              disabled={isBusy}
              onClick={async () => {
                if (!revisionComment.trim() || revisionComment.trim().length < 5) {
                  setRevisionError("Укажите причину возврата (не менее 5 символов)");
                  return;
                }
                if (!revisionModal) return;
                const fn = revisionModal.onConfirm;
                const text = revisionComment.trim();
                setRevisionModal(null);
                await fn(text);
              }}
              className="h-11 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] text-white font-medium cursor-pointer"
            >
              Отправить на доработку
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
