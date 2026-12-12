import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/api/client";
import type { Intern } from "@/types/domain";
import { exportInternsReportCsv } from "@/lib/downloadUtils";
import { InternStatusBadge } from "@/components/common/StatusBadges";
import { TableSkeleton, ErrorState, EmptyState } from "@/components/common/AsyncStates";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export function ReportsPage() {
  const [interns, setInterns] = useState<Intern[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [branch, setBranch] = useState("all");
  const [practiceType, setPracticeType] = useState("all");
  const [status, setStatus] = useState("all");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setInterns(await apiClient.getInterns());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки данных для отчётов");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const branches = useMemo(() => Array.from(new Set(interns.map((i) => i.branch))), [interns]);

  const filtered = useMemo(
    () =>
      interns.filter((i) => {
        if (branch !== "all" && i.branch !== branch) return false;
        if (practiceType !== "all" && i.practiceType !== practiceType) return false;
        if (status !== "all" && i.status !== status) return false;
        return true;
      }),
    [interns, branch, practiceType, status]
  );

  const stageCounts = [1, 2, 3, 4, 5, 6].map((st) => ({
    stage: st,
    count: filtered.filter((i) => i.practice.currentStage === st).length,
  }));

  if (loading) return <TableSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-bold text-black">Отчеты</h1>
          <p className="text-sm text-[#737373] mt-1">
            Сформируйте и выгрузите Excel/CSV отчёт по прохождению практики за выбранный срез.
          </p>
        </div>
        <Button
          disabled={filtered.length === 0}
          onClick={() => {
            exportInternsReportCsv(filtered, "Отчет_Практика_ПроДвижение");
            toast.success(`Выгружено записей: ${filtered.length}`);
          }}
          className="bg-[#155dfc] hover:bg-[#104bd4] text-white rounded-lg h-10 px-4 cursor-pointer"
        >
          <Download className="size-4 mr-1.5" />
          Выгрузить отчет (.csv / Excel)
        </Button>
      </div>

      {/* Filters card */}
      <div className="figma-card p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label>Филиал</Label>
          <Select value={branch} onValueChange={setBranch}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все филиалы</SelectItem>
              {branches.map((b) => (
                <SelectItem key={b} value={b}>
                  {b}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Тип практики</Label>
          <Select value={practiceType} onValueChange={setPracticeType}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все типы</SelectItem>
              <SelectItem value="Учебная">Учебная</SelectItem>
              <SelectItem value="Производственная">Производственная</SelectItem>
              <SelectItem value="Преддипломная">Преддипломная</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label>Статус</Label>
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Все статусы</SelectItem>
              <SelectItem value="in_progress">Проходит практику</SelectItem>
              <SelectItem value="completed">Завершил практику</SelectItem>
              <SelectItem value="pending_match">Ожидает подбор</SelectItem>
              <SelectItem value="pending_approval">На согласовании</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Distribution by practice stages */}
      <div className="figma-card p-6 space-y-3">
        <h2 className="text-sm font-bold text-black flex items-center gap-2">
          <FileSpreadsheet className="size-4 text-[#155dfc]" />
          Распределение по этапам практики ({filtered.length} чел.)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {stageCounts.map((item) => (
            <div key={item.stage} className="rounded-xl bg-[#f5f5f5] p-3.5 text-center">
              <p className="text-xs text-[#aaabb9]">Этап {item.stage}</p>
              <p className="text-2xl font-bold text-black mt-1">{item.count}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Preview table */}
      {filtered.length === 0 ? (
        <EmptyState
          title="Нет данных по выбранным фильтрам"
          description="Измените параметры выборки для формирования отчёта."
        />
      ) : (
        <div className="figma-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-[#f1f1f4]">
                <TableHead className="pl-6 text-xs text-[#aaabb9]">ФИО</TableHead>
                <TableHead className="text-xs text-[#aaabb9]">Статус</TableHead>
                <TableHead className="text-xs text-[#aaabb9]">Этап</TableHead>
                <TableHead className="text-xs text-[#aaabb9]">ВУЗ</TableHead>
                <TableHead className="text-xs text-[#aaabb9]">Филиал</TableHead>
                <TableHead className="text-xs text-[#aaabb9] pr-6 text-right">Оценка</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((i) => (
                <TableRow key={i.id} className="border-b border-[#f1f1f4]">
                  <TableCell className="pl-6 font-medium text-sm">{i.fullName}</TableCell>
                  <TableCell>
                    <InternStatusBadge status={i.status} />
                  </TableCell>
                  <TableCell className="text-sm">Этап {i.practice.currentStage}</TableCell>
                  <TableCell className="text-sm">{i.university}</TableCell>
                  <TableCell className="text-sm">{i.branch}</TableCell>
                  <TableCell className="pr-6 text-right font-semibold text-sm">
                    {i.finalGrade ?? "—"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
