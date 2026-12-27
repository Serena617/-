import {
  AppSettings,
  CreateStudentInput,
  KnowledgeStatus,
  LessonDiffPreview,
  LessonLog,
  NextLessonBrief,
  PaymentStatus,
  Student,
  TeachingPlan,
  WeeklyScheduleSlot,
} from '@/types';
import { applyDiffToStudent } from './diff';
import { generateId, roundDecimal } from './format';
import { INITIAL_MOCK_LESSON_LOGS, INITIAL_MOCK_STUDENTS } from './mockData';

const KEYS = {
  STUDENTS: 'tutor_pwa_students_v1',
  LOGS: 'tutor_pwa_logs_v1',
  SETTINGS: 'tutor_pwa_settings_v1',
  SEEDED: 'tutor_pwa_seeded_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  aiMode: 'mock',
  customBaseUrl: 'https://api.deepseek.com',
  customModel: 'deepseek-chat',
  customApiKey: '',
  githubRepo: 'Serena617/-',
  useGhMirror: true,
};

function clone<T>(data: T): T {
  return JSON.parse(JSON.stringify(data));
}

export function ensureSeeded(): void {
  if (typeof window === 'undefined') return;
  const seeded = localStorage.getItem(KEYS.SEEDED);
  const existing = localStorage.getItem(KEYS.STUDENTS);
  if (!seeded || !existing) {
    localStorage.setItem(KEYS.STUDENTS, JSON.stringify(clone(INITIAL_MOCK_STUDENTS)));
    localStorage.setItem(KEYS.LOGS, JSON.stringify(clone(INITIAL_MOCK_LESSON_LOGS)));
    localStorage.setItem(KEYS.SEEDED, '1');
  }
}

export function getStudents(): Student[] {
  if (typeof window === 'undefined') return [];
  ensureSeeded();
  try {
    const list = JSON.parse(localStorage.getItem(KEYS.STUDENTS) || '[]') as Student[];
    return [...list].sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  } catch {
    return clone(INITIAL_MOCK_STUDENTS);
  }
}

export function saveStudents(students: Student[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.STUDENTS, JSON.stringify(students));
}

export function getStudentById(id: string): Student | null {
  return getStudents().find((s) => s._id === id) || null;
}

export function getLessonLogs(): LessonLog[] {
  if (typeof window === 'undefined') return [];
  ensureSeeded();
  try {
    return JSON.parse(localStorage.getItem(KEYS.LOGS) || '[]') as LessonLog[];
  } catch {
    return clone(INITIAL_MOCK_LESSON_LOGS);
  }
}

export function saveLessonLogs(logs: LessonLog[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.LOGS, JSON.stringify(logs));
}

export function getLessonLogsByStudent(studentId: string): LessonLog[] {
  return getLessonLogs()
    .filter((l) => l.student_id === studentId)
    .sort((a, b) => b.lesson_number - a.lesson_number);
}

export function createStudent(input: CreateStudentInput): Student {
  const nowIso = new Date().toISOString();
  const initialNote = (input.initial_note || '').trim();
  const newStudent: Student = {
    _id: generateId('stu'),
    name: input.name.trim(),
    grade: input.grade.trim(),
    subject: input.subject.trim(),
    total_lessons: 0,
    total_hours: 0,
    hourly_rate: roundDecimal(Math.max(0, Number(input.hourly_rate) || 0), 2),
    default_lesson_hours: roundDecimal(
      Number(input.default_lesson_hours) > 0 ? Number(input.default_lesson_hours) : 2,
      2
    ),
    total_fee: 0,
    weekly_schedule: input.weekly_schedule ? [...input.weekly_schedule] : [],
    updated_at: nowIso,
    knowledge_nodes: [],
    learning_profile: {
      thinking_style: [],
      attention_pattern: '暂未沉淀，首次课后记录后由 AI 自动提炼',
      communication_tips: initialNote || '暂未沉淀，首次课后记录后由 AI 自动提炼',
    },
    next_lesson_brief: {
      warmup_review: ['首次试听/摸底：了解近期学校进度与薄弱章节'],
      new_topic_suggestion: `围绕${input.grade}${input.subject}当前重点做诊断性练习`,
      teaching_reminder: initialNote || '首次课先建立信任感，观察孩子审题习惯与节奏',
    },
    teaching_plan: {
      current_goal: `${input.grade}${input.subject}阶段稳步提分（可在档案页随时补充考试节点与单元计划）`,
      unit_roadmap: [],
      tutor_instructions: initialNote || '',
    },
  };
  const list = getStudents();
  list.unshift(newStudent);
  saveStudents(list);
  return newStudent;
}

/**
 * 支持为同一学生一次性勾选多个辅导学科，分别建立独立的学科成长档案
 */
export function createStudentsForSubjects(input: {
  name: string;
  grade: string;
  subjects: string[];
  hourly_rate: number;
  default_lesson_hours?: number;
  weekly_schedule?: WeeklyScheduleSlot[];
  initial_note?: string;
}): Student[] {
  const cleanSubjects = Array.from(
    new Set(input.subjects.map((s) => s.trim()).filter(Boolean))
  );
  const created: Student[] = [];
  // 逆序插入确保第一个选中的学科排在最前
  for (let i = cleanSubjects.length - 1; i >= 0; i -= 1) {
    const stu = createStudent({
      name: input.name,
      grade: input.grade,
      subject: cleanSubjects[i],
      hourly_rate: input.hourly_rate,
      default_lesson_hours: input.default_lesson_hours,
      weekly_schedule: input.weekly_schedule,
      initial_note: input.initial_note,
    });
    created.unshift(stu);
  }
  return created;
}

/**
 * 更新学生的固定每周课表
 */
export function updateStudentSchedule(
  studentId: string,
  slots: WeeklyScheduleSlot[]
): Student | null {
  const list = getStudents();
  const idx = list.findIndex((s) => s._id === studentId);
  if (idx === -1) return null;

  const cleaned = slots
    .filter((s) => s.weekday >= 1 && s.weekday <= 7 && /^\d{1,2}:\d{2}$/.test(s.time))
    .sort((a, b) => a.weekday - b.weekday || a.time.localeCompare(b.time));

  list[idx] = {
    ...list[idx],
    weekly_schedule: cleaned,
    updated_at: new Date().toISOString(),
  };
  saveStudents(list);
  return list[idx];
}

/**
 * 切换单次课的收款状态（已收款 <-> 待结算）
 */
export function toggleLessonPaymentStatus(logId: string): LessonLog | null {
  const logs = getLessonLogs();
  const idx = logs.findIndex((l) => l._id === logId);
  if (idx === -1) return null;

  const current: PaymentStatus = logs[idx].payment_status === 'paid' ? 'paid' : 'unpaid';
  const next: PaymentStatus = current === 'paid' ? 'unpaid' : 'paid';
  logs[idx] = {
    ...logs[idx],
    payment_status: next,
    paid_at: next === 'paid' ? new Date().toISOString() : undefined,
  };
  saveLessonLogs(logs);
  return logs[idx];
}

/**
 * 批量将某月或某学生的待结算课次一键标为已收款
 */
export function markLessonsPaidBatch(filter: {
  monthPrefix?: string; // YYYY-MM
  studentId?: string;
}): number {
  const logs = getLessonLogs();
  const nowIso = new Date().toISOString();
  let count = 0;

  const updated = logs.map((l) => {
    const matchMonth = !filter.monthPrefix || (l.lesson_date || '').startsWith(filter.monthPrefix);
    const matchStudent = !filter.studentId || l.student_id === filter.studentId;
    const isUnpaid = l.payment_status !== 'paid';
    if (matchMonth && matchStudent && isUnpaid) {
      count += 1;
      return {
        ...l,
        payment_status: 'paid' as PaymentStatus,
        paid_at: nowIso,
      };
    }
    return l;
  });

  if (count > 0) {
    saveLessonLogs(updated);
  }
  return count;
}

/**
 * 删除指定学科档案，并同步清理该档案名下的历史课次记录（不影响同一学生的其他科目档案）
 */
export function deleteStudent(studentId: string): void {
  const nextStudents = getStudents().filter((s) => s._id !== studentId);
  saveStudents(nextStudents);

  const nextLogs = getLessonLogs().filter((l) => l.student_id !== studentId);
  saveLessonLogs(nextLogs);
}

export function updateKnowledgeNode(
  studentId: string,
  topic: string,
  patch: { status: KnowledgeStatus; note: string }
): Student | null {
  const list = getStudents();
  const idx = list.findIndex((s) => s._id === studentId);
  if (idx === -1) return null;
  list[idx] = {
    ...list[idx],
    updated_at: new Date().toISOString(),
    knowledge_nodes: list[idx].knowledge_nodes.map((n) =>
      n.topic === topic ? { ...n, status: patch.status, note: patch.note.trim() } : n
    ),
  };
  saveStudents(list);
  return list[idx];
}

export function updateStudentBilling(
  studentId: string,
  patch: { hourly_rate: number; default_lesson_hours: number }
): Student | null {
  const list = getStudents();
  const idx = list.findIndex((s) => s._id === studentId);
  if (idx === -1) return null;
  list[idx] = {
    ...list[idx],
    hourly_rate: roundDecimal(Math.max(0, patch.hourly_rate), 2),
    default_lesson_hours: roundDecimal(Math.max(0.5, patch.default_lesson_hours), 2),
    updated_at: new Date().toISOString(),
  };
  saveStudents(list);
  return list[idx];
}

export function updateTeachingPlan(studentId: string, plan: TeachingPlan): Student | null {
  const list = getStudents();
  const idx = list.findIndex((s) => s._id === studentId);
  if (idx === -1) return null;
  list[idx] = {
    ...list[idx],
    teaching_plan: {
      current_goal: plan.current_goal.trim(),
      unit_roadmap: plan.unit_roadmap
        .filter((u) => u.title.trim())
        .map((u) => ({
          ...u,
          title: u.title.trim(),
          target_lessons: (u.target_lessons || '').trim(),
        })),
      tutor_instructions: plan.tutor_instructions.trim(),
    },
    updated_at: new Date().toISOString(),
  };
  saveStudents(list);
  return list[idx];
}

/**
 * 手动修改学生的下节课备课简报（热身复习、新课推进建议、教学贴士）
 */
export function updateNextLessonBrief(
  studentId: string,
  brief: NextLessonBrief
): Student | null {
  const list = getStudents();
  const idx = list.findIndex((s) => s._id === studentId);
  if (idx === -1) return null;

  list[idx] = {
    ...list[idx],
    next_lesson_brief: {
      warmup_review: (brief.warmup_review || [])
        .map((item) => item.trim())
        .filter(Boolean),
      new_topic_suggestion: (brief.new_topic_suggestion || '').trim(),
      teaching_reminder: (brief.teaching_reminder || '').trim(),
    },
    updated_at: new Date().toISOString(),
  };
  saveStudents(list);
  return list[idx];
}

export function commitLessonUpdate(
  studentId: string,
  diff: LessonDiffPreview,
  rawFeedback: string,
  quickTags: string[],
  lessonHours: number
): { student: Student; lessonLog: LessonLog } {
  const list = getStudents();
  const idx = list.findIndex((s) => s._id === studentId);
  if (idx === -1) throw new Error('未找到对应的学生档案');

  const { updatedStudent, lessonLog } = applyDiffToStudent(
    list[idx],
    diff,
    rawFeedback,
    quickTags,
    lessonHours
  );
  list[idx] = updatedStudent;
  saveStudents(list);

  const logs = getLessonLogs();
  logs.unshift(lessonLog);
  saveLessonLogs(logs);

  return { student: updatedStudent, lessonLog };
}

export function getSettings(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = JSON.parse(localStorage.getItem(KEYS.SETTINGS) || 'null');
    return raw ? { ...DEFAULT_SETTINGS, ...raw } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export function resetAllDemoData(): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(KEYS.STUDENTS, JSON.stringify(clone(INITIAL_MOCK_STUDENTS)));
  localStorage.setItem(KEYS.LOGS, JSON.stringify(clone(INITIAL_MOCK_LESSON_LOGS)));
  localStorage.setItem(KEYS.SEEDED, '1');
}

export function exportBackupJson(): string {
  return JSON.stringify(
    {
      version: 1,
      exported_at: new Date().toISOString(),
      students: getStudents(),
      lesson_logs: getLessonLogs(),
    },
    null,
    2
  );
}

export function importBackupJson(jsonText: string): { studentsCount: number; logsCount: number } {
  const parsed = JSON.parse(jsonText);
  if (!parsed || !Array.isArray(parsed.students) || !Array.isArray(parsed.lesson_logs)) {
    throw new Error('备份文件格式不正确，请导入本应用导出的 JSON 备份文件');
  }
  saveStudents(parsed.students);
  saveLessonLogs(parsed.lesson_logs);
  localStorage.setItem(KEYS.SEEDED, '1');
  return {
    studentsCount: parsed.students.length,
    logsCount: parsed.lesson_logs.length,
  };
}
