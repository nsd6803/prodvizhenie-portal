import {
  addDocumentToIntern,
  applyPracticeAction,
  createDictionaryItemRecord,
  createInternRecord,
  createMentorRecord,
  createSupportTicketRecord,
  createVacancyRecord,
  deleteDocumentFromIntern,
  loadLocalDb,
  resetLocalDb,
  saveLocalDb,
  updateUserRecord,
  type PracticeActionPayload,
} from "@/api/practiceEngine";
import type {
  DatabaseState,
  DictionaryItem,
  DocCategory,
  Intern,
  Mentor,
  NotificationItem,
  PracticeDocument,
  SupportTicket,
  UserAccount,
  UserRole,
  Vacancy,
} from "@/types/domain";

export type ApiSimulationMode = "normal" | "slow" | "error";

let simulationMode: ApiSimulationMode = "normal";
let backendAvailable: boolean | null = null;

export function setApiSimulationMode(mode: ApiSimulationMode) {
  simulationMode = mode;
}

export function getApiSimulationMode(): ApiSimulationMode {
  return simulationMode;
}

export function resetBackendDetection() {
  backendAvailable = null;
}

async function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function tryRemoteFetch<T>(url: string, options?: RequestInit): Promise<T | null> {
  if (simulationMode === "error") {
    await delay(250);
    throw new Error("Сервер временно недоступен (503). Проверьте подключение и повторите попытку.");
  }

  if (simulationMode === "slow") {
    await delay(1400);
  }

  // In unit tests (jsdom) or after detecting static hosting, skip network call
  if (backendAvailable === false || (typeof navigator !== "undefined" && navigator.userAgent.includes("jsdom"))) {
    return null;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1800);
    const res = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options?.headers || {}),
      },
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.status === 404 && !res.headers.get("x-prodvizhenie-api")) {
      backendAvailable = false;
      return null;
    }

    if (!res.ok) {
      const errBody = await res.json().catch(() => ({ error: `HTTP ${res.status}` }));
      throw new Error(errBody.error || `Ошибка сервера (${res.status})`);
    }

    backendAvailable = true;
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof Error && (err.name === "AbortError" || err.message.includes("Failed to fetch") || err.message.includes("NetworkError"))) {
      backendAvailable = false;
      return null;
    }
    if (backendAvailable === null) {
      backendAvailable = false;
      return null;
    }
    throw err;
  }
}

async function withLocalFallback<T>(
  url: string,
  options: RequestInit | undefined,
  localHandler: (db: DatabaseState) => T,
  mutate = false
): Promise<T> {
  const remote = await tryRemoteFetch<T>(url, options);
  if (remote !== null) return remote;

  if (simulationMode === "normal") {
    await delay(140);
  }

  const db = loadLocalDb();
  const result = localHandler(db);
  if (mutate) {
    saveLocalDb(db);
  }
  return result;
}

export const apiClient = {
  async login(email: string, password: string): Promise<UserAccount> {
    return withLocalFallback(
      "/api/auth/login",
      { method: "POST", body: JSON.stringify({ email, password }) },
      (db) => {
        const user = db.users.find(
          (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
        );
        if (!user) {
          throw new Error("Неверная электронная почта или пароль");
        }
        return user;
      }
    );
  },

  async updateUser(userId: string, patch: Partial<UserAccount>): Promise<UserAccount> {
    return withLocalFallback(
      `/api/users/${userId}`,
      { method: "PATCH", body: JSON.stringify(patch) },
      (db) => updateUserRecord(db, userId, patch),
      true
    );
  },

  async getInterns(): Promise<Intern[]> {
    return withLocalFallback("/api/interns", undefined, (db) => db.interns);
  },

  async getIntern(id: string): Promise<Intern> {
    return withLocalFallback(`/api/interns/${id}`, undefined, (db) => {
      const found = db.interns.find((i) => i.id === id);
      if (!found) throw new Error("Практикант не найден");
      return found;
    });
  },

  async createIntern(payload: Partial<Intern> & { fullName: string; email: string }): Promise<Intern> {
    return withLocalFallback(
      "/api/interns",
      { method: "POST", body: JSON.stringify(payload) },
      (db) => createInternRecord(db, payload),
      true
    );
  },

  async updateIntern(id: string, patch: Partial<Intern>): Promise<Intern> {
    return withLocalFallback(
      `/api/interns/${id}`,
      { method: "PATCH", body: JSON.stringify(patch) },
      (db) => {
        const intern = db.interns.find((i) => i.id === id);
        if (!intern) throw new Error("Практикант не найден");
        Object.assign(intern, patch);
        return intern;
      },
      true
    );
  },

  async deleteIntern(id: string): Promise<{ deleted: boolean }> {
    return withLocalFallback(
      `/api/interns/${id}`,
      { method: "DELETE" },
      (db) => {
        db.interns = db.interns.filter((i) => i.id !== id);
        return { deleted: true };
      },
      true
    );
  },

  async uploadDocument(
    internId: string,
    payload: {
      category: DocCategory;
      name: string;
      size: string;
      uploadedBy: UserRole;
      replaceDocId?: string;
    }
  ): Promise<PracticeDocument> {
    return withLocalFallback(
      `/api/interns/${internId}/documents`,
      { method: "POST", body: JSON.stringify(payload) },
      (db) => addDocumentToIntern(db, internId, payload),
      true
    );
  },

  async deleteDocument(internId: string, docId: string): Promise<{ deleted: boolean }> {
    return withLocalFallback(
      `/api/interns/${internId}/documents/${docId}`,
      { method: "DELETE" },
      (db) => {
        deleteDocumentFromIntern(db, internId, docId);
        return { deleted: true };
      },
      true
    );
  },

  async performPracticeAction(internId: string, action: PracticeActionPayload): Promise<Intern> {
    return withLocalFallback(
      `/api/interns/${internId}/practice/action`,
      { method: "POST", body: JSON.stringify(action) },
      (db) => applyPracticeAction(db, internId, action),
      true
    );
  },

  async getMentors(): Promise<Mentor[]> {
    return withLocalFallback("/api/mentors", undefined, (db) => db.mentors);
  },

  async createMentor(payload: Partial<Mentor> & { fullName: string; email: string }): Promise<Mentor> {
    return withLocalFallback(
      "/api/mentors",
      { method: "POST", body: JSON.stringify(payload) },
      (db) => createMentorRecord(db, payload),
      true
    );
  },

  async updateMentor(id: string, patch: Partial<Mentor>): Promise<Mentor> {
    return withLocalFallback(
      `/api/mentors/${id}`,
      { method: "PATCH", body: JSON.stringify(patch) },
      (db) => {
        const mentor = db.mentors.find((m) => m.id === id);
        if (!mentor) throw new Error("Наставник не найден");
        Object.assign(mentor, patch);
        return mentor;
      },
      true
    );
  },

  async deleteMentor(id: string): Promise<{ deleted: boolean }> {
    return withLocalFallback(
      `/api/mentors/${id}`,
      { method: "DELETE" },
      (db) => {
        db.mentors = db.mentors.filter((m) => m.id !== id);
        return { deleted: true };
      },
      true
    );
  },

  async getNotifications(role: UserRole, userId: string): Promise<NotificationItem[]> {
    return withLocalFallback(
      `/api/notifications?role=${role}&userId=${userId}`,
      undefined,
      (db) =>
        db.notifications.filter(
          (n) =>
            (n.targetRole === "all" || n.targetRole === role) &&
            (!n.targetUserId || n.targetUserId === userId)
        )
    );
  },

  async markNotificationRead(id: string): Promise<{ ok: boolean }> {
    return withLocalFallback(
      `/api/notifications/${id}/read`,
      { method: "PATCH" },
      (db) => {
        const item = db.notifications.find((n) => n.id === id);
        if (item) item.read = true;
        return { ok: true };
      },
      true
    );
  },

  async markAllNotificationsRead(role: UserRole, userId: string): Promise<{ ok: boolean }> {
    return withLocalFallback(
      "/api/notifications/read-all",
      { method: "POST", body: JSON.stringify({ role, userId }) },
      (db) => {
        db.notifications.forEach((n) => {
          if (
            (n.targetRole === "all" || n.targetRole === role) &&
            (!n.targetUserId || n.targetUserId === userId)
          ) {
            n.read = true;
          }
        });
        return { ok: true };
      },
      true
    );
  },

  async getTickets(): Promise<SupportTicket[]> {
    return withLocalFallback("/api/support", undefined, (db) => db.tickets);
  },

  async createTicket(payload: Omit<SupportTicket, "id" | "createdAt" | "status">): Promise<SupportTicket> {
    return withLocalFallback(
      "/api/support",
      { method: "POST", body: JSON.stringify(payload) },
      (db) => createSupportTicketRecord(db, payload),
      true
    );
  },

  async updateTicket(id: string, patch: Partial<SupportTicket>): Promise<SupportTicket> {
    return withLocalFallback(
      `/api/support/${id}`,
      { method: "PATCH", body: JSON.stringify(patch) },
      (db) => {
        const ticket = db.tickets.find((t) => t.id === id);
        if (!ticket) throw new Error("Обращение не найдено");
        Object.assign(ticket, patch);
        return ticket;
      },
      true
    );
  },

  async getDictionaries(): Promise<DictionaryItem[]> {
    return withLocalFallback("/api/dictionaries", undefined, (db) => db.dictionaries);
  },

  async createDictionaryItem(payload: Omit<DictionaryItem, "id">): Promise<DictionaryItem> {
    return withLocalFallback(
      "/api/dictionaries",
      { method: "POST", body: JSON.stringify(payload) },
      (db) => createDictionaryItemRecord(db, payload),
      true
    );
  },

  async deleteDictionaryItem(id: string): Promise<{ deleted: boolean }> {
    return withLocalFallback(
      `/api/dictionaries/${id}`,
      { method: "DELETE" },
      (db) => {
        db.dictionaries = db.dictionaries.filter((d) => d.id !== id);
        return { deleted: true };
      },
      true
    );
  },

  async getVacancies(): Promise<Vacancy[]> {
    return withLocalFallback("/api/vacancies", undefined, (db) => db.vacancies);
  },

  async createVacancy(payload: Omit<Vacancy, "id">): Promise<Vacancy> {
    return withLocalFallback(
      "/api/vacancies",
      { method: "POST", body: JSON.stringify(payload) },
      (db) => createVacancyRecord(db, payload),
      true
    );
  },

  async updateVacancy(id: string, patch: Partial<Vacancy>): Promise<Vacancy> {
    return withLocalFallback(
      `/api/vacancies/${id}`,
      { method: "PATCH", body: JSON.stringify(patch) },
      (db) => {
        const vac = db.vacancies.find((v) => v.id === id);
        if (!vac) throw new Error("Вакансия не найдена");
        Object.assign(vac, patch);
        return vac;
      },
      true
    );
  },

  async deleteVacancy(id: string): Promise<{ deleted: boolean }> {
    return withLocalFallback(
      `/api/vacancies/${id}`,
      { method: "DELETE" },
      (db) => {
        db.vacancies = db.vacancies.filter((v) => v.id !== id);
        return { deleted: true };
      },
      true
    );
  },

  async resetDemoData(): Promise<{ ok: boolean }> {
    const remote = await tryRemoteFetch<{ ok: boolean }>("/api/reset", { method: "POST" }).catch(() => null);
    resetLocalDb();
    return remote || { ok: true };
  },
};
