export type UserRole = "intern" | "mentor" | "hr";

export type InternStatus =
  | "pending_match"      // Ожидает подбор
  | "pending_approval"   // На согласовании
  | "approved"           // Согласован (ожидает регистрации)
  | "registering"        // На регистрации
  | "in_progress"        // Проходит практику
  | "completed"          // Завершил практику
  | "rejected";          // Отклонен

export type MentorStatus = "active" | "pending_registration";

export type DocCategory =
  | "task"               // Задание на практику (Этап 1)
  | "review_form"        // Форма отзыва-характеристики (Этап 1)
  | "diary"              // Дневник практики (Этап 1)
  | "report_form"        // Форма отчета (Этап 1)
  | "other_uni"          // Прочие документы ВУЗа (Этап 1, до 4 шт)
  | "plan"               // Индивидуальный план практики ИПП (Этап 2)
  | "report"             // Отчетные документы (Этап 3, до 10 шт)
  | "timesheet"          // Лист учета трудозатрат (Этап 4)
  | "hr_extra"           // Прочие документы (Этап 5, Кадровый админ)
  | "signed_archive"     // Подписанный комплект ZIP (Этап 6)
  | "resume";            // Резюме

export type DocStatus = "uploaded" | "pending_review" | "approved" | "revision_required";

export interface UserAccount {
  id: string;
  email: string;
  password: string;
  role: UserRole;
  fullName: string;
  shortName: string;
  gender: "М" | "Ж";
  phone: string;
  avatarInitials: string;
  avatarColor: string;
  mustChangePassword?: boolean;
  internId?: string;
  mentorId?: string;
  position?: string;
  department?: string;
  branch?: string;
}

export interface PracticeDocument {
  id: string;
  category: DocCategory;
  name: string;
  size: string;
  uploadedAt: string;
  uploadedBy: UserRole;
  status: DocStatus;
  comment?: string;
  contentPreview?: string;
}

export interface ApprovalEvent {
  id: string;
  timestamp: string;
  actorRole: UserRole;
  actorName: string;
  title: string;
  type: "success" | "info" | "revision" | "neutral";
  comment?: string;
  stage: number;
}

export interface MentorCriterionScore {
  key: string;
  label: string;
  score: number; // 1..5
}

export interface MentorEvaluation {
  submitted: boolean;
  submittedAt?: string;
  mainTasks: string;
  scores: Record<string, number>;
  averageScore: number;
  finalGrade: number; // 2..5
  additionalComments: string;
  recommendations: string[];
}

export interface InternFeedback {
  submitted: boolean;
  submittedAt?: string;
  mainTasks: string;
  knowledgeLevel: number;
  skillsLevel: number;
  materialClarity: number;
  communicationSatisfaction: number;
  practicalSkills: string;
  likedMost: string;
  improvements: string;
  planToReturn: string;
}

export interface PracticeState {
  currentStage: 1 | 2 | 3 | 4 | 5 | 6;
  isFinished: boolean;
  stage1Saved: boolean;
  documents: PracticeDocument[];
  history: ApprovalEvent[];
  mentorEvaluation: MentorEvaluation;
  internFeedback: InternFeedback;
  signedSent: boolean;
}

export interface GeneratedCredentials {
  email: string;
  password: string;
  savedToFile?: boolean;
  createdAt: string;
}

export interface Intern {
  id: string;
  userId?: string;
  generatedCredentials?: GeneratedCredentials;
  fullName: string;
  email: string;
  phone: string;
  gender: "М" | "Ж";
  status: InternStatus;
  mentorId?: string;
  mentorName?: string;
  pendingMentorId?: string;
  university: string;
  city: string;
  branch: string;
  directionCode: string;
  department: string;
  degree: string;
  course: number;
  gpa: number;
  skills: string[];
  experience: string;
  practiceType: "Учебная" | "Производственная" | "Преддипломная";
  practiceFormat: "Очная" | "Гибридная" | "Дистанционная";
  hasTargetContract: boolean;
  orderNumber: string;
  periodStart: string;
  periodEnd: string;
  finalGrade?: number;
  resumeFileName?: string;
  rejectionReason?: string;
  practice: PracticeState;
}

export interface MentorReview {
  id: string;
  internShortName: string;
  internInitials: string;
  date: string;
  rating: number;
  comment?: string;
}

export interface Mentor {
  id: string;
  userId?: string;
  fullName: string;
  shortName: string;
  email: string;
  phone: string;
  gender: "М" | "Ж";
  status: MentorStatus;
  rating: number | null;
  reviewsCount: number;
  reviews: MentorReview[];
  skills: string[];
  position: string;
  department: string;
  branch: string;
  maxInterns: number;
}

export interface NotificationItem {
  id: string;
  targetRole: UserRole | "all";
  targetUserId?: string;
  title: string;
  description: string;
  timestamp: string;
  read: boolean;
  type: "info" | "success" | "warning" | "error";
  link?: string;
}

export interface SupportTicket {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  subject: string;
  category: "Техническая проблема" | "Вопрос по практике" | "Документы" | "Доступ и аккаунт";
  message: string;
  status: "open" | "in_progress" | "resolved";
  createdAt: string;
  reply?: string;
}

export interface DictionaryItem {
  id: string;
  type: "university" | "branch" | "skill";
  name: string;
  code?: string;
  city?: string;
}

export interface Vacancy {
  id: string;
  mentorId: string;
  title: string;
  department: string;
  branch: string;
  skills: string[];
  slots: number;
  filled: number;
  period: string;
  active: boolean;
}

export interface DatabaseState {
  users: UserAccount[];
  interns: Intern[];
  mentors: Mentor[];
  notifications: NotificationItem[];
  tickets: SupportTicket[];
  dictionaries: DictionaryItem[];
  vacancies: Vacancy[];
}

export const MENTOR_EVALUATION_CRITERIA: { key: string; label: string }[] = [
  { key: "theory", label: "Базовая теоретическая подготовка практиканта" },
  { key: "analytics", label: "Аналитические способности практиканта" },
  { key: "computer", label: "Компьютерная грамотность практиканта" },
  { key: "quality", label: "Качество выполненных работ практиканта" },
  { key: "deadlines", label: "Соблюдение сроков выполнения поставленных задач" },
  {
    key: "learning_drive",
    label: "Стремление перенимать опыт других работников, изучать новое за рамками повседневной работы",
  },
  { key: "knowledge_absorption", label: "Способность усваивать новые знания" },
  { key: "communication", label: "Навыки общения, коммуникабельность, вежливость" },
  { key: "teamwork", label: "Умение работать в команде" },
  { key: "safety", label: "Соблюдение требований безопасности и правил охраны труда" },
];

export const RECOMMENDATION_OPTIONS = [
  "Приглашение на производственную/преддипломную практику",
  "Заключение трудового договора после окончания ВУЗа/ССУЗа",
  "Взаимодействие нецелесообразно",
];

export function calculateGradeFromAverage(avg: number): { grade: number; label: string } {
  if (avg >= 4.5) return { grade: 5, label: "Отлично" };
  if (avg >= 3.5) return { grade: 4, label: "Хорошо" };
  if (avg >= 2.5) return { grade: 3, label: "Удовл." };
  return { grade: 2, label: "Неуд." };
}
