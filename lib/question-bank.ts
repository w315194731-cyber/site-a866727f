// The question bank: the site's own material. Pure data plus pure helpers, so
// both client tools and the Worker can import it.

export type OptionId = "a" | "b" | "c" | "d";

export type BankOption = { id: OptionId; text: string };

export type BankQuestion = {
  id: string;
  chapter: string;
  topic: string;
  stem: string;
  options: BankOption[];
  answer: OptionId;
  explain: string;
};

export type Chapter = { id: string; title: string; short: string; free: boolean };

export const ROUND_SIZE = 5;
export const PAPER_SIZE = 20;
export const PAPER_MINUTES = 20;
export const FREE_CHAPTER_COUNT = 4;

export const CHAPTERS: Chapter[] = [
  { id: "ch-gdp", title: "国内生产总值与国民收入核算", short: "国民收入核算", free: true },
  { id: "ch-inflation", title: "失业与通货膨胀", short: "失业与通胀", free: true },
  { id: "ch-adas", title: "总需求与总供给", short: "总需求与总供给", free: true },
  { id: "ch-money", title: "货币与货币政策", short: "货币与货币政策", free: true },
  { id: "ch-fiscal", title: "财政政策", short: "财政政策", free: false },
  { id: "ch-growth", title: "经济增长与经济周期", short: "增长与周期", free: false },
  { id: "ch-open", title: "开放经济", short: "开放经济", free: false },
  { id: "ch-mixed", title: "综合考点", short: "综合考点", free: false },
];

export function chapterById(id: string): Chapter | undefined {
  return CHAPTERS.find((chapter) => chapter.id === id);
}

const q = (
  id: string,
  chapter: string,
  topic: string,
  stem: string,
  options: [string, string, string, string],
  answer: OptionId,
  explain: string,
): BankQuestion => ({
  id,
  chapter,
  topic,
  stem,
  options: [
    { id: "a", text: options[0] },
    { id: "b", text: options[1] },
    { id: "c", text: options[2] },
    { id: "d", text: options[3] },
  ],
  answer,
  explain,
});

export const QUESTIONS: BankQuestion[] = [
  // 1. 国民收入核算
  q("gdp-1", "ch-gdp", "支出法核算", "用支出法核算国内生产总值，下面哪一项的组合是完整的？",
    ["消费 + 投资 + 政府购买", "消费 + 投资 + 政府购买 + 净出口", "消费 + 政府购买 + 工资", "消费 + 储蓄 + 税收"],
    "b", "支出法把最终产品按购买者分成四块：居民消费 C、企业投资 I、政府购买 G、净出口 NX（出口减进口）。储蓄和税收是收入的使用方式，不是对最终产品的支出，所以含储蓄或税收的选项都不完整。"),
  q("gdp-2", "ch-gdp", "名义与实际", "名义 GDP 与实际 GDP 的差别在于：",
    ["名义 GDP 用当年价格计算，实际 GDP 用基期价格计算", "名义 GDP 只统计工业，实际 GDP 只统计服务业", "实际 GDP 扣除了折旧，名义 GDP 没有", "两者没有差别，只是统计口径的名字不同"],
    "a", "名义 GDP 按当期价格算，价格涨了它就会变大；实际 GDP 固定用某一基期的价格，只反映产量的变化。要判断经济是不是真的增长，看实际 GDP。"),
  q("gdp-3", "ch-gdp", "收入法核算", "按收入法核算 GDP 时，下面哪一项包括在内？",
    ["政府发给失业者的救济金", "你买的一辆二手车的成交价", "企业支付的工资和间接税", "你在股票市场买卖股票的价差"],
    "c", "收入法把生产形成的收入加总：工资、利息、租金、利润，再加上间接税与折旧。救济金是转移支付，没有对应的当期生产；二手车和股票交易是资产转手，都不计入 GDP。"),
  q("gdp-4", "ch-gdp", "GDP 的边界", "下面哪一项计入当年的 GDP？",
    ["你在二手平台卖掉一台两年前买的相机", "你今年买的一台国产新相机", "你把钱转到自己的储蓄账户", "你收到朋友还的借款"],
    "b", "GDP 只统计当年新生产的最终产品。二手交易只转移了旧货的所有权，存款和还债是金融往来，都不产生新的产出，所以只有新相机计入。"),
  q("gdp-5", "ch-gdp", "价格指数", "GDP 平减指数是怎么算出来的？",
    ["实际 GDP 除以名义 GDP", "名义 GDP 除以实际 GDP 再乘 100", "消费物价指数减去生产物价指数", "货币供给除以实际 GDP"],
    "b", "GDP 平减指数 = 名义 GDP ÷ 实际 GDP × 100，衡量的是国内生产的所有最终产品的价格变化。它比 CPI 覆盖面更宽，因为它包含投资品和政府购买，而不是只有居民消费的一篮子。"),

  // 2. 失业与通货膨胀
  q("inf-1", "ch-inflation", "CPI", "居民消费价格指数（CPI）衡量的是：",
    ["所有最终产品的价格变化", "居民日常消费的一篮子商品与服务的价格变化", "股票和房产的价格变化", "进口商品的价格变化"],
    "b", "CPI 盯的是一个固定的居民消费篮子，反映的是居民生活成本的变化。它不包含投资品和原材料，覆盖面比 GDP 平减指数窄。"),
  q("inf-2", "ch-inflation", "需求拉动", "需求拉动型通货膨胀的直接原因是：",
    ["总需求超过经济的潜在产出能力", "工会要求提高工资", "国际油价上涨", "央行提高准备金率"],
    "a", "总需求持续超过潜在产出，企业只能靠涨价来分配有限的供给，这就是需求拉动型通胀。油价上涨属于成本推动，提高准备金率是紧缩政策，方向相反。"),
  q("inf-3", "ch-inflation", "菲利普斯曲线", "短期菲利普斯曲线描述的关系是：",
    ["通货膨胀率与经济增长率正相关", "通货膨胀率与失业率负相关", "失业率与实际工资正相关", "通货膨胀率与货币供给无关"],
    "b", "短期菲利普斯曲线是一条向右下方倾斜的线：通胀高的时候失业低，反过来也成立。长期里这条曲线会垂直，因为预期会追上来，通胀和失业之间不再有稳定的替换关系。"),
  q("inf-4", "ch-inflation", "失业类型", "一个人辞职后花两个月找新工作，这属于：",
    ["周期性失业", "摩擦性失业", "结构性失业", "季节性失业"],
    "b", "摩擦性失业是劳动力在岗位之间流动时产生的短期失业，换个工作总要花时间。周期性失业来自经济衰退，结构性失业来自技能和岗位对不上。"),
  q("inf-5", "ch-inflation", "费雪效应", "名义利率为 5%、通货膨胀率为 3% 时，实际利率约为：",
    ["8%", "2%", "5%", "1.67%"],
    "b", "实际利率 ≈ 名义利率 − 通货膨胀率 = 5% − 3% = 2%。近似式在通胀不高时很好用，精确算法是 (1+5%)/(1+3%) − 1 ≈ 1.94%，选 2% 这一项。"),

  // 3. 总需求与总供给
  q("ad-1", "ch-adas", "总需求曲线", "总需求曲线向右下方倾斜，主要因为：",
    ["产量越大成本越高", "价格下降使货币购买力上升、利率下降，从而刺激支出", "政府支出随价格自动减少", "出口与价格无关"],
    "b", "价格水平下降时，同样的货币能买到更多东西（实际余额效应），利率也趋于下降，消费和投资随之增加，这就是总需求曲线向下倾斜的原因。"),
  q("ad-2", "ch-adas", "短期总供给", "短期总供给曲线向右上方倾斜，关键假设是：",
    ["名义工资和部分价格存在粘性", "所有价格都能瞬间调整", "资本存量可以随时改变", "技术进步是外生的"],
    "a", "短期内名义工资写在合同里、菜单成本也让价格调整不充分，所以价格上升而成本还没跟上时，企业愿意多生产，供给量与价格同向变动。"),
  q("ad-3", "ch-adas", "需求冲击", "经济处于短期均衡时，总需求扩张会带来：",
    ["产出增加、价格上升", "产出增加、价格下降", "产出不变、价格上升", "产出减少、价格上升"],
    "a", "总需求右移，沿着向上倾斜的短期总供给曲线移动，结果就是产出和价格同时上升。长期里价格继续调整，产出回到潜在水平。"),
  q("ad-4", "ch-adas", "长期总供给", "长期总供给曲线是一条垂直线，因为它由什么决定？",
    ["潜在产出：资本、劳动和技术", "当期的总需求", "当期的价格水平", "政府的支出规模"],
    "a", "长期里工资和价格都能充分调整，产出由生产要素的供给和技术水平决定，与价格水平无关，所以长期总供给是一条位于潜在产出上的垂直线。"),
  q("ad-5", "ch-adas", "供给冲击", "石油价格大幅上涨在 AD-AS 模型里表现为：",
    ["总需求左移，产出下降、价格下降", "短期总供给左移，产出下降、价格上升", "短期总供给右移，产出上升、价格下降", "长期总供给左移，价格不变"],
    "b", "油价上涨推高生产成本，短期总供给曲线左移，均衡产出下降、价格上升，这种产出下降与通胀并存的状态就是滞胀。"),

  // 4. 货币与货币政策
  q("mon-1", "ch-money", "公开市场操作", "其他条件不变，中央银行在公开市场上买入政府债券，最可能发生的是：",
    ["货币供给减少", "货币供给增加", "利率上升", "物价立即下降"],
    "b", "公开市场买入是央行用资金换回债券，商业银行体系的准备金随之增加，货币供给扩张；同时利率趋于下降，与选项 C 相反，所以这道题归到货币政策里的公开市场操作。"),
  q("mon-2", "ch-money", "货币乘数", "法定准备金率为 10%、没有超额准备金和现金漏出时，简单货币乘数是：",
    ["1", "5", "10", "100"],
    "c", "简单货币乘数 = 1 ÷ 法定准备金率 = 1 ÷ 0.1 = 10，意思是基础货币每增加 1 元，货币供给最多增加 10 元。现实中超额准备金和现金漏出会让实际乘数小一些。"),
  q("mon-3", "ch-money", "货币政策工具", "中央银行降低再贴现率，通常会使：",
    ["商业银行借入准备金的成本下降，货币供给增加", "商业银行的准备金减少，货币供给减少", "政府支出增加", "名义汇率立即上升"],
    "a", "再贴现率是商业银行向央行借钱的成本。调低它，银行更愿意借款，准备金和货币供给随之增加；调高则是紧缩方向。"),
  q("mon-4", "ch-money", "货币职能", "用货币给商品标价，体现的是货币的哪一项职能？",
    ["交易媒介", "计价单位", "价值贮藏", "支付手段的延期"],
    "b", "标价是把不同商品的价值换算成同一个单位，这是计价单位（记账单位）职能。买卖成交时货币充当交易媒介，把钱存起来则是价值贮藏。"),
  q("mon-5", "ch-money", "传导机制", "扩张性货币政策在短期内通常通过哪条链条影响产出？",
    ["利率下降 → 投资增加 → 总需求增加", "利率上升 → 投资增加 → 总需求增加", "税收下降 → 消费增加 → 总需求增加", "本币升值 → 出口增加 → 总需求增加"],
    "a", "货币供给增加先压低利率，融资成本下降带动投资，投资通过乘数放大成总需求的增加。税收是财政政策工具，本币升值反而抑制出口。"),

  // 5. 财政政策
  q("fis-1", "ch-fiscal", "支出乘数", "边际消费倾向为 0.8 时，不考虑税收和进口的政府支出乘数是：",
    ["1.25", "4", "5", "8"],
    "c", "政府支出乘数 = 1 ÷ (1 − MPC) = 1 ÷ 0.2 = 5。边际消费倾向越高，一笔支出被反复花出去的次数越多，乘数越大。"),
  q("fis-2", "ch-fiscal", "挤出效应", "政府扩大支出可能导致私人投资减少，主要原因是：",
    ["政府借款推高利率", "政府直接规定了投资额度", "居民储蓄率下降", "企业税率下降"],
    "a", "政府靠发债筹资会增加可贷资金的需求，利率被推高，一部分对利率敏感的私人投资被挤出去，这就是挤出效应。它使财政政策的实际效果小于简单乘数。"),
  q("fis-3", "ch-fiscal", "自动稳定器", "下面哪一项属于自动稳定器？",
    ["累进所得税与失业救济金", "一次性发放的消费券", "央行下调准备金率", "政府新修一条高速公路"],
    "a", "自动稳定器不需要新的立法就会随经济波动自动起作用：衰退时税收自动减少、失业救济自动增加，缓冲了总需求的下降。消费券和修路都是需要决策的相机抉择。"),
  q("fis-4", "ch-fiscal", "赤字与债务", "经济已处于充分就业时，继续扩大财政赤字最可能带来：",
    ["物价上涨压力与利率上升压力", "失业率大幅下降", "税收自动增加", "潜在产出立即提高"],
    "a", "充分就业时总供给已接近上限，额外的需求主要变成价格上涨；同时政府借款推高利率，所以这时的赤字扩张代价最大，收益最小。"),
  q("fis-5", "ch-fiscal", "政策配合", "政府增加支出同时央行收紧货币，最可能的结果是：",
    ["产出增加、利率上升", "产出增加、利率下降", "产出不变、利率下降", "产出下降、利率下降"],
    "a", "财政扩张推高总需求与利率，货币收紧进一步抬高利率并抑制私人投资，所以产出增加有限而利率明显上升，这正是政策搭配里最典型的组合。"),

  // 6. 经济增长与经济周期
  q("gro-1", "ch-growth", "增长核算", "增长核算中无法由资本和劳动投入解释的产出增长部分，通常称为：",
    ["索洛剩余（全要素生产率）", "资本深化", "边际报酬递减", "潜在产出"],
    "a", "资本和劳动的贡献算完之后，剩下的那块增长归给技术、组织效率和制度改进，习惯上叫索洛剩余，也就是全要素生产率的提高。"),
  q("gro-2", "ch-growth", "索洛模型", "在索洛模型中，资本存量停止增长的稳态条件是：",
    ["投资等于折旧与人口增长带来的资本稀释之和", "储蓄率等于零", "消费等于投资", "技术进步停止"],
    "a", "人均资本的稳态出现在实际投资恰好补偿折旧和人口增长稀释的时候。到了这一点，人均资本不再变化，人均产出也停在稳态水平。"),
  q("gro-3", "ch-growth", "长期增长来源", "长期人均产出的持续增长，最终主要来自：",
    ["生产率（技术）的持续提高", "储蓄率的无限提高", "人口规模的扩大", "资本存量的不断堆积"],
    "a", "单靠积累资本会遇到边际报酬递减，储蓄率提高只能带来水平效应，不能带来长期增长率。持续的增长来自生产率提高。"),
  q("gro-4", "ch-growth", "经济周期", "经济衰退阶段的典型特征是：",
    ["产出下降、失业率上升", "产出上升、失业率上升", "产出下降、失业率下降", "产出与失业率同向变动"],
    "a", "衰退时企业减产裁员，产出下降与失业上升同时出现，这也是为什么失业率被当作滞后指标来确认周期的转折。"),
  q("gro-5", "ch-growth", "增长的算术", "一个经济体每年增长 7%，按 70 规则大约多少年翻一番？",
    ["5 年", "10 年", "14 年", "20 年"],
    "b", "70 规则：翻倍年数 ≈ 70 ÷ 年增长率 = 70 ÷ 7 = 10 年。这条经验法则在增长率不高时相当准，说明增长率上的小差别长期会放大成巨大差距。"),

  // 7. 开放经济
  q("ope-1", "ch-open", "汇率与贸易", "其他条件不变，本币贬值通常会使：",
    ["出口增加、进口减少", "出口减少、进口增加", "进出口都增加", "进出口都减少"],
    "a", "本币贬值让本国商品在国外更便宜、外国商品在本国更贵，出口因此增加、进口减少，净出口改善。前提是进出口对价格的敏感度足够高。"),
  q("ope-2", "ch-open", "国际收支", "国际收支的经常账户包括：",
    ["货物与服务贸易、初次收入与二次收入", "直接投资与证券投资", "官方储备的变动", "商业银行的海外借款"],
    "a", "经常账户记录的是实际资源的跨国流动：货物和服务贸易、跨境的投资收益与劳动报酬，以及转移支付。直接投资和证券投资记在金融账户。"),
  q("ope-3", "ch-open", "蒙代尔—弗莱明", "资本完全流动、实行浮动汇率的开放经济里，货币政策：",
    ["对产出有效", "完全无效", "只能影响汇率不能影响产出", "效果与封闭经济完全相同"],
    "a", "浮动汇率下扩张性货币政策压低利率，资本外流使本币贬值，净出口增加进一步放大产出，所以货币政策有效而财政政策被汇率升值抵消。固定汇率时结论正好相反。"),
  q("ope-4", "ch-open", "标价方式", "用直接标价法（1 单位外币折合多少本币）表示时，汇率数值上升意味着：",
    ["本币升值", "本币贬值", "本币购买力不变", "外币退出流通"],
    "b", "直接标价法下数值上升，说明换同样一单位外币要花更多本币，也就是本币贬值。间接标价法的方向相反，读数据前要先确认用的是哪一种。"),
  q("ope-5", "ch-open", "购买力平价", "购买力平价理论认为长期汇率主要由什么决定？",
    ["两国价格水平的相对变化", "两国的军费开支", "当期的国际收支余额", "央行的外汇储备规模"],
    "a", "购买力平价假定可贸易商品的价格在两国趋于一致，所以长期汇率跟着相对价格走：本国物价相对上涨，本币就趋向贬值。短期内资本流动和预期会让汇率明显偏离这个水平。"),

  // 8. 综合考点
  q("mix-1", "ch-mixed", "滞胀", "产出下降与通货膨胀同时出现，最可能的成因是：",
    ["短期总供给曲线左移", "总需求曲线右移", "总需求曲线左移", "长期总供给曲线右移"],
    "a", "成本冲击让短期总供给左移，产出下降、价格上升，形成滞胀。总需求左移会带来产出下降和价格下降，方向不同。"),
  q("mix-2", "ch-mixed", "政策方向", "面对高通胀，中央银行在公开市场卖出债券的效果是：",
    ["准备金减少，货币供给收缩，利率上升", "准备金增加，货币供给扩张，利率下降", "准备金不变，只有汇率变化", "税收增加，消费下降"],
    "a", "公开市场卖出是回笼基础货币：银行体系准备金减少，货币供给收缩，利率上升，投资和消费被抑制，从而压低通胀压力。"),
  q("mix-3", "ch-mixed", "GDP 与 GNP", "GDP 与 GNP 的差别在于：",
    ["GDP 按国土范围统计，GNP 按本国国民统计", "GDP 只统计制造业", "GNP 不包含服务", "两者完全相同"],
    "a", "GDP 看生产发生在哪里，外国企业在本国的产出也算进来；GNP 看生产者是谁，本国企业在海外的产出要算进来。两者相差的是要素收入的净流入。"),
  q("mix-4", "ch-mixed", "通胀的分配效应", "未预期到的通货膨胀最不利于：",
    ["固定利率的债权人", "固定利率的债务人", "持有实物资产的人", "工资随物价指数调整的人"],
    "a", "没预料到的通胀让还款的实际购买力缩水，债务人受益、按固定利率收利息的债权人受损。工资随物价指数调整的人和实物资产持有者受的影响小得多。"),
  q("mix-5", "ch-mixed", "政策时滞", "财政政策相比货币政策，通常：",
    ["认识与决策时滞更长，见效也更慢", "没有任何时滞", "执行时滞最短", "只在衰退时才有时滞"],
    "a", "财政政策要经过立法和预算程序，认识时滞和决策时滞都比央行调整利率更长；支出落地还要时间，所以常被批评为“来得太晚”。"),
];

export function questionsForChapter(chapterId: string): BankQuestion[] {
  return QUESTIONS.filter((question) => question.chapter === chapterId);
}

export function freeChapterIds(): string[] {
  return CHAPTERS.filter((chapter) => chapter.free).map((chapter) => chapter.id);
}

function seededRandom(seed: number): () => number {
  let state = seed % 2147483647;
  if (state <= 0) state += 2147483646;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

/** Take `size` questions spread over the chapter pool by how many each chapter has. */
export function drawPaper(chapterIds: string[], size = PAPER_SIZE, seed = Date.now()): BankQuestion[] {
  const pool = CHAPTERS.filter((chapter) => chapterIds.includes(chapter.id)).map((chapter) => ({
    chapter,
    questions: questionsForChapter(chapter.id),
  }));
  const available = pool.reduce((sum, group) => sum + group.questions.length, 0);
  const target = Math.min(size, available);
  const quota = new Map<string, number>();
  let assigned = 0;
  for (const group of pool) {
    const share = Math.floor((group.questions.length / available) * target);
    quota.set(group.chapter.id, Math.min(share, group.questions.length));
    assigned += quota.get(group.chapter.id) || 0;
  }
  // Hand out what rounding left over, smallest groups first so every chapter shows up.
  const order = [...pool].sort((left, right) => left.questions.length - right.questions.length);
  let cursor = 0;
  while (assigned < target && order.length > 0) {
    const group = order[cursor % order.length];
    const current = quota.get(group.chapter.id) || 0;
    if (current < group.questions.length) {
      quota.set(group.chapter.id, current + 1);
      assigned += 1;
    }
    cursor += 1;
    if (order.every((item) => (quota.get(item.chapter.id) || 0) >= item.questions.length)) break;
  }
  const random = seededRandom(seed);
  const picked: BankQuestion[] = [];
  for (const group of pool) {
    const shuffled = [...group.questions].sort(() => random() - 0.5);
    const take = quota.get(group.chapter.id) || 0;
    picked.push(...shuffled.slice(0, take));
  }
  return picked.sort(() => random() - 0.5).slice(0, target);
}

/** A round of ROUND_SIZE questions from one chapter, rotating the start point. */
export function drawRound(chapterId: string, done: number): BankQuestion[] {
  const pool = questionsForChapter(chapterId);
  if (pool.length === 0) return [];
  const start = pool.length > 0 ? done % pool.length : 0;
  const round: BankQuestion[] = [];
  for (let index = 0; index < Math.min(ROUND_SIZE, pool.length); index += 1) {
    round.push(pool[(start + index) % pool.length]);
  }
  return round;
}

export const OPTION_LETTERS: Record<OptionId, string> = { a: "A", b: "B", c: "C", d: "D" };
