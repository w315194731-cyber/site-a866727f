// Every word the site's own code writes for a visitor lives here, by key.
// Pages pass uiStringsFor(language) into client tools as props.
export type UiStrings = {
  skipToContent: string;
  menu: string;
  navLabel: string;
  footerLabel: string;
  signIn: string;
  signInSoon: string;
  signOut: string;
  manageSubscription: string;
  upgrade: string;
  account: string;
  planLine: string;
  recordTitle: string;
  footerMore: string;
  shipsiteCredit: string;
  home: string;
  mock: string;
  pricing: string;
  contact: string;
  privacy: string;
  terms: string;
  cookies: string;
  refund: string;

  drillRegion: string;
  chapterLabel: string;
  chapterHint: string;
  startRound: string;
  startMissing: string;
  questionCounter: string;
  nextQuestion: string;
  finishRound: string;
  verdictRight: string;
  verdictWrong: string;
  correctAnswerValue: string;
  roundReview: string;
  explanation: string;
  summaryTitle: string;
  accuracy: string;
  wrongCount: string;
  weakTopics: string;
  weakNone: string;
  again: string;
  lockedChapter: string;
  progressLabel: string;
  chooseHint: string;
  regradeNote: string;
  answerLetter: string;

  mockRegion: string;
  mockStart: string;
  mockCountdown: string;
  mockSubmit: string;
  mockExport: string;
  mockScore: string;
  mockTopics: string;
  mockWrongList: string;
  mockUnanswered: string;
  mockTimeout: string;
  mockFinished: string;
  mockRestart: string;
  mockProgress: string;
  mockChosen: string;
  mockReportTitle: string;
  mockReportTime: string;
  mockReportScore: string;
  mockReportTopics: string;
  mockReportTopicRow: string;
  mockReportWrong: string;
  mockReportNone: string;
  mockReportExplain: string;
  mockIntro: string;
  exportDone: string;
  mockPaperLabel: string;
  clockLabel: string;

  statusSending: string;
  statusSent: string;
  statusFailed: string;
  formMessage: string;
  formEmail: string;
  formSubmit: string;
  formHint: string;

  saveLocal: string;
  clearRecord: string;
  recordCleared: string;

  planFree: string;
  planPro: string;
  planAnnual: string;
  planPack: string;
  perMonth: string;
  perYear: string;
  oneTime: string;
  firstMonth: string;
  thenPrice: string;
  perMonthAfter: string;
  buyPro: string;
  buyAnnual: string;
  buyPack: string;
  closingDrillTitle: string;
  closingDrillCta: string;
  closingMockTitle: string;
  docIndexTitle: string;
  storageKeyTitle: string;
  storageKeyCol: string;
  storageKeyWhatCol: string;
  storageKeyDrill: string;
  storageKeyMock: string;
  refundCtaTitle: string;
  refundCtaBody: string;
  freeCta: string;
  salesUnavailable: string;
  salesUnavailableNote: string;
  compareLabel: string;
  checkoutLabel: string;
  comingSoon: string;
};

const ZH: UiStrings = {
  skipToContent: "跳到正文",
  menu: "菜单",
  navLabel: "主导航",
  footerLabel: "页脚",
  signIn: "登录",
  signInSoon: "登录即将开放",
  signOut: "退出登录",
  manageSubscription: "管理订阅",
  upgrade: "升级",
  account: "账户",
  planLine: "套餐：{plan}",
  recordTitle: "本机记录：各章正确率",
  footerMore: "更多页面",
  shipsiteCredit: "本站由 ShipSite 免费建站",
  home: "首页",
  mock: "模拟考试",
  pricing: "价格",
  contact: "联系我们",
  privacy: "隐私说明",
  terms: "使用条款",
  cookies: "Cookie 说明",
  refund: "退款政策",

  drillRegion: "按章刷题",
  chapterLabel: "选择章节",
  chapterHint: "每轮 5 道，答完出本章正确率",
  startRound: "开始这一章",
  startMissing: "先选一个章节",
  questionCounter: "第 {n} / {m} 题",
  nextQuestion: "下一题",
  finishRound: "看本章小结",
  verdictRight: "答对了",
  verdictWrong: "答错了",
  correctAnswerValue: "正确答案：{letter}",
  roundReview: "本轮回顾",
  explanation: "解析",
  summaryTitle: "本章小结",
  accuracy: "正确率",
  wrongCount: "错题",
  weakTopics: "薄弱考点",
  weakNone: "这一轮没有错题",
  again: "再练一轮",
  lockedChapter: "会员章节",
  progressLabel: "本章进度",
  chooseHint: "选中选项立即批改并展开解析",
  regradeNote: "本题按第一次选择计分，这里显示当前选项的对错",
  answerLetter: "选项",

  mockRegion: "限时模拟卷",
  mockStart: "开始限时模拟",
  mockCountdown: "剩余 {time}",
  mockSubmit: "交卷",
  mockExport: "导出成绩单",
  mockScore: "得分",
  mockTopics: "各考点错题数",
  mockWrongList: "错题清单",
  mockUnanswered: "未作答",
  mockTimeout: "时间到，已自动交卷",
  mockFinished: "已交卷",
  mockRestart: "再做一套",
  mockProgress: "第 {n} / {m} 题",
  mockChosen: "你选 {letter}",
  mockReportTitle: "宏观经济学模拟考试 · 成绩单",
  mockReportTime: "交卷时间：{time}",
  mockReportScore: "得分：{right} / {total}",
  mockReportTopics: "各考点错题数",
  mockReportTopicRow: "{topic}：{count} 道",
  mockReportWrong: "错题清单",
  mockReportNone: "无",
  mockReportExplain: "解析：{text}",
  mockIntro: "20 道单选题，20 分钟，交卷即出分",
  exportDone: "成绩单已保存为文本文件",
  mockPaperLabel: "模拟卷",
  clockLabel: "剩余时间",

  closingDrillTitle: "再练一轮",
  closingDrillCta: "再答五道题",
  closingMockTitle: "再考一套",

  statusSending: "正在发送…",
  statusSent: "留言已收到，我们会在 2 个工作日内回复你留下的邮箱。",
  statusFailed: "没能发送，请稍后再试一次，或直接回复我们发来的邮件。",
  formMessage: "遇到什么问题",
  formEmail: "回复邮箱",
  formSubmit: "发送留言",
  formHint: "只需要一个邮箱和一个问题描述；不会用来发广告。",

  saveLocal: "作答记录存在这台设备的浏览器里",
  clearRecord: "清空本机作答记录",
  recordCleared: "本机作答记录已清空",

  planFree: "免费版",
  planPro: "强化会员",
  planAnnual: "强化会员（按年）",
  planPack: "真题冲刺包",
  perMonth: "/ 月",
  perYear: "/ 年",
  oneTime: "一次付清",
  firstMonth: "首月 $0.14",
  thenPrice: "之后 $2.35 / 月",
  perMonthAfter: "折合 $1.96 / 月",
  buyPro: "开通强化会员",
  buyAnnual: "按年开通 $23.47",
  buyPack: "购买冲刺包 $5.42",
  docIndexTitle: "本页内容",
  storageKeyTitle: "本站写进浏览器本地存储的两项",
  storageKeyCol: "存储键",
  storageKeyWhatCol: "里面存什么",
  storageKeyDrill: "每章刷题的进度：答过几题、错几题，用来在章节列表旁显示正确率",
  storageKeyMock: "上一次模拟卷的作答与交卷时间",
  refundCtaTitle: "要退款直接留言",
  refundCtaBody: "写清订单号和购买日期，我们按上面的条件核对后回复你。",
  freeCta: "免费开始刷题",
  salesUnavailable: "在线支付正在接通",
  salesUnavailableNote: "付款通道还没接通，现在还不能在线购买；想先了解开通时间，可以给我们留言。",
  compareLabel: "方案对比",
  checkoutLabel: "前往结账",
  comingSoon: "Coming soon · 即将开放",
};

const TABLES: Record<string, UiStrings> = { "zh-CN": ZH, zh: ZH };

export function uiStringsFor(language?: string): UiStrings {
  return (language && TABLES[language]) || ZH;
}

/** Fill {n}-style placeholders in a string. */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_all, key: string) =>
    key in vars ? String(vars[key]) : `{${key}}`,
  );
}
