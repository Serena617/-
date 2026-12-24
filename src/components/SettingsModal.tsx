'use client';

import { useRef, useState } from 'react';
import {
  ArrowDownToLine,
  Download,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  APP_VERSION,
  checkGithubReleaseUpdate,
  ReleaseUpdateInfo,
} from '@/lib/appVersion';
import {
  exportBackupJson,
  getSettings,
  importBackupJson,
  resetAllDemoData,
  saveSettings,
} from '@/lib/storage';
import { AppSettings } from '@/types';

interface SettingsModalProps {
  onClose: () => void;
  onDataChanged: () => void;
}

const VENDOR_PRESETS = [
  { name: 'DeepSeek', baseUrl: 'https://api.deepseek.com', model: 'deepseek-chat' },
  {
    name: '通义千问',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    model: 'qwen-plus',
  },
  {
    name: 'Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai/',
    model: 'gemini-2.5-flash',
  },
];

export function SettingsModal({ onClose, onDataChanged }: SettingsModalProps) {
  const [settings, setSettings] = useState<AppSettings>(() => getSettings());
  const [message, setMessage] = useState('');
  const [confirmingReset, setConfirmingReset] = useState(false);

  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateInfo, setUpdateInfo] = useState<ReleaseUpdateInfo | null>(null);
  const [updateError, setUpdateError] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSave = () => {
    saveSettings(settings);
    onDataChanged();
    setMessage('设置已保存');
    setTimeout(() => onClose(), 450);
  };

  const handleCheckUpdate = async () => {
    saveSettings(settings);
    setCheckingUpdate(true);
    setUpdateError('');
    setUpdateInfo(null);
    try {
      const info = await checkGithubReleaseUpdate(settings.githubRepo, settings.useGhMirror);
      setUpdateInfo(info);
    } catch (err) {
      setUpdateError((err as Error).message || '检查更新失败');
    } finally {
      setCheckingUpdate(false);
    }
  };

  const handleOpenDownload = (url: string) => {
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const handleExport = () => {
    const json = exportBackupJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `学情档案备份-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    setMessage('已导出 JSON 备份文件');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const { studentsCount, logsCount } = importBackupJson(text);
      onDataChanged();
      setMessage(`已恢复 ${studentsCount} 份科目档案与 ${logsCount} 条课次记录`);
    } catch (err) {
      setMessage((err as Error).message || '导入失败');
    } finally {
      e.target.value = '';
    }
  };

  const handleResetDemo = () => {
    resetAllDemoData();
    setConfirmingReset(false);
    onDataChanged();
    setMessage('已恢复初始演示数据');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="safe-pb flex max-h-[90vh] w-full max-w-[440px] flex-col rounded-t-[24px] bg-white p-5 shadow-2xl sm:rounded-[24px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#3B5BDB]" />
            <h2 className="text-base font-bold text-[#1F2937]">AI 引擎、备份与更新</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full p-1 text-[#8E98A8]">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto pr-0.5">
          {/* 1. AI 引擎配置 */}
          <div>
            <div className="mb-2 text-xs font-semibold text-[#5B6472]">课后 AI 解析引擎</div>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#EAEFF6] p-1">
              <button
                type="button"
                onClick={() => setSettings((s) => ({ ...s, aiMode: 'mock' }))}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  settings.aiMode === 'mock'
                    ? 'border border-[#D8E0F0] bg-white text-[#1F2937] shadow-sm'
                    : 'bg-transparent text-[#6B7280]'
                }`}
              >
                Mock 离线演示
              </button>
              <button
                type="button"
                onClick={() => setSettings((s) => ({ ...s, aiMode: 'real' }))}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  settings.aiMode === 'real'
                    ? 'border border-[#C7D4FA] bg-white text-[#3B5BDB] shadow-sm'
                    : 'bg-transparent text-[#6B7280]'
                }`}
              >
                真实大模型 API
              </button>
            </div>
          </div>

          {settings.aiMode === 'real' && (
            <div className="space-y-3 rounded-2xl border border-[#DCE4FA] bg-[#F8FAFF] p-3.5">
              <div className="text-[11px] leading-relaxed text-[#5B6472]">
                手机端 APK 支持直连 OpenAI 兼容接口（无需中转服务器）。填写的 Key 仅保存在本机手机本地存储中。
              </div>

              <div>
                <div className="mb-1.5 text-[11px] font-semibold text-[#5B6472]">快速填充厂商预设</div>
                <div className="flex flex-wrap gap-1.5">
                  {VENDOR_PRESETS.map((v) => (
                    <button
                      key={v.name}
                      type="button"
                      onClick={() =>
                        setSettings((s) => ({
                          ...s,
                          customBaseUrl: v.baseUrl,
                          customModel: v.model,
                        }))
                      }
                      className="rounded-full border border-[#C7D4FA] bg-white px-2.5 py-1 text-[11px] font-medium text-[#3B5BDB]"
                    >
                      {v.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#5B6472]">
                  BASE_URL（接口地址）
                </label>
                <input
                  type="text"
                  value={settings.customBaseUrl}
                  onChange={(e) => setSettings((s) => ({ ...s, customBaseUrl: e.target.value }))}
                  placeholder="https://api.deepseek.com"
                  className="h-9 w-full rounded-lg border border-[#DCE4FA] bg-white px-3 text-xs outline-none focus:border-[#3B5BDB]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#5B6472]">
                  MODEL_NAME（模型名称）
                </label>
                <input
                  type="text"
                  value={settings.customModel}
                  onChange={(e) => setSettings((s) => ({ ...s, customModel: e.target.value }))}
                  placeholder="deepseek-chat"
                  className="h-9 w-full rounded-lg border border-[#DCE4FA] bg-white px-3 text-xs outline-none focus:border-[#3B5BDB]"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold text-[#5B6472]">
                  API_KEY（必填）
                </label>
                <input
                  type="password"
                  value={settings.customApiKey}
                  onChange={(e) => setSettings((s) => ({ ...s, customApiKey: e.target.value }))}
                  placeholder="sk-..."
                  className="h-9 w-full rounded-lg border border-[#DCE4FA] bg-white px-3 text-xs outline-none focus:border-[#3B5BDB]"
                />
              </div>
            </div>
          )}

          {/* 2. 手机端一键检查更新（GitHub Releases） */}
          <div className="space-y-2.5 border-t border-[#EAEEF3] pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#5B6472]">在线检查更新（GitHub）</span>
              <span className="rounded-full bg-[#F0F2F5] px-2 py-0.5 text-[11px] font-medium text-[#5B6472]">
                当前 v{APP_VERSION}
              </span>
            </div>

            <div>
              <input
                type="text"
                value={settings.githubRepo}
                onChange={(e) => setSettings((s) => ({ ...s, githubRepo: e.target.value }))}
                placeholder="填写 GitHub 仓库（如：你的用户名/tutor-archive）"
                className="h-9 w-full rounded-xl border border-[#EAEEF3] bg-[#F6F7F9] px-3 text-xs outline-none focus:border-[#3B5BDB] focus:bg-white"
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-1.5 text-[11.5px] text-[#5B6472]">
                <input
                  type="checkbox"
                  checked={settings.useGhMirror}
                  onChange={(e) => setSettings((s) => ({ ...s, useGhMirror: e.target.checked }))}
                  className="h-3.5 w-3.5 accent-[#3B5BDB]"
                />
                国内下载加速镜像（下载更快）
              </label>

              <button
                type="button"
                disabled={checkingUpdate}
                onClick={handleCheckUpdate}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#EDF2FF] px-3 text-xs font-semibold text-[#3B5BDB] disabled:opacity-60"
              >
                {checkingUpdate ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="h-3.5 w-3.5" />
                )}
                {checkingUpdate ? '检查中…' : '检查新版本'}
              </button>
            </div>

            {updateError && (
              <div className="rounded-xl border border-[#F5D0D0] bg-[#FDF2F2] px-3 py-2 text-[11.5px] text-[#C94A4A]">
                {updateError}
              </div>
            )}

            {updateInfo && (
              <div
                className={`rounded-xl border p-3 ${
                  updateInfo.hasUpdate
                    ? 'border-[#C7D4FA] bg-[#F6F8FF]'
                    : 'border-[#C8E7D5] bg-[#EEF8F2]'
                }`}
              >
                {updateInfo.hasUpdate ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#3B5BDB]">
                        发现新版本 v{updateInfo.latestVersion}
                      </span>
                      {updateInfo.publishedAt && (
                        <span className="text-[10.5px] text-[#8E98A8]">
                          {updateInfo.publishedAt}
                        </span>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap text-[11.5px] leading-relaxed text-[#5B6472]">
                      {updateInfo.releaseNotes}
                    </p>
                    <button
                      type="button"
                      onClick={() => handleOpenDownload(updateInfo.downloadUrl)}
                      className="flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-[#3B5BDB] text-xs font-semibold text-white"
                    >
                      <ArrowDownToLine className="h-3.5 w-3.5" />
                      立即下载新版本 APK 覆盖更新
                    </button>
                  </div>
                ) : (
                  <div className="text-xs font-medium text-[#2B7A54]">
                    当前已是最新版本（v{updateInfo.currentVersion}），无需更新。
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 3. 本地档案备份与迁移 */}
          <div className="space-y-2 border-t border-[#EAEEF3] pt-3">
            <div className="text-xs font-semibold text-[#5B6472]">本地档案备份与迁移</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#F0F2F5] text-xs font-medium text-[#1F2937]"
              >
                <Download className="h-3.5 w-3.5" />
                导出 JSON 备份
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#F0F2F5] text-xs font-medium text-[#1F2937]"
              >
                <Upload className="h-3.5 w-3.5" />
                导入恢复备份
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={handleImportFile}
              />
            </div>

            {!confirmingReset ? (
              <button
                type="button"
                onClick={() => setConfirmingReset(true)}
                className="flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-[#F5D0D0] bg-[#FDF2F2] text-xs font-medium text-[#C94A4A]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                恢复初始 2 名模拟学生数据
              </button>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-[#F5D0D0] bg-[#FDF2F2] p-2">
                <span className="flex-1 text-[11px] text-[#C94A4A]">确认覆盖当前本地数据？</span>
                <button
                  type="button"
                  onClick={() => setConfirmingReset(false)}
                  className="rounded-lg bg-white px-2.5 py-1 text-[11px] text-[#5B6472]"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="rounded-lg bg-[#C94A4A] px-2.5 py-1 text-[11px] font-semibold text-white"
                >
                  确认重置
                </button>
              </div>
            )}
          </div>

          {message && (
            <div className="rounded-xl bg-[#EEF8F2] px-3 py-2 text-center text-xs font-medium text-[#2B7A54]">
              {message}
            </div>
          )}
        </div>

        <div className="mt-4 flex gap-2.5 border-t border-[#EAEEF3] pt-3">
          <button
            type="button"
            onClick={onClose}
            className="h-11 flex-1 rounded-xl bg-[#F0F2F5] text-sm font-medium text-[#1F2937]"
          >
            取消
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-11 flex-[2] rounded-xl bg-[#3B5BDB] text-sm font-semibold text-white"
          >
            保存设置
          </button>
        </div>
      </div>
    </div>
  );
}
