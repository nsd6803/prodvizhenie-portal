import React, { useState } from "react";
import { CheckCircle2, Info } from "lucide-react";
import { toast } from "sonner";
import {
  MENTOR_EVALUATION_CRITERIA,
  RECOMMENDATION_OPTIONS,
  type Intern,
  type UserRole,
} from "@/types/domain";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { StarRatingInput } from "@/components/practice/StarRatingInput";
import { FinalGradeCard } from "@/components/practice/FinalGradeCard";
import { FileCard, UploadZone } from "@/components/practice/FileComponents";
import { downloadSimulatedFile, formatFileSize } from "@/lib/downloadUtils";

interface Stage4ViewProps {
  intern: Intern;
  role: UserRole;
  isBusy: boolean;
  onUploadFile: (category: "timesheet", file: { name: string; size: string }, replaceDocId?: string) => Promise<void>;
  onDeleteFile: (docId: string) => Promise<void>;
  onSubmitInternFeedback: (data: {
    mainTasks: string;
    knowledgeLevel: number;
    skillsLevel: number;
    materialClarity: number;
    communicationSatisfaction: number;
    practicalSkills: string;
    likedMost: string;
    improvements: string;
    planToReturn: string;
  }) => Promise<void>;
  onSubmitMentorEvaluation: (data: {
    mainTasks: string;
    scores: Record<string, number>;
    additionalComments: string;
    recommendations: string[];
  }) => Promise<void>;
}

export function Stage4EvaluationView({
  intern,
  role,
  isBusy,
  onUploadFile,
  onDeleteFile,
  onSubmitInternFeedback,
  onSubmitMentorEvaluation,
}: Stage4ViewProps) {
  // Intern feedback state
  const fb = intern.practice.internFeedback;
  const [fbMainTasks, setFbMainTasks] = useState(fb.mainTasks);
  const [fbKnowledge, setFbKnowledge] = useState(fb.knowledgeLevel);
  const [fbSkills, setFbSkills] = useState(fb.skillsLevel);
  const [fbClarity, setFbClarity] = useState(fb.materialClarity);
  const [fbComm, setFbComm] = useState(fb.communicationSatisfaction);
  const [fbPractical, setFbPractical] = useState(fb.practicalSkills);
  const [fbLiked, setFbLiked] = useState(fb.likedMost);
  const [fbImprove, setFbImprove] = useState(fb.improvements);
  const [fbReturn, setFbReturn] = useState(fb.planToReturn);

  // Mentor evaluation state
  const ev = intern.practice.mentorEvaluation;
  const [evMainTasks, setEvMainTasks] = useState(ev.mainTasks);
  const [evScores, setEvScores] = useState<Record<string, number>>(ev.scores);
  const [evComments, setEvComments] = useState(ev.additionalComments);
  const [evRecs, setEvRecs] = useState<string[]>(ev.recommendations);

  const timesheetDoc = intern.practice.documents.find((d) => d.category === "timesheet");

  // --- INTERN ROLE VIEW (Figma 3267:67319) ---
  if (role === "intern") {
    const canSubmitFeedback =
      fbMainTasks.trim().length > 0 &&
      fbKnowledge > 0 &&
      fbSkills > 0 &&
      fbClarity > 0 &&
      fbComm > 0 &&
      fbPractical.trim().length > 0 &&
      fbLiked.trim().length > 0 &&
      fbImprove.trim().length > 0 &&
      fbReturn.trim().length > 0;

    const handleInternSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!canSubmitFeedback) {
        toast.error("Заполните все обязательные поля и поставьте оценки наставнику");
        return;
      }
      await onSubmitInternFeedback({
        mainTasks: fbMainTasks.trim(),
        knowledgeLevel: fbKnowledge,
        skillsLevel: fbSkills,
        materialClarity: fbClarity,
        communicationSatisfaction: fbComm,
        practicalSkills: fbPractical.trim(),
        likedMost: fbLiked.trim(),
        improvements: fbImprove.trim(),
        planToReturn: fbReturn.trim(),
      });
    };

    if (fb.submitted) {
      return (
        <div className="figma-card p-6 sm:p-7 space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-black">Оценка практики</h1>
            <p className="text-sm text-[#52525b] mt-1.5">
              Ваша анкета обратной связи успешно отправлена ({fb.submittedAt}).
            </p>
          </div>
          <div className="rounded-xl bg-[#00c951]/15 text-[#00a63e] p-4 flex items-start gap-3 text-sm">
            <CheckCircle2 className="size-5 shrink-0 mt-0.5" />
            <span>
              {ev.submitted
                ? "Обе стороны завершили оценку. Практика переведена на Этап 5."
                : "Ожидаем заполнения листа оценки и расчёта трудозатрат Наставником. После этого практика автоматически перейдёт на Этап 5."}
            </span>
          </div>
          <div className="rounded-xl bg-[#f5f5f5] p-4 space-y-2 text-sm">
            <p className="font-semibold text-black">Основные виды работ:</p>
            <p className="text-[#3f3f46]">{fb.mainTasks}</p>
            <p className="font-semibold text-black pt-2">Полученные навыки:</p>
            <p className="text-[#3f3f46]">{fb.practicalSkills}</p>
          </div>
        </div>
      );
    }

    return (
      <form onSubmit={handleInternSubmit} className="space-y-5">
        {/* Card 1: Header + Main Tasks */}
        <div className="figma-card p-6 sm:p-7 space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-black">Оценка практики</h1>
            <p className="text-sm text-[#52525b] mt-1.5 leading-relaxed">
              Расскажите, как прошла практика и работа с Наставником. Ответы увидят Наставник и
              Кадровый администратор — это поможет улучшить программу практики.
            </p>
          </div>
          <div className="border-t border-[#f1f1f4] pt-5 space-y-2">
            <Label htmlFor="fb-tasks" className="text-sm font-medium text-black">
              Опишите основные виды работ<span className="text-[#e7000b]">*</span>
            </Label>
            <div className="relative">
              <Textarea
                id="fb-tasks"
                maxLength={256}
                rows={4}
                placeholder="Например: Проектировала интерфейсы раздела «Практика», проводила юзабилити-тесты..."
                value={fbMainTasks}
                onChange={(e) => setFbMainTasks(e.target.value)}
                className="rounded-xl border-[#e5e7eb] pb-7 resize-none focus-visible:ring-[#155dfc]"
              />
              <span className="absolute right-3 bottom-2 text-xs text-[#aaabb9]">
                {fbMainTasks.length}/256
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: 4 Star Ratings */}
        <div className="figma-card p-6 sm:p-7 space-y-5">
          {[
            {
              label: "Уровень знаний, полученных вами в процессе работы с наставником",
              val: fbKnowledge,
              set: setFbKnowledge,
            },
            {
              label: "Уровень навыков, приобретенных вами в процессе работы с наставником",
              val: fbSkills,
              set: setFbSkills,
            },
            {
              label: "Доступность и понятность изложения материала наставником",
              val: fbClarity,
              set: setFbClarity,
            },
            {
              label: "Удовлетворенность стилем общения наставника?",
              val: fbComm,
              set: setFbComm,
            },
          ].map((q) => (
            <div key={q.label} className="space-y-2">
              <p className="text-sm font-medium text-black leading-snug">
                {q.label}
                <span className="text-[#e7000b]">*</span>
              </p>
              <StarRatingInput value={q.val} onChange={q.set} label={q.label} />
            </div>
          ))}
        </div>

        {/* Card 3: 4 Open Questions + Submit */}
        <div className="figma-card p-6 sm:p-7 space-y-5">
          {[
            {
              id: "fb-practical",
              label: "Какие практические навыки вы получили в процессе прохождения практики?",
              val: fbPractical,
              set: setFbPractical,
            },
            {
              id: "fb-liked",
              label: "Что вам понравилось в процессе прохождения практики?",
              val: fbLiked,
              set: setFbLiked,
            },
            {
              id: "fb-improve",
              label: "Что можно улучшить в процессе прохождения практики?",
              val: fbImprove,
              set: setFbImprove,
            },
            {
              id: "fb-return",
              label: "Планируете ли вы по окончании своего обучения вернуться к нам на работу?",
              val: fbReturn,
              set: setFbReturn,
            },
          ].map((field) => (
            <div key={field.id} className="space-y-2">
              <Label htmlFor={field.id} className="text-sm font-medium text-black leading-snug">
                {field.label}
                <span className="text-[#e7000b]">*</span>
              </Label>
              <div className="relative">
                <Textarea
                  id={field.id}
                  maxLength={256}
                  rows={3}
                  placeholder="Напишите ответ"
                  value={field.val}
                  onChange={(e) => field.set(e.target.value)}
                  className="rounded-xl border-[#e5e7eb] pb-7 resize-none focus-visible:ring-[#155dfc]"
                />
                <span className="absolute right-3 bottom-2 text-xs text-[#aaabb9]">
                  {field.val.length}/256
                </span>
              </div>
            </div>
          ))}

          <Button
            type="submit"
            disabled={!canSubmitFeedback || isBusy}
            className="w-full h-12 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] disabled:bg-[#155dfc]/40 text-white font-medium text-base cursor-pointer"
          >
            {isBusy ? "Отправка анкеты..." : "Отправить анкету"}
          </Button>
        </div>
      </form>
    );
  }

  // --- MENTOR ROLE VIEW (Figma 3789:23595) ---
  if (role === "mentor") {
    const scoreVals = Object.values(evScores).filter((v) => v > 0);
    const liveAvg =
      scoreVals.length > 0 ? scoreVals.reduce((a, b) => a + b, 0) / scoreVals.length : 0;
    const allCriteriaFilled = scoreVals.length === MENTOR_EVALUATION_CRITERIA.length;
    const canSubmitEval =
      allCriteriaFilled && evMainTasks.trim().length > 0 && Boolean(timesheetDoc);

    const toggleRec = (option: string) => {
      setEvRecs((prev) =>
        prev.includes(option) ? prev.filter((x) => x !== option) : [...prev, option]
      );
    };

    const handleMentorSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!canSubmitEval) {
        toast.error("Оцените все 10 критериев, укажите виды работ и прикрепите лист учёта трудозатрат");
        return;
      }
      await onSubmitMentorEvaluation({
        mainTasks: evMainTasks.trim(),
        scores: evScores,
        additionalComments: evComments.trim(),
        recommendations: evRecs,
      });
    };

    if (ev.submitted) {
      return (
        <div className="figma-card p-6 sm:p-7 space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-black">Оценка практики и расчет трудозатрат</h1>
            <p className="text-sm text-[#52525b] mt-1.5">
              Лист оценки отправлен ({ev.submittedAt}).
            </p>
          </div>
          <div className="rounded-xl bg-[#00c951]/15 text-[#00a63e] p-4 flex items-start gap-3 text-sm">
            <CheckCircle2 className="size-5 shrink-0 mt-0.5" />
            <span>
              {fb.submitted
                ? "Практикант также заполнил анкету. Практика переведена на Этап 5."
                : "Ожидаем заполнения анкеты обратной связи от Практиканта, после чего практика перейдёт на Этап 5."}
            </span>
          </div>
          <FinalGradeCard averageScore={ev.averageScore} filledCount={10} />
          {timesheetDoc && <FileCard doc={timesheetDoc} />}
        </div>
      );
    }

    return (
      <form onSubmit={handleMentorSubmit} className="space-y-5">
        {/* Card 1: 10 Criteria + Live Grade */}
        <div className="figma-card p-6 sm:p-7 space-y-5">
          <div>
            <h1 className="text-2xl font-bold text-black">Оценка практики и расчет трудозатрат</h1>
            <p className="text-sm text-[#52525b] mt-1.5 leading-relaxed">
              Оцените практиканта по 10 критериям, заполните лист учета трудозатрат и отправьте форму
              на утверждение кадровому администратору.
            </p>
          </div>

          <div className="border-t border-[#f1f1f4] pt-5 space-y-2">
            <Label htmlFor="ev-tasks" className="text-sm font-medium text-black">
              Опишите основные виды работ<span className="text-[#e7000b]">*</span>
            </Label>
            <div className="relative">
              <Textarea
                id="ev-tasks"
                maxLength={140}
                rows={3}
                placeholder="Напишите ответ"
                value={evMainTasks}
                onChange={(e) => setEvMainTasks(e.target.value)}
                className="rounded-xl border-[#e5e7eb] pb-7 resize-none focus-visible:ring-[#155dfc]"
              />
              <span className="absolute right-3 bottom-2 text-xs text-[#aaabb9]">
                {evMainTasks.length}/140
              </span>
            </div>
          </div>

          <div className="space-y-5 pt-2">
            {MENTOR_EVALUATION_CRITERIA.map((crit) => (
              <div key={crit.key} className="space-y-2">
                <p className="text-sm font-medium text-black leading-snug">
                  {crit.label}
                  <span className="text-[#e7000b]">*</span>
                </p>
                <StarRatingInput
                  value={evScores[crit.key] || 0}
                  onChange={(val) => setEvScores((prev) => ({ ...prev, [crit.key]: val }))}
                  showLabel
                  label={crit.label}
                />
              </div>
            ))}
          </div>

          <FinalGradeCard
            averageScore={liveAvg}
            filledCount={scoreVals.length}
            totalCriteria={MENTOR_EVALUATION_CRITERIA.length}
          />
        </div>

        {/* Card 2: Additional comments + Recommendations */}
        <div className="figma-card p-6 sm:p-7 space-y-5">
          <div className="space-y-2">
            <Label htmlFor="ev-comments" className="text-sm font-medium text-black">
              Дополнительные комментарии
            </Label>
            <div className="relative">
              <Textarea
                id="ev-comments"
                maxLength={140}
                rows={3}
                placeholder="Напишите ответ"
                value={evComments}
                onChange={(e) => setEvComments(e.target.value)}
                className="rounded-xl border-[#e5e7eb] pb-7 resize-none focus-visible:ring-[#155dfc]"
              />
              <span className="absolute right-3 bottom-2 text-xs text-[#aaabb9]">
                {evComments.length}/140
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-black">Рекомендации по дальнейшему взаимодействию</p>
            <div className="space-y-2.5">
              {RECOMMENDATION_OPTIONS.map((opt) => (
                <label key={opt} className="flex items-start gap-2.5 text-sm text-[#3f3f46] cursor-pointer">
                  <Checkbox
                    checked={evRecs.includes(opt)}
                    onCheckedChange={() => toggleRec(opt)}
                    className="mt-0.5 border-zinc-300 data-[state=checked]:bg-[#155dfc] data-[state=checked]:border-[#155dfc]"
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Card 3: Timesheet Template & Upload + Submit */}
        <div className="figma-card p-6 sm:p-7 space-y-4">
          <p className="text-sm font-medium text-black">
            Лист учета трудозатрат<span className="text-[#e7000b]">*</span>
          </p>
          <FileCard
            doc={{
              id: "tpl-timesheet",
              name: "Лист_учета_трудозатрат_ШАБЛОН.xlsx",
              size: "120 KB",
              status: "uploaded",
            }}
            onDownload={() => {
              downloadSimulatedFile(
                "Лист_учета_трудозатрат_ШАБЛОН.xlsx",
                "Шаблон листа учёта трудозатрат наставника АО «Консист-ОС»\n"
              );
              toast.success("Шаблон листа трудозатрат скачан");
            }}
          />

          {timesheetDoc ? (
            <FileCard
              doc={timesheetDoc}
              canReplace
              canDelete
              onReplace={(file) =>
                void onUploadFile(
                  "timesheet",
                  { name: file.name, size: formatFileSize(file.size) },
                  timesheetDoc.id
                )
              }
              onDelete={() => void onDeleteFile(timesheetDoc.id)}
            />
          ) : (
            <UploadZone
              title="Прикрепить файл"
              meta="XLS, XLSX до 10 МБ"
              accept=".xls,.xlsx,.pdf,.docx"
              onFileSelected={(file) => void onUploadFile("timesheet", file)}
            />
          )}

          <Button
            type="submit"
            disabled={!canSubmitEval || isBusy}
            className="w-full h-12 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] disabled:bg-[#155dfc]/40 text-white font-medium text-base mt-2 cursor-pointer"
          >
            {isBusy ? "Отправка..." : "Отправить"}
          </Button>
        </div>
      </form>
    );
  }

  // --- HR ROLE VIEW (Monitoring Stage 4) ---
  return (
    <div className="figma-card p-6 sm:p-7 space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-black">Оценка практики</h1>
        <p className="text-sm text-[#52525b] mt-1.5">
          На этом этапе Наставник заполняет лист оценки по 10 критериям, а Практикант — анкету
          обратной связи. После завершения обеих форм практика автоматически перейдёт на Этап 5.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl bg-[#f5f5f5] p-4 flex items-center gap-3">
          {ev.submitted ? (
            <CheckCircle2 className="size-5 text-[#00a63e] shrink-0" />
          ) : (
            <Info className="size-5 text-[#155dfc] shrink-0" />
          )}
          <div>
            <p className="text-sm font-medium text-black">Лист оценки наставника</p>
            <p className="text-xs text-[#737373]">
              {ev.submitted ? `Заполнен (${ev.averageScore} из 5)` : "Ожидает заполнения"}
            </p>
          </div>
        </div>
        <div className="rounded-xl bg-[#f5f5f5] p-4 flex items-center gap-3">
          {fb.submitted ? (
            <CheckCircle2 className="size-5 text-[#00a63e] shrink-0" />
          ) : (
            <Info className="size-5 text-[#155dfc] shrink-0" />
          )}
          <div>
            <p className="text-sm font-medium text-black">Анкета практиканта</p>
            <p className="text-xs text-[#737373]">
              {fb.submitted ? `Отправлена (${fb.submittedAt})` : "Ожидает заполнения"}
            </p>
          </div>
        </div>
      </div>

      {ev.submitted && <FinalGradeCard averageScore={ev.averageScore} filledCount={10} />}
    </div>
  );
}
