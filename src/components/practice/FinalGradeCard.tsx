import { calculateGradeFromAverage } from "@/types/domain";
import { cn } from "@/lib/utils";

interface FinalGradeCardProps {
  averageScore: number; // 0..5
  filledCount?: number;
  totalCriteria?: number;
}

const SEGMENTS = [
  { label: "Неуд.", range: "1-2,4", min: 1, max: 2.49, grade: 2 },
  { label: "Удовл.", range: "2,5-3,4", min: 2.5, max: 3.49, grade: 3 },
  { label: "Хорошо", range: "3,5-4,4", min: 3.5, max: 4.49, grade: 4 },
  { label: "Отлично", range: "4,5-5", min: 4.5, max: 5.01, grade: 5 },
];

export function FinalGradeCard({
  averageScore,
  filledCount = 10,
  totalCriteria = 10,
}: FinalGradeCardProps) {
  const remaining = Math.max(0, totalCriteria - filledCount);
  const isReady = remaining === 0 && averageScore > 0;
  const { grade, label } = calculateGradeFromAverage(averageScore);

  const formattedAvg = averageScore.toFixed(1).replace(".", ",");

  return (
    <div className="bg-[#f5f5f5] rounded-xl p-5 space-y-5">
      {isReady ? (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-4xl font-bold text-black leading-none">{grade}</span>
            <div>
              <p className="text-sm font-semibold text-black">{label}</p>
              <p className="text-xs text-[#aaabb9]">по 5-балльной шкале</p>
            </div>
          </div>
          <div className="sm:text-right">
            <p className="text-sm font-medium text-black">Средний балл по 10 критериям</p>
            <p className="text-sm text-[#737373] mt-0.5">{formattedAvg} из 5</p>
          </div>
        </div>
      ) : (
        <div>
          <p className="text-sm font-semibold text-black">
            Оцените ещё {remaining} {remaining === 1 ? "критерий" : remaining >= 2 && remaining <= 4 ? "критерия" : "критериев"}
          </p>
          <p className="text-xs text-[#aaabb9] mt-0.5">Оценка появится автоматически</p>
        </div>
      )}

      {/* 4-segment visual scale matching Figma */}
      <div className="grid grid-cols-4 gap-2 pt-3">
        {SEGMENTS.map((seg) => {
          const isActive = isReady && grade === seg.grade;
          const markerPercent = isActive
            ? Math.min(92, Math.max(8, ((averageScore - seg.min) / (seg.max - seg.min)) * 100))
            : 50;

          return (
            <div key={seg.label} className="space-y-1.5">
              <div className="relative h-2 rounded-full bg-[#e5e5e5]">
                {isActive && (
                  <>
                    <div className="absolute inset-0 rounded-full bg-[#155dfc]" />
                    <div
                      className="absolute -top-7 -translate-x-1/2 bg-[#155dfc] text-white text-[11px] font-semibold px-1.5 py-0.5 rounded shadow-xs whitespace-nowrap"
                      style={{ left: `${markerPercent}%` }}
                    >
                      {formattedAvg}
                    </div>
                    <div
                      className="absolute -top-1 -bottom-1 w-0.5 bg-white ring-1 ring-[#155dfc] -translate-x-1/2 rounded-full"
                      style={{ left: `${markerPercent}%` }}
                    />
                  </>
                )}
              </div>
              <div className="text-xs leading-tight">
                <p className={cn("font-medium", isActive ? "text-black" : "text-[#52525b]")}>
                  {seg.label}
                </p>
                <p className="text-[11px] text-[#aaabb9] mt-0.5">{seg.range}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
