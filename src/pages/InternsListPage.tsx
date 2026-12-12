import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Search,
  Plus,
  MoreVertical,
  ArrowUpDown,
  Calendar,
  Pencil,
  Trash2,
  Eye,
  Check,
  X,
  KeyRound,
  Copy,
  Download,
  CheckCircle2,
  Paperclip,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { apiClient } from "@/api/client";
import type { Intern, Mentor } from "@/types/domain";
import { downloadCredentialsTxt, formatFileSize } from "@/lib/downloadUtils";
import { InternStatusBadge } from "@/components/common/StatusBadges";
import { TableSkeleton, ErrorState, EmptyState } from "@/components/common/AsyncStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function InternsListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [interns, setInterns] = useState<Intern[]>([]);
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters, sorting, pagination
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Create / Edit Intern Modal (CRUD!)
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingIntern, setEditingIntern] = useState<Intern | null>(null);
  const [formFullName, setFormFullName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formPhone, setFormPhone] = useState("");
  const [formUniversity, setFormUniversity] = useState("РТУ МИРЭА");
  const [formBranch, setFormBranch] = useState("Центральный офис");
  const [formCode, setFormCode] = useState("09.03.01");
  const [formPracticeType, setFormPracticeType] = useState<"Учебная" | "Производственная" | "Преддипломная">("Производственная");
  const [formSkills, setFormSkills] = useState("UX/UI, Frontend");
  const [formPeriodStart, setFormPeriodStart] = useState("01.08.2026");
  const [formPeriodEnd, setFormPeriodEnd] = useState("28.08.2026");
  const [formResumeName, setFormResumeName] = useState("");
  const [formResumeSize, setFormResumeSize] = useState("");
  const [formErr, setFormErr] = useState<string | null>(null);

  // Generated credentials modal
  const [credsIntern, setCredsIntern] = useState<Intern | null>(null);

  // Assign mentor modal (HR)
  const [assignTarget, setAssignTarget] = useState<Intern | null>(null);
  const [selectedMentorId, setSelectedMentorId] = useState("");

  // Register intern modal (HR)
  const [registerTarget, setRegisterTarget] = useState<Intern | null>(null);
  const [orderNumber, setOrderNumber] = useState("№ 156П-26 от 15.07.2026");

  // Mentor approve/reject candidate modal
  const [decisionTarget, setDecisionTarget] = useState<Intern | null>(null);
  const [rejectReason, setRejectReason] = useState("");

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<Intern | null>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [iList, mList] = await Promise.all([apiClient.getInterns(), apiClient.getMentors()]);
      setInterns(iList);
      setMentors(mList);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки списка практикантов");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (searchParams.get("action") === "upload" && user?.role === "hr") {
      openCreateModal();
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, user, setSearchParams]);

  const openCreateModal = () => {
    setEditingIntern(null);
    setFormFullName("");
    setFormEmail("");
    setFormPhone("+7 (916) 000-00-00");
    setFormUniversity("РТУ МИРЭА");
    setFormBranch("Центральный офис");
    setFormCode("09.03.01");
    setFormPracticeType("Производственная");
    setFormSkills("UX/UI, Frontend");
    setFormPeriodStart("01.08.2026");
    setFormPeriodEnd("28.08.2026");
    setFormResumeName("");
    setFormResumeSize("");
    setFormErr(null);
    setEditorOpen(true);
  };

  const openEditModal = (intern: Intern) => {
    setEditingIntern(intern);
    setFormFullName(intern.fullName);
    setFormEmail(intern.email);
    setFormPhone(intern.phone);
    setFormUniversity(intern.university);
    setFormBranch(intern.branch);
    setFormCode(intern.directionCode);
    setFormPracticeType(intern.practiceType);
    setFormSkills(intern.skills.join(", "));
    setFormPeriodStart(intern.periodStart);
    setFormPeriodEnd(intern.periodEnd);
    setFormErr(null);
    setEditorOpen(true);
  };

  const handleSaveIntern = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formFullName.trim() || formFullName.trim().length < 5) {
      setFormErr("Введите полное ФИО практиканта");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formEmail.trim())) {
      setFormErr("Укажите корректный email");
      return;
    }
    setFormErr(null);
    const skills = formSkills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    try {
      if (editingIntern) {
        const updated = await apiClient.updateIntern(editingIntern.id, {
          fullName: formFullName.trim(),
          email: formEmail.trim(),
          phone: formPhone.trim(),
          university: formUniversity.trim(),
          branch: formBranch.trim(),
          directionCode: formCode.trim(),
          practiceType: formPracticeType,
          skills,
          periodStart: formPeriodStart.trim(),
          periodEnd: formPeriodEnd.trim(),
        });
        setInterns((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
        toast.success("Данные практиканта обновлены");
      } else {
        const created = await apiClient.createIntern({
          fullName: formFullName.trim(),
          email: formEmail.trim(),
          phone: formPhone.trim(),
          university: formUniversity.trim(),
          branch: formBranch.trim(),
          directionCode: formCode.trim(),
          practiceType: formPracticeType,
          skills,
          periodStart: formPeriodStart.trim(),
          periodEnd: formPeriodEnd.trim(),
          resumeFileName: formResumeName || undefined,
        });
        setInterns((prev) => [created, ...prev]);
        setEditorOpen(false);
        if (created.generatedCredentials) {
          setCredsIntern(created);
          toast.success(
            created.generatedCredentials.savedToFile
              ? "Резюме загружено, креды сформированы и записаны в CREDENTIALS.md"
              : "Резюме загружено и учётные данные сформированы"
          );
        } else {
          toast.success("Резюме загружено, практикант добавлен в систему");
        }
        return;
      }
      setEditorOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Ошибка сохранения");
    }
  };

  const handleAssignMentor = async () => {
    if (!assignTarget || !selectedMentorId) return;
    const mentor = mentors.find((m) => m.id === selectedMentorId);
    if (!mentor) return;
    try {
      const updated = await apiClient.updateIntern(assignTarget.id, {
        mentorId: mentor.id,
        mentorName: mentor.shortName,
        pendingMentorId: mentor.id,
        status: "pending_approval",
      });
      setInterns((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      setAssignTarget(null);
      toast.success(`Резюме направлено на согласование наставнику ${mentor.shortName}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Ошибка назначения наставника");
    }
  };

  const handleRegisterIntern = async () => {
    if (!registerTarget) return;
    if (!orderNumber.trim()) {
      toast.error("Укажите номер приказа");
      return;
    }
    try {
      const updated = await apiClient.updateIntern(registerTarget.id, {
        status: "in_progress",
        orderNumber: orderNumber.trim(),
      });
      setInterns((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      setRegisterTarget(null);
      toast.success(`Практикант ${updated.fullName} зарегистрирован и переведён на Этап 1`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Ошибка регистрации");
    }
  };

  const handleMentorDecision = async (approved: boolean) => {
    if (!decisionTarget) return;
    if (!approved && rejectReason.trim().length < 3) {
      toast.error("Укажите причину отклонения кандидата");
      return;
    }
    try {
      const updated = await apiClient.updateIntern(decisionTarget.id, {
        status: approved ? "approved" : "rejected",
        rejectionReason: approved ? undefined : rejectReason.trim(),
      });
      setInterns((prev) => prev.map((x) => (x.id === updated.id ? updated : x)));
      setDecisionTarget(null);
      setRejectReason("");
      toast.success(
        approved
          ? `Кандидат ${updated.fullName} согласован! Кадровый администратор получил уведомление.`
          : `Кандидат ${updated.fullName} отклонён.`
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не удалось сохранить решение");
    }
  };

  const handleDeleteIntern = async () => {
    if (!deleteTarget) return;
    try {
      await apiClient.deleteIntern(deleteTarget.id);
      setInterns((prev) => prev.filter((x) => x.id !== deleteTarget.id));
      setDeleteTarget(null);
      toast.success("Запись практиканта удалена");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Ошибка удаления");
    }
  };

  const scopedInterns = useMemo(() => {
    if (user?.role === "mentor" && user.mentorId) {
      return interns.filter(
        (i) => i.mentorId === user.mentorId || i.pendingMentorId === user.mentorId
      );
    }
    return interns;
  }, [interns, user]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedInterns
      .filter((i) => {
        if (statusFilter !== "all" && i.status !== statusFilter) return false;
        if (!q) return true;
        return (
          i.fullName.toLowerCase().includes(q) ||
          i.university.toLowerCase().includes(q) ||
          i.email.toLowerCase().includes(q) ||
          (i.mentorName || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) =>
        sortAsc
          ? a.fullName.localeCompare(b.fullName, "ru")
          : b.fullName.localeCompare(a.fullName, "ru")
      );
  }, [scopedInterns, query, statusFilter, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  useEffect(() => {
    setPage(1);
  }, [query, statusFilter, pageSize]);

  if (loading) return <TableSkeleton rows={6} />;
  if (error) return <ErrorState message={error} onRetry={() => void loadAll()} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-[28px] font-bold text-black">Практиканты</h1>
        {user?.role === "hr" && (
          <Button
            onClick={openCreateModal}
            className="bg-[#155dfc] hover:bg-[#104bd4] text-white rounded-lg h-10 px-4 cursor-pointer"
          >
            <Plus className="size-4 mr-1.5" />
            Загрузить резюме
          </Button>
        )}
      </div>

      {/* Search & Status Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="size-4 text-[#aaabb9] absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Иванов Иван Иванович"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9 h-10 bg-white border-[#e5e7eb] rounded-lg"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[210px] h-10 bg-white border-[#e5e7eb] rounded-lg">
            <SelectValue placeholder="Все статусы" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Все статусы</SelectItem>
            <SelectItem value="in_progress">Проходит практику</SelectItem>
            <SelectItem value="completed">Завершил практику</SelectItem>
            <SelectItem value="pending_match">Ожидает подбор</SelectItem>
            <SelectItem value="pending_approval">На согласовании</SelectItem>
            <SelectItem value="approved">Согласован</SelectItem>
            <SelectItem value="rejected">Отклонен</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Практиканты не найдены"
          description="Попробуйте изменить параметры поиска или сбросить фильтр статуса."
          action={
            query || statusFilter !== "all" ? (
              <Button
                variant="outline"
                onClick={() => {
                  setQuery("");
                  setStatusFilter("all");
                }}
              >
                Сбросить фильтры
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="figma-card overflow-hidden">
          {/* Desktop Table matching Figma 3019:63538 / 3031:73996 */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-[#f1f1f4] hover:bg-transparent">
                  <TableHead className="pl-6">
                    <button
                      type="button"
                      onClick={() => setSortAsc((s) => !s)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#aaabb9] hover:text-black cursor-pointer"
                    >
                      ФИО <ArrowUpDown className="size-3" />
                    </button>
                  </TableHead>
                  <TableHead className="text-xs font-medium text-[#aaabb9]">Статус</TableHead>
                  {user?.role === "hr" ? (
                    <TableHead className="text-xs font-medium text-[#aaabb9]">Наставник</TableHead>
                  ) : (
                    <TableHead className="text-xs font-medium text-[#aaabb9]">Код подготовки</TableHead>
                  )}
                  <TableHead className="text-xs font-medium text-[#aaabb9]">ВУЗ</TableHead>
                  {user?.role === "hr" ? (
                    <TableHead className="text-xs font-medium text-[#aaabb9]">Филиал</TableHead>
                  ) : (
                    <TableHead className="text-xs font-medium text-[#aaabb9]">Период</TableHead>
                  )}
                  <TableHead className="text-xs font-medium text-[#aaabb9] text-right pr-6">
                    Действия
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginated.map((intern) => {
                  const isActivePractice =
                    intern.status === "in_progress" || intern.status === "completed";
                  return (
                    <TableRow
                      key={intern.id}
                      className="border-b border-[#f1f1f4] hover:bg-[#f9fafc]/80"
                    >
                      <TableCell className="pl-6 py-4">
                        <button
                          type="button"
                          onClick={() => navigate(`/interns/${intern.id}?tab=practice`)}
                          className={`text-sm font-medium text-left hover:underline cursor-pointer ${
                            isActivePractice ? "text-[#155dfc]" : "text-black"
                          }`}
                        >
                          {intern.fullName}
                        </button>
                        {isActivePractice && (
                          <p className="text-[11px] text-[#aaabb9] mt-0.5">
                            Этап {intern.practice.currentStage} из {user?.role === "hr" ? 6 : 5}
                          </p>
                        )}
                      </TableCell>
                      <TableCell>
                        <InternStatusBadge status={intern.status} />
                      </TableCell>
                      {user?.role === "hr" ? (
                        <TableCell>
                          {intern.status === "pending_match" || intern.status === "pending_approval" ? (
                            <Button
                              size="sm"
                              onClick={() => {
                                setAssignTarget(intern);
                                setSelectedMentorId(intern.mentorId || mentors[0]?.id || "");
                              }}
                              className="h-8 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] text-white text-xs cursor-pointer"
                            >
                              Подобрать
                            </Button>
                          ) : (
                            <span className="text-sm text-black">{intern.mentorName || "—"}</span>
                          )}
                        </TableCell>
                      ) : (
                        <TableCell className="text-sm text-black">{intern.directionCode}</TableCell>
                      )}
                      <TableCell className="text-sm text-black">{intern.university}</TableCell>
                      {user?.role === "hr" ? (
                        <TableCell className="text-sm text-black">{intern.branch}</TableCell>
                      ) : (
                        <TableCell>
                          <span className="inline-flex items-center gap-1.5 text-xs bg-[#f5f5f5] px-2.5 py-1.5 rounded-lg text-[#52525b] whitespace-nowrap">
                            <Calendar className="size-3.5 text-[#aaabb9]" />
                            {intern.periodStart} – {intern.periodEnd}
                          </span>
                        </TableCell>
                      )}
                      <TableCell className="text-right pr-6">
                        <div className="inline-flex items-center justify-end gap-2">
                          {user?.role === "hr" && intern.status === "approved" && (
                            <Button
                              size="sm"
                              onClick={() => {
                                setRegisterTarget(intern);
                                setOrderNumber("№ 156П-26 от 15.07.2026");
                              }}
                              className="h-8 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] text-white text-xs cursor-pointer"
                            >
                              Зарегистрировать
                            </Button>
                          )}

                          {user?.role === "mentor" && intern.status === "pending_approval" && (
                            <Button
                              size="sm"
                              onClick={() => {
                                setDecisionTarget(intern);
                                setRejectReason("");
                              }}
                              className="h-8 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] text-white text-xs cursor-pointer"
                            >
                              Принять решение
                            </Button>
                          )}

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="size-8 text-[#aaabb9] hover:text-black"
                                aria-label="Меню действий"
                              >
                                <MoreVertical className="size-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="rounded-xl">
                              <DropdownMenuItem
                                onClick={() => navigate(`/interns/${intern.id}?tab=practice`)}
                                className="cursor-pointer"
                              >
                                <Eye className="size-4 mr-2" />
                                Открыть практику
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => navigate(`/interns/${intern.id}?tab=profile`)}
                                className="cursor-pointer"
                              >
                                Профиль практиканта
                              </DropdownMenuItem>
                              {user?.role === "hr" && (
                                <>
                                  <DropdownMenuSeparator />
                                  {intern.generatedCredentials && (
                                    <DropdownMenuItem
                                      onClick={() => setCredsIntern(intern)}
                                      className="cursor-pointer"
                                    >
                                      <KeyRound className="size-4 mr-2 text-[#155dfc]" />
                                      Креды для входа
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem
                                    onClick={() => openEditModal(intern)}
                                    className="cursor-pointer"
                                  >
                                    <Pencil className="size-4 mr-2" />
                                    Редактировать
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => setDeleteTarget(intern)}
                                    className="cursor-pointer text-[#e7000b] focus:text-[#e7000b]"
                                  >
                                    <Trash2 className="size-4 mr-2" />
                                    Удалить
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden divide-y divide-[#f1f1f4]">
            {paginated.map((intern) => (
              <div key={intern.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/interns/${intern.id}?tab=practice`)}
                    className="text-sm font-semibold text-[#155dfc] text-left"
                  >
                    {intern.fullName}
                  </button>
                  <InternStatusBadge status={intern.status} />
                </div>
                <p className="text-xs text-[#737373]">
                  {intern.university} · {intern.branch} · Этап {intern.practice.currentStage}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(`/interns/${intern.id}?tab=practice`)}
                    className="h-8 text-xs rounded-lg"
                  >
                    Практика
                  </Button>
                  {user?.role === "hr" &&
                    (intern.status === "pending_match" || intern.status === "pending_approval") && (
                      <Button
                        size="sm"
                        onClick={() => {
                          setAssignTarget(intern);
                          setSelectedMentorId(intern.mentorId || mentors[0]?.id || "");
                        }}
                        className="h-8 text-xs rounded-lg bg-[#155dfc] text-white"
                      >
                        Подобрать наставника
                      </Button>
                    )}
                  {user?.role === "hr" && intern.status === "approved" && (
                    <Button
                      size="sm"
                      onClick={() => setRegisterTarget(intern)}
                      className="h-8 text-xs rounded-lg bg-[#155dfc] text-white"
                    >
                      Зарегистрировать
                    </Button>
                  )}
                  {user?.role === "mentor" && intern.status === "pending_approval" && (
                    <Button
                      size="sm"
                      onClick={() => setDecisionTarget(intern)}
                      className="h-8 text-xs rounded-lg bg-[#155dfc] text-white"
                    >
                      Принять решение
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Pagination footer matching Figma */}
          <div className="px-6 py-3.5 border-t border-[#f1f1f4] flex flex-wrap items-center justify-between gap-3 text-xs text-[#aaabb9]">
            <span>
              {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)} из{" "}
              {filtered.length}
            </span>
            <div className="flex items-center gap-3">
              <Select value={String(pageSize)} onValueChange={(v) => setPageSize(Number(v))}>
                <SelectTrigger className="h-8 w-[128px] text-xs border-[#f1f1f4] rounded-lg">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5 элементов</SelectItem>
                  <SelectItem value="10">10 элементов</SelectItem>
                  <SelectItem value="20">20 элементов</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }).map((_, idx) => {
                  const p = idx + 1;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      className={`size-8 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                        page === p
                          ? "bg-[#155dfc] text-white"
                          : "bg-[#f5f5f5] text-[#52525b] hover:bg-[#e5e5e5]"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Intern Dialog */}
      <Dialog open={editorOpen} onOpenChange={setEditorOpen}>
        <DialogContent className="rounded-2xl max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingIntern ? "Редактировать практиканта" : "Загрузка резюме и добавление практиканта"}
            </DialogTitle>
            <DialogDescription>
              Заполните сведения о студенте. После сохранения можно подобрать наставника.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveIntern} className="space-y-3.5">
            {formErr && <p className="text-xs text-[#e7000b]">{formErr}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="int-name">ФИО *</Label>
                <Input
                  id="int-name"
                  placeholder="Иванов Артём Сергеевич"
                  value={formFullName}
                  onChange={(e) => setFormFullName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="int-email">Электронная почта *</Label>
                <Input
                  id="int-email"
                  type="email"
                  placeholder="student@edu.mirea.ru"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="int-phone">Телефон</Label>
                <Input
                  id="int-phone"
                  value={formPhone}
                  onChange={(e) => setFormPhone(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="int-uni">ВУЗ</Label>
                <Input
                  id="int-uni"
                  value={formUniversity}
                  onChange={(e) => setFormUniversity(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="int-branch">Филиал</Label>
                <Input
                  id="int-branch"
                  value={formBranch}
                  onChange={(e) => setFormBranch(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="int-code">Код направления</Label>
                <Input
                  id="int-code"
                  value={formCode}
                  onChange={(e) => setFormCode(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label>Тип практики</Label>
                <Select
                  value={formPracticeType}
                  onValueChange={(v) =>
                    setFormPracticeType(v as "Учебная" | "Производственная" | "Преддипломная")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Учебная">Учебная</SelectItem>
                    <SelectItem value="Производственная">Производственная</SelectItem>
                    <SelectItem value="Преддипломная">Преддипломная</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="int-start">Начало периода</Label>
                <Input
                  id="int-start"
                  value={formPeriodStart}
                  onChange={(e) => setFormPeriodStart(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="int-end">Окончание периода</Label>
                <Input
                  id="int-end"
                  value={formPeriodEnd}
                  onChange={(e) => setFormPeriodEnd(e.target.value)}
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="int-skills">Навыки (через запятую)</Label>
                <Input
                  id="int-skills"
                  value={formSkills}
                  onChange={(e) => setFormSkills(e.target.value)}
                />
              </div>
              {!editingIntern && (
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="int-resume">Файл резюме (PDF, DOC, DOCX)</Label>
                  <label
                    htmlFor="int-resume"
                    className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-zinc-300 bg-[#f9fafc] px-3.5 py-2.5 text-sm cursor-pointer hover:border-[#155dfc] transition-colors"
                  >
                    <span className="flex items-center gap-2 min-w-0 text-[#52525b]">
                      <Paperclip className="size-4 text-[#155dfc] shrink-0" />
                      <span className="truncate">
                        {formResumeName
                          ? `${formResumeName}${formResumeSize ? ` (${formResumeSize})` : ""}`
                          : "Прикрепить резюме студента (необязательно)"}
                      </span>
                    </span>
                    <span className="text-xs font-medium text-[#155dfc] shrink-0">Выбрать</span>
                  </label>
                  <input
                    id="int-resume"
                    type="file"
                    accept=".pdf,.doc,.docx"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setFormResumeName(f.name);
                        setFormResumeSize(formatFileSize(f.size));
                      }
                    }}
                  />
                  <p className="text-xs text-[#737373]">
                    При добавлении резюме автоматически создастся аккаунт Практиканта, а логин и пароль сохранятся в <code className="text-[11px] bg-[#f1f1f4] px-1 py-0.5 rounded">CREDENTIALS.md</code>.
                  </p>
                </div>
              )}
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="secondary" onClick={() => setEditorOpen(false)}>
                Отмена
              </Button>
              <Button type="submit" className="bg-[#155dfc] hover:bg-[#104bd4] text-white">
                {editingIntern ? "Сохранить" : "Добавить практиканта"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Mentor Dialog */}
      <Dialog open={assignTarget !== null} onOpenChange={(o) => !o && setAssignTarget(null)}>
        <DialogContent className="rounded-2xl max-w-md">
          <DialogHeader>
            <DialogTitle>Подбор наставника</DialogTitle>
            <DialogDescription>
              Направьте резюме <strong>{assignTarget?.fullName}</strong> на согласование Наставнику.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>Выберите наставника</Label>
            <Select value={selectedMentorId} onValueChange={setSelectedMentorId}>
              <SelectTrigger>
                <SelectValue placeholder="Наставник" />
              </SelectTrigger>
              <SelectContent>
                {mentors.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.fullName} ({m.branch})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setAssignTarget(null)}>
              Отмена
            </Button>
            <Button
              onClick={() => void handleAssignMentor()}
              className="bg-[#155dfc] hover:bg-[#104bd4] text-white"
            >
              Направить резюме
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Register Intern Dialog */}
      <Dialog open={registerTarget !== null} onOpenChange={(o) => !o && setRegisterTarget(null)}>
        <DialogContent className="rounded-2xl max-w-md">
          <DialogHeader>
            <DialogTitle>Регистрация практиканта</DialogTitle>
            <DialogDescription>
              Оформите приказ для <strong>{registerTarget?.fullName}</strong>. После подтверждения
              практикант перейдёт в статус «Проходит практику».
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="order-num">Номер и дата приказа *</Label>
            <Input
              id="order-num"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setRegisterTarget(null)}>
              Отмена
            </Button>
            <Button
              onClick={() => void handleRegisterIntern()}
              className="bg-[#155dfc] hover:bg-[#104bd4] text-white"
            >
              Зарегистрировать
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mentor Decision Dialog */}
      <Dialog open={decisionTarget !== null} onOpenChange={(o) => !o && setDecisionTarget(null)}>
        <DialogContent className="rounded-2xl max-w-md">
          <DialogHeader>
            <DialogTitle>Согласование резюме кандидата</DialogTitle>
            <DialogDescription>
              {decisionTarget?.fullName} · {decisionTarget?.university} (
              {decisionTarget?.skills.join(", ")})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label htmlFor="rej-reason">Комментарий (обязательно при отклонении)</Label>
            <Textarea
              id="rej-reason"
              rows={3}
              placeholder="Например: не совпадает стек или отсутствуют свободные слоты..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
          <DialogFooter className="grid grid-cols-2 gap-2.5 sm:space-x-0">
            <Button
              variant="secondary"
              onClick={() => void handleMentorDecision(false)}
              className="bg-red-50 text-[#e7000b] hover:bg-red-100"
            >
              <X className="size-4 mr-1" />
              Отклонить
            </Button>
            <Button
              onClick={() => void handleMentorDecision(true)}
              className="bg-[#155dfc] hover:bg-[#104bd4] text-white"
            >
              <Check className="size-4 mr-1" />
              Согласовать
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Generated Credentials Dialog */}
      <Dialog open={credsIntern !== null} onOpenChange={(o) => !o && setCredsIntern(null)}>
        <DialogContent className="rounded-2xl max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="size-5 text-[#155dfc]" />
              Учётные данные сформированы
            </DialogTitle>
            <DialogDescription>
              Создан аккаунт Практиканта для <strong>{credsIntern?.fullName}</strong>. По этим данным уже можно войти в портал.
            </DialogDescription>
          </DialogHeader>

          {credsIntern?.generatedCredentials && (
            <div className="space-y-3 py-1">
              <div className="rounded-xl bg-[#f5f5f5] p-3.5 space-y-2.5 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#737373]">Логин (Email)</p>
                    <p className="font-mono font-medium text-black truncate">
                      {credsIntern.generatedCredentials.email}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => {
                      navigator.clipboard
                        ?.writeText(credsIntern.generatedCredentials!.email)
                        .catch(() => undefined);
                      toast.success("Логин скопирован");
                    }}
                    aria-label="Скопировать логин"
                  >
                    <Copy className="size-4" />
                  </Button>
                </div>

                <div className="border-t border-[#e5e7eb] pt-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#737373]">Временный пароль</p>
                    <p className="font-mono font-semibold text-black truncate">
                      {credsIntern.generatedCredentials.password}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => {
                      navigator.clipboard
                        ?.writeText(credsIntern.generatedCredentials!.password)
                        .catch(() => undefined);
                      toast.success("Пароль скопирован");
                    }}
                    aria-label="Скопировать пароль"
                  >
                    <Copy className="size-4" />
                  </Button>
                </div>
              </div>

              <div
                className={`rounded-xl px-3.5 py-2.5 text-xs flex items-start gap-2 ${
                  credsIntern.generatedCredentials.savedToFile
                    ? "bg-[#00c951]/15 text-[#00a63e]"
                    : "bg-blue-50 text-[#155dfc]"
                }`}
              >
                <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                <span>
                  {credsIntern.generatedCredentials.savedToFile
                    ? "Учётные данные автоматически записаны в файл CREDENTIALS.md в корне проекта."
                    : "Локальный API-сервер не запущен — сохраните креды локально кнопкой «Скачать (.txt)» ниже."}
                </span>
              </div>
            </div>
          )}

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                if (!credsIntern?.generatedCredentials) return;
                downloadCredentialsTxt({
                  fullName: credsIntern.fullName,
                  email: credsIntern.generatedCredentials.email,
                  password: credsIntern.generatedCredentials.password,
                  resumeFileName: credsIntern.resumeFileName,
                  createdAt: credsIntern.generatedCredentials.createdAt,
                });
                toast.success("Файл с кредами скачан");
              }}
              className="w-full sm:w-auto"
            >
              <Download className="size-4 mr-1.5" />
              Скачать (.txt)
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (!credsIntern?.generatedCredentials) return;
                const text = `Логин: ${credsIntern.generatedCredentials.email}\nПароль: ${credsIntern.generatedCredentials.password}`;
                navigator.clipboard?.writeText(text).catch(() => undefined);
                toast.success("Логин и пароль скопированы");
                setCredsIntern(null);
              }}
              className="w-full sm:w-auto"
            >
              <Copy className="size-4 mr-1.5" />
              Скопировать и закрыть
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm Dialog */}
      <Dialog open={deleteTarget !== null} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="rounded-2xl max-w-md">
          <DialogHeader>
            <DialogTitle>Удалить запись практиканта?</DialogTitle>
            <DialogDescription>
              Запись <strong>{deleteTarget?.fullName}</strong> и связанные документы будут удалены.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Отмена
            </Button>
            <Button variant="destructive" onClick={() => void handleDeleteIntern()}>
              Удалить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
