import { LessonLog, Student } from '@/types';

export const INITIAL_MOCK_STUDENTS: Student[] = [
  {
    _id: 'stu_001',
    name: '小明',
    grade: '初二',
    subject: '数学',
    total_lessons: 5,
    total_hours: 10,
    hourly_rate: 120,
    default_lesson_hours: 2,
    total_fee: 1200,
    weekly_schedule: [
      { weekday: 4, time: '19:00' },
      { weekday: 6, time: '14:30' },
    ],
    updated_at: '2026-12-20T10:00:00.000Z',
    knowledge_nodes: [
      {
        topic: '一元二次方程-配方法',
        status: 'weak',
        last_tested_lesson: 5,
        note: '移项变号经常出错，但理解配方原理',
      },
      {
        topic: '二次根式混合运算',
        status: 'weak',
        last_tested_lesson: 4,
        note: '分母有理化容易漏乘括号内第二项',
      },
      {
        topic: '一元二次方程-因式分解法',
        status: 'consolidating',
        last_tested_lesson: 5,
        note: '十字相乘基础题较快，遇到二次项系数不为 1 时需放慢检查',
      },
      {
        topic: '勾股定理逆定理应用',
        status: 'consolidating',
        last_tested_lesson: 3,
        note: '画图后能很快找到直角三角形，文字题审题容易漏条件',
      },
      {
        topic: '一元二次方程-直接开平方法',
        status: 'mastered',
        last_tested_lesson: 4,
        note: '正负双根意识已经建立，计算准确率高',
      },
      {
        topic: '勾股定理基础计算',
        status: 'mastered',
        last_tested_lesson: 3,
        note: '常见勾股数熟练，几何图形结合较好',
      },
    ],
    learning_profile: {
      thinking_style: ['图像理解快', '纯代数推导易卡壳', '喜欢先看例题再动手'],
      attention_pattern: '两小时课程中最后 25 分钟容易走神，适合穿插限时小题',
      communication_tips: '自尊心较强，适合先肯定思路再引导自行发现计算错误',
    },
    next_lesson_brief: {
      warmup_review: [
        '复习配方法移项变号（2 道基础题，要求分步写清符号）',
        '抽查 1 道二次根式分母有理化错题变式',
      ],
      new_topic_suggestion: '推进一元二次方程判别式与求根公式推导',
      teaching_reminder: '把核心推导放在前 40 分钟讲完，后半段切分为 10 分钟一组的小题闯关',
    },
    teaching_plan: {
      current_goal: '1 月中旬期末数学冲刺 95+（考前攻克方程与函数核心板块）',
      unit_roadmap: [
        { id: 'u_001_1', title: '勾股定理与逆定理应用', target_lessons: '已完成', status: 'done' },
        { id: 'u_001_2', title: '一元二次方程解法与判别式', target_lessons: '预计还需 2 节课', status: 'in_progress' },
        { id: 'u_001_3', title: '二次函数图像与最值基础', target_lessons: '预计 3 节课', status: 'todo' },
      ],
      tutor_instructions:
        '下节课简报优先服务当前进行中的单元；每次课前必须留 10 分钟做错题变式热身；家长反馈先肯定具体进步再提 1 个可执行改错习惯。',
    },
  },
  {
    _id: 'stu_002',
    name: '林悦',
    grade: '高一',
    subject: '英语',
    total_lessons: 8,
    total_hours: 16,
    hourly_rate: 150,
    default_lesson_hours: 2,
    total_fee: 2400,
    weekly_schedule: [
      { weekday: 5, time: '18:30' },
      { weekday: 7, time: '10:00' },
    ],
    updated_at: '2026-12-21T13:30:00.000Z',
    knowledge_nodes: [
      {
        topic: '定语从句-非限制性从句',
        status: 'weak',
        last_tested_lesson: 8,
        note: 'which 与 as 指代整句话时容易混淆，逗号后的引导词常误选 that',
      },
      {
        topic: '阅读理解-主旨推断题',
        status: 'consolidating',
        last_tested_lesson: 8,
        note: '能定位关键段，但容易被细节干扰项带偏，需要强化首尾段结构意识',
      },
      {
        topic: '完形填空-上下文逻辑衔接',
        status: 'consolidating',
        last_tested_lesson: 7,
        note: '转折连词敏感度提升明显，感情色彩词汇辨析还需积累',
      },
      {
        topic: '定语从句-关系代词基础',
        status: 'mastered',
        last_tested_lesson: 7,
        note: 'who/which/that/whose 基础语法填空稳定全对',
      },
      {
        topic: '现在完成时与一般过去时辨析',
        status: 'mastered',
        last_tested_lesson: 6,
        note: '时间状语标志词判断清晰，语境题几乎不失分',
      },
      {
        topic: '阅读理解-细节定位题',
        status: 'mastered',
        last_tested_lesson: 8,
        note: '同义替换识别快，做题节奏稳定',
      },
    ],
    learning_profile: {
      thinking_style: ['语感较好', '习惯凭直觉选答案', '笔记整理非常工整'],
      attention_pattern: '全程专注度高，但在长难句拆解连续超过 15 分钟后容易产生畏难情绪',
      communication_tips: '乐于接受结构化方法论，用“口诀+真题对比”讲解接受度最高',
    },
    next_lesson_brief: {
      warmup_review: [
        '5 组 which / as / that 非限制性定语从句快测对比',
        '复盘上周阅读 C 篇第 3 题主旨干扰项排除逻辑',
      ],
      new_topic_suggestion: '系统梳理“介词 + 关系代词”定语从句并带入 1 篇高考真题阅读精讲',
      teaching_reminder: '做题时请她先口述排除理由再看答案，减少纯靠语感猜测的习惯',
    },
    teaching_plan: {
      current_goal: '高一期末英语冲刺 125+（重点突破定语从句与阅读主旨题）',
      unit_roadmap: [
        { id: 'u_002_1', title: '时态语态与基础关系代词', target_lessons: '已完成', status: 'done' },
        { id: 'u_002_2', title: '非限制性定语从句与阅读主旨推断', target_lessons: '预计还需 2 节课', status: 'in_progress' },
        { id: 'u_002_3', title: '完形逻辑衔接与读后续写框架', target_lessons: '预计 3 节课', status: 'todo' },
      ],
      tutor_instructions:
        '每次课至少带做 1 篇近 3 年高考或名校模拟真题；家长反馈单保持结构化，末尾附本周 15 分钟复习小任务。',
    },
  },
];

export const INITIAL_MOCK_LESSON_LOGS: LessonLog[] = [
  {
    _id: 'log_001_5',
    student_id: 'stu_001',
    lesson_number: 5,
    lesson_hours: 2,
    hourly_rate_snapshot: 120,
    lesson_fee: 240,
    payment_status: 'unpaid',
    lesson_date: '2026-12-20',
    created_at: '2026-12-20T10:00:00.000Z',
    quick_tags: ['思路清晰', '粗心失误'],
    raw_feedback:
      '今天讲了一元二次方程的配方法和因式分解法。因式分解十字相乘基础题做得挺快，就是系数不是1的时候容易急。配方法原理其实听懂了，但一移项就总忘变号，后面半小时有点走神。',
    knowledge_changes: [
      {
        id: 'kdiff_seed_1',
        topic: '一元二次方程-配方法',
        action: 'new',
        next_status: 'weak',
        next_note: '移项变号经常出错，但理解配方原理',
        enabled: true,
      },
      {
        id: 'kdiff_seed_2',
        topic: '一元二次方程-因式分解法',
        action: 'update',
        prev_status: 'weak',
        next_status: 'consolidating',
        prev_note: '十字相乘符号拆分不熟练',
        next_note: '十字相乘基础题较快，遇到二次项系数不为 1 时需放慢检查',
        enabled: true,
      },
    ],
    profile_changes: {
      attention_pattern: '两小时课程中最后 25 分钟容易走神，适合穿插限时小题',
    },
    next_lesson_brief: {
      warmup_review: [
        '复习配方法移项变号（2 道基础题，要求分步写清符号）',
        '抽查 1 道二次根式分母有理化错题变式',
      ],
      new_topic_suggestion: '推进一元二次方程判别式与求根公式推导',
      teaching_reminder: '把核心推导放在前 40 分钟讲完，后半段切分为 10 分钟一组的小题闯关',
    },
    parent_report:
      '【第 5 次课学情反馈｜小明 · 初二数学】\n\n家长您好！今天我们重点推进了一元二次方程的解法训练，整体反馈如下：\n\n1. 本次亮点：小明对「因式分解法」进步非常明显，基础十字相乘反应很快，解题思路清晰，已经从薄弱进入稳步巩固阶段。\n2. 重点突破点：新学的「配方法」小明其实已经理解了背后的原理，主要失分集中在移项变号这类细节步骤上。下节课我们会用 2 道基础题帮他养成“分步标符号”的习惯。\n3. 课后小建议：本周作业建议完成配方法基础练习 6 题，不追求速度，每步移项后顺手自查正负号。下节课我们将继续衔接判别式与求根公式，继续加油！',
  },
  {
    _id: 'log_001_4',
    student_id: 'stu_001',
    lesson_number: 4,
    lesson_hours: 2,
    hourly_rate_snapshot: 120,
    lesson_fee: 240,
    payment_status: 'paid',
    paid_at: '2026-12-13T12:00:00.000Z',
    lesson_date: '2026-12-13',
    created_at: '2026-12-13T10:00:00.000Z',
    quick_tags: ['状态极佳'],
    raw_feedback:
      '今天小明状态很好，直接开平方法基本全对，双根都记得写。复习二次根式混合运算时，分母有理化还是会漏乘括号里的第二项，下次得再抽查。',
    knowledge_changes: [
      {
        id: 'kdiff_seed_3',
        topic: '一元二次方程-直接开平方法',
        action: 'update',
        prev_status: 'consolidating',
        next_status: 'mastered',
        prev_note: '偶尔漏掉负根',
        next_note: '正负双根意识已经建立，计算准确率高',
        enabled: true,
      },
      {
        id: 'kdiff_seed_4',
        topic: '二次根式混合运算',
        action: 'new',
        next_status: 'weak',
        next_note: '分母有理化容易漏乘括号内第二项',
        enabled: true,
      },
    ],
    profile_changes: {},
    next_lesson_brief: {
      warmup_review: ['抽查 2 道二次根式分母有理化计算题'],
      new_topic_suggestion: '进入一元二次方程因式分解法与配方法',
      teaching_reminder: '计算题先让小明口述分配律步骤再落笔',
    },
    parent_report:
      '【第 4 次课学情反馈｜小明 · 初二数学】\n\n家长您好！今天小明课堂投入度很高：\n\n1. 本次亮点：「直接开平方法」已经完全掌握，之前容易漏掉负根的小毛病今天全部改掉了，练习准确率很高。\n2. 待巩固项：复习「二次根式混合运算」时发现分母有理化步骤容易漏乘括号内的第二项，已帮他整理到错题清单，下节课前会先热身抽查。\n3. 下步规划：下节课正式开启因式分解法与配方法，为期中重点板块打好基础。',
  },
  {
    _id: 'log_002_8',
    student_id: 'stu_002',
    lesson_number: 8,
    lesson_hours: 2,
    hourly_rate_snapshot: 150,
    lesson_fee: 300,
    payment_status: 'unpaid',
    lesson_date: '2026-12-21',
    created_at: '2026-12-21T13:30:00.000Z',
    quick_tags: ['状态极佳', '主动提问'],
    raw_feedback:
      '林悦今天非常主动，细节定位题几乎秒杀而且全对。主旨推断题还是容易被某一段的具体例子迷惑。语法讲到非限制性定语从句，逗号后面她老想填that，which和as指代整句话也有点混。',
    knowledge_changes: [
      {
        id: 'kdiff_seed_5',
        topic: '定语从句-非限制性从句',
        action: 'new',
        next_status: 'weak',
        next_note: 'which 与 as 指代整句话时容易混淆，逗号后的引导词常误选 that',
        enabled: true,
      },
      {
        id: 'kdiff_seed_6',
        topic: '阅读理解-细节定位题',
        action: 'update',
        prev_status: 'consolidating',
        next_status: 'mastered',
        prev_note: '偶尔受生词影响耗时偏长',
        next_note: '同义替换识别快，做题节奏稳定',
        enabled: true,
      },
    ],
    profile_changes: {},
    next_lesson_brief: {
      warmup_review: [
        '5 组 which / as / that 非限制性定语从句快测对比',
        '复盘上周阅读 C 篇第 3 题主旨干扰项排除逻辑',
      ],
      new_topic_suggestion: '系统梳理“介词 + 关系代词”定语从句并带入 1 篇高考真题阅读精讲',
      teaching_reminder: '做题时请她先口述排除理由再看答案，减少纯靠语感猜测的习惯',
    },
    parent_report:
      '【第 8 次课学情反馈｜林悦 · 高一英语】\n\n家长您好！林悦今天课堂状态非常积极，遇到不确定的点会主动追问，学习效率很高：\n\n1. 本次亮点：「阅读理解-细节定位题」已经稳步掌握，能快速抓到同义替换，做题节奏非常稳。\n2. 重点突破点：新接触的「非限制性定语从句」在逗号后引导词辨析（which/as/that）上还需要强化记忆；另外主旨推断题偶尔会被局部细节带偏，我们已经约定了“先看首尾段框架再排干扰项”的方法。\n3. 课后小建议：本周建议花 15 分钟复盘今天整理的定语从句对比表，并完成 2 篇限时阅读巩固主旨题思路。',
  },
];
