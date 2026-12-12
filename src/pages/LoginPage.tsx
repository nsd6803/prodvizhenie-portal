import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff, AlertCircle, Loader2, ShieldCheck, GraduationCap, UserCheck } from "lucide-react";
import { toast } from "sonner";
import logoSvg from "@/assets/logo.svg";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const DEMO_ACCOUNTS = [
  {
    roleLabel: "Кадровый администратор",
    name: "Волкова С. И.",
    hint: "Управление практикой, Этапы 5–6, отчёты",
    email: "hr@consist-os.ru",
    pass: "Admin2026!",
    icon: ShieldCheck,
  },
  {
    roleLabel: "Наставник",
    name: "Афанасьева М. А.",
    hint: "Согласование ИПП, отчётов, оценка по 10 критериям",
    email: "afanasyeva@consist-os.ru",
    pass: "Mentor2026!",
    icon: UserCheck,
  },
  {
    roleLabel: "Практикант (Этап 2)",
    name: "Комарова Е. С.",
    hint: "ИПП возвращён на доработку, живая история",
    email: "komarova@edu.mirea.ru",
    pass: "Intern2026!",
    icon: GraduationCap,
  },
  {
    roleLabel: "Практикант (Этап 1)",
    name: "Волков Н. А.",
    hint: "Загрузка обязательных документов ВУЗа",
    email: "volkov@edu.mirea.ru",
    pass: "Intern2026!",
    icon: GraduationCap,
  },
  {
    roleLabel: "Практикант (Этап 4)",
    name: "Смирнова Д. О.",
    hint: "Заполнение анкеты обратной связи",
    email: "smirnova@edu.mirea.ru",
    pass: "Intern2026!",
    icon: GraduationCap,
  },
];

export function LoginPage() {
  const { login, isLoading } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);

  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreEmail, setRestoreEmail] = useState("");
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const validate = () => {
    const errs: { email?: string; password?: string } = {};
    if (!email.trim()) {
      errs.email = "Введите электронную почту";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errs.email = "Некорректный формат электронной почты";
    }
    if (!password) {
      errs.password = "Введите пароль";
    } else if (password.length < 6) {
      errs.password = "Пароль должен содержать не менее 6 символов";
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const navigateByRole = (role: "intern" | "mentor" | "hr") => {
    if (role === "hr") navigate("/dashboard", { replace: true });
    else if (role === "mentor") navigate("/interns", { replace: true });
    else navigate("/practice", { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    if (!validate()) return;
    try {
      const account = await login(email, password);
      toast.success(`Добро пожаловать, ${account.shortName}!`);
      navigateByRole(account.role);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Ошибка входа в систему");
    }
  };

  const handleQuickLogin = async (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setFieldErrors({});
    setServerError(null);
    try {
      const account = await login(demoEmail, demoPass);
      toast.success(`Выполнен вход: ${account.fullName}`);
      navigateByRole(account.role);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Ошибка входа в систему");
    }
  };

  const handleRestoreSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!restoreEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(restoreEmail.trim())) {
      setRestoreError("Укажите корректный адрес электронной почты");
      return;
    }
    setRestoreError(null);
    setRestoreOpen(false);
    setRestoreEmail("");
    toast.success("Инструкция по восстановлению пароля отправлена на указанную почту");
  };

  return (
    <div className="min-h-screen bg-[#f9fafc] flex flex-col items-center justify-center px-4 py-10">
      {/* Main Auth Card matching Figma 4:3024 */}
      <div className="w-full max-w-[400px] figma-card p-8 sm:p-9">
        <div className="flex justify-center mb-7">
          <img src={logoSvg} alt="ПроДвижение" className="h-8 w-auto" />
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {serverError && (
            <Alert variant="destructive" className="border-red-200 bg-red-50 text-[#e7000b] py-2.5">
              <AlertCircle className="size-4" />
              <AlertDescription className="text-xs">{serverError}</AlertDescription>
            </Alert>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="login-email" className="sr-only">
              Почта
            </Label>
            <Input
              id="login-email"
              type="email"
              placeholder="Почта"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
              }}
              aria-invalid={Boolean(fieldErrors.email)}
              className="h-11 rounded-lg bg-white border-[#e5e7eb] placeholder:text-[#aaabb9] focus-visible:ring-[#155dfc]"
            />
            {fieldErrors.email && (
              <p className="text-xs text-[#e7000b]" role="alert">
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="login-password" className="sr-only">
              Пароль
            </Label>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                placeholder="Пароль"
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
                }}
                aria-invalid={Boolean(fieldErrors.password)}
                className="h-11 pr-10 rounded-lg bg-white border-[#e5e7eb] placeholder:text-[#aaabb9] focus-visible:ring-[#155dfc]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#aaabb9] hover:text-black cursor-pointer"
                aria-label={showPassword ? "Скрыть пароль" : "Показать пароль"}
              >
                {showPassword ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="text-xs text-[#e7000b]" role="alert">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <Button
            type="submit"
            disabled={isLoading}
            className="w-full h-11 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] text-white font-medium text-sm mt-2 cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="size-4 mr-2 animate-spin" />
                Выполняется вход...
              </>
            ) : (
              "Войти"
            )}
          </Button>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => setRestoreOpen(true)}
              className="text-sm text-black hover:text-[#155dfc] transition-colors cursor-pointer"
            >
              Забыли пароль?
            </button>
          </div>
        </form>
      </div>

      {/* Quick Demo Accounts Switcher */}
      <div className="w-full max-w-[680px] mt-6 figma-card p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 mb-4">
          <h2 className="text-sm font-semibold text-black">Демо-аккаунты по ролям</h2>
          <span className="text-xs text-[#aaabb9]">
            Нажмите на карточку для быстрого входа (подробно см. CREDENTIALS.md)
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {DEMO_ACCOUNTS.map((acc) => {
            const Icon = acc.icon;
            return (
              <button
                key={acc.email}
                type="button"
                disabled={isLoading}
                onClick={() => void handleQuickLogin(acc.email, acc.pass)}
                className="text-left p-3 rounded-xl border border-[#f1f1f4] bg-[#f9fafc] hover:bg-blue-50/60 hover:border-[#155dfc]/40 transition-all group cursor-pointer"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#155dfc]">
                  <Icon className="size-3.5 shrink-0" />
                  <span className="truncate">{acc.roleLabel}</span>
                </div>
                <p className="text-xs font-medium text-black mt-1 truncate">{acc.name}</p>
                <p className="text-[11px] text-[#737373] mt-0.5 line-clamp-2">{acc.hint}</p>
              </button>
            );
          })}
        </div>
      </div>

      <p className="mt-6 text-xs text-[#aaabb9]">АО «Консист-ОС» 2026 · Портал «ПроДвижение»</p>

      {/* Restore Password Dialog */}
      <Dialog open={restoreOpen} onOpenChange={setRestoreOpen}>
        <DialogContent className="rounded-2xl max-w-md">
          <DialogHeader>
            <DialogTitle>Восстановление пароля</DialogTitle>
            <DialogDescription>
              Введите корпоративную или учебную почту, указанную при регистрации.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRestoreSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="restore-email">Электронная почта</Label>
              <Input
                id="restore-email"
                type="email"
                placeholder="example@consist-os.ru"
                value={restoreEmail}
                onChange={(e) => setRestoreEmail(e.target.value)}
              />
              {restoreError && <p className="text-xs text-[#e7000b]">{restoreError}</p>}
            </div>
            <DialogFooter className="gap-2">
              <Button type="button" variant="secondary" onClick={() => setRestoreOpen(false)}>
                Отмена
              </Button>
              <Button type="submit" className="bg-[#155dfc] hover:bg-[#104bd4] text-white">
                Отправить ссылку
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
