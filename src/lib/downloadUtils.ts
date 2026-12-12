import type { Intern } from "@/types/domain";

export function downloadSimulatedFile(fileName: string, content: string, mime = "text/plain;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function downloadCredentialsTxt(info: {
  fullName: string;
  email: string;
  password: string;
  resumeFileName?: string;
  createdAt?: string;
}) {
  const lines = [
    "Портал «ПроДвижение» (АО «Консист-ОС»)",
    "Учётные данные для входа студента (роль: Практикант)",
    "--------------------------------------------------",
    `ФИО:      ${info.fullName}`,
    `Логин:    ${info.email}`,
    `Пароль:   ${info.password}`,
    `Резюме:   ${info.resumeFileName || "—"}`,
    `Создано:  ${info.createdAt || new Date().toLocaleString("ru-RU")}`,
    "--------------------------------------------------",
    "Рекомендуется сменить временный пароль после первого входа в разделе «Мой профиль».",
    "",
  ];
  const lastName = info.fullName.trim().split(/\s+/)[0] || "student";
  downloadSimulatedFile(`Креды_${lastName}.txt`, lines.join("\r\n"));
}

export function exportInternsReportCsv(interns: Intern[], reportTitle = "Отчет_ПроДвижение") {
  const headers = [
    "ФИО",
    "Почта",
    "Статус",
    "Этап практики",
    "Наставник",
    "ВУЗ",
    "Код направления",
    "Филиал",
    "Тип практики",
    "Период",
    "Итоговая оценка",
  ];

  const statusLabels: Record<string, string> = {
    pending_match: "Ожидает подбор",
    pending_approval: "На согласовании",
    approved: "Согласован",
    registering: "На регистрации",
    in_progress: "Проходит практику",
    completed: "Завершил практику",
    rejected: "Отклонен",
  };

  const escapeCsv = (val: unknown) => {
    const s = String(val ?? "");
    return `"${s.replace(/"/g, '""')}"`;
  };

  const rows = interns.map((i) =>
    [
      i.fullName,
      i.email,
      statusLabels[i.status] || i.status,
      `Этап ${i.practice.currentStage}`,
      i.mentorName || "Не назначен",
      i.university,
      i.directionCode,
      i.branch,
      i.practiceType,
      `${i.periodStart} – ${i.periodEnd}`,
      i.finalGrade ?? "—",
    ]
      .map(escapeCsv)
      .join(";")
  );

  // UTF-8 BOM so Microsoft Excel opens Cyrillic cleanly
  const csv = "\uFEFF" + [headers.map(escapeCsv).join(";"), ...rows].join("\r\n");
  const dateTag = new Date().toISOString().slice(0, 10);
  downloadSimulatedFile(`${reportTitle}_${dateTag}.csv`, csv, "text/csv;charset=utf-8");
}
