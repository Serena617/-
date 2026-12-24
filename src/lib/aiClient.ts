import { AIAnalyzeResult, LessonDiffPreview, Student } from '@/types';
import { buildLessonDiffPreview } from './diff';
import { mockAnalyzeLesson } from './mockAi';
import {
  buildUserPrompt,
  parseJsonSafely,
  sanitizeAiResult,
  SYSTEM_PROMPT,
} from './prompt';
import { getSettings } from './storage';

/**
 * Android APK 独立版 AI 客户端：
 * - Mock 模式：调用本地规则引擎 mockAnalyzeLesson（完全离线可用）
 * - 真实大模型模式：通过 Capacitor 原生 HTTP 直连 OpenAI 兼容接口（无跨域限制，无需自建服务器）
 */
export async function analyzeLessonFeedback(
  student: Student,
  rawFeedback: string,
  quickTags: string[],
  customInstruction?: string
): Promise<{ aiResult: AIAnalyzeResult; diffPreview: LessonDiffPreview; usedModel: string }> {
  const settings = getSettings();

  if (settings.aiMode === 'mock') {
    const aiResult = await mockAnalyzeLesson(student, rawFeedback, quickTags, customInstruction);
    return {
      aiResult,
      diffPreview: buildLessonDiffPreview(student, aiResult),
      usedModel: 'Mock 模拟引擎',
    };
  }

  const apiKey = settings.customApiKey.trim();
  const baseUrl = (settings.customBaseUrl.trim() || 'https://api.deepseek.com').replace(/\/+$/, '');
  const model = settings.customModel.trim() || 'deepseek-chat';

  if (!apiKey) {
    throw new Error('请先返回首页点击右上角「设置」，填入你的 DeepSeek / 通义千问 / Gemini API Key');
  }

  const endpoint = baseUrl.endsWith('/chat/completions')
    ? baseUrl
    : `${baseUrl}/chat/completions`;

  const userPrompt = buildUserPrompt({
    student,
    raw_feedback: rawFeedback.trim(),
    quick_tags: quickTags,
    custom_instruction: (customInstruction || '').trim(),
  });

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  const text = await res.text();
  if (!res.ok) {
    throw new Error(`大模型接口返回错误（HTTP ${res.status}）：${text.slice(0, 140)}`);
  }

  let completion: { choices?: Array<{ message?: { content?: string } }> };
  try {
    completion = JSON.parse(text);
  } catch {
    throw new Error('大模型接口返回非 JSON 响应，请检查 BASE_URL 是否填写正确');
  }

  const content = completion?.choices?.[0]?.message?.content || '';
  const parsed = parseJsonSafely(content);
  const aiResult: AIAnalyzeResult = sanitizeAiResult(parsed);

  return {
    aiResult,
    diffPreview: buildLessonDiffPreview(student, aiResult),
    usedModel: model,
  };
}
