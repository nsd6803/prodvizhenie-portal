import React, { useEffect, useState } from "react";
import { Pencil, LogOut, KeyRound, Save, X } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { apiClient } from "@/api/client";
import type { Intern } from "@/types/domain";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const ROLE_NAME = {
  intern: "Практикант",
  mentor: "Наставник",
  hr: "Кадровый администратор",
} as const;

export function ProfilePage() {
  const { user, updateProfile, logout } = useAuth();
  const navigate = useNavigate();
  const [internRecord, setInternRecord] = useState<Intern | null>(null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const [fullName, setFullName] = useState(user?.fullName || "");
  const [phone, setPhone] = useState(user?.phone || "");
  const [position, setPosition] = useState(user?.position || "");
  const [department, setDepartment] = useState(user?.department || "");
  const [formError, setFormError] = useState<string | null>(null);

  const [pwdOpen, setPwdOpen] = useState(false);
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");
  const [pwdError, setPwdError] = useState<string | null>(null);

  useEffect(() => {
    if (user?.internId) {
      apiClient.getIntern(user.internId).then(setInternRecord).catch(() => undefined);
    }
  }, [user]);

  if (!user) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || fullName.trim().length < 4) {
      setFormError("Укажите корректные фамилию, имя и отчество");
      return;
    }
    if (!phone.trim()) {
      setFormError("Укажите контактный телефон");
      return;
    }
    setFormError(null);
    setSaving(true);
    try {
      await updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
        position: position.trim() || user.position,
        department: department.trim() || user.department,
      });
      setEditing(false);
      toast.success("Учетные данные профиля обновлены");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Не удалось обновить профиль");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPwd.length < 8) {
      setPwdError("Новый пароль должен содержать минимум 8 символов");
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError("Пароли не совпадают");
      return;
    }
    setPwdError(null);
    try {
      await updateProfile({ password: newPwd, mustChangePassword: false });
      setPwdOpen(false);
      setNewPwd("");
      setConfirmPwd("");
      toast.success("Пароль успешно изменён");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Ошибка смены пароля");
    }
  };

  return (
    <div className="max-w-[760px] mx-auto">
      <div className="figma-card overflow-hidden">
        {/* Banner matching Figma 3022:14139 */}
        <div className="h-28 sm:h-32 bg-gradient-to-r from-[#155dfc] via-[#2563eb] to-[#60a5fa]" />

        <div className="px-6 sm:px-8 pb-8">
          <div className="flex flex-wrap items-end justify-between gap-4 -mt-12 mb-5">
            <div
              className="size-24 rounded-full border-4 border-white flex items-center justify-center text-white text-2xl font-bold shadow-sm"
              style={{ backgroundColor: user.avatarColor }}
            >
              {user.avatarInitials}
            </div>
            <div className="flex items-center gap-2">
              {!editing && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setFullName(user.fullName);
                    setPhone(user.phone);
                    setPosition(user.position || "");
                    setDepartment(user.department || "");
                    setEditing(true);
                  }}
                  className="rounded-lg border-[#e5e7eb]"
                >
                  <Pencil className="size-4 mr-1.5 text-[#737373]" />
                  Редактировать
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPwdOpen(true)}
                className="rounded-lg border-[#e5e7eb]"
              >
                <KeyRound className="size-4 mr-1.5 text-[#737373]" />
                Сменить пароль
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
                aria-label="Выйти из аккаунта"
                className="text-[#737373] hover:text-[#e7000b]"
              >
                <LogOut className="size-4" />
              </Button>
            </div>
          </div>

          <h1 className="text-2xl font-bold text-black">{user.fullName}</h1>
          <p className="text-sm text-[#aaabb9] mt-1">
            {ROLE_NAME[user.role]} • {user.gender}
          </p>

          {internRecord && (
            <div className="flex flex-wrap gap-2 mt-3">
              {internRecord.skills.map((skill) => (
                <Badge
                  key={skill}
                  variant="secondary"
                  className="rounded-full bg-[#f1f1f4] text-black font-normal text-xs px-3 py-1"
                >
                  {skill}
                </Badge>
              ))}
            </div>
          )}

          {editing ? (
            <form onSubmit={handleSave} className="mt-6 space-y-4 border-t border-[#f1f1f4] pt-6">
              {formError && <p className="text-xs text-[#e7000b]">{formError}</p>}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="prof-fullname">ФИО *</Label>
                  <Input
                    id="prof-fullname"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="prof-phone">Телефон *</Label>
                  <Input
                    id="prof-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                {user.role !== "intern" && (
                  <>
                    <div className="space-y-1.5">
                      <Label htmlFor="prof-position">Должность</Label>
                      <Input
                        id="prof-position"
                        value={position}
                        onChange={(e) => setPosition(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="prof-dept">Подразделение</Label>
                      <Input
                        id="prof-dept"
                        value={department}
                        onChange={(e) => setDepartment(e.target.value)}
                      />
                    </div>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 pt-2">
                <Button
                  type="submit"
                  disabled={saving}
                  className="bg-[#155dfc] hover:bg-[#104bd4] text-white rounded-lg"
                >
                  <Save className="size-4 mr-1.5" />
                  {saving ? "Сохранение..." : "Сохранить изменения"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setEditing(false)}
                  className="rounded-lg"
                >
                  <X className="size-4 mr-1.5" />
                  Отмена
                </Button>
              </div>
            </form>
          ) : (
            <div className="mt-6 space-y-4">
              <div className="rounded-xl border border-[#f1f1f4] divide-y divide-[#f1f1f4]">
                <ProfileRow value={user.email} label="Почта" />
                <ProfileRow value={user.phone} label="Телефон" />
                {user.branch && <ProfileRow value={user.branch} label="Филиал" />}
                {user.position && <ProfileRow value={user.position} label="Должность" />}
                {user.department && <ProfileRow value={user.department} label="Подразделение" />}
                {internRecord && <ProfileRow value={String(internRecord.gpa)} label="Средний балл" />}
              </div>

              {internRecord && (
                <div className="rounded-xl border border-[#f1f1f4] divide-y divide-[#f1f1f4]">
                  <ProfileRow value={internRecord.university} label="ВУЗ" />
                  <ProfileRow value={internRecord.practiceType} label="Тип практики" />
                  <ProfileRow value={internRecord.practiceFormat} label="Формат практики" />
                  <ProfileRow
                    value={internRecord.hasTargetContract ? "Есть" : "Нет"}
                    label="Договор о целевом обучении"
                  />
                  <ProfileRow value={internRecord.experience} label="Описание опыта" />
                  <ProfileRow
                    value={internRecord.finalGrade ? String(internRecord.finalGrade) : "—"}
                    label="Оценка за практику"
                  />
                  <ProfileRow
                    value={`${internRecord.periodStart} – ${internRecord.periodEnd}`}
                    label="Период практики"
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Password Dialog */}
      <Dialog open={pwdOpen} onOpenChange={setPwdOpen}>
        <DialogContent className="rounded-2xl max-w-md">
          <DialogHeader>
            <DialogTitle>Смена пароля</DialogTitle>
            <DialogDescription>
              Укажите новый надёжный пароль длиной не менее 8 символов.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            {pwdError && <p className="text-xs text-[#e7000b]">{pwdError}</p>}
            <div className="space-y-1.5">
              <Label htmlFor="new-pwd">Новый пароль</Label>
              <Input
                id="new-pwd"
                type="password"
                value={newPwd}
                onChange={(e) => setNewPwd(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm-pwd">Повторите пароль</Label>
              <Input
                id="confirm-pwd"
                type="password"
                value={confirmPwd}
                onChange={(e) => setConfirmPwd(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="secondary" onClick={() => setPwdOpen(false)}>
                Отмена
              </Button>
              <Button type="submit" className="bg-[#155dfc] hover:bg-[#104bd4] text-white">
                Сохранить пароль
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function ProfileRow({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 px-4 py-3.5 text-sm">
      <span className="text-black font-normal break-words max-w-[460px]">{value}</span>
      <span className="text-[#aaabb9] text-xs sm:text-sm shrink-0">{label}</span>
    </div>
  );
}
