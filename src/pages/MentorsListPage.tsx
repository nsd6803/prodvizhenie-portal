import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Search, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/api/client";
import type { Intern, Mentor } from "@/types/domain";
import { MentorStatusBadge } from "@/components/common/StatusBadges";
import { TableSkeleton, ErrorState, EmptyState } from "@/components/common/AsyncStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getInitials } from "@/api/practiceEngine";

export function MentorsListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [interns, setInterns] = useState<Intern[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  // Add mentor dialog
  const [addOpen, setAddOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("+7 (916) 100-20-30");
  const [position, setPosition] = useState("Ведущий разработчик");
  const [department, setDepartment] = useState("Департамент цифровых продуктов");
  const [branch, setBranch] = useState("Центральный офис");
  const [skills, setSkills] = useState("React, TypeScript, UX/UI");
  const [formErr, setFormErr] = useState<string | null>(null);

  // Send CV dialog
  const [sendCvMentor, setSendCvMentor] = useState<Mentor | null>(null);
  const [selectedInternId, setSelectedInternId] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [mList, iList] = await Promise.all([apiClient.getMentors(), apiClient.getInterns()]);
      setMentors(mList);
      setInterns(iList);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки списка наставников");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (searchParams.get("action") === "add") {
      setAddOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const handleAddMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || fullName.trim().length < 5) {
      setFormErr("Введите ФИО наставника");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormErr("Укажите корректную корпоративную почту");
      return;
    }
    setFormErr(null);
    try {
      const created = await apiClient.createMentor({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        position: position.trim(),
        department: department.trim(),
        branch: branch.trim(),
        skills: skills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setMentors((prev) => [created, ...prev]);
      setAddOpen(false);
      setFullName("");
      setEmail("");
      toast.success(`Наставник ${created.shortName} добавлен, приглашение отправлено на почту`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Ошибка добавления наставника");
    }
  };

  const handleResendInvite = async (mentor: Mentor) => {
    const updated = await apiClient.updateMentor(mentor.id, { status: "active" });
    setMentors((prev) => prev.map((m) => (m.id === mentor.id ? updated : m)));
    toast.success(`Приглашение отправлено повторно. Наставник ${mentor.shortName} активирован.`);
  };

  const handleSendCv = async () => {
    if (!sendCvMentor || !selectedInternId) return;
    await apiClient.updateIntern(selectedInternId, {
      mentorId: sendCvMentor.id,
      mentorName: sendCvMentor.shortName,
      pendingMentorId: sendCvMentor.id,
      status: "pending_approval",
    });
    setSendCvMentor(null);
    toast.success(`Резюме успешно отправлено наставнику ${sendCvMentor.shortName}`);
    void loadData();
  };

  const handleDeleteMentor = async (mentor: Mentor) => {
    await apiClient.deleteMentor(mentor.id);
    setMentors((prev) => prev.filter((m) => m.id !== mentor.id));
    toast.success(`Наставник ${mentor.shortName} удалён`);
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return mentors;
    return mentors.filter(
      (m) =>
        m.fullName.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.position.toLowerCase().includes(q) ||
        m.skills.some((s) => s.toLowerCase().includes(q))
    );
  }, [mentors, query]);

  const candidatesForCv = interns.filter(
    (i) => i.status === "pending_match" || i.status === "rejected" || i.status === "pending_approval"
  );

  if (loading) return <TableSkeleton rows={5} />;
  if (error) return <ErrorState message={error} onRetry={() => void loadData()} />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-[28px] font-bold text-black">Наставники</h1>
        <Button
          onClick={() => setAddOpen(true)}
          className="bg-[#155dfc] hover:bg-[#104bd4] text-white rounded-lg h-10 px-4 cursor-pointer"
        >
          <Plus className="size-4 mr-1.5" />
          Добавить наставника
        </Button>
      </div>

      <div className="relative max-w-sm">
        <Search className="size-4 text-[#aaabb9] absolute left-3 top-1/2 -translate-y-1/2" />
        <Input
          placeholder="Иванов Иван Иванович"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9 h-10 bg-white border-[#e5e7eb] rounded-lg"
        />
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="Наставники не найдены"
          description="Измените поисковый запрос или добавьте нового наставника."
        />
      ) : (
        <div className="figma-card overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-b border-[#f1f1f4] hover:bg-transparent">
                  <TableHead className="pl-6 text-xs font-medium text-[#aaabb9]">ФИО</TableHead>
                  <TableHead className="text-xs font-medium text-[#aaabb9]">Рейтинг</TableHead>
                  <TableHead className="text-xs font-medium text-[#aaabb9]">Статус</TableHead>
                  <TableHead className="text-xs font-medium text-[#aaabb9]">Навыки</TableHead>
                  <TableHead className="text-xs font-medium text-[#aaabb9]">Должность</TableHead>
                  <TableHead className="text-xs font-medium text-[#aaabb9] text-right pr-6">
                    Действия
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((mentor) => (
                  <TableRow key={mentor.id} className="border-b border-[#f1f1f4] hover:bg-[#f9fafc]/80">
                    <TableCell className="pl-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="size-9 rounded-full bg-blue-100 text-[#155dfc] text-xs font-semibold flex items-center justify-center shrink-0">
                          {getInitials(mentor.fullName)}
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => navigate(`/mentors/${mentor.id}`)}
                            className={`text-sm font-medium hover:underline text-left block truncate cursor-pointer ${
                              mentor.status === "active" ? "text-[#155dfc]" : "text-black"
                            }`}
                          >
                            {mentor.fullName}
                          </button>
                          <p className="text-xs text-[#aaabb9] truncate">{mentor.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1 text-sm font-medium text-black">
                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                        {mentor.rating !== null ? mentor.rating.toFixed(1) : "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <MentorStatusBadge status={mentor.status} />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {mentor.skills.slice(0, 2).map((s) => (
                          <Badge
                            key={s}
                            variant="secondary"
                            className="rounded-full bg-[#f1f1f4] text-[#52525b] font-normal text-[11px]"
                          >
                            {s}
                          </Badge>
                        ))}
                        {mentor.skills.length > 2 && (
                          <Badge
                            variant="secondary"
                            className="rounded-full bg-[#f1f1f4] text-[#737373] font-normal text-[11px]"
                          >
                            +{mentor.skills.length - 2}
                          </Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-black max-w-[200px] truncate">
                      {mentor.position}
                    </TableCell>
                    <TableCell className="text-right pr-6">
                      <div className="inline-flex items-center gap-2">
                        {mentor.status === "pending_registration" ? (
                          <Button
                            size="sm"
                            onClick={() => void handleResendInvite(mentor)}
                            className="h-8 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] text-white text-xs cursor-pointer"
                          >
                            Повторно пригласить
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                              setSendCvMentor(mentor);
                              setSelectedInternId(candidatesForCv[0]?.id || interns[0]?.id || "");
                            }}
                            className="h-8 rounded-lg text-xs cursor-pointer"
                          >
                            Направить резюме
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => void handleDeleteMentor(mentor)}
                          className="size-8 text-[#aaabb9] hover:text-[#e7000b]"
                          aria-label={`Удалить ${mentor.fullName}`}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {/* Mobile cards */}
          <div className="md:hidden divide-y divide-[#f1f1f4]">
            {filtered.map((mentor) => (
              <div key={mentor.id} className="p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/mentors/${mentor.id}`)}
                    className="text-sm font-semibold text-[#155dfc] text-left"
                  >
                    {mentor.fullName}
                  </button>
                  <MentorStatusBadge status={mentor.status} />
                </div>
                <p className="text-xs text-[#737373]">
                  {mentor.position} · Рейтинг: {mentor.rating ?? "—"}
                </p>
                <div className="flex gap-2 pt-1">
                  {mentor.status === "pending_registration" ? (
                    <Button
                      size="sm"
                      onClick={() => void handleResendInvite(mentor)}
                      className="h-8 text-xs bg-[#155dfc] text-white"
                    >
                      Повторно пригласить
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        setSendCvMentor(mentor);
                        setSelectedInternId(candidatesForCv[0]?.id || interns[0]?.id || "");
                      }}
                      className="h-8 text-xs"
                    >
                      Направить резюме
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Add Mentor Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="rounded-2xl max-w-lg">
          <DialogHeader>
            <DialogTitle>Добавление наставника</DialogTitle>
            <DialogDescription>
              Создайте учетную запись наставника. На указанный email будет направлено приглашение.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddMentor} className="space-y-3.5">
            {formErr && <p className="text-xs text-[#e7000b]">{formErr}</p>}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="m-name">ФИО *</Label>
                <Input
                  id="m-name"
                  placeholder="Соколов Дмитрий Андреевич"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="m-email">Корпоративная почта *</Label>
                <Input
                  id="m-email"
                  type="email"
                  placeholder="sokolov@consist-os.ru"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="m-phone">Телефон</Label>
                <Input id="m-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="m-pos">Должность</Label>
                <Input id="m-pos" value={position} onChange={(e) => setPosition(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="m-branch">Филиал</Label>
                <Input id="m-branch" value={branch} onChange={(e) => setBranch(e.target.value)} />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="m-dept">Подразделение</Label>
                <Input
                  id="m-dept"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label htmlFor="m-skills">Навыки (через запятую)</Label>
                <Input id="m-skills" value={skills} onChange={(e) => setSkills(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="pt-2">
              <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>
                Отмена
              </Button>
              <Button type="submit" className="bg-[#155dfc] hover:bg-[#104bd4] text-white">
                Добавить наставника
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Send CV Dialog */}
      <Dialog open={sendCvMentor !== null} onOpenChange={(o) => !o && setSendCvMentor(null)}>
        <DialogContent className="rounded-2xl max-w-md">
          <DialogHeader>
            <DialogTitle>Направить резюме наставнику</DialogTitle>
            <DialogDescription>
              Выберите практиканта для отправки резюме наставнику <strong>{sendCvMentor?.fullName}</strong>.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 py-2">
            <Label>Практикант</Label>
            <Select value={selectedInternId} onValueChange={setSelectedInternId}>
              <SelectTrigger>
                <SelectValue placeholder="Выберите практиканта" />
              </SelectTrigger>
              <SelectContent>
                {interns.map((i) => (
                  <SelectItem key={i.id} value={i.id}>
                    {i.fullName} ({i.university})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="secondary" onClick={() => setSendCvMentor(null)}>
              Отмена
            </Button>
            <Button
              onClick={() => void handleSendCv()}
              className="bg-[#155dfc] hover:bg-[#104bd4] text-white"
            >
              Отправить резюме
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
