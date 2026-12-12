import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/context/AuthContext";
import { AppSettingsProvider } from "@/context/AppSettingsContext";
import { NotificationProvider } from "@/context/NotificationContext";
import { AppRoutes } from "@/App";
import { apiClient, setApiSimulationMode } from "@/api/client";
import { resetLocalDb } from "@/api/practiceEngine";
import { MENTOR_EVALUATION_CRITERIA } from "@/types/domain";

function renderApp(initialEntries = ["/login"]) {
  return render(
    <TooltipProvider>
      <AppSettingsProvider>
        <AuthProvider>
          <NotificationProvider>
            <MemoryRouter initialEntries={initialEntries}>
              <AppRoutes />
            </MemoryRouter>
          </NotificationProvider>
        </AuthProvider>
      </AppSettingsProvider>
    </TooltipProvider>
  );
}

describe("Портал «ПроДвижение» — функциональное тестирование (ПР №1 + ПР №2)", () => {
  beforeEach(() => {
    localStorage.clear();
    setApiSimulationMode("normal");
    resetLocalDb();
  });

  it("1. Валидация формы авторизации и вход под ролью Практиканта", async () => {
    const user = userEvent.setup();
    renderApp(["/login"]);

    // Submit empty form -> validation alerts
    await user.click(screen.getByRole("button", { name: /^Войти$/i }));
    expect(await screen.findByText("Введите электронную почту")).toBeInTheDocument();
    expect(screen.getByText("Введите пароль")).toBeInTheDocument();

    // Wrong credentials -> server error
    await user.type(screen.getByPlaceholderText("Почта"), "wrong@consist-os.ru");
    await user.type(screen.getByPlaceholderText("Пароль"), "123456");
    await user.click(screen.getByRole("button", { name: /^Войти$/i }));
    expect(await screen.findByText(/Неверная электронная почта или пароль/i)).toBeInTheDocument();

    // Valid intern login -> redirects to /practice (Stage 2 for Komarova)
    await user.clear(screen.getByPlaceholderText("Почта"));
    await user.clear(screen.getByPlaceholderText("Пароль"));
    await user.type(screen.getByPlaceholderText("Почта"), "komarova@edu.mirea.ru");
    await user.type(screen.getByPlaceholderText("Пароль"), "Intern2026!");
    await user.click(screen.getByRole("button", { name: /^Войти$/i }));

    expect(await screen.findByText("Согласование плана практики")).toBeInTheDocument();
    expect(screen.getByTestId("practice-timeline")).toBeInTheDocument();
    expect(screen.getByTestId("approval-history")).toBeInTheDocument();
  });

  it("2. Маршрутизация и работа под ролью Кадрового администратора + CRUD практикантов", async () => {
    const user = userEvent.setup();
    renderApp(["/login"]);

    await user.type(screen.getByPlaceholderText("Почта"), "hr@consist-os.ru");
    await user.type(screen.getByPlaceholderText("Пароль"), "Admin2026!");
    await user.click(screen.getByRole("button", { name: /^Войти$/i }));

    // Lands on HR dashboard
    expect(await screen.findByText(/С возвращением, Светлана/i)).toBeInTheDocument();

    // Navigate to Interns list via sidebar
    await user.click(screen.getByRole("link", { name: /Практиканты/i }));
    expect(await screen.findByRole("heading", { name: "Практиканты" })).toBeInTheDocument();

    // Search empty state
    const searchInput = screen.getByPlaceholderText("Иванов Иван Иванович");
    await user.type(searchInput, "НесуществующийСтудент999");
    expect(await screen.findByTestId("empty-state")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Сбросить фильтры/i }));
    expect(await screen.findAllByText("Комарова Елена Сергеевна")).not.toHaveLength(0);
  });

  it("3. Обработка состояния ошибки REST API (error state) и восстановление по Retry", async () => {
    const user = userEvent.setup();
    const account = await apiClient.login("komarova@edu.mirea.ru", "Intern2026!");
    localStorage.setItem("prodvizhenie_auth_user_v1", JSON.stringify(account));

    // Simulate API failure
    setApiSimulationMode("error");
    renderApp(["/practice"]);

    expect(await screen.findByTestId("error-state")).toBeInTheDocument();
    expect(screen.getByText(/Сервер временно недоступен/i)).toBeInTheDocument();

    // Recover API and click Retry
    setApiSimulationMode("normal");
    await user.click(screen.getByRole("button", { name: /Повторить запрос/i }));

    await waitFor(() => {
      expect(screen.getByText("Согласование плана практики")).toBeInTheDocument();
    });
  });

  it("4. Сквозная бизнес-логика REST API: Этапы 1 → 2 → 3 → 4 → 5 → 6 и CRUD документов", async () => {
    // CRUD intern
    const created = await apiClient.createIntern({
      fullName: "Тестов Иван Петрович",
      email: "testov@edu.mirea.ru",
      university: "РТУ МИРЭА",
    });
    expect(created.id).toBeTruthy();

    // Upload Stage 1 required documents & advance to Stage 2
    await apiClient.uploadDocument(created.id, {
      category: "task",
      name: "Задание.docx",
      size: "100 KB",
      uploadedBy: "intern",
    });
    let updated = await apiClient.performPracticeAction(created.id, {
      type: "save_stage1",
      actorName: "Тестов И. П.",
      actorRole: "intern",
    });
    expect(updated.practice.currentStage).toBe(2);

    // Stage 2: upload plan -> submit -> mentor revises -> mentor approves -> stage 3
    const plan = await apiClient.uploadDocument(created.id, {
      category: "plan",
      name: "ИПП_Тестов.docx",
      size: "120 KB",
      uploadedBy: "intern",
    });
    await apiClient.performPracticeAction(created.id, {
      type: "submit_plan",
      actorName: "Тестов И. П.",
      actorRole: "intern",
    });
    updated = await apiClient.performPracticeAction(created.id, {
      type: "review_documents",
      docIds: [plan.id],
      decision: "revision",
      comment: "Добавить даты",
      actorName: "Афанасьева М. А.",
      actorRole: "mentor",
    });
    expect(updated.practice.documents.find((d) => d.id === plan.id)?.status).toBe("revision_required");

    await apiClient.performPracticeAction(created.id, {
      type: "review_documents",
      docIds: [plan.id],
      decision: "approve",
      actorName: "Афанасьева М. А.",
      actorRole: "mentor",
    });
    updated = await apiClient.performPracticeAction(created.id, {
      type: "change_stage",
      targetStage: 3,
      actorName: "Афанасьева М. А.",
      actorRole: "mentor",
    });
    expect(updated.practice.currentStage).toBe(3);

    // Stage 3 -> 4
    const rep = await apiClient.uploadDocument(created.id, {
      category: "report",
      name: "Отчет.pdf",
      size: "500 KB",
      uploadedBy: "intern",
    });
    await apiClient.performPracticeAction(created.id, {
      type: "submit_reports",
      actorName: "Тестов И. П.",
      actorRole: "intern",
    });
    await apiClient.performPracticeAction(created.id, {
      type: "review_documents",
      docIds: [rep.id],
      decision: "approve",
      actorName: "Афанасьева М. А.",
      actorRole: "mentor",
    });
    updated = await apiClient.performPracticeAction(created.id, {
      type: "change_stage",
      targetStage: 4,
      actorName: "Афанасьева М. А.",
      actorRole: "mentor",
    });
    expect(updated.practice.currentStage).toBe(4);

    // Stage 4: both mentor (10 criteria) and intern submit -> auto-advance to Stage 5
    const scores: Record<string, number> = {};
    MENTOR_EVALUATION_CRITERIA.forEach((c) => {
      scores[c.key] = 5;
    });
    await apiClient.performPracticeAction(created.id, {
      type: "submit_mentor_evaluation",
      evaluation: {
        mainTasks: "Разработка UI",
        scores,
        additionalComments: "Отличная работа",
        recommendations: ["Заключение трудового договора после окончания ВУЗа/ССУЗа"],
      },
      actorName: "Афанасьева М. А.",
      actorRole: "mentor",
    });
    updated = await apiClient.performPracticeAction(created.id, {
      type: "submit_intern_feedback",
      feedback: {
        mainTasks: "Разработка UI",
        knowledgeLevel: 5,
        skillsLevel: 5,
        materialClarity: 5,
        communicationSatisfaction: 5,
        practicalSkills: "React",
        likedMost: "Команда",
        improvements: "Нет",
        planToReturn: "Да",
      },
      actorName: "Тестов И. П.",
      actorRole: "intern",
    });
    expect(updated.practice.currentStage).toBe(5);
    expect(updated.finalGrade).toBe(5);

    // Stage 5: HR returns to Stage 3, then completes to Stage 6 & sends signed ZIP
    updated = await apiClient.performPracticeAction(created.id, {
      type: "hr_return_to_stage3",
      comment: "Нужна подпись",
      actorName: "Волкова С. И.",
      actorRole: "hr",
    });
    expect(updated.practice.currentStage).toBe(3);

    updated = await apiClient.performPracticeAction(created.id, {
      type: "hr_complete_practice",
      actorName: "Волкова С. И.",
      actorRole: "hr",
    });
    expect(updated.practice.currentStage).toBe(6);
    expect(updated.practice.isFinished).toBe(true);

    await apiClient.uploadDocument(created.id, {
      category: "signed_archive",
      name: "Подписанный_комплект.zip",
      size: "1.2 MB",
      uploadedBy: "hr",
    });
    updated = await apiClient.performPracticeAction(created.id, {
      type: "hr_send_signed",
      actorName: "Волкова С. И.",
      actorRole: "hr",
    });
    expect(updated.practice.signedSent).toBe(true);

    // Delete intern
    await apiClient.deleteIntern(created.id);
    const list = await apiClient.getInterns();
    expect(list.some((i) => i.id === created.id)).toBe(false);
  });

  it("5. Автоматическая генерация кредов при загрузке резюме студента и вход по ним", async () => {
    const created = await apiClient.createIntern({
      fullName: "Сидоров Павел Андреевич",
      email: "sidorov@edu.mirea.ru",
      university: "РТУ МИРЭА",
      resumeFileName: "Резюме_Сидоров.pdf",
    });

    expect(created.userId).toBeTruthy();
    expect(created.generatedCredentials).toBeDefined();
    expect(created.generatedCredentials?.email).toBe("sidorov@edu.mirea.ru");
    expect(created.generatedCredentials?.password).toMatch(/^Intern-[A-Za-z0-9]{6}!$/);

    // Login using the generated credentials must succeed and map to the created intern
    const loggedIn = await apiClient.login(
      created.generatedCredentials!.email,
      created.generatedCredentials!.password
    );
    expect(loggedIn.role).toBe("intern");
    expect(loggedIn.internId).toBe(created.id);
    expect(loggedIn.fullName).toBe("Сидоров Павел Андреевич");
  });
});
