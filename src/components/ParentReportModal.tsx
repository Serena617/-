'use client';

import { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { Check, Copy, Image as ImageIcon, Share2, X } from 'lucide-react';
import { STATUS_META } from '@/lib/format';
import { renderReportPosterDataUrl } from '@/lib/posterCanvas';
import { LessonLog, Student } from '@/types';

interface ParentReportModalProps {
  student: Student;
  lessonLog: LessonLog;
  fromCommit?: boolean;
  onClose: () => void;
}

export function ParentReportModal({
  student,
  lessonLog,
  fromCommit = false,
  onClose,
}: ParentReportModalProps) {
  const [copied, setCopied] = useState(false);
  const [posterDataUrl, setPosterDataUrl] = useState<string | null>(null);
  const [statusTip, setStatusTip] = useState('');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(lessonLog.parent_report);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = lessonLog.parent_report;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleGenerateAndSharePoster = async () => {
    const dataUrl = renderReportPosterDataUrl({
      studentName: student.name,
      grade: student.grade,
      subject: student.subject,
      lessonNumber: lessonLog.lesson_number,
      lessonDate: lessonLog.lesson_date,
      lessonHours: lessonLog.lesson_hours,
      reportText: lessonLog.parent_report,
      knowledgeChanges: lessonLog.knowledge_changes,
    });
    setPosterDataUrl(dataUrl);

    if (Capacitor.isNativePlatform()) {
      try {
        const base64Data = dataUrl.replace(/^data:image\/png;base64,/, '');
        const fileName = `report_${student._id}_L${lessonLog.lesson_number}_${Date.now()}.png`;
        const written = await Filesystem.writeFile({
          path: fileName,
          data: base64Data,
          directory: Directory.Cache,
        });
        await Share.share({
          title: `${student.name} 第${lessonLog.lesson_number}次课学情反馈单`,
          url: written.uri,
          dialogTitle: '发送给家长或保存到相册',
        });
        setStatusTip('已调起系统分享菜单，可直接发给微信家长或存图');
        return;
      } catch (err) {
        console.error('原生分享长图失败', err);
        setStatusTip('长图已生成，可截屏保存或使用一键复制文案');
        return;
      }
    }

    try {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = `${student.name}-第${lessonLog.lesson_number}次课反馈单.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setStatusTip('已生成高清长图');
    } catch {
      setStatusTip('已生成高清长图，可长按保存');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 backdrop-blur-[2px]"
      onClick={fromCommit ? undefined : onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-[420px] flex-col rounded-[24px] bg-[#F7F8FA] p-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          {fromCommit ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF8F2] px-3 py-1 text-xs font-semibold text-[#2B7A54]">
              <Check className="h-3.5 w-3.5" />
              档案与课次记录已更新
            </span>
          ) : (
            <span className="text-sm font-semibold text-[#1F2937]">家长反馈单预览</span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-[#8E98A8] hover:bg-black/5"
            aria-label="关闭"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto pr-0.5">
          {posterDataUrl ? (
            <div className="space-y-2.5">
              {statusTip && (
                <div className="rounded-xl bg-[#EDF2FF] px-3 py-2 text-center text-xs text-[#3B5BDB]">
                  {statusTip}
                </div>
              )}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={posterDataUrl}
                alt="家长课后反馈单长图"
                className="w-full rounded-2xl border border-[#E5E9F0] shadow-sm"
              />
              <button
                type="button"
                onClick={() => setPosterDataUrl(null)}
                className="w-full py-1.5 text-center text-xs font-medium text-[#5B6472]"
              >
                返回卡片文本视图
              </button>
            </div>
          ) : (
            <div className="overflow-hidden rounded-2xl border border-[#E5E9F0] bg-white">
              <div className="bg-gradient-to-br from-[#3B5BDB] to-[#5C7CFA] px-4 py-4 text-white">
                <div className="text-[11px] text-white/85">课后学情反馈单 · 1对1 专属成长档案</div>
                <div className="mt-1 text-lg font-bold">
                  {student.name} · {student.grade}
                  {student.subject}
                </div>
                <div className="mt-1 text-xs text-white/90">
                  第 {lessonLog.lesson_number} 次课 ｜ {lessonLog.lesson_hours} 课时 ｜{' '}
                  {lessonLog.lesson_date}
                </div>
              </div>

              <div className="p-4">
                {lessonLog.knowledge_changes.length > 0 && (
                  <div className="mb-3.5 border-b border-[#EAEEF3] pb-3">
                    <div className="mb-2 text-xs font-semibold text-[#5B6472]">本节知识点跟踪</div>
                    <div className="space-y-1.5">
                      {lessonLog.knowledge_changes.map((chg) => (
                        <div key={chg.id} className="flex items-center gap-2 text-xs">
                          <span
                            className={`shrink-0 rounded-md px-1.5 py-0.5 text-[11px] font-semibold ${STATUS_META[chg.next_status].badgeClass}`}
                          >
                            {STATUS_META[chg.next_status].label}
                          </span>
                          <span className="text-[#1F2937]">{chg.topic}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mb-2 text-xs font-semibold text-[#5B6472]">老师课后反馈</div>
                <div className="whitespace-pre-wrap text-[13px] leading-relaxed text-[#2B3445]">
                  {lessonLog.parent_report}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-3.5 flex gap-2.5">
          <button
            type="button"
            onClick={handleGenerateAndSharePoster}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#EEF1F6] text-sm font-medium text-[#1F2937]"
          >
            {Capacitor.isNativePlatform() ? (
              <Share2 className="h-4 w-4" />
            ) : (
              <ImageIcon className="h-4 w-4" />
            )}
            {Capacitor.isNativePlatform() ? '分享/存长图' : '生成保存长图'}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#3B5BDB] text-sm font-semibold text-white"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? '已复制文案' : '一键复制文案'}
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className={`mt-2.5 w-full py-1.5 text-center text-xs font-semibold ${
            fromCommit ? 'text-[#3B5BDB]' : 'text-[#8E98A8]'
          }`}
        >
          {fromCommit ? '完成并返回学生档案' : '关闭预览'}
        </button>
      </div>
    </div>
  );
}
