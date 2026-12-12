import { Check, GraduationCap, RotateCcw, Info } from "lucide-react";
import type { ApprovalEvent } from "@/types/domain";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface ApprovalHistoryPanelProps {
  events: ApprovalEvent[];
}

export function ApprovalHistoryPanel({ events }: ApprovalHistoryPanelProps) {
  return (
    <div
      className="figma-card flex flex-col w-full lg:w-[364px] shrink-0 lg:sticky lg:top-0 overflow-hidden"
      data-testid="approval-history"
    >
      <div className="px-6 sm:px-7 pt-6 sm:pt-7 pb-5 border-b border-[#f1f1f4]">
        <h2 className="text-base font-bold text-black">Ход согласования</h2>
      </div>

      {events.length === 0 ? (
        <div className="px-7 py-14 text-center text-sm text-[#aaabb9]">
          События согласования появятся после загрузки и отправки документов
        </div>
      ) : (
        <div className="relative">
          {/* Subtle top fade matching Figma */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-white to-transparent z-10" />
          <ScrollArea className="h-[360px] lg:h-[calc(100vh-230px)] lg:max-h-[540px]">
            <div className="px-6 sm:px-7 py-6 space-y-5">
              {events.map((ev, index) => {
                const isLast = index === events.length - 1;
                return (
                  <div key={ev.id} className="relative flex gap-3">
                    {/* Vertical timeline connector */}
                    {!isLast && (
                      <span
                        className="absolute left-[13px] top-7 bottom-[-20px] w-[1.5px] bg-[#f1f1f4]"
                        aria-hidden="true"
                      />
                    )}

                    {/* Event icon circle */}
                    <div
                      className={cn(
                        "size-7 rounded-full flex items-center justify-center shrink-0 z-10 mt-0.5",
                        ev.type === "success" && "bg-[#00c951]/15 text-[#00a63e]",
                        ev.type === "revision" && "bg-[#fb2c36]/15 text-[#e7000b]",
                        ev.type === "info" && "bg-blue-50 text-[#155dfc]",
                        ev.type === "neutral" && "bg-[#f1f1f4] text-[#52525b]"
                      )}
                    >
                      {ev.type === "success" ? (
                        <Check className="size-3.5 stroke-[2.5]" />
                      ) : ev.type === "revision" ? (
                        <RotateCcw className="size-3.5 stroke-[2.2]" />
                      ) : ev.type === "info" ? (
                        <Info className="size-3.5" />
                      ) : (
                        <GraduationCap className="size-3.5" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-medium text-black leading-[19px]">
                        {ev.title}
                      </p>
                      <p className="text-xs text-[#aaabb9] mt-0.5">{ev.timestamp}</p>

                      {ev.comment && (
                        <div className="mt-2.5 rounded-xl bg-[#f5f5f5] p-3 text-xs leading-[18px]">
                          <p className="font-semibold text-black mb-1">{ev.actorName}</p>
                          <p className="text-[#3f3f46]">{ev.comment}</p>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
        </div>
      )}
    </div>
  );
}
