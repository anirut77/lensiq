/* i18n/zh-fortune-astro.js — Simplified Chinese for astro.html / astro.js UI (Thai lives in the markup and astro.js).
   Sign meanings for the reading are in i18n/zh-kb-astro.js. */
(function (root) {
  "use strict";
  var dict = { zh: {
    "astro.metaDesc": "按西洋占星（回归黄道）根据出生日期、时间和省份计算太阳、月亮与上升星座，并附基于月亮的每日运势",
    /* 静态文字 */
    "astro.discNote": "回归黄道（西洋）星座与「生辰八字与泰国占星」页面使用的泰式恒星黄道相差约 24°，所以得到的星座可能不同",
    "astro.tabsAria": "选择模式",
    "astro.lblDay": "日",
    "astro.lblMonth": "月",
    "astro.lblYear": "出生年份",
    "astro.yearPh": "例如 1990",
    "astro.eraAria": "纪年方式",
    "astro.eraBE": " 佛历",
    "astro.eraCE": " 公历",
    "astro.lblTime": "出生时间",
    "astro.lblProv": "出生府（省）",
    "astro.lblTz": "时区",
    "astro.tzThai": "泰国（UTC+7）",
    "astro.noTime": " 不知道出生时间（不计算上升星座）",
    "astro.lblLat": "纬度（北为 +）",
    "astro.lblLon": "经度（东为 +）",
    "astro.privacy": "在本机计算，不上传也不保存生日",
    "astro.cardAlt": "可分享的西洋星座卡片",
    "astro.signsNote": "日期范围为大致区间（每年可能相差一天），想要精确请使用「出生星盘」",
    "astro.statsOn": " 在本机统计次数和星座（不保存生日）",
    "astro.method": "太阳和月亮位置采用低精度天文公式计算（误差约 0.01–0.02°，相当于几分钟的时间），上升星座由当地恒星时计算；不支持纬度超过 ±66° 的地点",
    "astro.principle": "原则：选择“直说”（并确认已满 18 岁）后，会按命理规则直接说明不利的结果；否则使用较温和的措辞。不预言死亡、绝症或确定、指定日期的意外；不叫你停止治疗、投资或结束一段关系；不提供彩票号码；不推销付费化解",
    /* 星座名称与属性 */
    "astro.signName": "{s}",
    "astro.sign.0": "白羊座", "astro.sign.1": "金牛座", "astro.sign.2": "双子座", "astro.sign.3": "巨蟹座",
    "astro.sign.4": "狮子座", "astro.sign.5": "处女座", "astro.sign.6": "天秤座", "astro.sign.7": "天蝎座",
    "astro.sign.8": "射手座", "astro.sign.9": "摩羯座", "astro.sign.10": "水瓶座", "astro.sign.11": "双鱼座",
    "astro.dates.0": "3月21日 – 4月19日", "astro.dates.1": "4月20日 – 5月20日", "astro.dates.2": "5月21日 – 6月20日",
    "astro.dates.3": "6月21日 – 7月22日", "astro.dates.4": "7月23日 – 8月22日", "astro.dates.5": "8月23日 – 9月22日",
    "astro.dates.6": "9月23日 – 10月22日", "astro.dates.7": "10月23日 – 11月21日", "astro.dates.8": "11月22日 – 12月21日",
    "astro.dates.9": "12月22日 – 1月19日", "astro.dates.10": "1月20日 – 2月18日", "astro.dates.11": "2月19日 – 3月20日",
    "astro.kw.0": "勇敢 · 开创 · 热情", "astro.kw.1": "稳重 · 爱美 · 有耐心", "astro.kw.2": "善沟通 · 好奇 · 适应力强",
    "astro.kw.3": "温暖 · 体贴 · 直觉敏锐", "astro.kw.4": "自信 · 大方 · 有魅力", "astro.kw.5": "细致 · 善分析 · 用心",
    "astro.kw.6": "平衡 · 有艺术感 · 善协调", "astro.kw.7": "深沉 · 专注 · 有吸引力", "astro.kw.8": "爱自由 · 乐观 · 好学",
    "astro.kw.9": "自律 · 有抱负 · 负责", "astro.kw.10": "独特 · 前卫 · 重友情", "astro.kw.11": "温柔 · 富想象力 · 有同理心",
    "astro.ruler.0": "火星", "astro.ruler.1": "金星", "astro.ruler.2": "水星", "astro.ruler.3": "月亮",
    "astro.ruler.4": "太阳", "astro.ruler.5": "水星", "astro.ruler.6": "金星", "astro.ruler.7": "火星和冥王星",
    "astro.ruler.8": "木星", "astro.ruler.9": "土星", "astro.ruler.10": "土星和天王星", "astro.ruler.11": "木星和海王星",
    "astro.rulerLabel": "守护星：{r}",
    "astro.el.fire": "火象", "astro.el.earth": "土象", "astro.el.air": "风象", "astro.el.water": "水象",
    "astro.elkw.fire": "活力、热情", "astro.elkw.earth": "稳定、务实", "astro.elkw.air": "思考、沟通", "astro.elkw.water": "感受、直觉",
    "astro.mode.cardinal": "基本宫（开创型）", "astro.mode.fixed": "固定宫（守成型）", "astro.mode.mutable": "变动宫（适应型）",
    /* 表单下拉 */
    "astro.optDay": "日", "astro.dayN": "{d}日", "astro.optMonth": "月份",
    "astro.month.1": "1月", "astro.month.2": "2月", "astro.month.3": "3月", "astro.month.4": "4月", "astro.month.5": "5月", "astro.month.6": "6月",
    "astro.month.7": "7月", "astro.month.8": "8月", "astro.month.9": "9月", "astro.month.10": "10月", "astro.month.11": "11月", "astro.month.12": "12月",
    "astro.prov.0": "曼谷", "astro.prov.1": "清迈", "astro.prov.2": "清莱", "astro.prov.3": "南邦", "astro.prov.4": "彭世洛",
    "astro.prov.5": "那空沙旺", "astro.prov.6": "孔敬", "astro.prov.7": "乌隆他尼", "astro.prov.8": "呵叻（那空叻差是玛）", "astro.prov.9": "乌汶",
    "astro.prov.10": "廊开", "astro.prov.11": "黎逸", "astro.prov.12": "武里南", "astro.prov.13": "佛统", "astro.prov.14": "暖武里",
    "astro.prov.15": "巴吞他尼", "astro.prov.16": "北榄（沙没巴干）", "astro.prov.17": "大城", "astro.prov.18": "北碧", "astro.prov.19": "叻丕",
    "astro.prov.20": "春武里", "astro.prov.21": "罗勇", "astro.prov.22": "尖竹汶", "astro.prov.23": "巴蜀", "astro.prov.24": "素叻他尼",
    "astro.prov.25": "洛坤（那空是贪玛叻）", "astro.prov.26": "普吉", "astro.prov.27": "甲米", "astro.prov.28": "宋卡（合艾）", "astro.prov.29": "北大年",
    "astro.prov.30": "也拉",
    "astro.provCustom": "自行输入经纬度",
    "astro.err.year": "出生年份须在公元 1900–2100 年之间（佛历 2443–2643 年）",
    "astro.err.month": "请选择月份",
    "astro.err.day": "这个月份没有这一天，请重新选择",
    "astro.err.latlon": "经纬度不正确（纬度不能超过 ±66°）",
    /* 结果 */
    "astro.wheelAria": "星盘：太阳{sun}，月亮{moon}",
    "astro.wheelAriaAsc": "，上升{asc}",
    "astro.noAsc": "填写出生时间和地点即可计算上升星座",
    "astro.roleSun": "☉ 太阳星座 · 自我",
    "astro.roleMoon": "☽ 月亮星座 · 情绪",
    "astro.roleAsc": "ASC 上升星座 · 第一印象",
    "astro.sunAlt": "当天太阳正好换星座，填写出生时间会更准确",
    "astro.moonAlt": "当天月亮从{a}移到{b}，填写出生时间会更准确",
    "astro.balance": "元素平衡",
    "astro.domLabel": "主导元素：",
    "astro.weights": "（权重：太阳 3 · 月亮 2 · 上升 2）",
    "astro.rdTitle": "出生星盘解读",
    "astro.dailyH": "{sign}今日运势",
    "astro.dailyMoon1": "今天月亮位于",
    "astro.dailyMoon2": "，从你的星座算起正经过",
    "astro.dailyMoon3": "",
    "astro.dailyNote": "月亮每两三天换一个星座，所以每日运势也会跟着变化",
    "astro.dailyRdTitle": "今日运势解读",
    "astro.statSun": "太阳星座",
    "astro.statMoon": "月亮星座",
    /* 分享卡片 */
    "astro.cardKind": "西洋星座",
    "astro.cardSub": "太阳 · 月亮",
    "astro.cardSubAsc": " · 上升",
    "astro.cardDom": "主导元素：{el} — {kw}",
    "astro.cardFoot": "基于命理学原则，属个人信仰，请自行判断。 · 回归黄道（Tropical）",
    "astro.shareTitle": "西洋星座 — LENSIQ",
    /* 参考资料 */
    "astro.src.0": "Jean Meeus, Astronomical Algorithms 2nd ed. — 第 13/14 章（上升点）、第 22 章（章动）、第 25 章（太阳）、第 47 章（月亮）",
    "astro.src.1": "Paul Schlyter: How to compute planetary positions（低精度公式）",
    "astro.src.2": "Wikipedia: Ascendant（上升点计算公式）",
    "astro.src.3": "Wikipedia: Astrological sign（回归黄道星座、元素与性质）"
  } };
  if (root.LQI18N && typeof root.LQI18N.add === "function") root.LQI18N.add(dict);
  else (root.LQI18N_Q = root.LQI18N_Q || []).push(dict);
  if (typeof module === "object" && module.exports) module.exports = dict;
})(typeof window !== "undefined" ? window : globalThis);
/* seo-faq-1229: text of the visible FAQ block (tools/seo-1229-data.mjs) */
(function (root) {
  "use strict";
  var dict = {
    "zh": {
      "seo.faq.h": "常见问题",
      "seo.astro.q1": "Big Three 指什么？",
      "seo.astro.a1": "太阳星座、月亮星座和上升星座。",
      "seo.astro.q2": "不知道出生时间可以看吗？",
      "seo.astro.a2": "上升星座取决于出生时间，建议先不要下结论。",
      "seo.astro.q3": "为什么要填写省份？",
      "seo.astro.a3": "出生地点用于计算出生时刻的地平线。"
    }
  };
  if (root.LQI18N && typeof root.LQI18N.add === "function") root.LQI18N.add(dict);
  else (root.LQI18N_Q = root.LQI18N_Q || []).push(dict);
})(typeof window !== "undefined" ? window : globalThis);
