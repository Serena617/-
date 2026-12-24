'use client';

import { useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Clock, Wallet, X } from 'lucide-react';
import { formatMoney, getSubjectBadgeStyle, roundDecimal } from '@/lib/format';
import { markLessonsPaidBatch, toggleLessonPaymentStatus } from '@/lib/storage';
import { LessonLog, Student } from '@/types';

interface MonthlyBillingModalProps {
  monthKey: string; // YYYY-MM
  onChangeMonth: (nextMonthKey: string) => void;
  students: Student[];
  logs: LessonLog[];
  onDataChanged: () => void;
  onClose: () => void;
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const d = new Date(Number(yStr) || new Date().getFullYear(), (Number(mStr) || 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  return `${y}年${Number(m)}月`;
}

export function MonthlyBillingModal({
  monthKey,
  onChangeMonth,
  students,
  logs,
  onDataChanged,
  onClose,
}: MonthlyBillingModalProps) {
  const [filter, setFilter] = useState<'all' | 'unpaid' | 'paid'>('all');
  const [tip, setTip] = useState('');

  const studentMap = new Map<string, Student>();
  students.forEach((s) => studentMap.set(s._id, s));

  const monthLogs = logs
    .filter((l) => (l.lesson_date || '').startsWith(monthKey))
    .sort((a, b) => (b.lesson_date || '').localeCompare(a.lesson_date || '') || b.lesson_number - a.lesson_number);

  const totalHours = roundDecimal(
    monthLogs.reduce((acc, l) => acc + (l.lesson_hours || 0), 0),
    2
  );
  const totalFee = roundDecimal(
    monthLogs.reduce((acc, l) => acc + (l.lesson_fee || 0), 0),
    2
  );
  const paidFee = roundDecimal(
    monthLogs
      .filter((l) => l.payment_status === 'paid')
      .reduce((acc, l) => acc + (l.lesson_fee || 0), 0),
    2
  );
  const unpaidFee = roundDecimal(Math.max(0, totalFee - paidFee), 2);
  const unpaidCount = monthLogs.filter((l) => l.payment_status !== 'paid').length;

  const visibleLogs = monthLogs.filter((l) => {
    if (filter === 'paid') return l.payment_status === 'paid';
    if (filter === 'unpaid') return l.payment_status !== 'paid';
    return true;
  });

  const handleToggleOne = (logId: string) => {
    toggleLessonPaymentStatus(logId);
    onDataChanged();
  };

  const handleSettleAllMonth = () => {
    const count = markLessonsPaidBatch({ monthPrefix: monthKey });
    if (count > 0) {
      onDataChanged();
      setTip(`已将本月 ${count} 笔待结算课次全部标为已收款`);
      setTimeout(() => setTip(''), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="safe-pb flex max-h-[88vh] w-full max-w-[440px] flex-col rounded-t-[24px] bg-white p-5 shadow-2xl sm:rounded-[24px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className="h-4 w-4 text-[#3B5BDB]" />
            <h2 className="text-base font-bold text-[#1F2937]">月度收入与结账明细</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-[#8E98A8]">
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 月份切换条 */}
        <div className="mb-3 flex items-center justify-between rounded-xl bg-[#F6F7F9] px-3 py-2">
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonthKey(monthKey, -1))}
            className="rounded-lg p-1 text-[#5B6472] hover:bg-white"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="text-sm font-bold text-[#1F2937]">{formatMonthLabel(monthKey)}</span>
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonthKey(monthKey, 1))}
            className="rounded-lg p-1 text-[#5B6472] hover:bg-white"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        {/* 汇总卡片 */}
        <div className="mb-3 grid grid-cols-3 divide-x divide-[#EAEEF3] rounded-2xl border border-[#DCE4FA] bg-[#F8FAFF] py-3 text-center">
          <div>
            <div className="text-sm font-bold text-[#1F2937]">{totalHours} 课时</div>
            <div className="text-[10.5px] text-[#8E98A8]">本月总课时</div>
          </div>
          <div>
            <div className="text-sm font-bold text-[#2B7A54]">¥{formatMoney(paidFee)}</div>
            <div className="text-[10.5px] text-[#8E98A8]">已收款</div>
          </div>
          <div>
            <div
              className={`text-sm font-bold ${
                unpaidFee > 0 ? 'text-[#B57614]' : 'text-[#2B7A54]'
              }`}
            >
              ¥{formatMoney(unpaidFee)}
            </div>
            <div className="text-[10.5px] text-[#8E98A8]">待结算</div>
          </div>
        </div>

        {/* 筛选与一键结清 */}
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex gap-1.5">
            {(
              [
                { id: 'all', label: `全部(${monthLogs.length})` },
                { id: 'unpaid', label: `待结算(${unpaidCount})` },
                { id: 'paid', label: `已收款(${monthLogs.length - unpaidCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  filter === tab.id
                    ? 'bg-[#3B5BDB] text-white'
                    : 'bg-[#F0F2F5] text-[#5B6472]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {unpaidCount > 0 && (
            <button
              type="button"
              onClick={handleSettleAllMonth}
              className="shrink-0 rounded-full bg-[#EEF8F2] px-2.5 py-1 text-[11px] font-semibold text-[#2B7A54]"
            >
              一键全结清
            </button>
          )}
        </div>

        {tip && (
          <div className="mb-2.5 rounded-xl bg-[#EEF8F2] px-3 py-1.5 text-center text-xs font-medium text-[#2B7A54]">
            {tip}
          </div>
        )}

        {/* 账单明细列表 */}
        <div className="flex-1 space-y-2 overflow-y-auto pr-0.5">
          {visibleLogs.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#8E98A8]">
              {formatMonthLabel(monthKey)}暂无符合条件的课次账单
            </div>
          ) : (
            visibleLogs.map((log) => {
              const stu = studentMap.get(log.student_id);
              const isPaid = log.payment_status === 'paid';
              return (
                <div
                  key={log._id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#EAEEF3] bg-[#F9FAFC] px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs font-bold text-[#1F2937]">
                        {stu ? stu.name : '已删除档案'}
                      </span>
                      {stu && (
                        <span
                          className={`rounded border px-1.5 py-0.5 text-[10px] font-semibold ${getSubjectBadgeStyle(stu.subject)}`}
                        >
                          {stu.subject}
                        </span>
                      )}
                      <span className="text-[11px] text-[#8E98A8]">第 {log.lesson_number} 课</span>
                    </div>
                    <div className="mt-1 text-[11px] text-[#8E98A8]">
                      {log.lesson_date} · {log.lesson_hours} 课时 · ¥{formatMoney(log.lesson_fee)}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleToggleOne(log._id)}
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition active:scale-95 ${
                      isPaid
                        ? 'border-[#C8E7D5] bg-[#EEF8F2] text-[#2B7A54]'
                        : 'border-[#F5E1B0] bg-[#FEF9EC] text-[#B57614]'
                    }`}
                  >
                    {isPaid ? (
                      <>
                        <CheckCircle2 className="h-3 w-3" />
                        已收款
                      </>
                    ) : (
                      <>
                        <Clock className="h-3 w-3" />
                        待结算
                      </>
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-3.5 h-10 w-full rounded-xl bg-[#F0F2F5] text-sm font-medium text-[#5B6472]"
        >
          关闭
        </button>
      </div>
    </div>
  );
}
