import { WeeklyScheduleSlot } from '@/types';

export const WEEKDAY_OPTIONS: Array<{ value: number; label: string; short: string }> = [
  { value: 1, label: '周一', short: '一' },
  { value: 2, label: '周二', short: '二' },
  { value: 3, label: '周三', short: '三' },
  { value: 4, label: '周四', short: '四' },
  { value: 5, label: '周五', short: '五' },
  { value: 6, label: '周六', short: '六' },
  { value: 7, label: '周日', short: '日' },
];

export function getWeekdayLabel(weekday: number): string {
  return WEEKDAY_OPTIONS.find((w) => w.value === weekday)?.label || '周一';
}

export function formatScheduleSummary(slots?: WeeklyScheduleSlot[]): string {
  if (!slots || slots.length === 0) return '';
  return [...slots]
    .sort((a, b) => a.weekday - b.weekday || a.time.localeCompare(b.time))
    .map((s) => `${getWeekdayLabel(s.weekday)} ${s.time}`)
    .join(' · ');
}

export interface NextClassInfo {
  hasSchedule: boolean;
  label: string;
  badgeType: 'today' | 'tomorrow' | 'upcoming' | 'none';
  minutesUntil: number;
  slot?: WeeklyScheduleSlot;
}

/**
 * 计算某个学生距离现在最近的一节即将到来的课（支持今天/明天精准识别与置顶排序）
 */
export function getNextClassInfo(
  slots?: WeeklyScheduleSlot[],
  nowInput?: Date
): NextClassInfo {
  if (!slots || slots.length === 0) {
    return {
      hasSchedule: false,
      label: '',
      badgeType: 'none',
      minutesUntil: Number.POSITIVE_INFINITY,
    };
  }

  const now = nowInput || new Date();
  // JS getDay(): 0=周日, 1=周一..6=周六 -> 转为 1..7
  const todayWeekday = now.getDay() === 0 ? 7 : now.getDay();
  const nowMinutesOfDay = now.getHours() * 60 + now.getMinutes();

  let best: NextClassInfo | null = null;

  for (const slot of slots) {
    const [hhStr, mmStr] = (slot.time || '19:00').split(':');
    const hh = Math.min(23, Math.max(0, parseInt(hhStr, 10) || 19));
    const mm = Math.min(59, Math.max(0, parseInt(mmStr, 10) || 0));
    const slotMinutesOfDay = hh * 60 + mm;

    let dayDiff = (slot.weekday - todayWeekday + 7) % 7;
    // 若是今天但已过上课时间超过 60 分钟，则视为下周同一天
    if (dayDiff === 0 && slotMinutesOfDay + 60 < nowMinutesOfDay) {
      dayDiff = 7;
    }

    const minutesUntil = dayDiff * 1440 + (slotMinutesOfDay - nowMinutesOfDay);

    let badgeType: NextClassInfo['badgeType'] = 'upcoming';
    let label = `${getWeekdayLabel(slot.weekday)} ${slot.time}`;
    if (dayDiff === 0) {
      badgeType = 'today';
      label = `今天 ${slot.time}`;
    } else if (dayDiff === 1) {
      badgeType = 'tomorrow';
      label = `明天 ${slot.time}`;
    }

    if (!best || minutesUntil < best.minutesUntil) {
      best = {
        hasSchedule: true,
        label,
        badgeType,
        minutesUntil,
        slot,
      };
    }
  }

  return (
    best || {
      hasSchedule: false,
      label: '',
      badgeType: 'none',
      minutesUntil: Number.POSITIVE_INFINITY,
    }
  );
}
