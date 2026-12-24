import { AIAnalyzeResult, KnowledgeStatus, Student } from '@/types';

const VALID_STATUSES = new Set<KnowledgeStatus>(['weak', 'consolidating', 'mastered']);

export const SYSTEM_PROMPT = `你是一位严谨、专业的 1对1 学科辅导教研助教，负责后台维护学生的结构化学情档案数据库（ETL）。
你的职责不是与老师闲聊，而是结合【学生当前长期档案 JSON（含动态知识图谱、学习画像、阶段教学计划）】与【老师本节课的口语化反馈】，精准比对并提取出结构化的档案变更 JSON。

必须严格遵守以下规则：
1. 严格仅输出一个合法的 JSON 对象，不要包含 Markdown 代码块包裹或额外解释文字。
2. knowledge_updates（数组）：
   - 仔细对照学生当前 knowledge_nodes 列表：如果老师提到了已有知识点（即使说法偏口语），请原样复用已有节点的 topic 名称并更新 status 与 note，避免产生重复节点。
   - 仅当出现档案中尚未记录的新知识点时，才用简洁规范的“模块-细分知识点”命名新增节点。
   - status 只能是 "weak" | "consolidating" | "mastered"。
   - note 用 1~2 句精炼描述具体掌握表现或错因。
3. profile_updates（对象）：
   - 仅提取本次反馈中真实观察到的新思维习惯（thinking_style_add）、注意力规律变化（attention_pattern）或沟通引导偏好（communication_tips）。
   - 无新观察必须留空（thinking_style_add 设为 []，其余设为 ""），严禁编造！
4. next_lesson_brief（对象）：
   - 结合历史 weak 薄弱点 + 本次反馈 + teaching_plan（阶段目标、进行中单元、长期要求）。
   - 如果提供了【老师本次定向修改要求（custom_instruction）】，该要求优先级最高，必须优先落实。
5. parent_report（字符串）：
   - 面向家长的课后反馈单：温暖专业、鼓励为主、客观指出可落地的提升方向，不要出现英文枚举词（如 weak/consolidating），并严格遵循老师长期要求与本次定向修改要求。

输出 JSON 格式：
{
  "knowledge_updates": [{ "topic": "", "status": "weak | consolidating | mastered", "note": "" }],
  "profile_updates": { "thinking_style_add": [], "attention_pattern": "", "communication_tips": "" },
  "next_lesson_brief": { "warmup_review": [""], "new_topic_suggestion": "", "teaching_reminder": "" },
  "parent_report": ""
}`;

export function buildUserPrompt(params: {
  student: Student;
  raw_feedback: string;
  quick_tags?: string[];
  custom_instruction?: string;
}): string {
  const { student, raw_feedback, quick_tags = [], custom_instruction = '' } = params;
  const safeStudent = {
    name: student.name,
    grade: student.grade,
    subject: student.subject,
    completed_lessons: student.total_lessons || 0,
    this_lesson_number: (student.total_lessons || 0) + 1,
    knowledge_nodes: student.knowledge_nodes || [],
    learning_profile: student.learning_profile || {},
    next_lesson_brief: student.next_lesson_brief || {},
    teaching_plan: student.teaching_plan || {},
  };

  const parts = [
    '【一、学生当前长期档案 JSON】',
    JSON.stringify(safeStudent, null, 2),
    '',
    '【二、老师本次课后口语反馈】',
    `课堂快捷标签：${quick_tags.length ? quick_tags.join('、') : '无'}`,
    `口语原话：${raw_feedback}`,
  ];

  if (custom_instruction.trim()) {
    parts.push('', '【三、老师本次定向修改要求（最高优先级，必须落实）】', custom_instruction.trim());
  }

  parts.push('', '请严格输出合法的 JSON 对象。');
  return parts.join('\n');
}

export function parseJsonSafely(rawText: string): Record<string, unknown> {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) throw new Error('模型返回为空');
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  try {
    return JSON.parse(candidate) as Record<string, unknown>;
  } catch (err) {
    const start = candidate.indexOf('{');
    const end = candidate.lastIndexOf('}');
    if (start !== -1 && end > start) {
      return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
    }
    throw new Error(`模型返回不是合法 JSON：${(err as Error).message}`);
  }
}

export function sanitizeAiResult(parsed: Record<string, unknown>): AIAnalyzeResult {
  const rawUpdates = Array.isArray(parsed.knowledge_updates) ? parsed.knowledge_updates : [];
  const knowledge_updates = rawUpdates
    .filter(
      (item): item is { topic: string; status?: string; note?: string } =>
        Boolean(item) && typeof (item as { topic?: unknown }).topic === 'string'
    )
    .filter((item) => item.topic.trim().length > 0)
    .map((item) => ({
      topic: item.topic.trim(),
      status: VALID_STATUSES.has(item.status as KnowledgeStatus)
        ? (item.status as KnowledgeStatus)
        : 'consolidating',
      note: typeof item.note === 'string' ? item.note.trim() : '',
    }));

  const rawProfile =
    parsed.profile_updates && typeof parsed.profile_updates === 'object'
      ? (parsed.profile_updates as Record<string, unknown>)
      : {};
  const profile_updates: AIAnalyzeResult['profile_updates'] = {};

  if (Array.isArray(rawProfile.thinking_style_add)) {
    const tags = rawProfile.thinking_style_add
      .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
      .map((t) => t.trim());
    if (tags.length > 0) profile_updates.thinking_style_add = tags;
  }
  if (typeof rawProfile.attention_pattern === 'string' && rawProfile.attention_pattern.trim()) {
    profile_updates.attention_pattern = rawProfile.attention_pattern.trim();
  }
  if (typeof rawProfile.communication_tips === 'string' && rawProfile.communication_tips.trim()) {
    profile_updates.communication_tips = rawProfile.communication_tips.trim();
  }

  const rawBrief =
    parsed.next_lesson_brief && typeof parsed.next_lesson_brief === 'object'
      ? (parsed.next_lesson_brief as Record<string, unknown>)
      : {};
  const warmup_review = Array.isArray(rawBrief.warmup_review)
    ? rawBrief.warmup_review
        .filter((i): i is string => typeof i === 'string' && i.trim().length > 0)
        .map((i) => i.trim())
    : [];

  return {
    knowledge_updates,
    profile_updates,
    next_lesson_brief: {
      warmup_review,
      new_topic_suggestion:
        typeof rawBrief.new_topic_suggestion === 'string'
          ? rawBrief.new_topic_suggestion.trim()
          : '',
      teaching_reminder:
        typeof rawBrief.teaching_reminder === 'string' ? rawBrief.teaching_reminder.trim() : '',
    },
    parent_report: typeof parsed.parent_report === 'string' ? parsed.parent_report.trim() : '',
  };
}
