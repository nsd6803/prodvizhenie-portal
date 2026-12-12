import React, { useCallback, useEffect, useState } from "react";
import { Send, MessageSquare, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { apiClient } from "@/api/client";
import type { SupportTicket } from "@/types/domain";
import { TableSkeleton, ErrorState, EmptyState } from "@/components/common/AsyncStates";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function SupportPage() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState<SupportTicket["category"]>("Вопрос по практике");
  const [message, setMessage] = useState("");
  const [formErr, setFormErr] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await apiClient.getTickets();
      setTickets(
        user?.role === "hr" ? list : list.filter((t) => t.authorId === user?.id)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки обращений");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (subject.trim().length < 4) {
      setFormErr("Укажите тему обращения (не менее 4 символов)");
      return;
    }
    if (message.trim().length < 10) {
      setFormErr("Опишите вопрос подробнее (не менее 10 символов)");
      return;
    }
    setFormErr(null);
    const created = await apiClient.createTicket({
      authorId: user.id,
      authorName: user.fullName,
      authorRole: user.role,
      subject: subject.trim(),
      category,
      message: message.trim(),
    });
    setTickets((prev) => [created, ...prev]);
    setSubject("");
    setMessage("");
    toast.success("Обращение отправлено в службу поддержки");
  };

  const handleResolve = async (ticketId: string) => {
    const reply = (replyDrafts[ticketId] || "").trim();
    if (!reply) {
      toast.error("Введите текст ответа пользователю");
      return;
    }
    const updated = await apiClient.updateTicket(ticketId, { status: "resolved", reply });
    setTickets((prev) => prev.map((t) => (t.id === ticketId ? updated : t)));
    toast.success("Ответ отправлен, обращение закрыто");
  };

  if (loading) return <TableSkeleton rows={3} />;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  return (
    <div className="space-y-6 max-w-[960px]">
      <div>
        <h1 className="text-2xl sm:text-[28px] font-bold text-black">Поддержка</h1>
        <p className="text-sm text-[#737373] mt-1">
          Возникли вопросы по документам, этапам практики или доступу? Напишите нам.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 items-start">
        {/* Create ticket form */}
        <div className="figma-card p-6 space-y-4">
          <h2 className="text-base font-bold text-black">Новое обращение</h2>
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {formErr && <p className="text-xs text-[#e7000b]">{formErr}</p>}
            <div className="space-y-1.5">
              <Label htmlFor="sup-cat">Категория</Label>
              <Select
                value={category}
                onValueChange={(v) => setCategory(v as SupportTicket["category"])}
              >
                <SelectTrigger id="sup-cat">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Вопрос по практике">Вопрос по практике</SelectItem>
                  <SelectItem value="Документы">Документы</SelectItem>
                  <SelectItem value="Техническая проблема">Техническая проблема</SelectItem>
                  <SelectItem value="Доступ и аккаунт">Доступ и аккаунт</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sup-subj">Тема *</Label>
              <Input
                id="sup-subj"
                placeholder="Например: Вопрос по загрузке ИПП"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="sup-msg">Описание *</Label>
              <Textarea
                id="sup-msg"
                rows={4}
                placeholder="Подробно опишите ситуацию..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="resize-none"
              />
            </div>
            <Button
              type="submit"
              className="w-full h-11 rounded-lg bg-[#155dfc] hover:bg-[#104bd4] text-white cursor-pointer"
            >
              <Send className="size-4 mr-1.5" />
              Отправить обращение
            </Button>
          </form>
        </div>

        {/* Tickets list */}
        <div className="space-y-3">
          {tickets.length === 0 ? (
            <EmptyState
              title="Обращений пока нет"
              description="Вы можете создать обращение в форме слева."
              icon={<MessageSquare className="size-6" />}
            />
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="figma-card p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-black">{t.subject}</h3>
                    <p className="text-xs text-[#aaabb9] mt-0.5">
                      {t.category} · {t.authorName} · {t.createdAt}
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className={`rounded-full text-xs ${
                      t.status === "resolved"
                        ? "bg-[#00c951]/15 text-[#00a63e] border-transparent"
                        : t.status === "in_progress"
                        ? "bg-blue-50 text-[#155dfc] border-blue-200"
                        : "bg-amber-50 text-amber-700 border-amber-200"
                    }`}
                  >
                    {t.status === "resolved"
                      ? "Решено"
                      : t.status === "in_progress"
                      ? "В работе"
                      : "Открыто"}
                  </Badge>
                </div>

                <p className="text-sm text-[#3f3f46]">{t.message}</p>

                {t.reply ? (
                  <div className="rounded-xl bg-[#f5f5f5] p-3.5 text-sm">
                    <p className="text-xs font-semibold text-[#00a63e] flex items-center gap-1 mb-1">
                      <CheckCircle2 className="size-3.5" /> Ответ поддержки
                    </p>
                    <p className="text-[#3f3f46]">{t.reply}</p>
                  </div>
                ) : user?.role === "hr" ? (
                  <div className="flex gap-2 pt-1">
                    <Input
                      placeholder="Напишите ответ пользователю..."
                      value={replyDrafts[t.id] || ""}
                      onChange={(e) =>
                        setReplyDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                      }
                    />
                    <Button
                      size="sm"
                      onClick={() => void handleResolve(t.id)}
                      className="bg-[#155dfc] hover:bg-[#104bd4] text-white shrink-0"
                    >
                      Ответить
                    </Button>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
