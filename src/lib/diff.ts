import {
  AIAnalyzeResult,
  KnowledgeDiffItem,
  KnowledgeNode,
  LessonDiffPreview,
  LessonLog,
  ProfileUpdates,
  Student,
} from '@/types';
import { formatDateYYYYMMDD, generateId, roundDecimal } from './format';

function normalizeTopic(topic: string): string {
  return topic.trim().replace(/\s+/g, '').toLowerCase();
}

export function buildLessonDiffPreview(
  student: Student,
  aiResult: AIAnalyzeResult
): LessonDiffPreview {
  const existingMap = new Map<string, KnowledgeNode>();
  student.knowledge_nodes.forEach((node) => {
    existingMap.set(normalizeTopic(node.topic), node);
  });

  const knowledgeDiffs: KnowledgeDiffItem[] = (aiResult.knowledge_updates || [])
    .filter((item) => item && item.topic && item.topic.trim())
    .map((item, idx) => {
      const matched = existingMap.get(normalizeTopic(item.topic));
      if (matched) {
        return {
          id: `kdiff_${idx}_${Date.now()}`,
          topic: matched.topic,
          action: 'update',
          prev_status: matched.status,
          next_status: item.status,
          prev_note: matched.note,
          next_note: item.note.trim(),
          enabled: true,
        };
      }
      return {
        id: `kdiff_${idx}_${Date.now()}`,
        topic: item.topic.trim(),
        action: 'new',
        next_status: item.status,
        next_note: item.note.trim(),
        enabled: true,
      };
    });

  const rawProfile = aiResult.profile_updates || {};
  const existingStyles = new Set(student.learning_profile.thinking_style);
  const thinkingStyleAdd = (rawProfile.thinking_style_add || [])
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !existingStyles.has(s));

  const nextAttention = (rawProfile.attention_pattern || '').trim();
  const hasAttentionChange =
    nextAttention.length > 0 &&
    nextAttention !== student.learning_profile.attention_pattern.trim();

  const nextComm = (rawProfile.communication_tips || '').trim();
  const hasCommChange =
    nextComm.length > 0 &&
    nextComm !== student.learning_profile.communication_tips.trim();

  return {
    student_id: student._id,
    next_lesson_number: student.total_lessons + 1,
    knowledge_diffs: knowledgeDiffs,
    profile_diff: {
      thinking_style_add: thinkingStyleAdd,
      prev_attention_pattern: student.learning_profile.attention_pattern,
      next_attention_pattern: hasAttentionChange
        ? nextAttention
        : student.learning_profile.attention_pattern,
      has_attention_change: hasAttentionChange,
      prev_communication_tips: student.learning_profile.communication_tips,
      next_communication_tips: hasCommChange
        ? nextComm
        : student.learning_profile.communication_tips,
      has_communication_change: hasCommChange,
    },
    next_lesson_brief: {
      warmup_review: (aiResult.next_lesson_brief?.warmup_review || []).filter(
        (item) => item.trim().length > 0
      ),
      new_topic_suggestion: (aiResult.next_lesson_brief?.new_topic_suggestion || '').trim(),
      teaching_reminder: (aiResult.next_lesson_brief?.teaching_reminder || '').trim(),
    },
    parent_report: (aiResult.parent_report || '').trim(),
  };
}

export function applyDiffToStudent(
  student: Student,
  diff: LessonDiffPreview,
  rawFeedback: string,
  quickTags: string[],
  lessonHours?: number
): { updatedStudent: Student; lessonLog: LessonLog } {
  const nowIso = new Date().toISOString();
  const nextLessonNumber = student.total_lessons + 1;
  const effectiveHours = roundDecimal(
    lessonHours && lessonHours > 0 ? lessonHours : student.default_lesson_hours || 2,
    2
  );
  const effectiveRate = roundDecimal(student.hourly_rate || 0, 2);
  const lessonFee = roundDecimal(effectiveHours * effectiveRate, 2);
  const nextTotalHours = roundDecimal((student.total_hours || 0) + effectiveHours, 2);
  const nextTotalFee = roundDecimal((student.total_fee || 0) + lessonFee, 2);
  const enabledKnowledgeDiffs = diff.knowledge_diffs.filter((d) => d.enabled);

  const nodeMap = new Map<string, KnowledgeNode>();
  student.knowledge_nodes.forEach((node) => {
    nodeMap.set(normalizeTopic(node.topic), { ...node });
  });

  enabledKnowledgeDiffs.forEach((change) => {
    nodeMap.set(normalizeTopic(change.topic), {
      topic: change.topic.trim(),
      status: change.next_status,
      last_tested_lesson: nextLessonNumber,
      note: change.next_note.trim(),
    });
  });

  const mergedThinkingStyle = Array.from(
    new Set([
      ...student.learning_profile.thinking_style,
      ...diff.profile_diff.thinking_style_add.filter((s) => s.trim().length > 0),
    ])
  );

  const profileChanges: ProfileUpdates = {};
  if (diff.profile_diff.thinking_style_add.length > 0) {
    profileChanges.thinking_style_add = [...diff.profile_diff.thinking_style_add];
  }
  if (diff.profile_diff.has_attention_change && diff.profile_diff.next_attention_pattern.trim()) {
    profileChanges.attention_pattern = diff.profile_diff.next_attention_pattern.trim();
  }
  if (diff.profile_diff.has_communication_change && diff.profile_diff.next_communication_tips.trim()) {
    profileChanges.communication_tips = diff.profile_diff.next_communication_tips.trim();
  }

  const updatedStudent: Student = {
    ...student,
    total_lessons: nextLessonNumber,
    total_hours: nextTotalHours,
    total_fee: nextTotalFee,
    updated_at: nowIso,
    knowledge_nodes: Array.from(nodeMap.values()),
    learning_profile: {
      thinking_style: mergedThinkingStyle,
      attention_pattern:
        profileChanges.attention_pattern || student.learning_profile.attention_pattern,
      communication_tips:
        profileChanges.communication_tips || student.learning_profile.communication_tips,
    },
    next_lesson_brief: {
      warmup_review: [...diff.next_lesson_brief.warmup_review],
      new_topic_suggestion: diff.next_lesson_brief.new_topic_suggestion,
      teaching_reminder: diff.next_lesson_brief.teaching_reminder,
    },
  };

  const lessonLog: LessonLog = {
    _id: generateId('log'),
    student_id: student._id,
    lesson_number: nextLessonNumber,
    lesson_hours: effectiveHours,
    hourly_rate_snapshot: effectiveRate,
    lesson_fee: lessonFee,
    payment_status: 'unpaid',
    lesson_date: formatDateYYYYMMDD(nowIso),
    created_at: nowIso,
    quick_tags: [...quickTags],
    raw_feedback: rawFeedback.trim(),
    knowledge_changes: enabledKnowledgeDiffs,
    profile_changes: profileChanges,
    next_lesson_brief: { ...updatedStudent.next_lesson_brief },
    parent_report: diff.parent_report.trim(),
  };

  return { updatedStudent, lessonLog };
}
