'use client';

import { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { ParentReportModal } from '@/components/ParentReportModal';
import {
  formatMoney,
  formatRelativeDate,
  generateId,
  getSubjectBadgeStyle,
  roundDecimal,
  STATUS_META,
  SUBJECT_OPTIONS,
  UNIT_STATUS_META,
} from '@/lib/format';
import { formatScheduleSummary, WEEKDAY_OPTIONS } from '@/lib/schedule';
import {
  createStudent,
  deleteStudent,
  getLessonLogsByStudent,
  getStudentById,
  getStudents,
  markLessonsPaidBatch,
  toggleLessonPaymentStatus,
  updateKnowledgeNode,
  updateNextLessonBrief,
  updateStudentBilling,
  updateStudentSchedule,
  updateTeachingPlan,
} from '@/lib/storage';
import {
  KnowledgeNode,
  KnowledgeStatus,
  LessonLog,
  PlanUnitItem,
  Student,
  TeachingPlan,
  UnitStatus,
  WeeklyScheduleSlot,
} from '@/types';

function StudentDetailInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get('id') || '';

  const [student, setStudent] = useState<Student | null>(null);
  const [siblingArchives, setSiblingArchives] = useState<Student[]>([]);
  const [logs, setLogs] = useState<LessonLog[]>([]);
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<'archive' | 'history'>('archive');

  const [editingNode, setEditingNode] = useState<KnowledgeNode | null>(null);
  const [editStatus, setEditStatus] = useState<KnowledgeStatus>('weak');
  const [editNote, setEditNote] = useState('');

  const [showBilling, setShowBilling] = useState(false);
  const [billingRate, setBillingRate] = useState('120');
  const [billingHours, setBillingHours] = useState('2');

  const [showPlanModal, setShowPlanModal] = useState(false);
  const [planForm, setPlanForm] = useState<TeachingPlan>({
    current_goal: '',
    unit_roadmap: [],
    tutor_instructions: '',
  });

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showQuickAddSubject, setShowQuickAddSubject] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newSubjectRate, setNewSubjectRate] = useState('120');

  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleDraft, setScheduleDraft] = useState<WeeklyScheduleSlot[]>([]);

  const [showBriefModal, setShowBriefModal] = useState(false);
  const [briefWarmupText, setBriefWarmupText] = useState('');
  const [briefNewTopic, setBriefNewTopic] = useState('');
  const [briefReminder, setBriefReminder] = useState('');

  const [previewLog, setPreviewLog] = useState<LessonLog | null>(null);
  const [toast, setToast] = useState('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 1800);
  };

  const loadData = useCallback(() => {
    if (!id) return;
    const current = getStudentById(id);
    setStudent(current);
    setLogs(getLessonLogsByStudent(id));
    if (current) {
      const siblings = getStudents().filter((s) => s.name.trim() === current.name.trim());
      setSiblingArchives(siblings);
    } else {
      setSiblingArchives([]);
    }
  }, [id]);

  useEffect(() => {
    loadData();
    setMounted(true);
  }, [loadData]);

  if (!mounted) {
    return <div className="min-h-screen bg-[#F6F7F9]" />;
  }

  if (!student) {
    return (
      <div className="p-6 text-center">
        <p className="text-sm text-[#5B6472]">未找到该学生档案</p>
        <Link
          href="/"
          className="mt-4 inline-flex items-center gap-1 rounded-xl bg-[#3B5BDB] px-4 py-2 text-sm font-semibold text-white"
        >
          返回首页
        </Link>
      </div>
    );
  }

  const weakNodes = student.knowledge_nodes.filter((n) => n.status === 'weak');
  const consolidatingNodes = student.knowledge_nodes.filter((n) => n.status === 'consolidating');
  const masteredNodes = student.knowledge_nodes.filter((n) => n.status === 'mastered');
  const scheduleSummary = formatScheduleSummary(student.weekly_schedule);
  const unpaidLogs = logs.filter((l) => l.payment_status !== 'paid');
  const unpaidTotal = roundDecimal(
    unpaidLogs.reduce((acc, l) => acc + (l.lesson_fee || 0), 0),
    2
  );

  const handleOpenNode = (node: KnowledgeNode) => {
    setEditingNode(node);
    setEditStatus(node.status);
    setEditNote(node.note);
  };

  const handleSaveNode = () => {
    if (!editingNode) return;
    updateKnowledgeNode(student._id, editingNode.topic, { status: editStatus, note: editNote });
    setEditingNode(null);
    loadData();
    showToast('已更新知识点状态');
  };

  const handleOpenBilling = () => {
    setBillingRate(String(student.hourly_rate || 0));
    setBillingHours(String(student.default_lesson_hours || 2));
    setShowBilling(true);
  };

  const handleSaveBilling = () => {
    updateStudentBilling(student._id, {
      hourly_rate: Math.max(0, Number(billingRate) || 0),
      default_lesson_hours: Math.max(0.5, Number(billingHours) || 2),
    });
    setShowBilling(false);
    loadData();
    showToast('单价设置已保存');
  };

  const handleOpenSchedule = () => {
    setScheduleDraft((student.weekly_schedule || []).map((s) => ({ ...s })));
    setShowScheduleModal(true);
  };

  const handleAddScheduleSlot = () => {
    setScheduleDraft((prev) => [...prev, { weekday: 6, time: '14:00' }]);
  };

  const handleSaveSchedule = () => {
    updateStudentSchedule(student._id, scheduleDraft);
    setShowScheduleModal(false);
    loadData();
    showToast('每周固定课表已更新');
  };

  const handleOpenBriefModal = () => {
    setBriefWarmupText((student.next_lesson_brief?.warmup_review || []).join('\n'));
    setBriefNewTopic(student.next_lesson_brief?.new_topic_suggestion || '');
    setBriefReminder(student.next_lesson_brief?.teaching_reminder || '');
    setShowBriefModal(true);
  };

  const handleSaveBrief = () => {
    const warmupList = briefWarmupText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    updateNextLessonBrief(student._id, {
      warmup_review: warmupList,
      new_topic_suggestion: briefNewTopic,
      teaching_reminder: briefReminder,
    });
    setShowBriefModal(false);
    loadData();
    showToast('下节课备课简报已更新');
  };

  const handleTogglePayment = (logId: string) => {
    const updated = toggleLessonPaymentStatus(logId);
    loadData();
    if (updated) {
      showToast(updated.payment_status === 'paid' ? '已标记为已收款' : '已改为待结算');
    }
  };

  const handleSettleStudentAll = () => {
    const count = markLessonsPaidBatch({ studentId: student._id });
    if (count > 0) {
      loadData();
      showToast(`已将该生 ${count} 笔待结算全部标为已收款`);
    }
  };

  const handleCycleUnitStatus = (unitId: string) => {
    const order: UnitStatus[] = ['todo', 'in_progress', 'done'];
    const nextUnits = (student.teaching_plan?.unit_roadmap || []).map((u) =>
      u.id === unitId
        ? { ...u, status: order[(order.indexOf(u.status) + 1) % order.length] }
        : u
    );
    updateTeachingPlan(student._id, { ...student.teaching_plan, unit_roadmap: nextUnits });
    loadData();
    showToast('单元进度已更新');
  };

  const handleOpenPlan = () => {
    setPlanForm({
      current_goal: student.teaching_plan?.current_goal || '',
      unit_roadmap: (student.teaching_plan?.unit_roadmap || []).map((u) => ({ ...u })),
      tutor_instructions: student.teaching_plan?.tutor_instructions || '',
    });
    setShowPlanModal(true);
  };

  const handleAddUnit = () => {
    setPlanForm((p) => ({
      ...p,
      unit_roadmap: [
        ...p.unit_roadmap,
        {
          id: generateId('unit'),
          title: '',
          target_lessons: '预计 2 节课',
          status: p.unit_roadmap.some((u) => u.status === 'in_progress') ? 'todo' : 'in_progress',
        },
      ],
    }));
  };

  const handleSavePlan = () => {
    updateTeachingPlan(student._id, planForm);
    setShowPlanModal(false);
    loadData();
    showToast('阶段教学计划已保存');
  };

  const handleOpenQuickAddSubject = () => {
    const existingSubs = siblingArchives.map((s) => s.subject.trim());
    const suggested = SUBJECT_OPTIONS.find((sub) => !existingSubs.includes(sub)) || '';
    setNewSubjectName(suggested);
    setNewSubjectRate(String(student.hourly_rate || 120));
    setShowQuickAddSubject(true);
  };

  const handleConfirmQuickAddSubject = () => {
    if (!newSubjectName.trim()) {
      showToast('请选择或输入新科目名称');
      return;
    }
    const created = createStudent({
      name: student.name,
      grade: student.grade,
      subject: newSubjectName.trim(),
      hourly_rate: Math.max(0, Number(newSubjectRate) || 0),
      default_lesson_hours: student.default_lesson_hours || 2,
    });
    setShowQuickAddSubject(false);
    router.push(`/student/?id=${encodeURIComponent(created._id)}`);
  };

  const handleDeleteCurrentArchive = () => {
    const currentId = student._id;
    const remainingSibling = siblingArchives.find((s) => s._id !== currentId);
    deleteStudent(currentId);
    setShowDeleteConfirm(false);
    if (remainingSibling) {
      router.replace(`/student/?id=${encodeURIComponent(remainingSibling._id)}`);
    } else {
      router.replace('/');
    }
  };

  const renderKnowledgeGroup = (
    title: string,
    desc: string,
    status: KnowledgeStatus,
    nodes: KnowledgeNode[]
  ) => {
    if (nodes.length === 0) return null;
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <span
            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${STATUS_META[status].badgeClass}`}
          >
            {title} · {nodes.length}
          </span>
          <span className="text-[11px] text-[#8E98A8]">{desc}</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {nodes.map((node) => (
            <button
              key={node.topic}
              type="button"
              onClick={() => handleOpenNode(node)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-left text-xs font-medium ${STATUS_META[status].badgeClass}`}
            >
              <span>{node.topic}</span>
              <span className="text-[10px] opacity-75">第{node.last_tested_lesson}课</span>
            </button>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen px-4 pb-12 pt-3">
      <div className="mb-3 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-sm font-medium text-[#1F2937]"
        >
          <ArrowLeft className="h-4 w-4" />
          返回列表
        </Link>
        <span className="text-sm font-semibold text-[#1F2937]">
          {student.name} · {student.subject}档案
        </span>
        <button
          type="button"
          onClick={() => setShowDeleteConfirm(true)}
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-[#C94A4A] hover:bg-[#FDF2F2]"
        >
          <Trash2 className="h-3.5 w-3.5" />
          删除
        </button>
      </div>

      {/* 同学生多科目快切与加建条 */}
      <div className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-0.5">
        {siblingArchives.map((sib) => {
          const isCurrent = sib._id === student._id;
          return (
            <Link
              key={sib._id}
              href={`/student/?id=${encodeURIComponent(sib._id)}`}
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                isCurrent
                  ? getSubjectBadgeStyle(sib.subject)
                  : 'border-[#EAEEF3] bg-white text-[#5B6472]'
              }`}
            >
              {sib.subject}（{sib.total_lessons}课）
            </Link>
          );
        })}
        <button
          type="button"
          onClick={handleOpenQuickAddSubject}
          className="shrink-0 rounded-full border border-dashed border-[#BAC8FF] bg-[#F8FAFF] px-2.5 py-1 text-xs font-medium text-[#3B5BDB]"
        >
          + 新增科目
        </button>
      </div>

      <section className="card-surface mb-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#EDF2FF] text-lg font-bold text-[#3B5BDB]">
              {student.name.slice(0, 1)}
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-lg font-bold text-[#1F2937]">{student.name}</span>
                <span className="rounded-md bg-[#F0F2F5] px-2 py-0.5 text-[11px] text-[#5B6472]">
                  {student.grade} · {student.subject}
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-[#8E98A8]">
                最近更新：{formatRelativeDate(student.updated_at)}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenBilling}
            className="shrink-0 rounded-full bg-[#EDF2FF] px-3 py-1 text-xs font-medium text-[#3B5BDB]"
          >
            调整单价
          </button>
        </div>

        <div className="mt-3 grid grid-cols-3 divide-x divide-[#EAEEF3] rounded-xl bg-[#F9FAFC] py-2.5 text-center">
          <div>
            <div className="text-[13px] font-bold text-[#1F2937]">
              {student.total_lessons} 次 / {student.total_hours} 课时
            </div>
            <div className="text-[10px] text-[#8E98A8]">累计授课量</div>
          </div>
          <div>
            <div className="text-[13px] font-bold text-[#1F2937]">¥{student.hourly_rate}/课时</div>
            <div className="text-[10px] text-[#8E98A8]">当前单价</div>
          </div>
          <div>
            <div className="text-[13px] font-bold text-[#3B5BDB]">
              ¥{formatMoney(student.total_fee)}
            </div>
            <div className="text-[10px] text-[#8E98A8]">
              {unpaidTotal > 0 ? `待结 ¥${formatMoney(unpaidTotal)}` : '累计总课时费'}
            </div>
          </div>
        </div>

        {/* 固定上课时间表快捷条 */}
        <button
          type="button"
          onClick={handleOpenSchedule}
          className="mt-2.5 flex w-full items-center justify-between rounded-xl border border-[#EAEEF3] bg-[#F8FAFF] px-3 py-2 text-left text-xs"
        >
          <span className="inline-flex min-w-0 items-center gap-1.5 text-[#5B6472]">
            <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#3B5BDB]" />
            <span className="truncate">
              {scheduleSummary ? `固定课表：${scheduleSummary}` : '未设置固定课表（设置后首页按今天/明天置顶）'}
            </span>
          </span>
          <span className="ml-2 shrink-0 font-semibold text-[#3B5BDB]">设置</span>
        </button>

        <Link
          href={`/add-lesson/?id=${encodeURIComponent(student._id)}`}
          className="mt-3 flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#3B5BDB] text-sm font-semibold text-white shadow-[0_6px_16px_rgba(59,91,219,0.25)]"
        >
          <Plus className="h-4 w-4" />
          记录第 {student.total_lessons + 1} 次课反馈
        </Link>
      </section>

      <div className="mb-3.5 grid grid-cols-2 rounded-xl bg-[#E9EDF4] p-1">
        <button
          type="button"
          onClick={() => setActiveTab('archive')}
          className={`h-9 rounded-lg text-[13px] ${
            activeTab === 'archive'
              ? 'bg-white font-semibold text-[#1F2937] shadow-sm'
              : 'font-medium text-[#5B6472]'
          }`}
        >
          学情档案
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`h-9 rounded-lg text-[13px] ${
            activeTab === 'history'
              ? 'bg-white font-semibold text-[#1F2937] shadow-sm'
              : 'font-medium text-[#5B6472]'
          }`}
        >
          历史课次与报告（{logs.length}）
        </button>
      </div>

      {activeTab === 'archive' ? (
        <div className="space-y-3.5">
          <section className="card-surface border-[#D9E2FA] bg-gradient-to-b from-[#F8FAFF] to-white">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#3B5BDB]" />
                <h2 className="text-[15px] font-bold text-[#1F2937]">下节课备课简报</h2>
                <span className="rounded-full bg-[#EDF2FF] px-2 py-0.5 text-[10.5px] font-medium text-[#3B5BDB]">
                  第 {student.total_lessons + 1} 课
                </span>
              </div>
              <button
                type="button"
                onClick={handleOpenBriefModal}
                className="shrink-0 text-xs font-semibold text-[#3B5BDB]"
              >
                编辑简报
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <div className="mb-1 text-[11.5px] font-semibold text-[#8E98A8]">热身复习</div>
                {student.next_lesson_brief.warmup_review.length > 0 ? (
                  <ol className="space-y-1 text-[13px] text-[#1F2937]">
                    {student.next_lesson_brief.warmup_review.map((w, idx) => (
                      <li key={idx} className="flex gap-1.5 leading-relaxed">
                        <span className="font-semibold text-[#3B5BDB]">{idx + 1}.</span>
                        <span>{w}</span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="text-xs text-[#8E98A8]">暂无热身复习项</p>
                )}
              </div>

              <div>
                <div className="mb-1 text-[11.5px] font-semibold text-[#8E98A8]">新课推进建议</div>
                <p className="text-[13px] leading-relaxed text-[#1F2937]">
                  {student.next_lesson_brief.new_topic_suggestion || '待课后反馈生成'}
                </p>
              </div>

              <div>
                <div className="mb-1 text-[11.5px] font-semibold text-[#8E98A8]">教学贴士</div>
                <div className="rounded-xl bg-[#F4F6FB] px-3 py-2.5 text-[12.5px] leading-relaxed text-[#5B6472]">
                  {student.next_lesson_brief.teaching_reminder || '暂无特别提醒'}
                </div>
              </div>
            </div>
          </section>

          <section className="card-surface">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-[13px] font-semibold text-[#5B6472]">阶段教学计划</h2>
                <span className="rounded-full bg-[#EDF2FF] px-2 py-0.5 text-[10px] font-semibold text-[#3B5BDB]">
                  AI 每次必读
                </span>
              </div>
              <button
                type="button"
                onClick={handleOpenPlan}
                className="text-xs font-semibold text-[#3B5BDB]"
              >
                编辑计划
              </button>
            </div>

            {student.teaching_plan?.current_goal && (
              <div className="mb-3 rounded-xl border border-[#DCE4FA] bg-[#F6F8FF] px-3 py-2.5">
                <div className="text-[10.5px] font-semibold text-[#3B5BDB]">阶段目标</div>
                <div className="mt-0.5 text-[12.5px] font-semibold leading-relaxed text-[#1F2937]">
                  {student.teaching_plan.current_goal}
                </div>
              </div>
            )}

            {student.teaching_plan?.unit_roadmap?.length > 0 ? (
              <div className="mb-3">
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-[11.5px] font-semibold text-[#8E98A8]">单元进度路线图</span>
                  <span className="text-[11px] text-[#8E98A8]">轻触切换进度</span>
                </div>
                <div className="space-y-1.5">
                  {student.teaching_plan.unit_roadmap.map((u) => {
                    const meta = UNIT_STATUS_META[u.status];
                    return (
                      <button
                        key={u.id}
                        type="button"
                        onClick={() => handleCycleUnitStatus(u.id)}
                        className="flex w-full items-center gap-2.5 rounded-xl border border-[#EAEEF3] bg-[#F9FAFC] px-3 py-2 text-left"
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${meta.dotClass}`}
                        >
                          {meta.symbol}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`text-[12.5px] font-semibold ${
                              u.status === 'done'
                                ? 'text-[#8E98A8] line-through'
                                : 'text-[#1F2937]'
                            }`}
                          >
                            {u.title}
                          </div>
                          {u.target_lessons && (
                            <div className="text-[10.5px] text-[#8E98A8]">{u.target_lessons}</div>
                          )}
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${meta.pillClass}`}
                        >
                          {meta.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="mb-2 text-xs text-[#8E98A8]">
                暂无阶段单元安排，点击右上角「编辑计划」可设定月考/高考冲刺单元节奏。
              </p>
            )}

            {student.teaching_plan?.tutor_instructions && (
              <div>
                <div className="mb-1 text-[11.5px] font-semibold text-[#8E98A8]">
                  给 AI 的长期备课要求
                </div>
                <div className="rounded-xl bg-[#F8F9FB] px-3 py-2 text-xs leading-relaxed text-[#5B6472]">
                  {student.teaching_plan.tutor_instructions}
                </div>
              </div>
            )}
          </section>

          <section className="card-surface">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[13px] font-semibold text-[#5B6472]">动态知识图谱</h2>
              <span className="text-[11px] text-[#8E98A8]">点击标签查看备注或微调</span>
            </div>

            {student.knowledge_nodes.length === 0 ? (
              <p className="text-xs leading-relaxed text-[#8E98A8]">
                暂无知识点记录，完成首次课后记录后 AI 将自动提取并建立知识图谱。
              </p>
            ) : (
              <div className="space-y-3.5">
                {renderKnowledgeGroup('薄弱', '优先热身复习', 'weak', weakNodes)}
                {renderKnowledgeGroup('需巩固', '变式练习巩固', 'consolidating', consolidatingNodes)}
                {renderKnowledgeGroup('已掌握', '保持抽检即可', 'mastered', masteredNodes)}
              </div>
            )}
          </section>

          <section className="card-surface space-y-3">
            <h2 className="text-[13px] font-semibold text-[#5B6472]">隐性学习画像</h2>
            <div>
              <div className="mb-1.5 text-[11.5px] font-semibold text-[#8E98A8]">
                思维与解题习惯
              </div>
              {student.learning_profile.thinking_style.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {student.learning_profile.thinking_style.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-[#E3E8F3] bg-[#F3F5FA] px-2.5 py-1 text-xs text-[#1F2937]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#8E98A8]">暂未沉淀思维习惯标签</p>
              )}
            </div>

            <div>
              <div className="mb-1 text-[11.5px] font-semibold text-[#8E98A8]">注意力规律</div>
              <div className="rounded-xl bg-[#F8F9FB] px-3 py-2 text-xs leading-relaxed text-[#5B6472]">
                {student.learning_profile.attention_pattern || '暂无记录'}
              </div>
            </div>

            <div>
              <div className="mb-1 text-[11.5px] font-semibold text-[#8E98A8]">沟通与引导偏好</div>
              <div className="rounded-xl bg-[#F8F9FB] px-3 py-2 text-xs leading-relaxed text-[#5B6472]">
                {student.learning_profile.communication_tips || '暂无记录'}
              </div>
            </div>
          </section>
        </div>
      ) : (
        <div>
          {logs.length === 0 ? (
            <div className="card-surface py-10 text-center">
              <div className="text-sm font-semibold text-[#1F2937]">暂无历史课次记录</div>
              <p className="mt-1 text-xs text-[#8E98A8]">
                点击上方「记录本节课反馈」，自动生成课次时间轴与家长反馈单
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {unpaidLogs.length > 0 && (
                <div className="flex items-center justify-between rounded-2xl border border-[#F5E1B0] bg-[#FEF9EC] px-3.5 py-2.5">
                  <div className="text-xs text-[#B57614]">
                    待结算 <b>{unpaidLogs.length}</b> 节课，共 <b>¥{formatMoney(unpaidTotal)}</b>
                  </div>
                  <button
                    type="button"
                    onClick={handleSettleStudentAll}
                    className="rounded-full bg-[#2B7A54] px-3 py-1 text-[11px] font-semibold text-white"
                  >
                    全部标为已收款
                  </button>
                </div>
              )}

              {logs.map((log, idx) => (
                <div key={log._id} className="flex gap-2.5">
                  <div className="flex w-3 shrink-0 flex-col items-center pt-3.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#3B5BDB] ring-4 ring-[#EDF2FF]" />
                    {idx < logs.length - 1 && <span className="mt-1.5 w-px flex-1 bg-[#DCE3F2]" />}
                  </div>

                  <div className="card-surface flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-baseline gap-2">
                        <span className="text-sm font-bold text-[#1F2937]">
                          第 {log.lesson_number} 次课
                        </span>
                        <span className="text-[11px] text-[#8E98A8]">{log.lesson_date}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-full bg-[#EDF2FF] px-2 py-0.5 text-[11px] font-medium text-[#3B5BDB]">
                          {log.lesson_hours}课时·¥{log.lesson_fee}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleTogglePayment(log._id)}
                          className={`inline-flex items-center gap-0.5 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${
                            log.payment_status === 'paid'
                              ? 'border-[#C8E7D5] bg-[#EEF8F2] text-[#2B7A54]'
                              : 'border-[#F5E1B0] bg-[#FEF9EC] text-[#B57614]'
                          }`}
                        >
                          {log.payment_status === 'paid' ? (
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
                    </div>

                    {log.quick_tags.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {log.quick_tags.map((t) => (
                          <span
                            key={t}
                            className="rounded-full bg-[#F0F2F5] px-2 py-0.5 text-[11px] text-[#5B6472]"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    )}

                    {log.knowledge_changes.length > 0 && (
                      <div className="mt-2.5 space-y-1 rounded-xl bg-[#F9FAFC] px-2.5 py-2 text-[11.5px]">
                        {log.knowledge_changes.map((chg) => (
                          <div key={chg.id} className="flex items-center justify-between gap-2">
                            <span className="font-medium text-[#1F2937]">{chg.topic}</span>
                            <span className="shrink-0 text-[#5B6472]">
                              {chg.action === 'new'
                                ? '新发现'
                                : STATUS_META[chg.prev_status!].label}{' '}
                              → {STATUS_META[chg.next_status].label}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#5B6472]">
                      {log.raw_feedback}
                    </p>

                    <button
                      type="button"
                      onClick={() => setPreviewLog(log)}
                      className="mt-3 h-9 w-full rounded-xl bg-[#EDF2FF] text-xs font-semibold text-[#3B5BDB]"
                    >
                      查看 / 分享家长反馈单
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {editingNode && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 sm:items-center sm:p-4"
          onClick={() => setEditingNode(null)}
        >
          <div
            className="safe-pb w-full max-w-[440px] rounded-t-[24px] bg-white p-5 sm:rounded-[24px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-[15px] font-bold text-[#1F2937]">{editingNode.topic}</h3>
              <button
                type="button"
                onClick={() => setEditingNode(null)}
                className="rounded-full p-1 text-[#8E98A8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-[#8E98A8]">
              最近检验：第 {editingNode.last_tested_lesson} 次课
            </p>

            <div className="mt-4">
              <div className="mb-2 text-xs font-semibold text-[#5B6472]">掌握状态</div>
              <div className="grid grid-cols-3 gap-2">
                {(['weak', 'consolidating', 'mastered'] as KnowledgeStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setEditStatus(st)}
                    className={`h-10 rounded-xl border text-xs ${
                      editStatus === st
                        ? STATUS_META[st].activeBtnClass
                        : 'border-transparent bg-[#F3F5F8] font-medium text-[#5B6472]'
                    }`}
                  >
                    {STATUS_META[st].label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 text-xs font-semibold text-[#5B6472]">历史备注</div>
              <textarea
                rows={3}
                value={editNote}
                onChange={(e) => setEditNote(e.target.value)}
                className="w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] p-3 text-xs outline-none focus:border-[#3B5BDB] focus:bg-white"
              />
            </div>

            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => setEditingNode(null)}
                className="h-11 flex-1 rounded-xl bg-[#F0F2F5] text-sm font-medium"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveNode}
                className="h-11 flex-[2] rounded-xl bg-[#3B5BDB] text-sm font-semibold text-white"
              >
                保存修改
              </button>
            </div>
          </div>
        </div>
      )}

      {showBilling && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 sm:items-center sm:p-4"
          onClick={() => setShowBilling(false)}
        >
          <div
            className="safe-pb w-full max-w-[440px] rounded-t-[24px] bg-white p-5 sm:rounded-[24px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-[15px] font-bold">调整课时单价</h3>
              <button
                type="button"
                onClick={() => setShowBilling(false)}
                className="rounded-full p-1 text-[#8E98A8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-4 text-xs text-[#8E98A8]">
              修改后仅对后续新记录课次生效，已记账的历史课次保持原单价快照。
            </p>

            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5B6472]">
                  课时单价（元/课时）
                </label>
                <input
                  type="number"
                  min="0"
                  value={billingRate}
                  onChange={(e) => setBillingRate(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] px-3 text-sm outline-none focus:border-[#3B5BDB]"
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
                  value={billingHours}
                  onChange={(e) => setBillingHours(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] px-3 text-sm outline-none focus:border-[#3B5BDB]"
                />
              </div>
            </div>

            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowBilling(false)}
                className="h-11 flex-1 rounded-xl bg-[#F0F2F5] text-sm font-medium"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveBilling}
                className="h-11 flex-[2] rounded-xl bg-[#3B5BDB] text-sm font-semibold text-white"
              >
                保存设置
              </button>
            </div>
          </div>
        </div>
      )}

      {showPlanModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 sm:items-center sm:p-4"
          onClick={() => setShowPlanModal(false)}
        >
          <div
            className="safe-pb flex max-h-[88vh] w-full max-w-[440px] flex-col rounded-t-[24px] bg-white p-5 sm:rounded-[24px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-[15px] font-bold">编辑阶段教学计划</h3>
              <button
                type="button"
                onClick={() => setShowPlanModal(false)}
                className="rounded-full p-1 text-[#8E98A8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-xs text-[#8E98A8]">
              AI 每次整理课后记录时都会读取这里的阶段目标、单元进度与长期要求。
            </p>

            <div className="flex-1 space-y-3.5 overflow-y-auto pr-0.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5B6472]">
                  阶段目标 / 考试节点
                </label>
                <input
                  type="text"
                  value={planForm.current_goal}
                  onChange={(e) => setPlanForm((p) => ({ ...p, current_goal: e.target.value }))}
                  placeholder="如：2027 高考一轮复习 · 1 月底冲 115+"
                  className="h-10 w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] px-3 text-xs outline-none focus:border-[#3B5BDB] focus:bg-white"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#5B6472]">近期单元路线图</span>
                  <button
                    type="button"
                    onClick={handleAddUnit}
                    className="rounded-full bg-[#EDF2FF] px-2.5 py-1 text-[11px] font-semibold text-[#3B5BDB]"
                  >
                    + 添加单元
                  </button>
                </div>

                <div className="space-y-2">
                  {planForm.unit_roadmap.map((u: PlanUnitItem, idx: number) => (
                    <div
                      key={u.id}
                      className="space-y-2 rounded-xl border border-[#EAEEF3] bg-[#F8F9FB] p-2.5"
                    >
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={u.title}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPlanForm((p) => ({
                              ...p,
                              unit_roadmap: p.unit_roadmap.map((item, i) =>
                                i === idx ? { ...item, title: val } : item
                              ),
                            }));
                          }}
                          placeholder="单元名称（如：立体几何空间向量）"
                          className="h-8 flex-1 rounded-lg border border-[#EAEEF3] bg-white px-2.5 text-xs outline-none focus:border-[#3B5BDB]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setPlanForm((p) => ({
                              ...p,
                              unit_roadmap: p.unit_roadmap.filter((_, i) => i !== idx),
                            }))
                          }
                          className="p-1 text-[#C94A4A]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={u.target_lessons || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPlanForm((p) => ({
                              ...p,
                              unit_roadmap: p.unit_roadmap.map((item, i) =>
                                i === idx ? { ...item, target_lessons: val } : item
                              ),
                            }));
                          }}
                          placeholder="周期/预计课时（如：预计 3 节课）"
                          className="h-8 flex-1 rounded-lg border border-[#EAEEF3] bg-white px-2.5 text-xs outline-none focus:border-[#3B5BDB]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const order: UnitStatus[] = ['todo', 'in_progress', 'done'];
                            const next = order[(order.indexOf(u.status) + 1) % order.length];
                            setPlanForm((p) => ({
                              ...p,
                              unit_roadmap: p.unit_roadmap.map((item, i) =>
                                i === idx ? { ...item, status: next } : item
                              ),
                            }));
                          }}
                          className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold ${UNIT_STATUS_META[u.status].pillClass}`}
                        >
                          {UNIT_STATUS_META[u.status].label} ↻
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5B6472]">
                  给 AI 的长期备课与沟通要求
                </label>
                <textarea
                  rows={3}
                  value={planForm.tutor_instructions}
                  onChange={(e) =>
                    setPlanForm((p) => ({ ...p, tutor_instructions: e.target.value }))
                  }
                  placeholder="例如：每次课必须带 1 道高考真题；下节课简报紧扣当前进行中单元"
                  className="w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] p-2.5 text-xs outline-none focus:border-[#3B5BDB] focus:bg-white"
                />
              </div>
            </div>

            <div className="mt-4 flex gap-2.5 border-t border-[#EAEEF3] pt-3">
              <button
                type="button"
                onClick={() => setShowPlanModal(false)}
                className="h-11 flex-1 rounded-xl bg-[#F0F2F5] text-sm font-medium"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSavePlan}
                className="h-11 flex-[2] rounded-xl bg-[#3B5BDB] text-sm font-semibold text-white"
              >
                保存教学计划
              </button>
            </div>
          </div>
        </div>
      )}

      {previewLog && (
        <ParentReportModal
          student={student}
          lessonLog={previewLog}
          onClose={() => setPreviewLog(null)}
        />
      )}

      {/* 弹窗：为该生快速新增其他科目档案 */}
      {showQuickAddSubject && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 sm:items-center sm:p-4"
          onClick={() => setShowQuickAddSubject(false)}
        >
          <div
            className="safe-pb w-full max-w-[440px] rounded-t-[24px] bg-white p-5 sm:rounded-[24px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-[15px] font-bold">为「{student.name}」新增科目档案</h3>
              <button
                type="button"
                onClick={() => setShowQuickAddSubject(false)}
                className="rounded-full p-1 text-[#8E98A8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3.5 text-xs text-[#8E98A8]">
              每个科目独立维护动态知识图谱、阶段教学计划与课次账单。
            </p>

            <div className="space-y-3">
              <div>
                <div className="mb-1.5 text-xs font-semibold text-[#5B6472]">选择或输入新科目</div>
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {SUBJECT_OPTIONS.map((sub) => {
                    const already = siblingArchives.some((s) => s.subject.trim() === sub);
                    return (
                      <button
                        key={sub}
                        type="button"
                        onClick={() => setNewSubjectName(sub)}
                        className={`rounded-full px-3 py-1 text-xs ${
                          newSubjectName === sub
                            ? 'border border-[#C7D4FA] bg-[#EDF2FF] font-semibold text-[#3B5BDB]'
                            : already
                              ? 'bg-[#F0F2F5] text-[#A0AAB8]'
                              : 'bg-[#F3F5F8] text-[#5B6472]'
                        }`}
                      >
                        {sub}
                        {already ? ' (已有)' : ''}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={newSubjectName}
                  onChange={(e) => setNewSubjectName(e.target.value)}
                  placeholder="或输入其他科目名称"
                  className="h-9 w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] px-3 text-xs outline-none focus:border-[#3B5BDB] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5B6472]">
                  该科目课时单价（元/课时）
                </label>
                <input
                  type="number"
                  min="0"
                  value={newSubjectRate}
                  onChange={(e) => setNewSubjectRate(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] px-3 text-sm outline-none focus:border-[#3B5BDB]"
                />
              </div>
            </div>

            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowQuickAddSubject(false)}
                className="h-11 flex-1 rounded-xl bg-[#F0F2F5] text-sm font-medium"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleConfirmQuickAddSubject}
                className="h-11 flex-[2] rounded-xl bg-[#3B5BDB] text-sm font-semibold text-white"
              >
                创建新科目档案
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 弹窗：手动编辑下节课备课简报 */}
      {showBriefModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 sm:items-center sm:p-4"
          onClick={() => setShowBriefModal(false)}
        >
          <div
            className="safe-pb flex max-h-[88vh] w-full max-w-[440px] flex-col rounded-t-[24px] bg-white p-5 sm:rounded-[24px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-[15px] font-bold">编辑下节课备课简报</h3>
              <button
                type="button"
                onClick={() => setShowBriefModal(false)}
                className="rounded-full p-1 text-[#8E98A8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-xs text-[#8E98A8]">
              你可以在 AI 建议的基础上随时补充或改写，保存后会同步更新到首页「近期备课提示」。
            </p>

            <div className="flex-1 space-y-3.5 overflow-y-auto pr-0.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5B6472]">
                  热身复习（每行一条）
                </label>
                <textarea
                  rows={4}
                  value={briefWarmupText}
                  onChange={(e) => setBriefWarmupText(e.target.value)}
                  placeholder="每行写一条课前热身安排，例如：\n抽查 2 道配方法移项变号错题\n听写上周 10 个核心高频词"
                  className="w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] p-2.5 text-xs leading-relaxed outline-none focus:border-[#3B5BDB] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5B6472]">
                  新课推进建议
                </label>
                <textarea
                  rows={3}
                  value={briefNewTopic}
                  onChange={(e) => setBriefNewTopic(e.target.value)}
                  placeholder="例如：推进判别式与求根公式，重点讲含参讨论"
                  className="w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] p-2.5 text-xs leading-relaxed outline-none focus:border-[#3B5BDB] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#5B6472]">
                  教学贴士 / 课前提醒
                </label>
                <textarea
                  rows={3}
                  value={briefReminder}
                  onChange={(e) => setBriefReminder(e.target.value)}
                  placeholder="例如：把难点放在前 40 分钟讲完，记得检查学校月考卷"
                  className="w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] p-2.5 text-xs leading-relaxed outline-none focus:border-[#3B5BDB] focus:bg-white"
                />
              </div>
            </div>

            <div className="mt-4 flex gap-2.5 border-t border-[#EAEEF3] pt-3">
              <button
                type="button"
                onClick={() => setShowBriefModal(false)}
                className="h-11 flex-1 rounded-xl bg-[#F0F2F5] text-sm font-medium"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveBrief}
                className="h-11 flex-[2] rounded-xl bg-[#3B5BDB] text-sm font-semibold text-white"
              >
                保存简报
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 弹窗：设置每周固定课表 */}
      {showScheduleModal && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 sm:items-center sm:p-4"
          onClick={() => setShowScheduleModal(false)}
        >
          <div
            className="safe-pb flex max-h-[85vh] w-full max-w-[440px] flex-col rounded-t-[24px] bg-white p-5 sm:rounded-[24px]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-1 flex items-center justify-between">
              <h3 className="text-[15px] font-bold">设置每周固定课表</h3>
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="rounded-full p-1 text-[#8E98A8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mb-3 text-xs text-[#8E98A8]">
              设置后，首页「近期备课提示」会自动按今天、明天要上课的学生置顶排序。
            </p>

            <div className="flex-1 space-y-2.5 overflow-y-auto pr-0.5">
              {scheduleDraft.length === 0 ? (
                <div className="rounded-xl bg-[#F8F9FB] py-6 text-center text-xs text-[#8E98A8]">
                  暂未添加固定上课时间，点击下方「+ 添加上课时间」
                </div>
              ) : (
                scheduleDraft.map((slot, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 rounded-xl border border-[#EAEEF3] bg-[#F8F9FB] p-2.5"
                  >
                    <select
                      value={slot.weekday}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setScheduleDraft((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, weekday: val } : item))
                        );
                      }}
                      className="h-9 rounded-lg border border-[#EAEEF3] bg-white px-2 text-xs font-medium text-[#1F2937] outline-none"
                    >
                      {WEEKDAY_OPTIONS.map((w) => (
                        <option key={w.value} value={w.value}>
                          每{w.label}
                        </option>
                      ))}
                    </select>

                    <input
                      type="time"
                      value={slot.time}
                      onChange={(e) => {
                        const val = e.target.value;
                        setScheduleDraft((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, time: val } : item))
                        );
                      }}
                      className="h-9 flex-1 rounded-lg border border-[#EAEEF3] bg-white px-2.5 text-xs outline-none focus:border-[#3B5BDB]"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setScheduleDraft((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1.5 text-[#C94A4A]"
                      aria-label="删除时段"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))
              )}

              <button
                type="button"
                onClick={handleAddScheduleSlot}
                className="flex h-9 w-full items-center justify-center gap-1 rounded-xl border border-dashed border-[#BAC8FF] bg-[#F8FAFF] text-xs font-semibold text-[#3B5BDB]"
              >
                <Plus className="h-3.5 w-3.5" />
                添加上课时间
              </button>
            </div>

            <div className="mt-4 flex gap-2.5 border-t border-[#EAEEF3] pt-3">
              <button
                type="button"
                onClick={() => setShowScheduleModal(false)}
                className="h-11 flex-1 rounded-xl bg-[#F0F2F5] text-sm font-medium"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveSchedule}
                className="h-11 flex-[2] rounded-xl bg-[#3B5BDB] text-sm font-semibold text-white"
              >
                保存课表
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 弹窗：删除当前科目档案二次确认 */}
      {showDeleteConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setShowDeleteConfirm(false)}
        >
          <div
            className="w-full max-w-[380px] rounded-2xl bg-white p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold text-[#C94A4A]">确认删除该科目档案？</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#5B6472]">
              将彻底删除 <b>{student.name} · {student.subject}</b> 档案及名下{' '}
              <b>{logs.length}</b> 条历史课次记录，删除后无法恢复
              {siblingArchives.length > 1 ? '（不会影响该生的其他科目档案）' : ''}。
            </p>
            <div className="mt-4 flex gap-2.5">
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(false)}
                className="h-10 flex-1 rounded-xl bg-[#F0F2F5] text-xs font-semibold text-[#5B6472]"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleDeleteCurrentArchive}
                className="h-10 flex-1 rounded-xl bg-[#C94A4A] text-xs font-semibold text-white"
              >
                确认删除
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed left-1/2 top-16 z-50 -translate-x-1/2 rounded-full bg-slate-900/90 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}

export default function StudentDetailPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F6F7F9]" />}>
      <StudentDetailInner />
    </Suspense>
  );
}
