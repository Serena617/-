'use client';

import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Check, Loader2, Sparkles, Wand2 } from 'lucide-react';
import { ParentReportModal } from '@/components/ParentReportModal';
import { analyzeLessonFeedback } from '@/lib/aiClient';
import {
  formatMoney,
  LESSON_HOUR_PRESETS,
  QUICK_LESSON_TAGS,
  REFINE_PRESETS,
  roundDecimal,
  STATUS_META,
} from '@/lib/format';
import { commitLessonUpdate, getStudentById } from '@/lib/storage';
import { KnowledgeStatus, LessonDiffPreview, LessonLog, Student } from '@/types';

function AddLessonInner() {
  const searchParams = useSearchParams();
  const id = searchParams.get('id') || '';
  const router = useRouter();
  const diffRef = useRef<HTMLDivElement>(null);

  const [student, setStudent] = useState<Student | null>(null);
  const [mounted, setMounted] = useState(false);

  const [lessonHours, setLessonHours] = useState<string>('2');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [rawFeedback, setRawFeedback] = useState('');

  const [analyzing, setAnalyzing] = useState(false);
  const [refining, setRefining] = useState(false);
  const [refineInstruction, setRefineInstruction] = useState('');
  const [usedModel, setUsedModel] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [diff, setDiff] = useState<LessonDiffPreview | null>(null);
  const [warmupText, setWarmupText] = useState('');
  const [committedLog, setCommittedLog] = useState<LessonLog | null>(null);

  useEffect(() => {
    if (id) {
      const stu = getStudentById(id);
      setStudent(stu);
      if (stu) setLessonHours(String(stu.default_lesson_hours || 2));
    }
    setMounted(true);
  }, [id]);

  if (!mounted) return <div className="min-h-screen bg-[#F6F7F9]" />;

  if (!student) {
    return (
      <div className="p-6 text-center">
        <p className="text-sm text-[#5B6472]">未找到该学生档案</p>
        <Link
          href="/"
          className="mt-4 inline-flex rounded-xl bg-[#3B5BDB] px-4 py-2 text-sm font-semibold text-white"
        >
          返回首页
        </Link>
      </div>
    );
  }

  const parsedHours = Number(lessonHours);
  const validHours = !Number.isNaN(parsedHours) && parsedHours > 0 ? roundDecimal(parsedHours, 2) : 0;
  const estimatedFee = roundDecimal(validHours * (student.hourly_rate || 0), 2);
  const enabledDiffCount = diff ? diff.knowledge_diffs.filter((d) => d.enabled).length : 0;

  const activeUnit = student.teaching_plan?.unit_roadmap?.find((u) => u.status === 'in_progress');
  const planSummary = [
    activeUnit ? `当前单元：${activeUnit.title}` : '',
    student.teaching_plan?.current_goal || '',
  ]
    .filter(Boolean)
    .join(' ｜ ');

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleFillSample = () => {
    if (student.subject === '数学') {
      setRawFeedback(
        '今天先复盘了配方法，移项变号比上次好多了，基础题基本能对，但还需要巩固。新讲了判别式与求根公式，代入系数负号时容易卡壳漏负号。二次根式有理化抽查了一道还是漏乘第二项。最后二十分钟略微有点走神。'
      );
    } else if (student.subject === '英语') {
      setRawFeedback(
        '今天复盘非限制性定语从句有明显进步，which和that基本分清了但as指代整句还需巩固。带做了一篇阅读理解主旨推断题，抓首尾段思路清晰很多，正确率稳了。完形填空上下文转折连词还是容易漏看。'
      );
    } else {
      setRawFeedback(
        `今天${student.name}课堂整体状态不错，主动提问比较多。重点复盘了上节课的薄弱知识点，基础题基本掌握了，但综合应用题审题还是容易马虎漏条件，下节课需要继续通过变式题巩固。`
      );
    }
    setSelectedTags(['思路清晰', '粗心失误']);
    setErrorMsg('');
  };

  const runAnalysis = async (isRefine: boolean) => {
    if (validHours <= 0) {
      setErrorMsg('请填写大于 0 的本次上课课时');
      return;
    }
    if (!rawFeedback.trim()) {
      setErrorMsg('请先输入本节课口语反馈');
      return;
    }
    if (isRefine && !refineInstruction.trim()) {
      setErrorMsg('请先输入或点选修改要求');
      return;
    }

    setErrorMsg('');
    if (isRefine) setRefining(true);
    else setAnalyzing(true);

    try {
      const { diffPreview, usedModel: modelLabel } = await analyzeLessonFeedback(
        student,
        rawFeedback.trim(),
        selectedTags,
        refineInstruction.trim() || undefined
      );
      setDiff(diffPreview);
      setUsedModel(modelLabel);
      setWarmupText(diffPreview.next_lesson_brief.warmup_review.join('\n'));
      if (!isRefine) {
        setTimeout(() => {
          diffRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 120);
      }
    } catch (err) {
      setErrorMsg((err as Error).message || 'AI 解析失败，请重试');
    } finally {
      setAnalyzing(false);
      setRefining(false);
    }
  };

  const handleCommit = () => {
    if (!diff || validHours <= 0) return;
    const { student: updated, lessonLog } = commitLessonUpdate(
      student._id,
      diff,
      rawFeedback.trim(),
      selectedTags,
      validHours
    );
    setStudent(updated);
    setCommittedLog(lessonLog);
  };

  return (
    <div className="min-h-screen px-4 pb-28 pt-3">
      <div className="mb-3 flex items-center justify-between">
        <Link
          href={`/student/?id=${encodeURIComponent(student._id)}`}
          className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-sm font-medium text-[#1F2937]"
        >
          <ArrowLeft className="h-4 w-4" />
          返回档案
        </Link>
        <span className="text-sm font-semibold text-[#1F2937]">课后极速记录</span>
        <span className="w-16" />
      </div>

      <div className="card-surface mb-3 flex items-center justify-between gap-2 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EDF2FF] text-sm font-bold text-[#3B5BDB]">
            {student.name.slice(0, 1)}
          </div>
          <div>
            <div className="text-sm font-bold text-[#1F2937]">
              {student.name} · 第 {student.total_lessons + 1} 次课
            </div>
            <div className="text-[11px] text-[#8E98A8]">
              {student.grade} · {student.subject} · 单价 ¥{student.hourly_rate}/课时
            </div>
          </div>
        </div>
        <span className="shrink-0 rounded-full bg-[#EDF2FF] px-2.5 py-1 text-xs font-semibold text-[#3B5BDB]">
          预计 ¥{formatMoney(estimatedFee)}
        </span>
      </div>

      {planSummary && (
        <div className="mb-3 flex items-center gap-2 rounded-xl border border-[#DCE4FA] bg-[#F4F7FF] px-3 py-2 text-[11px] text-[#5B6472]">
          <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#3B5BDB]">
            已载入教学计划
          </span>
          <span className="truncate">{planSummary}</span>
        </div>
      )}

      <section className="card-surface mb-4 space-y-3.5">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5B6472]">本次上课课时</span>
            <span className="text-[11px] text-[#8E98A8]">
              {validHours} 课时 × ¥{student.hourly_rate} = ¥{formatMoney(estimatedFee)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {LESSON_HOUR_PRESETS.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => setLessonHours(String(h))}
                className={`rounded-full px-3 py-1 text-xs ${
                  validHours === h
                    ? 'border border-[#C7D4FA] bg-[#EDF2FF] font-semibold text-[#3B5BDB]'
                    : 'bg-[#F3F5F8] text-[#5B6472]'
                }`}
              >
                {h} 课时
              </button>
            ))}
            <input
              type="number"
              min="0.5"
              step="0.5"
              value={lessonHours}
              onChange={(e) => setLessonHours(e.target.value)}
              placeholder="自定义"
              className="h-7 w-16 rounded-full border border-[#EAEEF3] bg-[#F6F7F9] px-2 text-center text-xs outline-none focus:border-[#3B5BDB]"
            />
          </div>
        </div>

        <div>
          <div className="mb-2 text-xs font-semibold text-[#5B6472]">课堂状态标签（可多选）</div>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_LESSON_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`rounded-full px-3 py-1 text-xs ${
                    active
                      ? 'border border-[#BAC8FF] bg-[#EDF2FF] font-semibold text-[#3B5BDB]'
                      : 'bg-[#F3F5F8] text-[#5B6472]'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="text-xs font-semibold text-[#5B6472]">口语化课堂流水账</span>
            <button
              type="button"
              onClick={handleFillSample}
              className="rounded-full bg-[#EDF2FF] px-2.5 py-0.5 text-[11px] font-medium text-[#3B5BDB]"
            >
              填入模拟口语
            </button>
          </div>
          <textarea
            rows={5}
            value={rawFeedback}
            onChange={(e) => setRawFeedback(e.target.value)}
            maxLength={1200}
            placeholder="建议直接点手机键盘「语音输入」，说 30 秒大白话即可：今天复习了什么、哪些题还卡壳、状态怎么样、下次准备讲啥……"
            className="w-full rounded-xl border border-[#EAEEF3] bg-[#F8F9FB] p-3 text-[13px] leading-relaxed text-[#1F2937] outline-none focus:border-[#3B5BDB] focus:bg-white"
          />
          <div className="mt-1 flex items-center justify-between text-[11px] text-[#8E98A8]">
            <span>无需排版，AI 自动结合历史档案与教学计划比对提取</span>
            <span>{rawFeedback.length}/1200</span>
          </div>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-[#F5D0D0] bg-[#FDF2F2] px-3 py-2 text-xs text-[#C94A4A]">
            {errorMsg}
          </div>
        )}

        <button
          type="button"
          disabled={analyzing}
          onClick={() => runAnalysis(false)}
          className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#3B5BDB] text-sm font-semibold text-white disabled:opacity-60"
        >
          {analyzing ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              正在比对历史档案并提取变更…
            </>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              {diff ? '重新 AI 智能整理' : 'AI 智能整理档案变更'}
            </>
          )}
        </button>
      </section>

      {diff && (
        <div ref={diffRef} className="space-y-3.5">
          <div className="rounded-2xl border border-[#D4DFFA] bg-gradient-to-br from-[#EEF2FF] to-[#F7F9FF] px-3.5 py-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-[#3B5BDB]">AI 档案变更预览（Diff）</span>
              {usedModel && (
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-[#5B6472]">
                  {usedModel}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#5B6472]">
              不会静默覆盖数据库，请检查并按需微调后一键确认写入。
            </p>
          </div>

          <section className="card-surface border-[#DCE4FA] bg-[#FCFDFE]">
            <div className="mb-2 flex items-center justify-between">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1F2937]">
                <Wand2 className="h-3.5 w-3.5 text-[#3B5BDB]" />
                给 AI 提一句修改要求
              </span>
              <span className="text-[11px] text-[#8E98A8]">定向重整简报或家长文案</span>
            </div>
            <div className="mb-2 flex flex-wrap gap-1.5">
              {REFINE_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    setRefineInstruction((cur) =>
                      cur.trim() && !cur.includes(preset) ? `${cur.trim()}；${preset}` : preset
                    )
                  }
                  className="rounded-full bg-[#F2F5FC] px-2.5 py-1 text-[11px] text-[#3B5BDB]"
                >
                  {preset}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={refineInstruction}
                onChange={(e) => setRefineInstruction(e.target.value)}
                placeholder="如：下节不讲新课，专攻错题；语气更温和"
                className="h-9 flex-1 rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] px-3 text-xs outline-none focus:border-[#3B5BDB] focus:bg-white"
              />
              <button
                type="button"
                disabled={refining}
                onClick={() => runAnalysis(true)}
                className="inline-flex h-9 shrink-0 items-center gap-1 rounded-xl bg-[#3B5BDB] px-3 text-xs font-semibold text-white disabled:opacity-60"
              >
                {refining && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {refining ? '重整中' : '按要求重整'}
              </button>
            </div>
          </section>

          <section className="card-surface">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[13px] font-semibold text-[#5B6472]">
                知识点状态变更（{enabledDiffCount}/{diff.knowledge_diffs.length}）
              </h2>
              <span className="text-[11px] text-[#8E98A8]">可取消勾选或修正状态</span>
            </div>

            <div className="space-y-2.5">
              {diff.knowledge_diffs.map((item, idx) => (
                <div
                  key={item.id}
                  className={`rounded-xl border border-[#EAEEF3] bg-[#F9FAFC] p-3 ${
                    item.enabled ? '' : 'opacity-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setDiff((prev) =>
                          prev
                            ? {
                                ...prev,
                                knowledge_diffs: prev.knowledge_diffs.map((d, i) =>
                                  i === idx ? { ...d, enabled: !d.enabled } : d
                                ),
                              }
                            : prev
                        )
                      }
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border text-white ${
                        item.enabled
                          ? 'border-[#3B5BDB] bg-[#3B5BDB]'
                          : 'border-[#C6CFDD] bg-white'
                      }`}
                    >
                      {item.enabled && <Check className="h-3.5 w-3.5" />}
                    </button>
                    <span className="flex-1 text-[13.5px] font-bold text-[#1F2937]">
                      {item.topic}
                    </span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium ${
                        item.action === 'new'
                          ? 'bg-[#EDF2FF] text-[#3B5BDB]'
                          : 'bg-[#F3EFFA] text-[#6B5B95]'
                      }`}
                    >
                      {item.action === 'new' ? '新增节点' : '状态演化'}
                    </span>
                  </div>

                  <div className="mt-2 flex items-center gap-2 text-[11px]">
                    {item.action === 'new' ? (
                      <span className="rounded-full bg-[#ECEFF4] px-2.5 py-0.5 text-[#8E98A8]">
                        新发现
                      </span>
                    ) : (
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${STATUS_META[item.prev_status!].badgeClass}`}
                      >
                        {STATUS_META[item.prev_status!].label}
                      </span>
                    )}
                    <span className="text-[#8E98A8]">→</span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-semibold ${STATUS_META[item.next_status].badgeClass}`}
                    >
                      {STATUS_META[item.next_status].label}
                    </span>
                  </div>

                  {item.enabled && (
                    <div className="mt-2 grid grid-cols-3 gap-1.5">
                      {(['weak', 'consolidating', 'mastered'] as KnowledgeStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            setDiff((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    knowledge_diffs: prev.knowledge_diffs.map((d, i) =>
                                      i === idx ? { ...d, next_status: st } : d
                                    ),
                                  }
                                : prev
                            )
                          }
                          className={`h-7 rounded-lg border text-[11px] ${
                            item.next_status === st
                              ? STATUS_META[st].activeBtnClass
                              : 'border-[#EAEEF3] bg-white text-[#5B6472]'
                          }`}
                        >
                          {STATUS_META[st].label}
                        </button>
                      ))}
                    </div>
                  )}

                  {item.prev_note && (
                    <p className="mt-2 text-[11px] text-[#8E98A8]">原备注：{item.prev_note}</p>
                  )}

                  <textarea
                    rows={2}
                    disabled={!item.enabled}
                    value={item.next_note}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDiff((prev) =>
                        prev
                          ? {
                              ...prev,
                              knowledge_diffs: prev.knowledge_diffs.map((d, i) =>
                                i === idx ? { ...d, next_note: val } : d
                              ),
                            }
                          : prev
                      );
                    }}
                    className="mt-2 w-full rounded-lg border border-[#EAEEF3] bg-white p-2 text-xs leading-relaxed text-[#1F2937] outline-none focus:border-[#3B5BDB]"
                  />
                </div>
              ))}
            </div>
          </section>

          <section className="card-surface">
            <h2 className="mb-2.5 text-[13px] font-semibold text-[#5B6472]">学习画像增量</h2>
            {diff.profile_diff.thinking_style_add.length === 0 &&
            !diff.profile_diff.has_attention_change &&
            !diff.profile_diff.has_communication_change ? (
              <div className="rounded-xl bg-[#F8F9FB] px-3 py-2.5 text-xs text-[#8E98A8]">
                本次反馈未观察到新的学习习惯或沟通变化，将保留原有学习画像（不编造）。
              </div>
            ) : (
              <div className="space-y-3">
                {diff.profile_diff.thinking_style_add.length > 0 && (
                  <div>
                    <div className="mb-1.5 text-[11.5px] font-semibold text-[#8E98A8]">
                      新增思维习惯标签（点击可移除）
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {diff.profile_diff.thinking_style_add.map((tag, i) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() =>
                            setDiff((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    profile_diff: {
                                      ...prev.profile_diff,
                                      thinking_style_add:
                                        prev.profile_diff.thinking_style_add.filter(
                                          (_, idx) => idx !== i
                                        ),
                                    },
                                  }
                                : prev
                            )
                          }
                          className="rounded-full bg-[#EDF2FF] px-3 py-1 text-xs font-medium text-[#3B5BDB]"
                        >
                          + {tag} ×
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {diff.profile_diff.has_attention_change && (
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-[11.5px] font-semibold text-[#8E98A8]">
                        注意力规律更新
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDiff((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  profile_diff: {
                                    ...prev.profile_diff,
                                    has_attention_change: false,
                                  },
                                }
                              : prev
                          )
                        }
                        className="text-[11px] text-[#C94A4A]"
                      >
                        保持原值
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={diff.profile_diff.next_attention_pattern}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDiff((prev) =>
                          prev
                            ? {
                                ...prev,
                                profile_diff: {
                                  ...prev.profile_diff,
                                  next_attention_pattern: val,
                                },
                              }
                            : prev
                        );
                      }}
                      className="w-full rounded-xl border border-[#EAEEF3] bg-[#F8F9FB] p-2.5 text-xs outline-none focus:border-[#3B5BDB] focus:bg-white"
                    />
                  </div>
                )}

                {diff.profile_diff.has_communication_change && (
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-[11.5px] font-semibold text-[#8E98A8]">
                        沟通偏好更新
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDiff((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  profile_diff: {
                                    ...prev.profile_diff,
                                    has_communication_change: false,
                                  },
                                }
                              : prev
                          )
                        }
                        className="text-[11px] text-[#C94A4A]"
                      >
                        保持原值
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={diff.profile_diff.next_communication_tips}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDiff((prev) =>
                          prev
                            ? {
                                ...prev,
                                profile_diff: {
                                  ...prev.profile_diff,
                                  next_communication_tips: val,
                                },
                              }
                            : prev
                        );
                      }}
                      className="w-full rounded-xl border border-[#EAEEF3] bg-[#F8F9FB] p-2.5 text-xs outline-none focus:border-[#3B5BDB] focus:bg-white"
                    />
                  </div>
                )}
              </div>
            )}
          </section>

          <section className="card-surface space-y-3">
            <h2 className="text-[13px] font-semibold text-[#5B6472]">下节课备课简报（支持微调）</h2>
            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-[#8E98A8]">
                热身复习（每行一条）
              </label>
              <textarea
                rows={3}
                value={warmupText}
                onChange={(e) => {
                  const val = e.target.value;
                  setWarmupText(val);
                  setDiff((prev) =>
                    prev
                      ? {
                          ...prev,
                          next_lesson_brief: {
                            ...prev.next_lesson_brief,
                            warmup_review: val
                              .split('\n')
                              .map((l) => l.trim())
                              .filter(Boolean),
                          },
                        }
                      : prev
                  );
                }}
                className="w-full rounded-xl border border-[#EAEEF3] bg-[#F8F9FB] p-2.5 text-xs leading-relaxed outline-none focus:border-[#3B5BDB] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-[#8E98A8]">
                新课推进建议
              </label>
              <textarea
                rows={2}
                value={diff.next_lesson_brief.new_topic_suggestion}
                onChange={(e) => {
                  const val = e.target.value;
                  setDiff((prev) =>
                    prev
                      ? {
                          ...prev,
                          next_lesson_brief: {
                            ...prev.next_lesson_brief,
                            new_topic_suggestion: val,
                          },
                        }
                      : prev
                  );
                }}
                className="w-full rounded-xl border border-[#EAEEF3] bg-[#F8F9FB] p-2.5 text-xs leading-relaxed outline-none focus:border-[#3B5BDB] focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-[11.5px] font-semibold text-[#8E98A8]">
                教学贴士
              </label>
              <textarea
                rows={2}
                value={diff.next_lesson_brief.teaching_reminder}
                onChange={(e) => {
                  const val = e.target.value;
                  setDiff((prev) =>
                    prev
                      ? {
                          ...prev,
                          next_lesson_brief: {
                            ...prev.next_lesson_brief,
                            teaching_reminder: val,
                          },
                        }
                      : prev
                  );
                }}
                className="w-full rounded-xl border border-[#EAEEF3] bg-[#F8F9FB] p-2.5 text-xs leading-relaxed outline-none focus:border-[#3B5BDB] focus:bg-white"
              />
            </div>
          </section>

          <section className="card-surface">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[13px] font-semibold text-[#5B6472]">家长版课后反馈文案</h2>
              <span className="text-[11px] text-[#8E98A8]">提交后支持一键复制与原生分享长图</span>
            </div>
            <textarea
              rows={8}
              value={diff.parent_report}
              onChange={(e) => {
                const val = e.target.value;
                setDiff((prev) => (prev ? { ...prev, parent_report: val } : prev));
              }}
              className="w-full rounded-xl border border-[#EAEEF3] bg-[#F8F9FB] p-3 text-xs leading-relaxed outline-none focus:border-[#3B5BDB] focus:bg-white"
            />
          </section>
        </div>
      )}

      {diff && (
        <div className="fixed bottom-0 left-0 right-0 z-30 flex justify-center">
          <div className="safe-pb flex w-full max-w-[480px] items-center justify-between gap-3 border-t border-[#EAEEF3] bg-white/95 px-4 pt-3 shadow-[0_-6px_20px_rgba(15,23,42,0.06)] backdrop-blur-md">
            <div>
              <div className="text-xs font-bold text-[#1F2937]">
                更新 {enabledDiffCount} 项知识点 · +{validHours} 课时
              </div>
              <div className="text-[11px] text-[#8E98A8]">
                本次课时费 ¥{formatMoney(estimatedFee)} 将同步计入档案
              </div>
            </div>
            <button
              type="button"
              onClick={handleCommit}
              className="h-10 shrink-0 rounded-xl bg-[#3B5BDB] px-5 text-sm font-semibold text-white"
            >
              确认更新档案
            </button>
          </div>
        </div>
      )}

      {committedLog && (
        <ParentReportModal
          student={student}
          lessonLog={committedLog}
          fromCommit
          onClose={() => router.push(`/student/?id=${encodeURIComponent(student._id)}`)}
        />
      )}
    </div>
  );
}

export default function AddLessonPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F6F7F9]" />}>
      <AddLessonInner />
    </Suspense>
  );
}
