import React, { useRef, useState } from "react";
import { Download, FileText, Paperclip, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import type { PracticeDocument } from "@/types/domain";
import { DocStatusInline } from "@/components/common/StatusBadges";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { downloadSimulatedFile, formatFileSize } from "@/lib/downloadUtils";

interface FileCardProps {
  doc: Pick<PracticeDocument, "id" | "name" | "size" | "status" | "comment">;
  canReplace?: boolean;
  canDelete?: boolean;
  showStatus?: boolean;
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (checked: boolean) => void;
  onReplace?: (file: File) => void;
  onDelete?: () => void;
  onDownload?: () => void;
  accept?: string;
}

export function FileCard({
  doc,
  canReplace = false,
  canDelete = false,
  showStatus = false,
  selectable = false,
  selected = false,
  onToggleSelect,
  onReplace,
  onDelete,
  onDownload,
  accept = ".doc,.docx,.pdf,.xls,.xlsx,.zip,.rar",
}: FileCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleDownload = () => {
    if (onDownload) {
      onDownload();
      return;
    }
    downloadSimulatedFile(
      doc.name,
      `Документ портала «ПроДвижение» (АО «Консист-ОС»)\nФайл: ${doc.name}\nРазмер: ${doc.size}\nДата выгрузки: ${new Date().toLocaleString("ru-RU")}\n`
    );
    toast.success(`Файл «${doc.name}» скачан`);
  };

  return (
    <div className="bg-[#f5f5f5] rounded-lg px-4 py-3 flex items-center gap-3 w-full">
      {selectable && (
        <Checkbox
          checked={selected}
          onCheckedChange={(v) => onToggleSelect?.(Boolean(v))}
          aria-label={`Выбрать ${doc.name}`}
          className="border-zinc-300 data-[state=checked]:bg-[#155dfc] data-[state=checked]:border-[#155dfc]"
        />
      )}

      <div className="size-8 rounded-lg flex items-center justify-center shrink-0 text-[#aaabb9]">
        <FileText className="size-4" />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <span className="text-sm text-black truncate max-w-full">{doc.name}</span>
          {showStatus && <DocStatusInline status={doc.status} comment={doc.comment} />}
        </div>
        <p className="text-xs text-[#aaabb9] mt-0.5">{doc.size}</p>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={handleDownload}
          className="text-[#155dfc] hover:opacity-75 transition-opacity cursor-pointer p-1"
          title="Скачать файл"
          aria-label={`Скачать ${doc.name}`}
        >
          <Download className="size-4" />
        </button>

        {canReplace && onReplace && (
          <>
            <input
              ref={inputRef}
              type="file"
              accept={accept}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onReplace(file);
                e.target.value = "";
              }}
            />
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="text-[#aaabb9] hover:text-black transition-colors cursor-pointer p-1"
              title="Заменить файл"
              aria-label={`Заменить ${doc.name}`}
            >
              <RefreshCw className="size-4" />
            </button>
          </>
        )}

        {canDelete && onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="text-[#aaabb9] hover:text-[#e7000b] transition-colors cursor-pointer p-1"
            title="Удалить файл"
            aria-label={`Удалить ${doc.name}`}
          >
            <Trash2 className="size-4" />
          </button>
        )}
      </div>
    </div>
  );
}

interface UploadZoneProps {
  title?: string;
  meta?: string;
  accept?: string;
  maxSizeMb?: number;
  disabled?: boolean;
  onFileSelected: (file: { name: string; size: string }) => void;
}

export function UploadZone({
  title = "Прикрепить файл",
  meta = "DOC, DOCX, PDF до 10 МБ",
  accept = ".doc,.docx,.pdf,.xls,.xlsx,.zip,.rar",
  maxSizeMb = 10,
  disabled = false,
  onFileSelected,
}: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const processFile = (file: File) => {
    if (file.size > maxSizeMb * 1024 * 1024) {
      toast.error(`Файл превышает максимально допустимый размер ${maxSizeMb} МБ`);
      return;
    }
    onFileSelected({
      name: file.name,
      size: formatFileSize(file.size || 120 * 1024),
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        "bg-white border-[1.25px] border-dashed rounded-lg p-4 transition-colors",
        dragging ? "border-[#155dfc] bg-blue-50/40" : "border-zinc-300",
        disabled && "opacity-60 pointer-events-none"
      )}
    >
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="size-8 rounded-lg flex items-center justify-center shrink-0 text-[#155dfc]">
            <Paperclip className="size-4" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-black truncate">{title}</p>
            <p className="text-xs text-[#aaabb9] truncate">{meta}</p>
          </div>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) processFile(file);
            e.target.value = "";
          }}
        />
        <Button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="bg-[#155dfc] hover:bg-[#104bd4] text-white rounded-lg h-9 px-3.5 text-sm font-medium shrink-0 cursor-pointer"
        >
          Выбрать файл
        </Button>
      </div>
    </div>
  );
}

export function EmptyCategorySlot({ text = "Практикант не загрузил документы в эту категорию" }: { text?: string }) {
  return (
    <div className="rounded-lg border-[1.25px] border-dashed border-zinc-200 px-4 py-4 flex items-center gap-3 text-sm text-[#aaabb9]">
      <FileText className="size-4 shrink-0 text-zinc-300" />
      <span>{text}</span>
    </div>
  );
}
