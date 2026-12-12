import { useCallback, useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Copy, Star, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/context/AuthContext";
import { apiClient } from "@/api/client";
import type { Mentor } from "@/types/domain";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { PageSkeleton, ErrorState, EmptyState } from "@/components/common/AsyncStates";

export function MentorProfilePage() {
  const { id } = useParams<{ id?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [mentor, setMentor] = useState<Mentor | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMentor = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const mentors = await apiClient.getMentors();
      if (id) {
        const found = mentors.find((m) => m.id === id) || null;
        setMentor(found);
      } else if (user?.internId) {
        const intern = await apiClient.getIntern(user.internId);
        const found = mentors.find((m) => m.id === intern.mentorId) || mentors[0] || null;
        setMentor(found);
      } else {
        setMentor(mentors[0] || null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ошибка загрузки профиля наставника");
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    void loadMentor();
  }, [loadMentor]);

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => undefined);
    toast.success(`${label} скопировано`);
  };

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={() => void loadMentor()} />;
  if (!mentor) {
    return (
      <EmptyState
        title="Наставник пока не назначен"
        description="Кадровый администратор подберёт наставника и направит уведомление."
      />
    );
  }

  return (
    <div className="max-w-[760px] mx-auto space-y-4">
      {id && (
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm text-[#aaabb9] hover:text-black transition-colors cursor-pointer"
        >
          <ArrowLeft className="size-4" />
          Назад
        </button>
      )}

      <div className="figma-card overflow-hidden">
        {/* Blue cover banner matching Figma 3022:14828 */}
        <div className="h-28 sm:h-32 bg-[#155dfc]" />

        <div className="px-6 sm:px-8 pb-8">
          <div className="-mt-12 mb-4">
            <div className="size-24 rounded-full border-4 border-white bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-2xl font-bold shadow-sm">
              {mentor.fullName
                .split(" ")
                .slice(0, 2)
                .map((p) => p[0])
                .join("")}
            </div>
          </div>

          <h1 className="text-2xl font-bold text-black">{mentor.fullName}</h1>
          <p className="text-sm text-[#aaabb9] mt-1">
            Наставник • {mentor.gender}
          </p>

          <div className="flex items-center gap-1.5 mt-2">
            <Star className="size-4 fill-amber-400 text-amber-400" />
            <span className="text-sm font-semibold text-black">
              {mentor.rating !== null ? mentor.rating.toFixed(1) : "—"}
            </span>
            <span className="text-sm text-[#aaabb9]">({mentor.reviewsCount})</span>
          </div>

          <Tabs defaultValue="profile" className="mt-6">
            <TabsList variant="line">
              <TabsTrigger value="profile">Профиль</TabsTrigger>
              <TabsTrigger value="reviews">Оценки</TabsTrigger>
            </TabsList>

            <TabsContent value="profile" className="mt-5 space-y-4">
              <div className="rounded-xl border border-[#f1f1f4] divide-y divide-[#f1f1f4]">
                <div className="flex items-center justify-between px-4 py-3.5 text-sm gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-black truncate">{mentor.email}</span>
                    <button
                      type="button"
                      onClick={() => copyText(mentor.email, "Почта")}
                      className="text-[#aaabb9] hover:text-[#155dfc] cursor-pointer shrink-0"
                      aria-label="Скопировать почту"
                    >
                      <Copy className="size-3.5" />
                    </button>
                  </div>
                  <span className="text-[#aaabb9] text-xs sm:text-sm shrink-0">Почта</span>
                </div>

                <div className="flex items-center justify-between px-4 py-3.5 text-sm gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-black truncate">{mentor.phone}</span>
                    <button
                      type="button"
                      onClick={() => copyText(mentor.phone, "Телефон")}
                      className="text-[#aaabb9] hover:text-[#155dfc] cursor-pointer shrink-0"
                      aria-label="Скопировать телефон"
                    >
                      <Copy className="size-3.5" />
                    </button>
                  </div>
                  <span className="text-[#aaabb9] text-xs sm:text-sm shrink-0">Телефон</span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3.5 text-sm gap-1">
                  <span className="text-black">{mentor.position}</span>
                  <span className="text-[#aaabb9] text-xs sm:text-sm shrink-0">Должность</span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3.5 text-sm gap-1">
                  <span className="text-black">{mentor.department}</span>
                  <span className="text-[#aaabb9] text-xs sm:text-sm shrink-0">Подразделение</span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between px-4 py-3.5 text-sm gap-1">
                  <span className="text-black">{mentor.branch}</span>
                  <span className="text-[#aaabb9] text-xs sm:text-sm shrink-0">Филиал</span>
                </div>
              </div>

              <div>
                <p className="text-xs font-medium text-[#aaabb9] mb-2">Компетенции и направления</p>
                <div className="flex flex-wrap gap-2">
                  {mentor.skills.map((skill) => (
                    <Badge
                      key={skill}
                      variant="secondary"
                      className="rounded-full bg-[#f1f1f4] text-black font-normal text-xs px-3 py-1"
                    >
                      {skill}
                    </Badge>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="reviews" className="mt-5">
              {mentor.reviews.length === 0 ? (
                <EmptyState
                  title="Оценок пока нет"
                  description="Оценки появятся после того, как практиканты заполнят анкету на 4 этапе практики."
                />
              ) : (
                <div className="space-y-4">
                  {mentor.reviews.map((rev) => (
                    <div key={rev.id} className="flex items-start gap-3 pb-4 border-b border-[#f1f1f4] last:border-0">
                      <div className="size-9 rounded-full bg-[#aaabb9] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                        {rev.internInitials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-black">{rev.internShortName}</span>
                          <span className="text-xs text-[#aaabb9]">{rev.date}</span>
                        </div>
                        <div className="flex items-center gap-0.5 mt-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`size-4 ${
                                star <= rev.rating
                                  ? "fill-amber-400 text-amber-400"
                                  : "fill-zinc-200 text-zinc-200"
                              }`}
                            />
                          ))}
                        </div>
                        {rev.comment && (
                          <p className="text-sm text-[#52525b] mt-1.5">{rev.comment}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
