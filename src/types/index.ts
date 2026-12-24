export type KnowledgeStatus = 'weak' | 'consolidating' | 'mastered';
export type UnitStatus = 'todo' | 'in_progress' | 'done';

export interface KnowledgeNode {
  topic: string;
  status: KnowledgeStatus;
  last_tested_lesson: number;
  note: string;
}

export interface LearningProfile {
  thinking_style: string[];
  attention_pattern: string;
  communication_tips: string;
}

export interface NextLessonBrief {
  warmup_review: string[];
  new_topic_suggestion: string;
  teaching_reminder: string;
}

export interface PlanUnitItem {
  id: string;
  title: string;
  target_lessons?: string;
  status: UnitStatus;
}

export interface TeachingPlan {
  current_goal: string;
  unit_roadmap: PlanUnitItem[];
  tutor_instructions: string;
}

export type PaymentStatus = 'paid' | 'unpaid';

export interface WeeklyScheduleSlot {
  /** 1=周一, 2=周二, ..., 7=周日 */
  weekday: number;
  /** 24小时制上课时间，如 "19:00" */
  time: string;
}

export interface Student {
  _id: string;
  name: string;
  grade: string;
  subject: string;
  total_lessons: number;
  total_hours: number;
  hourly_rate: number;
  default_lesson_hours: number;
  total_fee: number;
  /** 固定每周上课时间表（支持一周多节） */
  weekly_schedule?: WeeklyScheduleSlot[];
  updated_at: string;
  knowledge_nodes: KnowledgeNode[];
  learning_profile: LearningProfile;
  next_lesson_brief: NextLessonBrief;
  teaching_plan: TeachingPlan;
}

export interface CreateStudentInput {
  name: string;
  grade: string;
  subject: string;
  hourly_rate: number;
  default_lesson_hours?: number;
  weekly_schedule?: WeeklyScheduleSlot[];
  initial_note?: string;
}

export interface KnowledgeUpdateItem {
  topic: string;
  status: KnowledgeStatus;
  note: string;
}

export interface ProfileUpdates {
  thinking_style_add?: string[];
  attention_pattern?: string;
  communication_tips?: string;
}

export interface AIAnalyzeResult {
  knowledge_updates: KnowledgeUpdateItem[];
  profile_updates: ProfileUpdates;
  next_lesson_brief: NextLessonBrief;
  parent_report: string;
}

export interface KnowledgeDiffItem {
  id: string;
  topic: string;
  action: 'new' | 'update';
  prev_status?: KnowledgeStatus;
  next_status: KnowledgeStatus;
  prev_note?: string;
  next_note: string;
  enabled: boolean;
}

export interface ProfileDiff {
  thinking_style_add: string[];
  prev_attention_pattern: string;
  next_attention_pattern: string;
  has_attention_change: boolean;
  prev_communication_tips: string;
  next_communication_tips: string;
  has_communication_change: boolean;
}

export interface LessonDiffPreview {
  student_id: string;
  next_lesson_number: number;
  knowledge_diffs: KnowledgeDiffItem[];
  profile_diff: ProfileDiff;
  next_lesson_brief: NextLessonBrief;
  parent_report: string;
}

export interface LessonLog {
  _id: string;
  student_id: string;
  lesson_number: number;
  lesson_hours: number;
  hourly_rate_snapshot: number;
  lesson_fee: number;
  /** 本次课结算状态：paid=已收款 | unpaid=待结算 */
  payment_status?: PaymentStatus;
  paid_at?: string;
  lesson_date: string;
  created_at: string;
  quick_tags: string[];
  raw_feedback: string;
  knowledge_changes: KnowledgeDiffItem[];
  profile_changes: ProfileUpdates;
  next_lesson_brief: NextLessonBrief;
  parent_report: string;
}

export interface AppSettings {
  aiMode: 'mock' | 'real';
  /** 留空时默认读取服务端 .env / Vercel 环境变量；也可在设置里填入个人测试 Key */
  customBaseUrl: string;
  customModel: string;
  customApiKey: string;
  /** GitHub 仓库地址（格式：用户名/仓库名），用于手机端一键检查更新 */
  githubRepo: string;
  /** 下载 APK 时是否启用国内加速镜像前缀 */
  useGhMirror: boolean;
}
