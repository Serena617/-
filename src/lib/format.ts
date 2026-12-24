import { KnowledgeStatus, UnitStatus } from '@/types';

export const STATUS_META: Record<
  KnowledgeStatus,
  { label: string; badgeClass: string; activeBtnClass: string }
> = {
  weak: {
    label: '薄弱',
    badgeClass: 'text-[#C94A4A] bg-[#FDF2F2] border border-[#F5D0D0]',
    activeBtnClass: 'text-[#C94A4A] bg-[#FDF2F2] border-[#C94A4A] font-semibold',
  },
  consolidating: {
    label: '需巩固',
    badgeClass: 'text-[#B57614] bg-[#FEF9EC] border border-[#F5E1B0]',
    activeBtnClass: 'text-[#B57614] bg-[#FEF9EC] border-[#B57614] font-semibold',
  },
  mastered: {
    label: '已掌握',
    badgeClass: 'text-[#2B7A54] bg-[#EEF8F2] border border-[#C8E7D5]',
    activeBtnClass: 'text-[#2B7A54] bg-[#EEF8F2] border-[#2B7A54] font-semibold',
  },
};

export const UNIT_STATUS_META: Record<
  UnitStatus,
  { label: string; symbol: string; dotClass: string; pillClass: string }
> = {
  todo: {
    label: '待推进',
    symbol: '○',
    dotClass: 'bg-[#ECEFF4] text-[#8E98A8]',
    pillClass: 'bg-[#EEF1F6] text-[#5B6472]',
  },
  in_progress: {
    label: '进行中',
    symbol: '▶',
    dotClass: 'bg-[#EDF2FF] text-[#3B5BDB]',
    pillClass: 'bg-[#EDF2FF] text-[#3B5BDB]',
  },
  done: {
    label: '已完成',
    symbol: '✓',
    dotClass: 'bg-[#EEF8F2] text-[#2B7A54]',
    pillClass: 'bg-[#EEF8F2] text-[#2B7A54]',
  },
};

export const QUICK_LESSON_TAGS = [
  '状态极佳',
  '略显疲惫',
  '作业未完',
  '思路清晰',
  '粗心失误',
  '主动提问',
];

export const GRADE_OPTIONS = [
  '小学五年级',
  '小学六年级',
  '初一',
  '初二',
  '初三',
  '高一',
  '高二',
  '高三',
];

export const SUBJECT_OPTIONS = ['数学', '英语', '物理', '化学', '语文', '生物'];

export function getSubjectBadgeStyle(subject: string): string {
  const map: Record<string, string> = {
    数学: 'bg-[#EDF2FF] text-[#3B5BDB] border-[#D0DCFA]',
    英语: 'bg-[#F3EFFA] text-[#6B46C1] border-[#E2D6F8]',
    物理: 'bg-[#E6F6F8] text-[#0E7490] border-[#C4E9EE]',
    化学: 'bg-[#FEF3E6] text-[#B45309] border-[#F9DEC0]',
    语文: 'bg-[#FDF2F4] text-[#BE185D] border-[#F8D4DF]',
    生物: 'bg-[#EEF8F2] text-[#2B7A54] border-[#C8E7D5]',
  };
  return map[subject] || 'bg-[#F0F2F5] text-[#5B6472] border-[#E2E6EE]';
}

export const LESSON_HOUR_PRESETS = [1, 1.5, 2, 2.5, 3];

export const REFINE_PRESETS = [
  '家长反馈语气更温和鼓励',
  '下节不讲新课，专攻错题复盘',
  '下节加 2 道真题限时演练',
];

export function roundDecimal(value: number, digits = 2): number {
  const factor = Math.pow(10, digits);
  return Math.round(value * factor) / factor;
}

export function formatMoney(amount: number): string {
  const safe = Number.isFinite(amount) ? roundDecimal(amount, 2) : 0;
  const fixed = Number.isInteger(safe) ? String(safe) : safe.toFixed(2).replace(/0$/, '');
  const parts = fixed.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
}

export function formatDateYYYYMMDD(dateInput: Date | string): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatRelativeDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '刚刚更新';
  const diffMinutes = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMinutes < 1) return '刚刚更新';
  if (diffMinutes < 60) return `${diffMinutes} 分钟前`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} 小时前`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return '昨天';
  if (diffDays < 7) return `${diffDays} 天前`;
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
