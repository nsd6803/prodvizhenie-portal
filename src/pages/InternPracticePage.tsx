import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { apiClient } from "@/api/client";
import type { Intern } from "@/types/domain";
import { PracticeWorkspace } from "@/components/practice/PracticeWorkspace";
import { PageSkeleton, ErrorState, EmptyState } from "@/components/common/AsyncStates";

export function InternPracticePage() {
  const { user } = useAuth();
  const [intern, setIntern] = useState<Intern | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPractice = useCallback(async () => {
    if (!user?.internId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await apiClient.getIntern(user.internId);
      setIntern(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Не удалось загрузить данные практики");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadPractice();
  }, [loadPractice]);

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={() => void loadPractice()} />;
  if (!intern) {
    return (
      <EmptyState
        title="Практика ещё не назначена"
        description="Как только Кадровый администратор оформит вашу практику, этапы появятся на этой странице."
      />
    );
  }

  return (
    <PracticeWorkspace
      intern={intern}
      role="intern"
      onInternUpdated={(updated) => setIntern(updated)}
    />
  );
}
