import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.join(__dirname, "db.json");
const CREDENTIALS_MD_PATH = path.resolve(__dirname, "..", "CREDENTIALS.md");
const PORT = Number(process.env.API_PORT || 3001);

const AVATAR_COLORS = ["#155dfc", "#2563eb", "#6366f1", "#0ea5e9", "#00a63e", "#7c3aed"];

function generateStudentPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `Intern-${suffix}!`;
}

function appendCredentialsToMarkdown({ createdAt, roleLabel, fullName, email, password, resumeFileName }) {
  try {
    const sectionHeader = "## 4. Автоматически сформированные учётные записи (загруженные резюме)";
    const tableHeader =
      "| Дата создания | Роль | ФИО | Электронная почта (Логин) | Пароль | Резюме |\n" +
      "| :--- | :--- | :--- | :--- | :--- | :--- |";
    const safeCell = (val) => String(val ?? "").replace(/\|/g, "/").replace(/\r?\n/g, " ");
    const newRow = `| ${safeCell(createdAt)} | **${safeCell(roleLabel)}** | ${safeCell(
      fullName
    )} | \`${safeCell(email)}\` | \`${safeCell(password)}\` | ${safeCell(resumeFileName)} |`;

    let content = fs.existsSync(CREDENTIALS_MD_PATH)
      ? fs.readFileSync(CREDENTIALS_MD_PATH, "utf-8")
      : "# Учётные данные пользователей портала «ПроДвижение»\n";

    if (!content.includes(sectionHeader)) {
      content = `${content.trimEnd()}\n\n---\n\n${sectionHeader}\n\n${tableHeader}\n${newRow}\n`;
    } else {
      // Remove empty placeholder row if present
      content = content.replace(/\|\s*_Пока не добавлено_\s*\|[^\n]*\n?/g, "");
      content = `${content.trimEnd()}\n${newRow}\n`;
    }

    fs.writeFileSync(CREDENTIALS_MD_PATH, content, "utf-8");
    return true;
  } catch (err) {
    console.error("[ProDvizhenie REST API] Failed to write CREDENTIALS.md:", err);
    return false;
  }
}

function nowStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

function shortNowStr() {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
}

function uid(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function getInitials(fullName) {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return fullName.slice(0, 2).toUpperCase() || "ПД";
}

function getShortName(fullName) {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length >= 3) return `${parts[0]} ${parts[1][0]}. ${parts[2][0]}.`;
  if (parts.length === 2) return `${parts[0]} ${parts[1][0]}.`;
  return fullName;
}

function calcGrade(avg) {
  if (avg >= 4.5) return 5;
  if (avg >= 3.5) return 4;
  if (avg >= 2.5) return 3;
  return 2;
}

const SEED_PATH = path.join(__dirname, "seed.json");

function loadDb() {
  if (!fs.existsSync(DB_PATH)) {
    if (fs.existsSync(SEED_PATH)) {
      fs.copyFileSync(SEED_PATH, DB_PATH);
    } else {
      throw new Error("Missing server/seed.json");
    }
  }
  return JSON.parse(fs.readFileSync(DB_PATH, "utf-8"));
}

function saveDb(db) {
  fs.writeFileSync(DB_PATH, JSON.stringify(db, null, 2), "utf-8");
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "x-prodvizhenie-api": "1",
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 5_000_000) reject(new Error("Payload too large"));
    });
    req.on("end", () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON"));
      }
    });
    req.on("error", reject);
  });
}

function pushEvent(intern, ev) {
  intern.practice.history.push({ id: uid("ev"), timestamp: nowStr(), ...ev });
}

function pushNotification(db, notif) {
  db.notifications.unshift({ id: uid("n"), timestamp: shortNowStr(), read: false, ...notif });
}

function handlePracticeAction(db, internId, action) {
  const intern = db.interns.find((i) => i.id === internId);
  if (!intern) return { error: "Практикант не найден", status: 404 };
  const mentor = db.mentors.find((m) => m.id === intern.mentorId);

  switch (action.type) {
    case "save_stage1": {
      intern.practice.stage1Saved = true;
      if (intern.practice.currentStage === 1) intern.practice.currentStage = 2;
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
          description: `${intern.fullName} перешёл(ла) к Этапу 2 «Согласование плана практики».`,
          type: "info",
          link: `/interns/${intern.id}?tab=practice`,
        });
      }
      break;
    }
    case "submit_plan": {
      const plans = intern.practice.documents.filter((d) => d.category === "plan");
      if (plans.length === 0) return { error: "Прикрепите файл ИПП", status: 400 };
      plans.forEach((d) => {
        d.status = "pending_review";
        d.comment = undefined;
      });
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
          description: `${intern.fullName} направил(а) индивидуальный план практики.`,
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
      if (reports.length === 0) return { error: "Нет документов для отправки", status: 400 };
      reports.forEach((d) => {
        d.status = "pending_review";
        d.comment = undefined;
      });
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
          description: `${intern.fullName} отправил(а) отчётные документы.`,
          type: "info",
          link: `/interns/${intern.id}?tab=practice`,
        });
      }
      break;
    }
    case "review_documents": {
      const docs = intern.practice.documents.filter((d) => action.docIds.includes(d.id));
      if (docs.length === 0) return { error: "Выберите документы", status: 400 };
      const stage = intern.practice.currentStage;
      docs.forEach((d) => {
        d.status = action.decision === "approve" ? "approved" : "revision_required";
        d.comment = action.decision === "revision" ? action.comment : undefined;
      });
      const names = docs.map((d) => d.name).join(", ");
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
            description: `${action.actorName} согласовал(а): ${names}.`,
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
      const prev = intern.practice.currentStage;
      intern.practice.currentStage = action.targetStage;
      const forward = action.targetStage > prev;
      pushEvent(intern, {
        actorRole: action.actorRole,
        actorName: action.actorName,
        title: forward
          ? `Наставник перевёл практику на этап ${action.targetStage}`
          : `Наставник вернул практику на этап ${action.targetStage}`,
        type: forward ? "success" : "revision",
        comment: action.comment,
        stage: action.targetStage,
      });
      if (intern.userId) {
        pushNotification(db, {
          targetRole: "intern",
          targetUserId: intern.userId,
          title: forward ? `Переход на Этап ${action.targetStage}` : `Возврат на Этап ${action.targetStage}`,
          description: action.comment || `${action.actorName} изменил(а) этап практики.`,
          type: forward ? "success" : "warning",
          link: "/practice",
        });
      }
      break;
    }
    case "submit_intern_feedback": {
      intern.practice.internFeedback = { ...action.feedback, submitted: true, submittedAt: nowStr() };
      pushEvent(intern, {
        actorRole: "intern",
        actorName: action.actorName,
        title: "Практикант заполнил анкету обратной связи",
        type: "success",
        stage: 4,
      });
      if (mentor) {
        const avgR = Math.round(
          (action.feedback.knowledgeLevel +
            action.feedback.skillsLevel +
            action.feedback.materialClarity +
            action.feedback.communicationSatisfaction) /
            4
        );
        mentor.reviews.unshift({
          id: uid("rev"),
          internShortName: getShortName(intern.fullName),
          internInitials: getInitials(intern.fullName),
          date: nowStr(),
          rating: avgR,
          comment: action.feedback.likedMost,
        });
        mentor.reviewsCount = mentor.reviews.length;
        mentor.rating = Number(
          (mentor.reviews.reduce((a, r) => a + r.rating, 0) / mentor.reviews.length).toFixed(1)
        );
      }
      if (intern.practice.mentorEvaluation.submitted) {
        intern.practice.currentStage = 5;
        pushEvent(intern, {
          actorRole: "intern",
          actorName: action.actorName,
          title: "Практика переведена на этап 5 (проверка Кадрового администратора)",
          type: "success",
          stage: 5,
        });
        pushNotification(db, {
          targetRole: "hr",
          title: "Практика готова к завершению",
          description: `${intern.fullName} и наставник завершили оценку.`,
          type: "success",
          link: `/interns/${intern.id}?tab=practice`,
        });
      }
      break;
    }
    case "submit_mentor_evaluation": {
      const vals = Object.values(action.evaluation.scores || {});
      const avg = vals.length ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)) : 0;
      const grade = calcGrade(avg);
      intern.practice.mentorEvaluation = {
        ...action.evaluation,
        submitted: true,
        submittedAt: nowStr(),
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
          title: "Практика переведена на этап 5 (проверка Кадрового администратора)",
          type: "success",
          stage: 5,
        });
        pushNotification(db, {
          targetRole: "hr",
          title: "Практика готова к завершению",
          description: `${intern.fullName}: итоговая оценка ${grade}.`,
          type: "success",
          link: `/interns/${intern.id}?tab=practice`,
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
          description: "Итоговая оценка и пакет документов утверждены Кадровым администратором.",
          type: "success",
          link: "/practice",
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
          title: "Требуются доработки в практике",
          description: action.comment,
          type: "error",
          link: "/practice",
        });
      }
      if (mentor?.userId) {
        pushNotification(db, {
          targetRole: "mentor",
          targetUserId: mentor.userId,
          title: "Практика возвращена на доработку",
          description: `${intern.fullName}: ${action.comment}`,
          type: "warning",
          link: `/interns/${intern.id}?tab=practice`,
        });
      }
      break;
    }
    case "hr_send_signed": {
      const signed = intern.practice.documents.filter((d) => d.category === "signed_archive");
      if (!signed.length) return { error: "Прикрепите ZIP-архив", status: 400 };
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
          title: "Подписанные документы доступны",
          description: "Архив подписанных документов доступен для скачивания в разделе «Практика».",
          type: "success",
          link: "/practice",
        });
      }
      break;
    }
  }
  return { intern };
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "x-prodvizhenie-api": "1",
    });
    return res.end();
  }

  try {
    const url = new URL(req.url || "/", `http://localhost:${PORT}`);
    const pathname = url.pathname;
    const method = req.method || "GET";

    if (method === "GET" && pathname === "/api/health") {
      return sendJson(res, 200, { status: "ok", service: "prodvizhenie-api" });
    }

    const db = loadDb();

    if (method === "POST" && pathname === "/api/reset") {
      if (fs.existsSync(SEED_PATH)) fs.copyFileSync(SEED_PATH, DB_PATH);
      return sendJson(res, 200, { ok: true });
    }

    if (method === "POST" && pathname === "/api/auth/login") {
      const body = await readBody(req);
      const user = db.users.find(
        (u) =>
          u.email.toLowerCase() === String(body.email || "").trim().toLowerCase() &&
          u.password === body.password
      );
      if (!user) return sendJson(res, 401, { error: "Неверная электронная почта или пароль" });
      return sendJson(res, 200, user);
    }

    const userMatch = pathname.match(/^\/api\/users\/([^/]+)$/);
    if (method === "PATCH" && userMatch) {
      const body = await readBody(req);
      const user = db.users.find((u) => u.id === userMatch[1]);
      if (!user) return sendJson(res, 404, { error: "Пользователь не найден" });
      Object.assign(user, body);
      if (body.fullName) {
        user.shortName = getShortName(body.fullName);
        user.avatarInitials = getInitials(body.fullName);
      }
      saveDb(db);
      return sendJson(res, 200, user);
    }

    // Interns
    if (method === "GET" && pathname === "/api/interns") {
      return sendJson(res, 200, db.interns);
    }

    if (method === "POST" && pathname === "/api/interns") {
      const body = await readBody(req);
      const cleanFullName = String(body.fullName || "").trim();
      const cleanEmail = String(body.email || "").trim().toLowerCase();

      if (!cleanFullName || !cleanEmail) {
        return sendJson(res, 400, { error: "Укажите ФИО и электронную почту студента" });
      }
      if (db.users.some((u) => u.email.toLowerCase() === cleanEmail)) {
        return sendJson(res, 409, { error: "Пользователь с такой электронной почтой уже существует" });
      }

      const internId = uid("i");
      const userId = uid("u-intern");
      const password = generateStudentPassword();
      const createdAt = shortNowStr();
      const resumeFileName =
        body.resumeFileName || `Резюме_${cleanFullName.split(" ")[0] || "student"}.pdf`;

      const userAccount = {
        id: userId,
        email: cleanEmail,
        password,
        role: "intern",
        internId,
        fullName: cleanFullName,
        shortName: getShortName(cleanFullName),
        gender: body.gender || "М",
        phone: body.phone || "+7 (900) 000-00-00",
        avatarInitials: getInitials(cleanFullName),
        avatarColor: AVATAR_COLORS[db.users.length % AVATAR_COLORS.length],
        mustChangePassword: true,
        branch: body.branch || "Центральный офис",
      };
      db.users.push(userAccount);

      const savedToFile = appendCredentialsToMarkdown({
        createdAt,
        roleLabel: "Практикант (Этап 1)",
        fullName: cleanFullName,
        email: cleanEmail,
        password,
        resumeFileName,
      });

      const intern = {
        id: internId,
        userId,
        generatedCredentials: {
          email: cleanEmail,
          password,
          savedToFile,
          createdAt,
        },
        fullName: cleanFullName,
        email: cleanEmail,
        phone: body.phone || "+7 (900) 000-00-00",
        gender: body.gender || "М",
        status: body.status || "pending_match",
        mentorId: body.mentorId,
        mentorName: body.mentorName,
        university: body.university || "РТУ МИРЭА",
        city: body.city || "Москва",
        branch: body.branch || "Центральный офис",
        directionCode: body.directionCode || "09.03.01",
        department: body.department || "ИПТИП",
        degree: body.degree || "Бакалавриат",
        course: Number(body.course || 3),
        gpa: Number(body.gpa || 4.5),
        skills: Array.isArray(body.skills) && body.skills.length ? body.skills : ["Frontend"],
        experience: body.experience || "Учебные проекты.",
        practiceType: body.practiceType || "Производственная",
        practiceFormat: body.practiceFormat || "Очная",
        hasTargetContract: Boolean(body.hasTargetContract),
        orderNumber: body.orderNumber || "—",
        periodStart: body.periodStart || "01.08.2026",
        periodEnd: body.periodEnd || "28.08.2026",
        resumeFileName,
        practice: {
          currentStage: 1,
          isFinished: false,
          stage1Saved: false,
          documents: [
            {
              id: uid("doc"),
              category: "resume",
              name: resumeFileName,
              size: body.resumeSize || "210 KB",
              uploadedAt: nowStr(),
              uploadedBy: "hr",
              status: "uploaded",
            },
          ],
          history: [
            {
              id: uid("ev"),
              timestamp: nowStr(),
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
      saveDb(db);
      return sendJson(res, 201, intern);
    }

    const internActionMatch = pathname.match(/^\/api\/interns\/([^/]+)\/practice\/action$/);
    if (method === "POST" && internActionMatch) {
      const body = await readBody(req);
      const result = handlePracticeAction(db, internActionMatch[1], body);
      if (result.error) return sendJson(res, result.status || 400, { error: result.error });
      saveDb(db);
      return sendJson(res, 200, result.intern);
    }

    const internDocsMatch = pathname.match(/^\/api\/interns\/([^/]+)\/documents$/);
    if (method === "POST" && internDocsMatch) {
      const body = await readBody(req);
      const intern = db.interns.find((i) => i.id === internDocsMatch[1]);
      if (!intern) return sendJson(res, 404, { error: "Практикант не найден" });
      if (body.replaceDocId) {
        const existing = intern.practice.documents.find((d) => d.id === body.replaceDocId);
        if (existing) {
          existing.name = body.name;
          existing.size = body.size;
          existing.uploadedAt = nowStr();
          existing.status = "uploaded";
          existing.comment = undefined;
          saveDb(db);
          return sendJson(res, 200, existing);
        }
      }
      const single = ["task", "review_form", "diary", "report_form", "plan", "timesheet", "signed_archive"];
      if (single.includes(body.category)) {
        intern.practice.documents = intern.practice.documents.filter((d) => d.category !== body.category);
      }
      const doc = {
        id: uid("doc"),
        category: body.category,
        name: body.name,
        size: body.size,
        uploadedAt: nowStr(),
        uploadedBy: body.uploadedBy || "intern",
        status: "uploaded",
      };
      intern.practice.documents.push(doc);
      saveDb(db);
      return sendJson(res, 201, doc);
    }

    const internDocDeleteMatch = pathname.match(/^\/api\/interns\/([^/]+)\/documents\/([^/]+)$/);
    if (method === "DELETE" && internDocDeleteMatch) {
      const intern = db.interns.find((i) => i.id === internDocDeleteMatch[1]);
      if (!intern) return sendJson(res, 404, { error: "Практикант не найден" });
      intern.practice.documents = intern.practice.documents.filter((d) => d.id !== internDocDeleteMatch[2]);
      saveDb(db);
      return sendJson(res, 200, { deleted: true });
    }

    const internIdMatch = pathname.match(/^\/api\/interns\/([^/]+)$/);
    if (internIdMatch) {
      const id = internIdMatch[1];
      if (method === "GET") {
        const found = db.interns.find((i) => i.id === id);
        if (!found) return sendJson(res, 404, { error: "Практикант не найден" });
        return sendJson(res, 200, found);
      }
      if (method === "PATCH") {
        const body = await readBody(req);
        const found = db.interns.find((i) => i.id === id);
        if (!found) return sendJson(res, 404, { error: "Практикант не найден" });
        Object.assign(found, body);
        saveDb(db);
        return sendJson(res, 200, found);
      }
      if (method === "DELETE") {
        db.interns = db.interns.filter((i) => i.id !== id);
        saveDb(db);
        return sendJson(res, 200, { deleted: true });
      }
    }

    // Mentors
    if (method === "GET" && pathname === "/api/mentors") {
      return sendJson(res, 200, db.mentors);
    }
    if (method === "POST" && pathname === "/api/mentors") {
      const body = await readBody(req);
      const mentor = {
        id: uid("m"),
        fullName: String(body.fullName || "").trim(),
        shortName: getShortName(String(body.fullName || "").trim()),
        email: String(body.email || "").trim(),
        phone: body.phone || "+7 (900) 111-22-33",
        gender: body.gender || "М",
        status: body.status || "pending_registration",
        rating: null,
        reviewsCount: 0,
        reviews: [],
        skills: Array.isArray(body.skills) && body.skills.length ? body.skills : ["Frontend"],
        position: body.position || "Ведущий специалист",
        department: body.department || "Департамент цифровых продуктов",
        branch: body.branch || "Центральный офис",
        maxInterns: Number(body.maxInterns || 4),
      };
      db.mentors.unshift(mentor);
      saveDb(db);
      return sendJson(res, 201, mentor);
    }
    const mentorIdMatch = pathname.match(/^\/api\/mentors\/([^/]+)$/);
    if (mentorIdMatch) {
      const id = mentorIdMatch[1];
      if (method === "PATCH") {
        const body = await readBody(req);
        const m = db.mentors.find((x) => x.id === id);
        if (!m) return sendJson(res, 404, { error: "Наставник не найден" });
        Object.assign(m, body);
        saveDb(db);
        return sendJson(res, 200, m);
      }
      if (method === "DELETE") {
        db.mentors = db.mentors.filter((x) => x.id !== id);
        saveDb(db);
        return sendJson(res, 200, { deleted: true });
      }
    }

    // Notifications
    if (method === "GET" && pathname === "/api/notifications") {
      const role = url.searchParams.get("role");
      const userId = url.searchParams.get("userId");
      const list = db.notifications.filter(
        (n) =>
          (!role || n.targetRole === "all" || n.targetRole === role) &&
          (!n.targetUserId || n.targetUserId === userId)
      );
      return sendJson(res, 200, list);
    }
    const notifReadMatch = pathname.match(/^\/api\/notifications\/([^/]+)\/read$/);
    if (method === "PATCH" && notifReadMatch) {
      const n = db.notifications.find((x) => x.id === notifReadMatch[1]);
      if (n) n.read = true;
      saveDb(db);
      return sendJson(res, 200, { ok: true });
    }
    if (method === "POST" && pathname === "/api/notifications/read-all") {
      const body = await readBody(req);
      db.notifications.forEach((n) => {
        if (
          (n.targetRole === "all" || n.targetRole === body.role) &&
          (!n.targetUserId || n.targetUserId === body.userId)
        ) {
          n.read = true;
        }
      });
      saveDb(db);
      return sendJson(res, 200, { ok: true });
    }

    // Support tickets
    if (method === "GET" && pathname === "/api/support") {
      return sendJson(res, 200, db.tickets);
    }
    if (method === "POST" && pathname === "/api/support") {
      const body = await readBody(req);
      const ticket = { id: uid("t"), createdAt: shortNowStr(), status: "open", ...body };
      db.tickets.unshift(ticket);
      saveDb(db);
      return sendJson(res, 201, ticket);
    }
    const ticketMatch = pathname.match(/^\/api\/support\/([^/]+)$/);
    if (method === "PATCH" && ticketMatch) {
      const body = await readBody(req);
      const t = db.tickets.find((x) => x.id === ticketMatch[1]);
      if (!t) return sendJson(res, 404, { error: "Обращение не найдено" });
      Object.assign(t, body);
      saveDb(db);
      return sendJson(res, 200, t);
    }

    // Dictionaries
    if (method === "GET" && pathname === "/api/dictionaries") {
      return sendJson(res, 200, db.dictionaries);
    }
    if (method === "POST" && pathname === "/api/dictionaries") {
      const body = await readBody(req);
      const item = { id: uid("d"), ...body };
      db.dictionaries.unshift(item);
      saveDb(db);
      return sendJson(res, 201, item);
    }
    const dictMatch = pathname.match(/^\/api\/dictionaries\/([^/]+)$/);
    if (method === "DELETE" && dictMatch) {
      db.dictionaries = db.dictionaries.filter((x) => x.id !== dictMatch[1]);
      saveDb(db);
      return sendJson(res, 200, { deleted: true });
    }

    // Vacancies
    if (method === "GET" && pathname === "/api/vacancies") {
      return sendJson(res, 200, db.vacancies);
    }
    if (method === "POST" && pathname === "/api/vacancies") {
      const body = await readBody(req);
      const item = { id: uid("v"), ...body };
      db.vacancies.unshift(item);
      saveDb(db);
      return sendJson(res, 201, item);
    }
    const vacMatch = pathname.match(/^\/api\/vacancies\/([^/]+)$/);
    if (vacMatch) {
      if (method === "PATCH") {
        const body = await readBody(req);
        const v = db.vacancies.find((x) => x.id === vacMatch[1]);
        if (!v) return sendJson(res, 404, { error: "Вакансия не найдена" });
        Object.assign(v, body);
        saveDb(db);
        return sendJson(res, 200, v);
      }
      if (method === "DELETE") {
        db.vacancies = db.vacancies.filter((x) => x.id !== vacMatch[1]);
        saveDb(db);
        return sendJson(res, 200, { deleted: true });
      }
    }

    return sendJson(res, 404, { error: "Маршрут не найден" });
  } catch (err) {
    return sendJson(res, 500, { error: err instanceof Error ? err.message : "Внутренняя ошибка сервера" });
  }
});

server.listen(PORT, () => {
  console.log(`[ProDvizhenie REST API] running on http://localhost:${PORT}`);
});
