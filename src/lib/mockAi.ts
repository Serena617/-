import {
  AIAnalyzeResult,
  KnowledgeStatus,
  KnowledgeUpdateItem,
  ProfileUpdates,
  Student,
} from '@/types';

interface TopicRule {
  keywords: string[];
  topic: string;
  defaultNote: Record<KnowledgeStatus, string>;
}

const SUBJECT_TOPIC_RULES: Record<string, TopicRule[]> = {
  数学: [
    {
      keywords: ['配方', '移项'],
      topic: '一元二次方程-配方法',
      defaultNote: {
        weak: '移项变号与配方常数项仍易出错，需分步强化规范书写',
        consolidating: '配方步骤较上次稳定，符号细节仍需做题后自查',
        mastered: '配方法流程熟练，移项变号与配方准确率明显过关',
      },
    },
    {
      keywords: ['因式分解', '十字相乘'],
      topic: '一元二次方程-因式分解法',
      defaultNote: {
        weak: '十字相乘拆项试错较慢，符号组合容易混淆',
        consolidating: '常见题型能快速分解，二次项系数不为 1 时需放慢核验',
        mastered: '十字相乘与提公因式法运用自如，解题效率高',
      },
    },
    {
      keywords: ['判别式', '求根公式', '韦达'],
      topic: '一元二次方程-判别式与求根公式',
      defaultNote: {
        weak: '代入公式时容易漏看系数负号，判别式讨论不完整',
        consolidating: '求根公式记忆清晰，含参讨论边界条件还需多练',
        mastered: '判别式判定根的个数与求根公式代入准确流畅',
      },
    },
    {
      keywords: ['二次根式', '有理化'],
      topic: '二次根式混合运算',
      defaultNote: {
        weak: '分母有理化及化简最简根式仍有漏项失误',
        consolidating: '基础化简准确率上升，综合混合运算需注意符号',
        mastered: '二次根式化简与分母有理化稳定准确',
      },
    },
    {
      keywords: ['函数', '一次函数', '二次函数', '图像'],
      topic: '函数图像与性质综合',
      defaultNote: {
        weak: '数形结合转化存在卡顿，解析式与交点求解易错',
        consolidating: '能读懂图像趋势，动点与最值综合问还需拆解练习',
        mastered: '图像特征与代数解析对应清晰，综合题思路顺畅',
      },
    },
  ],
  英语: [
    {
      keywords: ['非限制', '定语从句', 'which', 'that', 'as'],
      topic: '定语从句-非限制性从句',
      defaultNote: {
        weak: '逗号后引导词辨析仍有混淆，容易误选 that',
        consolidating: '已能区分基本结构，which 与 as 指代整句还需语境巩固',
        mastered: '非限制性定语从句引导词判断准确，语法填空表现稳定',
      },
    },
    {
      keywords: ['主旨', '推断', '阅读'],
      topic: '阅读理解-主旨推断题',
      defaultNote: {
        weak: '易受局部细节干扰项诱导，缺少通篇主线意识',
        consolidating: '开始主动抓首尾段主题句，但选项同义改写仍需辨析',
        mastered: '主旨大意归纳精准，能清晰排除以偏概全的干扰项',
      },
    },
    {
      keywords: ['完形', '逻辑', '连词'],
      topic: '完形填空-上下文逻辑衔接',
      defaultNote: {
        weak: '容易孤立看单句选词，忽略后文复现线索',
        consolidating: '转折与因果提示词识别变快，熟词生义需继续积累',
        mastered: '能通读前后句抓逻辑线索，完形正确率稳定提升',
      },
    },
  ],
};

function inferStatus(clause: string, fallback: KnowledgeStatus): KnowledgeStatus {
  if (['不会', '还是错', '总错', '卡壳', '薄弱', '没懂', '混淆', '漏', '忘变号', '经常错'].some((w) => clause.includes(w))) {
    return 'weak';
  }
  if (['掌握', '全对', '稳了', '很稳', '没问题', '熟练', '秒杀', '完全懂', '过关'].some((w) => clause.includes(w))) {
    return 'mastered';
  }
  if (['好多了', '有进步', '改善', '偶尔', '还需', '巩固', '放慢'].some((w) => clause.includes(w))) {
    return 'consolidating';
  }
  return fallback;
}

export async function mockAnalyzeLesson(
  student: Student,
  rawFeedback: string,
  quickTags: string[],
  customInstruction?: string
): Promise<AIAnalyzeResult> {
  await new Promise((r) => setTimeout(r, 650));

  const feedback = rawFeedback.trim();
  const instruction = (customInstruction || '').trim();
  const plan = student.teaching_plan;
  const activeUnit = plan?.unit_roadmap?.find((u) => u.status === 'in_progress');
  const nextTodoUnit = plan?.unit_roadmap?.find((u) => u.status === 'todo');
  const sentences = feedback
    .split(/[。！？!?\n；;]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const nextLessonNo = student.total_lessons + 1;
  const knowledgeUpdates: KnowledgeUpdateItem[] = [];
  const usedTopics = new Set<string>();

  student.knowledge_nodes.forEach((node) => {
    const shortParts = node.topic.split(/[-—·\s]+/).filter((p) => p.length >= 2);
    const hit = sentences.find((s) => shortParts.some((part) => s.includes(part)));
    if (hit) {
      usedTopics.add(node.topic);
      knowledgeUpdates.push({
        topic: node.topic,
        status: inferStatus(hit, node.status === 'weak' ? 'consolidating' : node.status),
        note: `第 ${nextLessonNo} 课反馈：${hit.slice(0, 42)}`,
      });
    }
  });

  (SUBJECT_TOPIC_RULES[student.subject] || []).forEach((rule) => {
    if (usedTopics.has(rule.topic)) return;
    const hit = sentences.find((s) => rule.keywords.some((kw) => s.includes(kw)));
    if (hit) {
      const status = inferStatus(hit, 'consolidating');
      usedTopics.add(rule.topic);
      knowledgeUpdates.push({
        topic: rule.topic,
        status,
        note: `${rule.defaultNote[status]}（原话：${hit.slice(0, 26)}）`,
      });
    }
  });

  if (knowledgeUpdates.length === 0) {
    const existingWeak = student.knowledge_nodes.find((n) => n.status === 'weak');
    knowledgeUpdates.push({
      topic: existingWeak ? existingWeak.topic : `${student.subject}-第${nextLessonNo}课核心专题`,
      status: inferStatus(feedback, 'consolidating'),
      note: feedback ? feedback.slice(0, 44) : '本节梳理基础概念，下节课变式巩固',
    });
  }

  const profileUpdates: ProfileUpdates = {};
  const styleAdd: string[] = [];
  if (quickTags.includes('思路清晰') || feedback.includes('举一反三')) styleAdd.push('核心概念理解快');
  if (quickTags.includes('粗心失误') || feedback.includes('马虎') || feedback.includes('漏')) styleAdd.push('细节步骤易跳步');
  if (quickTags.includes('主动提问') || feedback.includes('主动问')) styleAdd.push('课堂提问积极');
  if (styleAdd.length > 0) profileUpdates.thinking_style_add = styleAdd;

  if (quickTags.includes('略显疲惫') || feedback.includes('走神') || feedback.includes('累')) {
    profileUpdates.attention_pattern = '课程后半段精力下降较快，建议每 25 分钟穿插 2 分钟互动小复盘或限时小题';
  }
  if (quickTags.includes('作业未完') || feedback.includes('没写完作业')) {
    profileUpdates.communication_tips = '布置作业拆分为“必做基础题 + 选做提升题”，并提前约定周中打卡节点';
  }

  const remainingWeak = new Set<string>();
  student.knowledge_nodes.filter((n) => n.status === 'weak').forEach((n) => remainingWeak.add(n.topic));
  knowledgeUpdates.forEach((u) => {
    if (u.status === 'weak') remainingWeak.add(u.topic);
    else remainingWeak.delete(u.topic);
  });

  const warmupReview = Array.from(remainingWeak)
    .slice(0, 2)
    .map((t) => `课前 10 分钟抽查「${t}」（2 道典型错题变式）`);
  if (warmupReview.length === 0) {
    warmupReview.push(`快速抽检本节「${knowledgeUpdates[0].topic}」2 道变式小题确认稳固度`);
  }

  const hasWeakNow = remainingWeak.size > 0;
  let newTopicSuggestion = activeUnit
    ? hasWeakNow
      ? `紧扣当前单元「${activeUnit.title}」：先补强「${Array.from(remainingWeak)[0]}」，再继续推进本单元剩余重难点`
      : `当前单元「${activeUnit.title}」吸收良好，可收尾巩固${nextTodoUnit ? `并预热下一单元「${nextTodoUnit.title}」` : '并做综合测评'}`
    : hasWeakNow
      ? `先巩固「${Array.from(remainingWeak)[0]}」薄弱环节，再平滑过渡到${student.subject}下一节新内容`
      : `本阶段基础已较扎实，可推进${student.subject}下一章综合题型与限时演练`;

  let teachingReminder = quickTags.includes('略显疲惫')
    ? '先讲最核心的重难点，后半段多采用口述思路+短题互动，避免连续单向讲授'
    : quickTags.includes('粗心失误')
      ? '要求每道题先圈画关键条件再落笔，做完后留出 2 分钟引导孩子自主验算'
      : student.learning_profile.communication_tips || '先肯定本节进步点，再聚焦 1~2 个具体失分习惯逐步纠偏';

  if (plan?.tutor_instructions) {
    const firstClause = plan.tutor_instructions.split(/[；;。\n]/)[0].trim();
    if (firstClause) {
      teachingReminder = `${teachingReminder}（遵循长期要求：${firstClause}）`;
    }
  }

  if (instruction) {
    if (instruction.includes('不讲新课') || instruction.includes('专攻错题') || instruction.includes('复习')) {
      newTopicSuggestion = `按老师要求暂不推进新课，整节聚焦错题复盘与薄弱题型专项突破（${instruction}）`;
    } else if (instruction.includes('真题') || instruction.includes('压轴') || instruction.includes('模考')) {
      warmupReview.push(`按老师要求增补：精选 2 道对应真题/压轴变式限时演练（${instruction}）`);
    } else if (!instruction.includes('家长') && !instruction.includes('语气')) {
      newTopicSuggestion = `${newTopicSuggestion}；并落实老师补充要求：${instruction}`;
    }
  }

  const highlights = knowledgeUpdates.filter((u) => u.status !== 'weak').map((u) => `「${u.topic}」`);
  const focusPoints = knowledgeUpdates.filter((u) => u.status === 'weak').map((u) => `「${u.topic}」`);
  const wantGentler =
    instruction.includes('温和') || instruction.includes('鼓励') || instruction.includes('焦虑');
  const wantConcise = instruction.includes('简洁') || instruction.includes('简短');
  const goalPrefix = plan?.current_goal ? `当前阶段目标围绕「${plan.current_goal}」稳步推进，` : '';

  const highlightLine =
    highlights.length > 0
      ? `${student.name}在${highlights.join('、')}上表现出了很棒的理解力和吸收速度，进步很扎实！`
      : `${student.name}今天面对有一定难度的知识点时依然坚持跟着思路拆解，主动思考的态度非常值得表扬！`;

  const focusLine =
    focusPoints.length > 0
      ? wantGentler
        ? `目前${focusPoints.join('、')}只是在细节熟练度上还需多练几次，这在当前阶段非常正常。下节课热身我会带着孩子轻松过关，家长不用焦虑。`
        : `目前${focusPoints.join('、')}还存在细节易错或不够熟练的情况，我已经记录进专属学情档案，下节课热身环节会针对性复盘强化。`
      : `本节核心内容吸收良好，后续通过少量高质量变式题保持做题手感即可。`;

  const parentReport = wantConcise
    ? [
        `【第 ${nextLessonNo} 次课反馈｜${student.name} · ${student.grade}${student.subject}】`,
        `1. 亮点：${highlightLine}`,
        `2. 重点跟进：${focusLine}`,
        `3. 下节安排：${goalPrefix}${newTopicSuggestion}。`,
      ].join('\n')
    : [
        `【第 ${nextLessonNo} 次课学情反馈｜${student.name} · ${student.grade}${student.subject}】`,
        '',
        `家长您好！今天我们顺利完成了第 ${nextLessonNo} 次课的学习。${quickTags.length ? `课堂整体表现标签：${quickTags.join('、')}。` : ''}`,
        '',
        `1. 课堂亮点：${highlightLine}`,
        `2. 提升方向：${focusLine}`,
        `3. 下节规划：${goalPrefix}课前先做针对性热身回顾，随后${newTopicSuggestion}。`,
        '',
        wantGentler
          ? `孩子这段时间一直在稳步向前，我们一起多给孩子正向鼓励，平时遇到卡壳题随时拍照发我即可！`
          : `感谢您的配合与信任，平时练习中如有卡壳的题目也欢迎随时拍照发我，我们一起稳步推进！`,
      ].join('\n');

  return {
    knowledge_updates: knowledgeUpdates,
    profile_updates: profileUpdates,
    next_lesson_brief: {
      warmup_review: warmupReview,
      new_topic_suggestion: newTopicSuggestion,
      teaching_reminder: teachingReminder,
    },
    parent_report: parentReport,
  };
}
