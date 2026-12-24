'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  BookPlus,
  ChevronRight,
  MoreHorizontal,
  Plus,
  Settings2,
  Trash2,
  X,
} from 'lucide-react';
import { SettingsModal } from '@/components/SettingsModal';
import {
  formatMoney,
  formatRelativeDate,
  getSubjectBadgeStyle,
  GRADE_OPTIONS,
  roundDecimal,
  SUBJECT_OPTIONS,
} from '@/lib/format';
import {
  createStudentsForSubjects,
  deleteStudent,
  getSettings,
  getStudents,
} from '@/lib/storage';
import { AppSettings, Student } from '@/types';

export default function HomePage() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [mounted, setMounted] = useState(false);

  const [showCreate, setShowCreate] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [existingSubjectsForName, setExistingSubjectsForName] = useState<string[]>([]);

  const [form, setForm] = useState({
    name: '',
    grade: '初二',
    subjects: ['数学'] as string[],
    customSubject: '',
    hourlyRate: '120',
    defaultLessonHours: '2',
    initialNote: '',
  });
  const [formError, setFormError] = useState('');

  // 长按卡片弹出的操作抽屉状态
  const [actionStudent, setActionStudent] = useState<Student | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [toast, setToast] = useState('');

  // 触摸长按计时器与防误触引用
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartPosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const longPressTriggeredRef = useRef(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2000);
  };

  const refreshData = useCallback(() => {
    setStudents(getStudents());
    setSettings(getSettings());
  }, []);

  useEffect(() => {
    refreshData();
    setMounted(true);
  }, [refreshData]);

  const totalHoursAll = roundDecimal(
    students.reduce((acc, s) => acc + (s.total_hours || 0), 0),
    2
  );
  const totalFeeAll = roundDecimal(
    students.reduce((acc, s) => acc + (s.total_fee || 0), 0),
    2
  );

  // 统计同名学生的科目数量，方便标识“多科辅导”
  const nameCountMap = students.reduce<Record<string, number>>((acc, s) => {
    const key = s.name.trim();
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const enriched = students.map((s) => {
    const weakCount = s.knowledge_nodes.filter((n) => n.status === 'weak').length;
    const consolidatingCount = s.knowledge_nodes.filter((n) => n.status === 'consolidating').length;
    const masteredCount = s.knowledge_nodes.filter((n) => n.status === 'mastered').length;
    const siblingCount = nameCountMap[s.name.trim()] || 1;
    return { ...s, weakCount, consolidatingCount, masteredCount, siblingCount };
  });

  const prepReminders = [...enriched].sort((a, b) => b.weakCount - a.weakCount).slice(0, 2);

  // ==================== 长按手势处理 ====================
  const clearLongPressTimer = () => {
    if (longPressTimerRef.current) {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const openActionSheet = (stu: Student) => {
    setActionStudent(stu);
    setConfirmingDelete(false);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(35);
      } catch {
        // 忽略部分设备震动权限限制
      }
    }
  };

  const handleCardTouchStart = (stu: Student, e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    longPressTriggeredRef.current = false;
    touchStartPosRef.current = { x: touch.clientX, y: touch.clientY };
    clearLongPressTimer();

    longPressTimerRef.current = setTimeout(() => {
      longPressTriggeredRef.current = true;
      openActionSheet(stu);
    }, 480);
  };

  const handleCardTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (!touch) return;
    const dx = Math.abs(touch.clientX - touchStartPosRef.current.x);
    const dy = Math.abs(touch.clientY - touchStartPosRef.current.y);
    if (dx > 10 || dy > 10) {
      clearLongPressTimer();
    }
  };

  const handleCardTouchEnd = () => {
    clearLongPressTimer();
  };

  const handleCardClick = (studentId: string) => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }
    router.push(`/student/?id=${encodeURIComponent(studentId)}`);
  };

  // ==================== 新建学生 / 为已有学生加建新科目 ====================
  const openBlankCreateModal = () => {
    setExistingSubjectsForName([]);
    setForm({
      name: '',
      grade: '初二',
      subjects: ['数学'],
      customSubject: '',
      hourlyRate: '120',
      defaultLessonHours: '2',
      initialNote: '',
    });
    setFormError('');
    setShowCreate(true);
  };

  const openAddSubjectForStudent = (baseStudent: Student) => {
    const alreadySubjects = students
      .filter((s) => s.name.trim() === baseStudent.name.trim())
      .map((s) => s.subject.trim());
    const nextDefaultSubject =
      SUBJECT_OPTIONS.find((sub) => !alreadySubjects.includes(sub)) || '';

    setActionStudent(null);
    setConfirmingDelete(false);
    setExistingSubjectsForName(alreadySubjects);
    setForm({
      name: baseStudent.name,
      grade: baseStudent.grade,
      subjects: nextDefaultSubject ? [nextDefaultSubject] : [],
      customSubject: '',
      hourlyRate: String(baseStudent.hourly_rate || 120),
      defaultLessonHours: String(baseStudent.default_lesson_hours || 2),
      initialNote: '',
    });
    setFormError('');
    setShowCreate(true);
  };

  const toggleSubjectInForm = (subject: string) => {
    setForm((prev) => {
      const exists = prev.subjects.includes(subject);
      const next = exists
        ? prev.subjects.filter((s) => s !== subject)
        : [...prev.subjects, subject];
      return { ...prev, subjects: next };
    });
  };

  const handleAddCustomSubject = () => {
    const trimmed = form.customSubject.trim();
    if (!trimmed) return;
    setForm((prev) => ({
      ...prev,
      subjects: prev.subjects.includes(trimmed) ? prev.subjects : [...prev.subjects, trimmed],
      customSubject: '',
    }));
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError('请输入学生姓名');
      return;
    }
    if (!form.grade.trim()) {
      setFormError('请选择或输入年级');
      return;
    }

    const finalSubjects = Array.from(
      new Set(
        [...form.subjects, form.customSubject.trim()]
          .map((s) => s.trim())
          .filter(Boolean)
      )
    );

    if (finalSubjects.length === 0) {
      setFormError('请至少选择或输入 1 个辅导学科');
      return;
    }

    const createdList = createStudentsForSubjects({
      name: form.name.trim(),
      grade: form.grade.trim(),
      subjects: finalSubjects,
      hourly_rate: Math.max(0, Number(form.hourlyRate) || 0),
      default_lesson_hours: Math.max(0.5, Number(form.defaultLessonHours) || 2),
      initial_note: form.initialNote.trim(),
    });

    setShowCreate(false);
    setFormError('');
    refreshData();

    if (createdList.length === 1) {
      router.push(`/student/?id=${encodeURIComponent(createdList[0]._id)}`);
    } else {
      showToast(`已为「${form.name.trim()}」创建 ${createdList.length} 份科目档案`);
    }
  };

  // ==================== 删除档案处理 ====================
  const handleConfirmDelete = () => {
    if (!actionStudent) return;
    const label = `${actionStudent.name} · ${actionStudent.subject}`;
    deleteStudent(actionStudent._id);
    setActionStudent(null);
    setConfirmingDelete(false);
    refreshData();
    showToast(`已删除「${label}」档案`);
  };

  if (!mounted) {
    return <div className="min-h-screen bg-[#F6F7F9]" />;
  }

  return (
    <div className="relative min-h-screen px-4 pb-32 pt-5">
      <header className="mb-4 flex items-start justify-between gap-2">
        <div>
          <h1 className="text-[20px] font-bold tracking-tight text-[#1F2937]">
            我的 1对1 学情档案
          </h1>
          <p className="mt-1 text-xs text-[#5B6472]">
            共 {students.length} 份科目档案 · 累计 {totalHoursAll} 课时 · ¥
            {formatMoney(totalFeeAll)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowSettings(true)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#EDF2FF] px-3 py-1.5 text-xs font-medium text-[#3B5BDB]"
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              settings?.aiMode === 'real' ? 'bg-[#2B7A54]' : 'bg-[#3B5BDB]'
            }`}
          />
          <span>{settings?.aiMode === 'real' ? '真实 AI' : 'Mock 演示'}</span>
          <Settings2 className="h-3.5 w-3.5" />
        </button>
      </header>

      {prepReminders.length > 0 && (
        <section className="card-surface mb-5 border-[#DCE4FA] bg-gradient-to-b from-[#F8FAFF] to-white">
          <div className="mb-3 flex items-center justify-between">
            <span className="rounded-md bg-[#EDF2FF] px-2 py-0.5 text-xs font-semibold text-[#3B5BDB]">
              近期备课提示
            </span>
            <span className="text-[11px] text-[#8E98A8]">点击直达对应科目档案</span>
          </div>

          <div className="divide-y divide-[#EAEEF3]">
            {prepReminders.map((item) => (
              <Link
                key={item._id}
                href={`/student/?id=${encodeURIComponent(item._id)}`}
                className="block py-2.5 first:pt-0 last:pb-0"
              >
                <div className="mb-1 flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-[#1F2937]">{item.name}</span>
                    <span
                      className={`rounded border px-1.5 py-0.5 text-[10.5px] font-semibold ${getSubjectBadgeStyle(item.subject)}`}
                    >
                      {item.subject}
                    </span>
                    <span className="text-[11px] text-[#8E98A8]">
                      {item.grade} · 第 {item.total_lessons + 1} 课
                    </span>
                  </div>
                  {item.weakCount > 0 && (
                    <span className="rounded-full bg-[#FDF2F2] px-2 py-0.5 text-[11px] font-medium text-[#C94A4A]">
                      {item.weakCount} 项薄弱
                    </span>
                  )}
                </div>
                <p className="text-[12.5px] leading-relaxed text-[#1F2937]">
                  热身：
                  {item.next_lesson_brief.warmup_review[0] ||
                    item.next_lesson_brief.new_topic_suggestion}
                </p>
                {item.next_lesson_brief.teaching_reminder && (
                  <p className="mt-0.5 text-[11.5px] text-[#5B6472]">
                    贴士：{item.next_lesson_brief.teaching_reminder}
                  </p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mb-2.5 flex items-center justify-between">
        <h2 className="text-[13px] font-semibold text-[#5B6472]">
          全部科目档案（{students.length}）
        </h2>
        <span className="text-[11px] text-[#8E98A8]">长按卡片可加科目或删除</span>
      </div>

      {enriched.length > 0 ? (
        <div className="space-y-3">
          {enriched.map((s) => (
            <div
              key={s._id}
              role="button"
              tabIndex={0}
              onTouchStart={(e) => handleCardTouchStart(s, e)}
              onTouchMove={handleCardTouchMove}
              onTouchEnd={handleCardTouchEnd}
              onTouchCancel={handleCardTouchEnd}
              onContextMenu={(e) => {
                e.preventDefault();
                openActionSheet(s);
              }}
              onClick={() => handleCardClick(s._id)}
              style={{ WebkitTouchCallout: 'none' }}
              className="card-surface cursor-pointer select-none transition active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EDF2FF] text-base font-bold text-[#3B5BDB]">
                    {s.name.slice(0, 1)}
                    <span className="absolute -bottom-1 -right-1 rounded-md border border-white bg-[#3B5BDB] px-1 text-[9px] font-bold leading-tight text-white">
                      {s.subject.slice(0, 1)}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-base font-bold text-[#1F2937]">{s.name}</span>
                      <span
                        className={`rounded-md border px-1.5 py-0.5 text-[11px] font-semibold ${getSubjectBadgeStyle(s.subject)}`}
                      >
                        {s.subject}
                      </span>
                      <span className="rounded-md bg-[#F0F2F5] px-1.5 py-0.5 text-[11px] text-[#5B6472]">
                        {s.grade}
                      </span>
                      {s.siblingCount > 1 && (
                        <span className="rounded-full bg-[#EEF2FF] px-1.5 py-0.5 text-[10px] font-medium text-[#3B5BDB]">
                          多科({s.siblingCount})
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#8E98A8]">
                      最近更新：{formatRelativeDate(s.updated_at)}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  {s.weakCount > 0 ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F5D0D0] bg-[#FDF2F2] px-2.5 py-1 text-[11px] font-semibold text-[#C94A4A]">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#C94A4A]" />
                      {s.weakCount} 薄弱
                    </span>
                  ) : (
                    <span className="rounded-full bg-[#EEF8F2] px-2.5 py-1 text-[11px] font-medium text-[#2B7A54]">
                      状态良好
                    </span>
                  )}

                  <button
                    type="button"
                    aria-label="档案操作菜单"
                    onClick={(e) => {
                      e.stopPropagation();
                      openActionSheet(s);
                    }}
                    className="rounded-lg p-1 text-[#8E98A8] hover:bg-[#F0F2F5]"
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-4 divide-x divide-[#EAEEF3] rounded-xl bg-[#F9FAFC] py-2.5 text-center">
                <div>
                  <div className="text-sm font-bold text-[#1F2937]">{s.total_lessons}</div>
                  <div className="text-[10px] text-[#8E98A8]">已上课次</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-[#1F2937]">{s.total_hours}</div>
                  <div className="text-[10px] text-[#8E98A8]">累计课时</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-[#1F2937]">¥{s.hourly_rate}</div>
                  <div className="text-[10px] text-[#8E98A8]">单价/课时</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-[#3B5BDB]">
                    ¥{formatMoney(s.total_fee)}
                  </div>
                  <div className="text-[10px] text-[#8E98A8]">累计课时费</div>
                </div>
              </div>

              <div className="mt-2.5 flex items-center justify-between border-t border-[#EAEEF3] pt-2.5">
                <div className="flex items-center gap-1.5 text-[11px]">
                  <span className="rounded bg-[#FDF2F2] px-1.5 py-0.5 text-[#C94A4A]">
                    薄弱 {s.weakCount}
                  </span>
                  <span className="rounded bg-[#FEF9EC] px-1.5 py-0.5 text-[#B57614]">
                    巩固 {s.consolidatingCount}
                  </span>
                  <span className="rounded bg-[#EEF8F2] px-1.5 py-0.5 text-[#2B7A54]">
                    掌握 {s.masteredCount}
                  </span>
                </div>
                <span className="inline-flex items-center text-xs text-[#8E98A8]">
                  查看档案 <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="card-surface py-10 text-center">
          <div className="text-sm font-semibold text-[#1F2937]">还没有学生档案</div>
          <p className="mt-1 text-xs text-[#8E98A8]">点击右下角「+ 新建学生」开始建档</p>
        </div>
      )}

      {/* 右下角悬浮按钮 */}
      <div className="pointer-events-none fixed bottom-6 left-0 right-0 z-20 flex justify-center">
        <div className="flex w-full max-w-[480px] justify-end px-4">
          <button
            type="button"
            onClick={openBlankCreateModal}
            className="pointer-events-auto inline-flex h-12 items-center gap-1.5 rounded-full bg-[#3B5BDB] px-5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(59,91,219,0.34)] active:scale-95"
          >
            <Plus className="h-4 w-4" />
            新建学生
          </button>
        </div>
      </div>

      {/* ==================== 长按卡片弹出的快捷操作抽屉 ==================== */}
      {actionStudent && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 sm:items-center sm:p-4"
          onClick={() => {
            setActionStudent(null);
            setConfirmingDelete(false);
          }}
        >
          <div
            className="safe-pb w-full max-w-[440px] rounded-t-[24px] bg-white p-5 shadow-2xl sm:rounded-[24px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-base font-bold text-[#1F2937]">{actionStudent.name}</span>
                  <span
                    className={`rounded-md border px-1.5 py-0.5 text-xs font-semibold ${getSubjectBadgeStyle(actionStudent.subject)}`}
                  >
                    {actionStudent.subject}
                  </span>
                  <span className="text-xs text-[#8E98A8]">{actionStudent.grade}</span>
                </div>
                <p className="mt-1 text-xs text-[#8E98A8]">
                  已上 {actionStudent.total_lessons} 次课（{actionStudent.total_hours} 课时）· 累计
                  ¥{formatMoney(actionStudent.total_fee)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActionStudent(null);
                  setConfirmingDelete(false);
                }}
                className="rounded-full p-1 text-[#8E98A8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {!confirmingDelete ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => openAddSubjectForStudent(actionStudent)}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#EDF2FF] text-sm font-semibold text-[#3B5BDB]"
                >
                  <BookPlus className="h-4 w-4" />为「{actionStudent.name}」新增其他科目档案
                </button>

                <button
                  type="button"
                  onClick={() => setConfirmingDelete(true)}
                  className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#F5D0D0] bg-[#FDF2F2] text-sm font-semibold text-[#C94A4A]"
                >
                  <Trash2 className="h-4 w-4" />
                  删除该科目档案
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActionStudent(null);
                    setConfirmingDelete(false);
                  }}
                  className="h-10 w-full rounded-xl bg-[#F0F2F5] text-sm font-medium text-[#5B6472]"
                >
                  取消
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#F5D0D0] bg-[#FDF2F2] p-4">
                <div className="text-sm font-bold text-[#C94A4A]">确认删除这份档案吗？</div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#5B6472]">
                  将彻底删除 <b>{actionStudent.name} · {actionStudent.subject}</b> 档案及名下{' '}
                  <b>{actionStudent.total_lessons}</b> 次课的记录，删除后不可恢复（不会影响该生的其他科目档案）。
                </p>
                <div className="mt-3.5 flex gap-2.5">
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="h-10 flex-1 rounded-xl bg-white text-xs font-semibold text-[#5B6472]"
                  >
                    点错了，保留
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    className="h-10 flex-1 rounded-xl bg-[#C94A4A] text-xs font-semibold text-white"
                  >
                    确认彻底删除
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== 新建学生 / 新增科目弹窗（支持多选学科） ==================== */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 sm:items-center sm:p-4"
          onClick={() => setShowCreate(false)}
        >
          <form
            onSubmit={handleCreateSubmit}
            onClick={(e) => e.stopPropagation()}
            className="safe-pb flex max-h-[88vh] w-full max-w-[440px] flex-col rounded-t-[24px] bg-white p-5 shadow-2xl sm:rounded-[24px]"
          >
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#1F2937]">
                {existingSubjectsForName.length > 0
                  ? `为「${form.name}」新增科目档案`
                  : '新建学生科目档案'}
              </h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-full p-1 text-[#8E98A8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-3.5 overflow-y-auto pr-0.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5B6472]">
                  学生姓名 <span className="text-[#C94A4A]">*</span>
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="例如：张子涵"
                  className="h-10 w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] px-3 text-sm outline-none focus:border-[#3B5BDB] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#5B6472]">
                  年级 <span className="text-[#C94A4A]">*</span>
                </label>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {GRADE_OPTIONS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, grade: g }))}
                      className={`rounded-full px-3 py-1 text-xs ${
                        form.grade === g
                          ? 'border border-[#C7D4FA] bg-[#EDF2FF] font-semibold text-[#3B5BDB]'
                          : 'bg-[#F3F5F8] text-[#5B6472]'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={form.grade}
                  onChange={(e) => setForm((f) => ({ ...f, grade: e.target.value }))}
                  placeholder="或手动输入其他年级"
                  className="h-9 w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] px-3 text-xs outline-none focus:border-[#3B5BDB] focus:bg-white"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-[#5B6472]">
                    辅导学科（支持多选） <span className="text-[#C94A4A]">*</span>
                  </label>
                  <span className="text-[11px] text-[#8E98A8]">勾选多科将分别独立建档</span>
                </div>

                {existingSubjectsForName.length > 0 && (
                  <div className="mb-2 rounded-lg bg-[#F6F8FF] px-2.5 py-1.5 text-[11px] text-[#5B6472]">
                    该学生已有科目：{existingSubjectsForName.join('、')}
                  </div>
                )}

                <div className="mb-2 flex flex-wrap gap-1.5">
                  {Array.from(new Set([...SUBJECT_OPTIONS, ...form.subjects])).map((sub) => {
                    const selected = form.subjects.includes(sub);
                    const alreadyHas = existingSubjectsForName.includes(sub);
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => toggleSubjectInForm(sub)}
                        className={`rounded-full px-3 py-1 text-xs transition ${
                          selected
                            ? 'border border-[#C7D4FA] bg-[#EDF2FF] font-semibold text-[#3B5BDB]'
                            : alreadyHas
                              ? 'bg-[#F0F2F5] text-[#A0AAB8]'
                              : 'bg-[#F3F5F8] text-[#5B6472]'
                        }`}
                      >
                        {sub}
                        {alreadyHas ? ' (已有)' : ''}
                      </button>
                    );
                  })}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={form.customSubject}
                    onChange={(e) => setForm((f) => ({ ...f, customSubject: e.target.value }))}
                    placeholder="其他科目（如：历史 / 地理 / 奥数）"
                    className="h-9 flex-1 rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] px-3 text-xs outline-none focus:border-[#3B5BDB] focus:bg-white"
                  />
                  {form.customSubject.trim() && (
                    <button
                      type="button"
                      onClick={handleAddCustomSubject}
                      className="h-9 shrink-0 rounded-xl bg-[#EDF2FF] px-3 text-xs font-semibold text-[#3B5BDB]"
                    >
                      + 添加
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#5B6472]">
                    课时单价（元/课时）
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={form.hourlyRate}
                    onChange={(e) => setForm((f) => ({ ...f, hourlyRate: e.target.value }))}
                    className="h-10 w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] px-3 text-sm outline-none focus:border-[#3B5BDB] focus:bg-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#5B6472]">
                    默认单次课时
                  </label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={form.defaultLessonHours}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, defaultLessonHours: e.target.value }))
                    }
                    className="h-10 w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] px-3 text-sm outline-none focus:border-[#3B5BDB] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5B6472]">
                  初始备注（选填）
                </label>
                <textarea
                  rows={2}
                  value={form.initialNote}
                  onChange={(e) => setForm((f) => ({ ...f, initialNote: e.target.value }))}
                  placeholder="例如：高三一轮复习，目标冲 120+"
                  className="w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] p-2.5 text-xs outline-none focus:border-[#3B5BDB] focus:bg-white"
                />
              </div>

              {formError && <p className="text-xs font-medium text-[#C94A4A]">{formError}</p>}
            </div>

            <div className="mt-4 flex gap-2.5 border-t border-[#EAEEF3] pt-3">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="h-11 flex-1 rounded-xl bg-[#F0F2F5] text-sm font-medium text-[#1F2937]"
              >
                取消
              </button>
              <button
                type="submit"
                className="h-11 flex-[2] rounded-xl bg-[#3B5BDB] text-sm font-semibold text-white"
              >
                {form.subjects.length + (form.customSubject.trim() ? 1 : 0) > 1
                  ? `创建 ${
                      new Set(
                        [...form.subjects, form.customSubject.trim()].filter(Boolean)
                      ).size
                    } 份科目档案`
                  : '创建并建档'}
              </button>
            </div>
          </form>
        </div>
      )}

      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} onDataChanged={refreshData} />
      )}

      {toast && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-slate-900/90 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
