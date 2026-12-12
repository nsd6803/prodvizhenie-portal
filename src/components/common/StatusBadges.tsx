import { Badge } from "@/components/ui/badge";
import type { DocStatus, InternStatus, MentorStatus } from "@/types/domain";
import { Info } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function InternStatusBadge({ status }: { status: InternStatus }) {
  const map: Record<InternStatus, { label: string; className: string }> = {
    pending_match: {
      label: "Ожидает подбор",
      className: "bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-50",
    },
    pending_approval: {
      label: "На согласовании",
      className: "bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-50",
    },
    approved: {
      label: "Согласован",
      className: "bg-blue-50 text-[#155dfc] border-blue-200 hover:bg-blue-50",
    },
    registering: {
      label: "На регистрации",
      className: "bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-50",
    },
    in_progress: {
      label: "Проходит практику",
      className: "bg-[#00c951]/15 text-[#00a63e] border-transparent hover:bg-[#00c951]/15",
    },
    completed: {
      label: "Завершил практику",
      className: "bg-[#f1f1f4] text-[#52525b] border-transparent hover:bg-[#f1f1f4]",
    },
    rejected: {
      label: "Отклонен",
      className: "bg-[#fb2c36]/15 text-[#e7000b] border-transparent hover:bg-[#fb2c36]/15",
    },
  };
  const cfg = map[status];
  return (
    <Badge variant="outline" className={`rounded-full px-3 py-0.5 text-xs font-medium ${cfg.className}`}>
      {cfg.label}
    </Badge>
  );
}

export function MentorStatusBadge({ status }: { status: MentorStatus }) {
  if (status === "active") {
    return (
      <Badge
        variant="outline"
        className="rounded-full px-3 py-0.5 text-xs font-medium bg-[#00c951]/15 text-[#00a63e] border-transparent"
      >
        Работает
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="rounded-full px-3 py-0.5 text-xs font-medium bg-blue-50 text-[#155dfc] border-blue-100"
    >
      Ожидается регистрация
    </Badge>
  );
}

export function DocStatusInline({ status, comment }: { status: DocStatus; comment?: string }) {
  if (status === "approved") {
    return <span className="text-xs sm:text-sm font-medium text-[#00a63e]">Согласовано</span>;
  }
  if (status === "pending_review") {
    return <span className="text-xs sm:text-sm font-medium text-[#155dfc]">Ожидает проверки</span>;
  }
  if (status === "revision_required") {
    return (
      <span className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#d08700]">
        Доработать
        {comment && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label="Комментарий к доработке"
                className="inline-flex items-center text-[#d08700] hover:opacity-80"
              >
                <Info className="size-3.5 fill-[#d08700] text-white" />
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-xs text-xs bg-zinc-900 text-white">
              {comment}
            </TooltipContent>
          </Tooltip>
        )}
      </span>
    );
  }
  return null;
}
