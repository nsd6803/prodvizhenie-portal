import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/domain";

export interface TimelineStepDef {
  number: 1 | 2 | 3 | 4 | 5 | 6;
  line1: string;
  line2: string;
}

const BASE_STEPS: TimelineStepDef[] = [
  { number: 1, line1: "Загрузка", line2: "документов" },
  { number: 2, line1: "Согласование", line2: "плана практики" },
  { number: 3, line1: "Прохождение", line2: "практики" },
  { number: 4, line1: "Оценка", line2: "практики" },
  { number: 5, line1: "Завершение", line2: "практики" },
];

const HR_EXTRA_STEP: TimelineStepDef = {
  number: 6,
  line1: "Подписание",
  line2: "документов",
};

interface PracticeTimelineProps {
  role: UserRole;
  currentStage: 1 | 2 | 3 | 4 | 5 | 6;
  selectedStage: 1 | 2 | 3 | 4 | 5 | 6;
  isFinished: boolean;
  onSelectStage: (stage: 1 | 2 | 3 | 4 | 5 | 6) => void;
}

export function PracticeTimeline({
  role,
  currentStage,
  selectedStage,
  isFinished,
  onSelectStage,
}: PracticeTimelineProps) {
  const steps = role === "hr" ? [...BASE_STEPS, HR_EXTRA_STEP] : BASE_STEPS;
  const effectiveCurrent = role === "hr" ? currentStage : Math.min(currentStage, 5);

  return (
    <div className="figma-card p-5 sm:p-7 overflow-x-auto" data-testid="practice-timeline">
      <div className="flex items-start gap-2 sm:gap-3 min-w-[540px]">
        {steps.map((step, idx) => {
          const isLast = idx === steps.length - 1;
          const isCompleted =
            step.number < effectiveCurrent || (isFinished && role !== "hr" && step.number === 5);
          const isCurrent = step.number === effectiveCurrent && !(isFinished && role !== "hr");
          const isSelected = step.number === selectedStage;
          const isClickable = step.number <= effectiveCurrent || (isFinished && step.number <= 5);

          // Connector line after this step is green if this step is completed
          const connectorDone = step.number < effectiveCurrent;

          return (
            <div
              key={step.number}
              className={cn("flex flex-col items-start", isLast ? "shrink-0" : "flex-1 min-w-0")}
            >
              <button
                type="button"
                disabled={!isClickable}
                onClick={() => isClickable && onSelectStage(step.number)}
                className={cn(
                  "flex flex-col gap-3 items-start w-full text-left group focus:outline-none",
                  isClickable ? "cursor-pointer" : "cursor-default"
                )}
                aria-current={isSelected ? "step" : undefined}
              >
                <div className="flex items-center gap-2 sm:gap-3 w-full">
                  <div
                    className={cn(
                      "size-[37px] rounded-full flex items-center justify-center text-sm font-medium shrink-0 transition-all",
                      isFinished && role !== "hr" && step.number === 5
                        ? "bg-[#00a63e] text-white"
                        : isCurrent
                        ? "bg-[#155dfc] text-white shadow-xs"
                        : isCompleted
                        ? "bg-[#00c951]/15 text-[#00a63e]"
                        : "bg-[#aaabb9]/15 text-[#aaabb9]",
                      isSelected && !isCurrent && "ring-2 ring-[#155dfc] ring-offset-2",
                      isClickable && !isSelected && "group-hover:scale-105"
                    )}
                  >
                    {step.number}
                  </div>
                  {!isLast && (
                    <div
                      className={cn(
                        "flex-1 h-[1.5px] rounded-full transition-colors",
                        connectorDone ? "bg-[#00a63e]/60" : "bg-[#f1f1f4]"
                      )}
                    />
                  )}
                </div>

                <div className="pr-2 text-xs leading-[18px]">
                  <p className="text-[#aaabb9] font-normal">Этап {step.number}</p>
                  <p
                    className={cn(
                      "font-medium mt-0.5 transition-colors",
                      isSelected
                        ? "text-[#155dfc]"
                        : isCurrent
                        ? "text-[#155dfc]"
                        : "text-black"
                    )}
                  >
                    <span className="block">{step.line1}</span>
                    <span className="block">{step.line2}</span>
                  </p>
                </div>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
