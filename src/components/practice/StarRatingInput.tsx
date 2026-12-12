import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

const LABELS: Record<number, string> = {
  1: "1 (Неуд.)",
  2: "2 (Неуд.)",
  3: "3 (Удовл.)",
  4: "4 (Хорошо)",
  5: "5 (Отлично)",
};

interface StarRatingInputProps {
  value: number;
  onChange?: (val: number) => void;
  readOnly?: boolean;
  showLabel?: boolean;
  label?: string;
}

export function StarRatingInput({
  value,
  onChange,
  readOnly = false,
  showLabel = false,
  label,
}: StarRatingInputProps) {
  const [hovered, setHovered] = useState(0);
  const display = hovered || value;

  return (
    <div className="flex items-center gap-2.5 flex-wrap">
      <div
        className="inline-flex items-center gap-1"
        role="radiogroup"
        aria-label={label || "Оценка от 1 до 5"}
        onMouseLeave={() => setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const filled = star <= display;
          return (
            <button
              key={star}
              type="button"
              disabled={readOnly}
              role="radio"
              aria-checked={value === star}
              aria-label={`Оценка ${star} из 5`}
              onMouseEnter={() => !readOnly && setHovered(star)}
              onClick={() => !readOnly && onChange?.(star)}
              className={cn(
                "p-0.5 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#155dfc] rounded",
                !readOnly && "cursor-pointer hover:scale-110"
              )}
            >
              <Star
                className={cn(
                  "size-5 transition-colors",
                  filled
                    ? "fill-amber-400 text-amber-400"
                    : "fill-zinc-200/80 text-zinc-200/80"
                )}
              />
            </button>
          );
        })}
      </div>
      {showLabel && display > 0 && (
        <span className="text-xs text-[#737373] font-medium">{LABELS[display]}</span>
      )}
    </div>
  );
}
