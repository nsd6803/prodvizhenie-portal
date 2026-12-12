import {
  calculateGradeFromAverage,
  type ApprovalEvent,
  type DatabaseState,
  type DictionaryItem,
  type DocCategory,
  type Intern,
  type InternFeedback,
  type Mentor,
  type MentorEvaluation,
  type PracticeDocument,
  type SupportTicket,
  type UserAccount,
  type UserRole,
  type Vacancy,
} from "@/types/domain";
import { createSeedDatabase } from "@/data/seedData";

export function formatNow(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

export function formatShortNow(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()} ${pad(
    now.getHours()
  )}:${pad(now.getMinutes())}`;
}

export function uid(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return fullName.slice(0, 2).toUpperCase() || "ПД";
}

export function getShortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length >= 3) return `${parts[0]} ${parts[1][0]}. ${parts[2][0]}.`;
  if (parts.length === 2) return `${parts[0]} ${parts[1][0]}.`;
  return fullName;
}

const STORAGE_KEY = "prodvizhenie_db_v1";

export function loadLocalDb(): DatabaseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw) as DatabaseState;
    }
  } catch {
    // ignore storage parse error
  }
  const seed = createSeedDatabase();
  saveLocalDb(seed);
  return seed;
}

export function saveLocalDb(db: DatabaseState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota error
  }
}

export function resetLocalDb(): DatabaseState {
  const seed = createSeedDatabase();
  saveLocalDb(seed);
  return seed;
}

export type PracticeActionPayload =
  | {
      type: "save_stage1";
      actorName: string;
      actorRole: UserRole;
    }
  | {
      type: "submit_plan";
      actorName: string;
      actorRole: UserRole;
    }
  | {
      type: "submit_reports";
      actorName: string;
      actorRole: UserRole;
    }
  | {
      type: "review_documents";
      docIds: string[];
      decision: "approve" | "revision";
      comment?: string;
      actorName: string;
      actorRole: UserRole;
    }
  | {
      type: "change_stage";
      targetStage: 1 | 2 | 3 | 4 | 5 | 6;
      comment?: string;
      actorName: string;
      actorRole: UserRole;
    }
  | {
      type: "submit_intern_feedback";
      feedback: Omit<InternFeedback, "submitted" | "submittedAt">;
      actorName: string;
      actorRole: UserRole;
    }
  | {
      type: "submit_mentor_evaluation";
      evaluation: Omit<MentorEvaluation, "submitted" | "submittedAt" | "averageScore" | "finalGrade">;
      actorName: string;
      actorRole: UserRole;
    }
  | {
      type: "hr_complete_practice";
      actorName: string;
      actorRole: UserRole;
    }
  | {
      type: "hr_return_to_stage3";
      comment: string;
      actorName: string;
      actorRole: UserRole;
    }
  | {
      type: "hr_send_signed";
      actorName: string;
      actorRole: UserRole;
    };

function pushEvent(intern: Intern, ev: Omit<ApprovalEvent, "id" | "timestamp">) {
  intern.practice.history.push({
    id: uid("ev"),
    timestamp: formatNow(),
    ...ev,
  });
}

function pushNotification(
  db: DatabaseState,
  notif: {
    targetRole: UserRole | "all";
    targetUserId?: string;
    title: string;
    description: string;
    type: "info" | "success" | "warning" | "error";
    link?: string;
  }
) {
  db.notifications.unshift({
    id: uid("n"),
    timestamp: formatShortNow(),
    read: false,
    ...notif,
  });
}

export function applyPracticeAction(
  db: DatabaseState,
  internId: string,
  action: PracticeActionPayload
): Intern {
  const intern = db.interns.find((i) => i.id === internId);
  if (!intern) throw new Error("Практикант не найден");

  const mentor = db.mentors.find((m) => m.id === intern.mentorId);

  switch (action.type) {
    case "save_stage1": {
      intern.practice.stage1Saved = true;
      if (intern.practice.currentStage === 1) {
        intern.practice.currentStage = 2;
      }
      pushEvent(intern, {
        actorRole: action.actorRole,
        actorName: action.actorName,
        title: "Практикант загрузил документы ВУЗа",
        type: "neutral",
        stage: 1,
      });
      if (mentor?.userId) {
        pushNotification(db, {
          targetRole: "mentor",
          targetUserId: mentor.userId,
          title: "Документы ВУЗа загружены",
          description: `${intern.fullName} перешла к Этапу 2 «Согласование плана практики».`,
          type: "info",
          link: `/interns/${intern.id}?tab=practice`,
        });
      }
      break;
    }

    case "submit_plan": {
      const plans = intern.practice.documents.filter((d) => d.category === "plan");
      if (plans.length === 0) throw new Error("Прикрепите файл индивидуального плана практики");
      for (const doc of plans) {
        doc.status = "pending_review";
        doc.comment = undefined;
      }
      pushEvent(intern, {
        actorRole: action.actorRole,
        actorName: action.actorName,
        title: "Практикант отправил ИПП на согласование",
        type: "neutral",
        stage: 2,
      });
      if (mentor?.userId) {
        pushNotification(db, {
          targetRole: "mentor",
          targetUserId: mentor.userId,
          title: "ИПП ожидает проверки",
          description: `${intern.fullName} направил(а) индивидуальный план практики на согласование.`,
          type: "info",
          link: `/interns/${intern.id}?tab=practice`,
        });
      }
      break;
    }

    case "submit_reports": {
      const reports = intern.practice.documents.filter(
        (d) => d.category === "report" && d.status !== "approved"
      );
      if (reports.length === 0) {
        throw new Error("Загрузите хотя бы один отчётный документ для отправки на проверку");
      }
      for (const doc of reports) {
        doc.status = "pending_review";
        doc.comment = undefined;
      }
      pushEvent(intern, {
        actorRole: action.actorRole,
        actorName: action.actorName,
        title:
          reports.length === 1
            ? `Практикант отправил ${reports[0].name}`
            : `Практикант отправил отчётные документы (${reports.length} шт.)`,
        type: "neutral",
        stage: 3,
      });
      if (mentor?.userId) {
        pushNotification(db, {
          targetRole: "mentor",
          targetUserId: mentor.userId,
          title: "Отчётные документы на проверке",
          description: `${intern.fullName} отправил(а) отчётные документы на согласование.`,
          type: "info",
          link: `/interns/${intern.id}?tab=practice`,
        });
      }
      break;
    }

    case "review_documents": {
      const docs = intern.practice.documents.filter((d) => action.docIds.includes(d.id));
      if (docs.length === 0) throw new Error("Выберите документы для проверки");
      const stage = intern.practice.currentStage;
      for (const doc of docs) {
        doc.status = action.decision === "approve" ? "approved" : "revision_required";
        doc.comment = action.decision === "revision" ? action.comment : undefined;
      }
      const docNames = docs.map((d) => d.name).join(", ");
      if (action.decision === "approve") {
        pushEvent(intern, {
          actorRole: action.actorRole,
          actorName: action.actorName,
          title:
            stage === 2
              ? "Наставник согласовал ИПП"
              : docs.length === 1
              ? `Наставник согласовал ${docs[0].name}`
              : `Наставник согласовал документы (${docs.length} шт.)`,
          type: "success",
          stage,
        });
        if (intern.userId) {
          pushNotification(db, {
            targetRole: "intern",
            targetUserId: intern.userId,
            title: "Документы согласованы",
            description: `${action.actorName} согласовал(а): ${docNames}.`,
            type: "success",
            link: "/practice",
          });
        }
      } else {
        pushEvent(intern, {
          actorRole: action.actorRole,
          actorName: action.actorName,
          title:
            stage === 2
              ? "Наставник вернул ИПП на доработку"
              : docs.length === 1
              ? `Наставник вернул ${docs[0].name}`
              : `Наставник вернул документы на доработку (${docs.length} шт.)`,
          type: "revision",
          comment: action.comment,
          stage,
        });
        if (intern.userId) {
          pushNotification(db, {
            targetRole: "intern",
            targetUserId: intern.userId,
            title: "Документы возвращены на доработку",
            description: `${action.actorName}: ${action.comment || "Требуются правки."}`,
            type: "warning",
            link: "/practice",
          });
        }
      }
      break;
    }

    case "change_stage": {
      const prevStage = intern.practice.currentStage;
      intern.practice.currentStage = action.targetStage;
      const isForward = action.targetStage > prevStage;
      pushEvent(intern, {
        actorRole: action.actorRole,
        actorName: action.actorName,
        title: isForward
          ? `Наставник перевёл практику на этап ${action.targetStage}`
          : `Наставник вернул практику на этап ${action.targetStage}`,
        type: isForward ? "success" : "revision",
        comment: action.comment,
        stage: action.targetStage,
      });
      if (intern.userId) {
        pushNotification(db, {
          targetRole: "intern",
          targetUserId: intern.userId,
          title: isForward
            ? `Переход на Этап ${action.targetStage}`
            : `Возврат на Этап ${action.targetStage}`,
          description:
            action.comment ||
            (isForward
              ? `${action.actorName} согласовал(а) переход на следующий этап практики.`
              : `${action.actorName} вернул(а) практику на предыдущий этап.`),
          type: isForward ? "success" : "warning",
          link: "/practice",
        });
      }
      break;
    }

    case "submit_intern_feedback": {
      intern.practice.internFeedback = {
        ...action.feedback,
        submitted: true,
        submittedAt: formatNow(),
      };
      pushEvent(intern, {
        actorRole: "intern",
        actorName: action.actorName,
        title: "Практикант заполнил анкету обратной связи",
        type: "success",
        stage: 4,
      });
      // Update mentor rating with new review
      if (mentor) {
        const avgInternRating = Number(
          (
            (action.feedback.knowledgeLevel +
              action.feedback.skillsLevel +
              action.feedback.materialClarity +
              action.feedback.communicationSatisfaction) /
            4
          ).toFixed(1)
        );
        mentor.reviews.unshift({
          id: uid("rev"),
          internShortName: getShortName(intern.fullName),
          internInitials: getInitials(intern.fullName),
          date: formatNow(),
          rating: Math.round(avgInternRating),
          comment: action.feedback.likedMost,
        });
        mentor.reviewsCount = mentor.reviews.length;
        const total = mentor.reviews.reduce((acc, r) => acc + r.rating, 0);
        mentor.rating = Number((total / mentor.reviews.length).toFixed(1));
      }
      // If mentor already submitted evaluation, automatically advance to stage 5!
      if (intern.practice.mentorEvaluation.submitted) {
        intern.practice.currentStage = 5;
        pushEvent(intern, {
          actorRole: "intern",
          actorName: action.actorName,
          title: "Практика автоматически переведена на этап 5 (проверка Кадрового администратора)",
          type: "success",
          stage: 5,
        });
        pushNotification(db, {
          targetRole: "hr",
          title: "Практика готова к завершению",
          description: `${intern.fullName} и наставник завершили оценку. Требуется проверка пакета документов.`,
          type: "success",
          link: `/interns/${intern.id}?tab=practice`,
        });
      }
      break;
    }

    case "submit_mentor_evaluation": {
      const scoreValues = Object.values(action.evaluation.scores);
      const avg =
        scoreValues.length > 0
          ? Number((scoreValues.reduce((a, b) => a + b, 0) / scoreValues.length).toFixed(1))
          : 0;
      const { grade } = calculateGradeFromAverage(avg);
      intern.practice.mentorEvaluation = {
        ...action.evaluation,
        submitted: true,
        submittedAt: formatNow(),
        averageScore: avg,
        finalGrade: grade,
      };
      intern.finalGrade = grade;
      pushEvent(intern, {
        actorRole: "mentor",
        actorName: action.actorName,
        title: `Наставник заполнил лист оценки практиканта (${avg} из 5)`,
        type: "success",
        stage: 4,
      });
      if (intern.practice.internFeedback.submitted) {
        intern.practice.currentStage = 5;
        pushEvent(intern, {
          actorRole: "mentor",
          actorName: action.actorName,
          title: "Практика автоматически переведена на этап 5 (проверка Кадрового администратора)",
          type: "success",
          stage: 5,
        });
        pushNotification(db, {
          targetRole: "hr",
          title: "Практика готова к завершению",
          description: `${intern.fullName} и ${action.actorName} завершили оценку. Итоговая оценка: ${grade}.`,
          type: "success",
          link: `/interns/${intern.id}?tab=practice`,
        });
      } else if (intern.userId) {
        pushNotification(db, {
          targetRole: "intern",
          targetUserId: intern.userId,
          title: "Наставник выставил оценку",
          description: "Заполните анкету обратной связи на Этапе 4, чтобы перейти к завершению практики.",
          type: "info",
          link: "/practice",
        });
      }
      break;
    }

    case "hr_complete_practice": {
      intern.practice.isFinished = true;
      intern.practice.currentStage = 6;
      intern.status = "completed";
      pushEvent(intern, {
        actorRole: "hr",
        actorName: action.actorName,
        title: "Кадровый администратор согласовал завершение практики",
        type: "success",
        stage: 5,
      });
      if (intern.userId) {
        pushNotification(db, {
          targetRole: "intern",
          targetUserId: intern.userId,
          title: "Поздравляем, практика завершена!",
          description: `Кадровый администратор утвердил итоговый пакет документов и оценку (${intern.finalGrade ?? intern.practice.mentorEvaluation.finalGrade}).`,
          type: "success",
          link: "/practice",
        });
      }
      if (mentor?.userId) {
        pushNotification(db, {
          targetRole: "mentor",
          targetUserId: mentor.userId,
          title: "Практика завершена",
          description: `Практика студента ${intern.fullName} согласована Кадровым администратором.`,
          type: "success",
          link: `/interns/${intern.id}?tab=practice`,
        });
      }
      break;
    }

    case "hr_return_to_stage3": {
      intern.practice.currentStage = 3;
      intern.practice.isFinished = false;
      intern.status = "in_progress";
      pushEvent(intern, {
        actorRole: "hr",
        actorName: action.actorName,
        title: "Кадровый администратор вернул практику на доработку (Этап 3)",
        type: "revision",
        comment: action.comment,
        stage: 3,
      });
      if (intern.userId) {
        pushNotification(db, {
          targetRole: "intern",
          targetUserId: intern.userId,
          title: "Требуются доработки по практике",
          description: `Кадровый администратор: ${action.comment}`,
          type: "error",
          link: "/practice",
        });
      }
      if (mentor?.userId) {
        pushNotification(db, {
          targetRole: "mentor",
          targetUserId: mentor.userId,
          title: "Наличие доработок в практике",
          description: `Практика ${intern.fullName} возвращена на Этап 3: ${action.comment}`,
          type: "warning",
          link: `/interns/${intern.id}?tab=practice`,
        });
      }
      break;
    }

    case "hr_send_signed": {
      const signedDocs = intern.practice.documents.filter((d) => d.category === "signed_archive");
      if (signedDocs.length === 0) {
        throw new Error("Прикрепите ZIP-архив подписанных документов перед отправкой");
      }
      intern.practice.signedSent = true;
      pushEvent(intern, {
        actorRole: "hr",
        actorName: action.actorName,
        title: "Загружен и отправлен пакет подписанных документов",
        type: "success",
        stage: 6,
      });
      if (intern.userId) {
        pushNotification(db, {
          targetRole: "intern",
          targetUserId: intern.userId,
          title: "Подписанные документы готовы к скачиванию",
          description: "Кадровый администратор загрузил подписанный комплект документов в раздел «Практика».",
          type: "success",
          link: "/practice",
        });
      }
      break;
    }
  }

  return intern;
}

export function addDocumentToIntern(
  db: DatabaseState,
  internId: string,
  payload: {
    category: DocCategory;
    name: string;
    size: string;
    uploadedBy: UserRole;
    replaceDocId?: string;
  }
): PracticeDocument {
  const intern = db.interns.find((i) => i.id === internId);
  if (!intern) throw new Error("Практикант не найден");

  if (payload.replaceDocId) {
    const existing = intern.practice.documents.find((d) => d.id === payload.replaceDocId);
    if (existing) {
      existing.name = payload.name;
      existing.size = payload.size;
      existing.uploadedAt = formatNow();
      existing.status = "uploaded";
      existing.comment = undefined;
      return existing;
    }
  }

  const singleCategories: DocCategory[] = [
    "task",
    "review_form",
    "diary",
    "report_form",
    "plan",
    "timesheet",
    "signed_archive",
  ];

  if (singleCategories.includes(payload.category)) {
    intern.practice.documents = intern.practice.documents.filter(
      (d) => d.category !== payload.category
    );
  }

  const doc: PracticeDocument = {
    id: uid("doc"),
    category: payload.category,
    name: payload.name,
    size: payload.size,
    uploadedAt: formatNow(),
    uploadedBy: payload.uploadedBy,
    status: "uploaded",
  };
  intern.practice.documents.push(doc);
  return doc;
}

export function deleteDocumentFromIntern(
  db: DatabaseState,
  internId: string,
  docId: string
): void {
  const intern = db.interns.find((i) => i.id === internId);
  if (!intern) throw new Error("Практикант не найден");
  intern.practice.documents = intern.practice.documents.filter((d) => d.id !== docId);
}

export function generateStudentPassword(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `Intern-${suffix}!`;
}

const AVATAR_COLORS = ["#155dfc", "#2563eb", "#6366f1", "#0ea5e9", "#00a63e", "#7c3aed"];

export function createInternRecord(
  db: DatabaseState,
  payload: Partial<Intern> & { fullName: string; email: string }
): Intern {
  const cleanFullName = payload.fullName.trim();
  const cleanEmail = payload.email.trim().toLowerCase();

  if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
    throw new Error("Пользователь с такой электронной почтой уже существует");
  }

  const internId = uid("i");
  const userId = uid("u-intern");
  const password = generateStudentPassword();
  const createdAt = formatShortNow();
  const resumeName =
    payload.resumeFileName || `Резюме_${cleanFullName.split(" ")[0] || "student"}.pdf`;

  const account: UserAccount = {
    id: userId,
    email: cleanEmail,
    password,
    role: "intern",
    internId,
    fullName: cleanFullName,
    shortName: getShortName(cleanFullName),
    gender: payload.gender || "М",
    phone: payload.phone || "+7 (900) 000-00-00",
    avatarInitials: getInitials(cleanFullName),
    avatarColor: AVATAR_COLORS[db.users.length % AVATAR_COLORS.length],
    mustChangePassword: true,
    branch: payload.branch || "Центральный офис",
  };
  db.users.push(account);

  const intern: Intern = {
    id: internId,
    userId,
    generatedCredentials: {
      email: cleanEmail,
      password,
      savedToFile: false,
      createdAt,
    },
    fullName: cleanFullName,
    email: cleanEmail,
    phone: payload.phone || "+7 (900) 000-00-00",
    gender: payload.gender || "М",
    status: payload.status || "pending_match",
    mentorId: payload.mentorId,
    mentorName: payload.mentorName,
    university: payload.university || "РТУ МИРЭА",
    city: payload.city || "Москва",
    branch: payload.branch || "Центральный офис",
    directionCode: payload.directionCode || "09.03.01",
    department: payload.department || "ИПТИП",
    degree: payload.degree || "Бакалавриат",
    course: payload.course || 3,
    gpa: payload.gpa || 4.5,
    skills: payload.skills && payload.skills.length > 0 ? payload.skills : ["Frontend"],
    experience: payload.experience || "Учебные проекты в ВУЗе.",
    practiceType: payload.practiceType || "Производственная",
    practiceFormat: payload.practiceFormat || "Очная",
    hasTargetContract: Boolean(payload.hasTargetContract),
    orderNumber: payload.orderNumber || "—",
    periodStart: payload.periodStart || "01.08.2026",
    periodEnd: payload.periodEnd || "28.08.2026",
    resumeFileName: resumeName,
    practice: {
      currentStage: 1,
      isFinished: false,
      stage1Saved: false,
      documents: [
        {
          id: uid("doc"),
          category: "resume",
          name: resumeName,
          size: "210 KB",
          uploadedAt: formatNow(),
          uploadedBy: "hr",
          status: "uploaded",
        },
      ],
      history: [
        {
          id: uid("ev"),
          timestamp: formatNow(),
          actorRole: "hr",
          actorName: "Волкова С. И.",
          title: "Кадровый администратор добавил анкету, резюме и сформировал учётные данные",
          type: "info",
          stage: 1,
        },
      ],
      mentorEvaluation: {
        submitted: false,
        mainTasks: "",
        scores: {},
        averageScore: 0,
        finalGrade: 0,
        additionalComments: "",
        recommendations: [],
      },
      internFeedback: {
        submitted: false,
        mainTasks: "",
        knowledgeLevel: 0,
        skillsLevel: 0,
        materialClarity: 0,
        communicationSatisfaction: 0,
        practicalSkills: "",
        likedMost: "",
        improvements: "",
        planToReturn: "",
      },
      signedSent: false,
    },
  };
  db.interns.unshift(intern);
  return intern;
}

export function createMentorRecord(
  db: DatabaseState,
  payload: Partial<Mentor> & { fullName: string; email: string }
): Mentor {
  const mentor: Mentor = {
    id: uid("m"),
    fullName: payload.fullName.trim(),
    shortName: getShortName(payload.fullName.trim()),
    email: payload.email.trim(),
    phone: payload.phone || "+7 (900) 111-22-33",
    gender: payload.gender || "М",
    status: payload.status || "pending_registration",
    rating: null,
    reviewsCount: 0,
    reviews: [],
    skills: payload.skills && payload.skills.length > 0 ? payload.skills : ["Frontend"],
    position: payload.position || "Ведущий специалист",
    department: payload.department || "Департамент цифровых продуктов",
    branch: payload.branch || "Центральный офис",
    maxInterns: payload.maxInterns || 4,
  };
  db.mentors.unshift(mentor);
  return mentor;
}

export function createSupportTicketRecord(
  db: DatabaseState,
  payload: Omit<SupportTicket, "id" | "createdAt" | "status">
): SupportTicket {
  const ticket: SupportTicket = {
    id: uid("t"),
    createdAt: formatShortNow(),
    status: "open",
    ...payload,
  };
  db.tickets.unshift(ticket);
  return ticket;
}

export function createDictionaryItemRecord(
  db: DatabaseState,
  payload: Omit<DictionaryItem, "id">
): DictionaryItem {
  const item: DictionaryItem = { id: uid("d"), ...payload };
  db.dictionaries.unshift(item);
  return item;
}

export function createVacancyRecord(
  db: DatabaseState,
  payload: Omit<Vacancy, "id">
): Vacancy {
  const vacancy: Vacancy = { id: uid("v"), ...payload };
  db.vacancies.unshift(vacancy);
  return vacancy;
}

export function updateUserRecord(
  db: DatabaseState,
  userId: string,
  patch: Partial<UserAccount>
): UserAccount {
  const user = db.users.find((u) => u.id === userId);
  if (!user) throw new Error("Пользователь не найден");
  Object.assign(user, patch);
  if (patch.fullName) {
    user.shortName = getShortName(patch.fullName);
    user.avatarInitials = getInitials(patch.fullName);
  }
  if (user.internId) {
    const intern = db.interns.find((i) => i.id === user.internId);
    if (intern) {
      if (patch.fullName) intern.fullName = patch.fullName;
      if (patch.phone) intern.phone = patch.phone;
      if (patch.email) intern.email = patch.email;
    }
  }
  if (user.mentorId) {
    const mentor = db.mentors.find((m) => m.id === user.mentorId);
    if (mentor) {
      if (patch.fullName) {
        mentor.fullName = patch.fullName;
        mentor.shortName = getShortName(patch.fullName);
      }
      if (patch.phone) mentor.phone = patch.phone;
      if (patch.position) mentor.position = patch.position;
      if (patch.department) mentor.department = patch.department;
    }
  }
  return user;
}
