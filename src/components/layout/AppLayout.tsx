import React, { useState } from "react";
import { NavLink, useNavigate, Outlet } from "react-router-dom";
import {
  Bell,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FileText,
  GraduationCap,
  HelpCircle,
  Home,
  Calendar,
  BookOpen,
  UserCheck,
  Menu,
  LogOut,
  User as UserIcon,
  RotateCcw,
  Wifi,
  WifiOff,
  Clock,
  CheckCheck,
} from "lucide-react";
import { toast } from "sonner";
import logoSvg from "@/assets/logo.svg";
import { useAuth } from "@/context/AuthContext";
import { useAppSettings } from "@/context/AppSettingsContext";
import { useNotifications } from "@/context/NotificationContext";
import { apiClient } from "@/api/client";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number;
}

const ROLE_LABELS = {
  intern: "Практикант",
  mentor: "Наставник",
  hr: "Кадровый администратор",
} as const;

export function AppLayout() {
  const { user, logout } = useAuth();
  const { sidebarCollapsed, toggleSidebar, apiMode, setApiMode } = useAppSettings();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [legalDialog, setLegalDialog] = useState<"guide" | "policy" | "cookie" | null>(null);

  if (!user) return null;

  const homePath =
    user.role === "hr" ? "/dashboard" : user.role === "mentor" ? "/interns" : "/practice";

  const navItems: NavItem[] =
    user.role === "intern"
      ? [
          { to: "/practice", label: "Практика", icon: FileText },
          { to: "/mentor", label: "Наставник", icon: UserCheck },
        ]
      : user.role === "mentor"
      ? [
          { to: "/interns", label: "Практиканты", icon: GraduationCap },
          { to: "/planning", label: "Планирование", icon: Calendar },
        ]
      : [
          { to: "/dashboard", label: "Главная", icon: Home },
          { to: "/mentors", label: "Наставники", icon: UserCheck, badge: 1 },
          { to: "/interns", label: "Практиканты", icon: GraduationCap },
          { to: "/reports", label: "Отчеты", icon: FileText },
          { to: "/dictionaries", label: "Справочники", icon: BookOpen },
        ];

  const handleResetDemo = async () => {
    await apiClient.resetDemoData();
    toast.success("Демо-данные восстановлены в исходное состояние");
    window.location.reload();
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const renderNavLinks = (collapsed: boolean, onSelect?: () => void) => (
    <div className="flex flex-col h-full min-h-0">
      <nav
        className="flex-1 overflow-y-auto flex flex-col gap-1.5 pr-0.5"
        aria-label="Основная навигация"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onSelect}
              title={collapsed ? item.label : undefined}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  collapsed && "justify-center px-2",
                  isActive
                    ? "bg-[#155dfc] text-white"
                    : "text-[#737373] hover:text-black hover:bg-[#f1f1f4]"
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={cn(
                      "size-4 shrink-0",
                      isActive ? "text-white" : "text-[#aaabb9]"
                    )}
                  />
                  {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                  {!collapsed && item.badge ? (
                    <span
                      className={cn(
                        "inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full text-[11px] font-semibold",
                        isActive ? "bg-white/20 text-white" : "bg-[#e7000b] text-white"
                      )}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="shrink-0 flex flex-col gap-1.5 pt-4 mt-4 border-t border-[#f1f1f4]">
        <NavLink
          to="/support"
          onClick={onSelect}
          title={collapsed ? "Поддержка" : undefined}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors",
              collapsed && "justify-center px-2",
              isActive
                ? "bg-[#155dfc] text-white"
                : "text-[#737373] hover:text-black hover:bg-[#f1f1f4]"
            )
          }
        >
          {({ isActive }) => (
            <>
              <HelpCircle
                className={cn("size-4 shrink-0", isActive ? "text-white" : "text-[#aaabb9]")}
              />
              {!collapsed && <span>Поддержка</span>}
            </>
          )}
        </NavLink>

        {!onSelect && (
          <button
            type="button"
            onClick={toggleSidebar}
            title={collapsed ? "Развернуть" : "Свернуть"}
            className={cn(
              "flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium text-[#737373] hover:text-black hover:bg-[#f1f1f4] transition-colors cursor-pointer",
              collapsed && "justify-center px-2"
            )}
          >
            {collapsed ? (
              <ChevronRight className="size-4 shrink-0 text-[#aaabb9]" />
            ) : (
              <>
                <ChevronLeft className="size-4 shrink-0 text-[#aaabb9]" />
                <span>Свернуть</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="h-screen overflow-hidden flex flex-col bg-[#f9fafc]">
      {/* Fixed Top Header */}
      <header className="h-16 shrink-0 z-30 bg-white border-b border-[#f1f1f4] figma-header-shadow">
        <div className="h-full px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* Mobile drawer trigger */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden text-[#737373]"
                  aria-label="Открыть меню навигации"
                >
                  <Menu className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[272px] bg-white p-5 flex flex-col">
                <SheetHeader className="p-0 pb-4 border-b border-[#f1f1f4] text-left">
                  <SheetTitle className="flex items-center">
                    <img src={logoSvg} alt="ПроДвижение" className="h-6 w-[148px] block shrink-0" />
                  </SheetTitle>
                </SheetHeader>
                <div className="flex-1 min-h-0 pt-4">
                  {renderNavLinks(false, () => setMobileMenuOpen(false))}
                </div>
              </SheetContent>
            </Sheet>

            <button
              type="button"
              onClick={() => navigate(homePath)}
              className="flex items-center focus:outline-none cursor-pointer"
              aria-label="На главную ПроДвижение"
            >
              <img src={logoSvg} alt="ПроДвижение" className="h-6 w-[148px] block shrink-0" />
            </button>

            {apiMode !== "normal" && (
              <span
                className={cn(
                  "hidden sm:inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full",
                  apiMode === "error"
                    ? "bg-red-50 text-[#e7000b] border border-red-200"
                    : "bg-amber-50 text-amber-700 border border-amber-200"
                )}
              >
                {apiMode === "error" ? (
                  <>
                    <WifiOff className="size-3" /> Режим ошибки API
                  </>
                ) : (
                  <>
                    <Clock className="size-3" /> Медленный API (1.4с)
                  </>
                )}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            {user.role === "hr" && (
              <div className="hidden md:flex items-center gap-5 text-sm font-medium text-[#155dfc]">
                <button
                  type="button"
                  onClick={() => navigate("/reports")}
                  className="hover:underline cursor-pointer"
                >
                  Создать отчет .xls
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/interns?action=upload")}
                  className="hover:underline cursor-pointer"
                >
                  Загрузить резюме
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/mentors?action=add")}
                  className="hover:underline cursor-pointer"
                >
                  Добавить наставника
                </button>
              </div>
            )}

            {/* Notifications Popover */}
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative rounded-full size-9 text-[#aaabb9] hover:text-black hover:bg-[#f1f1f4]"
                  aria-label="Уведомления"
                >
                  <Bell className="size-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#e7000b] ring-2 ring-white" />
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align="end"
                className="w-[340px] sm:w-[380px] p-0 rounded-2xl border-[#f1f1f4] shadow-lg"
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-[#f1f1f4]">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-sm text-black">Уведомления</h4>
                    {unreadCount > 0 && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-[#155dfc] font-medium">
                        {unreadCount}
                      </span>
                    )}
                  </div>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => void markAllAsRead()}
                      className="text-xs text-[#155dfc] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCheck className="size-3.5" /> Прочитать все
                    </button>
                  )}
                </div>
                <ScrollArea className="max-h-[340px]">
                  {notifications.length === 0 ? (
                    <div className="py-10 text-center text-sm text-[#aaabb9]">
                      Новых уведомлений нет
                    </div>
                  ) : (
                    <div className="divide-y divide-[#f1f1f4]">
                      {notifications.map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            void markAsRead(n.id);
                            if (n.link) navigate(n.link);
                          }}
                          className={cn(
                            "w-full text-left px-4 py-3 hover:bg-[#f9fafc] transition-colors flex gap-3 cursor-pointer",
                            !n.read && "bg-blue-50/40"
                          )}
                        >
                          <span
                            className={cn(
                              "mt-1.5 size-2 rounded-full shrink-0",
                              n.read
                                ? "bg-zinc-200"
                                : n.type === "warning"
                                ? "bg-[#d08700]"
                                : n.type === "error"
                                ? "bg-[#e7000b]"
                                : n.type === "success"
                                ? "bg-[#00a63e]"
                                : "bg-[#155dfc]"
                            )}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-black leading-snug">{n.title}</p>
                            <p className="text-xs text-[#737373] mt-0.5 line-clamp-2">
                              {n.description}
                            </p>
                            <p className="text-[11px] text-[#aaabb9] mt-1">{n.timestamp}</p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </PopoverContent>
            </Popover>

            {/* User Profile Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-full focus:outline-none cursor-pointer group"
                  aria-label="Меню профиля"
                >
                  <Avatar className="size-8">
                    <AvatarFallback
                      style={{ backgroundColor: user.avatarColor }}
                      className="text-white text-xs font-semibold"
                    >
                      {user.avatarInitials}
                    </AvatarFallback>
                  </Avatar>
                  <ChevronDown className="size-4 text-[#aaabb9] group-hover:text-black transition-colors" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 rounded-xl border-[#f1f1f4] p-1.5">
                <DropdownMenuLabel className="px-2.5 py-2">
                  <p className="text-sm font-semibold text-black truncate">{user.fullName}</p>
                  <p className="text-xs text-[#737373] truncate">{user.email}</p>
                  <span className="inline-block mt-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-50 text-[#155dfc]">
                    {ROLE_LABELS[user.role]}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => navigate("/profile")}
                  className="cursor-pointer rounded-lg"
                >
                  <UserIcon className="size-4 mr-2 text-[#737373]" />
                  Мой профиль
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuLabel className="text-[11px] font-medium text-[#aaabb9] px-2.5 py-1">
                  Состояние REST API (для проверки)
                </DropdownMenuLabel>
                <DropdownMenuItem
                  onClick={() => {
                    setApiMode("normal");
                    toast.success("Режим API: Обычный");
                  }}
                  className="cursor-pointer rounded-lg text-xs"
                >
                  <Wifi
                    className={cn(
                      "size-3.5 mr-2",
                      apiMode === "normal" ? "text-[#00a63e]" : "text-[#aaabb9]"
                    )}
                  />
                  Обычный режим {apiMode === "normal" && "✓"}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    setApiMode("slow");
                    toast.info("Включена задержка 1.4с для показа skeleton loading");
                  }}
                  className="cursor-pointer rounded-lg text-xs"
                >
                  <Clock
                    className={cn(
                      "size-3.5 mr-2",
                      apiMode === "slow" ? "text-amber-600" : "text-[#aaabb9]"
                    )}
                  />
                  Задержка загрузки (loading) {apiMode === "slow" && "✓"}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => {
                    setApiMode("error");
                    toast.warning("Включена симуляция сбоя REST API (503)");
                  }}
                  className="cursor-pointer rounded-lg text-xs"
                >
                  <WifiOff
                    className={cn(
                      "size-3.5 mr-2",
                      apiMode === "error" ? "text-[#e7000b]" : "text-[#aaabb9]"
                    )}
                  />
                  Симуляция ошибки API {apiMode === "error" && "✓"}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={handleResetDemo} className="cursor-pointer rounded-lg text-xs">
                  <RotateCcw className="size-3.5 mr-2 text-[#737373]" />
                  Сбросить демо-данные
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleLogout}
                  className="cursor-pointer rounded-lg text-[#e7000b] focus:text-[#e7000b] focus:bg-red-50"
                >
                  <LogOut className="size-4 mr-2" />
                  Выйти
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Viewport-locked Body: Full-height Sidebar + Independently Scrollable Main Container */}
      <div className="flex-1 min-h-0 w-full flex overflow-hidden">
        <aside
          className={cn(
            "hidden lg:flex flex-col shrink-0 h-full bg-white border-r border-[#f1f1f4] py-6 transition-all duration-200",
            sidebarCollapsed ? "w-[72px] px-3" : "w-[248px] px-4"
          )}
        >
          {renderNavLinks(sidebarCollapsed)}
        </aside>

        <div
          className="flex-1 min-w-0 h-full overflow-y-auto flex flex-col"
          data-testid="main-scroll-container"
        >
          <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Outlet />
          </main>

          <footer className="mt-auto bg-white border-t border-[#f1f1f4] px-4 sm:px-6 lg:px-8 py-4">
            <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-medium text-[#aaabb9]">
              <p>АО «Консист-ОС» 2026</p>
              <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
                <button
                  type="button"
                  onClick={() => setLegalDialog("guide")}
                  className="underline hover:text-black transition-colors cursor-pointer"
                >
                  Инструкция по использованию
                </button>
                <button
                  type="button"
                  onClick={() => setLegalDialog("policy")}
                  className="underline hover:text-black transition-colors cursor-pointer"
                >
                  Политика обработки данных
                </button>
                <button
                  type="button"
                  onClick={() => setLegalDialog("cookie")}
                  className="underline hover:text-black transition-colors cursor-pointer"
                >
                  Cookie
                </button>
              </div>
            </div>
          </footer>
        </div>
      </div>

      {/* Legal / Guide Modal */}
      <Dialog open={legalDialog !== null} onOpenChange={(o) => !o && setLegalDialog(null)}>
        <DialogContent className="rounded-2xl max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {legalDialog === "guide" && "Инструкция по использованию портала «ПроДвижение»"}
              {legalDialog === "policy" && "Политика обработки персональных данных"}
              {legalDialog === "cookie" && "Использование файлов Cookie"}
            </DialogTitle>
            <DialogDescription className="pt-2 text-sm text-[#52525b] leading-relaxed space-y-2">
              {legalDialog === "guide" && (
                <>
                  <p>
                    Портал «ПроДвижение» автоматизирует сопровождение прохождения практики студентами в
                    АО «Консист-ОС» по 5/6 последовательным этапам.
                  </p>
                  <p>
                    1. Загрузка документов ВУЗа → 2. Согласование ИПП с Наставником → 3. Прохождение практики и
                    сдача отчётных документов → 4. Взаимная оценка практики → 5. Проверка итогового пакета
                    Кадровым администратором → 6. Подписание документов.
                  </p>
                </>
              )}
              {legalDialog === "policy" && (
                <p>
                  АО «Консист-ОС» обрабатывает персональные данные практикантов, наставников и кадровых
                  администраторов исключительно в целях организации, сопровождения и документального оформления
                  учебной, производственной и преддипломной практики в соответствии с ФЗ-152.
                </p>
              )}
              {legalDialog === "cookie" && (
                <p>
                  Портал использует локальное хранилище браузера и технические cookie для поддержания текущей
                  сессии пользователя, состояния боковой панели и сохранения данных практики.
                </p>
              )}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}
