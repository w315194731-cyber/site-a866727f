// The site's pricing contract, in code: the tiers the pages name, the limits
// they state and the entry offer every paywall card leads with. The numbers
// are the approved pricing contract's (pricing_ladder / tiers); the Worker's
// /api/pay/plan answers the same shape from its own copy.

export type TierId = "free" | "pro" | "pro-annual" | "bank-pass";

export type Tier = {
  id: TierId;
  name: string;
  billingPeriod: "none" | "month" | "year";
  priceUsd: number;
  priceLabel: string;
  cadence: string;
  note: string;
  limits: Record<string, number>;
  checkout: boolean;
  popular?: boolean;
  perks: string[];
};

export const TIERS: Tier[] = [
  {
    id: "free",
    name: "免费版",
    billingPeriod: "none",
    priceUsd: 0,
    priceLabel: "$0",
    cadence: "永久免费",
    note: "前 4 章完整题库，每天 1 套模拟卷",
    limits: { chapters_unlocked: 4, mock_papers_per_day: 1, score_exports_per_month: 0 },
    checkout: false,
    perks: [
      "选中即批改，解析在原位展开",
      "前 4 章完整题库，每题带解析",
      "答完一章看正确率、错题和薄弱考点",
      "作答记录存在本机，刷新还在",
      "每天 1 套 20 题限时模拟卷",
    ],
  },
  {
    id: "pro",
    name: "强化会员",
    billingPeriod: "month",
    priceUsd: 2.35,
    priceLabel: "$2.35",
    cadence: "每月",
    note: "首月 $0.14，次月起 $2.35 / 月",
    limits: { chapters_unlocked: 8, mock_papers_per_day: 5, score_exports_per_month: 20 },
    checkout: true,
    popular: true,
    perks: [
      "第 5–8 章马上能练，薄弱章节当天重练",
      "每天 5 套限时模拟卷，比免费版多 4 套",
      "成绩单导出为文本文件，每月 20 份",
      "跨章节薄弱考点表，一张表看清反复错的考点",
      "换设备登录后，答题记录和错题跟着走",
    ],
  },
  {
    id: "pro-annual",
    name: "强化会员（按年）",
    billingPeriod: "year",
    priceUsd: 23.47,
    priceLabel: "$23.47",
    cadence: "每年",
    note: "折合每月 $1.96，一年扣一次",
    limits: { chapters_unlocked: 8, mock_papers_per_day: 5, score_exports_per_month: 20 },
    checkout: true,
    perks: [
      "与月卡同样的 8 个章节和每天 5 套模拟卷",
      "一年扣一次，比按月续订省下约两个月",
      "每月 20 次成绩单导出",
      "跨章节薄弱考点表与换设备同步",
    ],
  },
  {
    id: "bank-pass",
    name: "真题冲刺包",
    billingPeriod: "none",
    priceUsd: 5.42,
    priceLabel: "$5.42",
    cadence: "一次付清",
    note: "买断，不自动续费",
    limits: { real_exam_items: 120, mock_papers_total: 6, score_exports_total: 6 },
    checkout: true,
    perks: [
      "考研真题精选 120 道，按考点分组",
      "6 套真题风格的限时模拟卷",
      "这 6 套的成绩单都能导出",
      "一次买断，没有到期日，不自动续费",
    ],
  },
];

/** The lowest-friction paid way in: every paywall card and lead CTA uses this one. */
export const ENTRY_OFFER = {
  id: "intro-pro",
  tierId: "pro" as TierId,
  button: "开通首月 $0.14",
  terms: "首月 $0.14，次月 $2.35 / 月，可随时取消",
  href: "/api/pay/checkout?plan=pro",
  priceUsd: 0.14,
  regularUsd: 2.35,
} as const;

export function checkoutHref(tierId: TierId): string {
  return `/api/pay/checkout?plan=${tierId}`;
}

export function tierById(id: string): Tier | undefined {
  return TIERS.find((tier) => tier.id === id);
}

/** Contract limits as the comparison pair a LimitCard shows. */
export const LIMITS = {
  chapters: { free: 4, paid: 8, unit: "章" },
  mockPapersPerDay: { free: 1, paid: 5, unit: "套 / 天" },
  scoreExportsPerMonth: { free: 0, paid: 20, unit: "次 / 月" },
} as const;
