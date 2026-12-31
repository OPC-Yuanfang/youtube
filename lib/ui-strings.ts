// Every word the site's own code writes to a visitor — tool labels, states,
// errors, aria-labels, form status lines — lives here by key. Pages pass
// uiStringsFor(language) to client tools as props; a client component never
// imports lib/site-config.

const primary = {
  // chrome
  skipToContent: "跳到主要内容",
  navContact: "联系",
  menuLabel: "菜单",
  footerCopyright: "© {year} {brand}",
  footerUpdated: "最后更新：{date}",
  backToTool: "回到工具，提取一张封面",
  closingTitle: "现在就提取一张试试",
  closingLine: "粘贴一条链接，五档封面和真实像素尺寸立刻出现，最高清一档带「最高清原图」徽标。",
  sizeGuideLead: "想一次看清 1280×720、16:9 比例与 2MB 上限的完整说明，读",
  sizeGuideLink: "「YouTube 缩略图尺寸全解」",
  relatedReading: "相关阅读：",
  faqTitle: "常见问题",
  copyrightFaqTitle: "版权相关疑问",
  // thumb-extract tool
  toolLabel: "YouTube 缩略图提取工具",
  sourceLabel: "视频链接或 11 位视频 ID",
  sourcePlaceholder: "https://www.youtube.com/watch?v=…",
  sourceHint: "识别 watch、youtu.be 短链接和 11 位视频 ID。",
  extractReady: "提取封面",
  extractNotReady: "先粘贴视频链接",
  extractWorking: "提取中…",
  runNote: "免费 · 不注册 · 浏览器内完成",
  reset: "清空重填",
  templateSample: "填入示例链接",
  templateGroup: "示例模板",
  moreOptions: "更多选项",
  moreOptionsNote: "首版工具没有需要折叠的设置：五档封面与保存都默认开启。",
  idleHint: "粘贴链接后点「提取封面」，五个档位的封面会逐档列在这里。",
  workingLine: "正在逐档向 i.ytimg.com 确认真实尺寸（{done}/{total}）…",
  errorInvalid: "粘贴有效的视频链接或 11 位视频 ID：watch 链接、youtu.be 短链或裸 ID 均可，例如 https://www.youtube.com/watch?v=dQw4w9WgXcQ 或 dQw4w9WgXcQ。",
  errorNone: "取不到这条视频的公开封面：视频可能已删除、受限或私有。",
  errorNetwork: "封面加载失败，请检查网络后重试。",
  saveTier: "保存原图",
  savingTier: "保存中…",
  saveFailed: "浏览器拦下了直接下载，已在新标签页打开图片。",
  saveTierShort: "保存",
  copyLink: "复制直链",
  copied: "已复制直链",
  copyFailed: "复制未成功，请在图片上右键选择「复制图片地址」。",
  zipAll: "五档打包 ZIP",
  zipping: "打包中…",
  zipFailed: "打包未成功，请逐档保存。",
  doneLine: "提取完成：{count} 档可用，最高清为 {tier}（实测 {size}）。",
  saveNote: "封面图片版权归视频上传者，保存前请确认用途。",
  saveNoteLink: "详见服务条款",
  saveFormatLabel: "保存格式",
  saveFormatJpg: "原图 JPEG",
  saveFormatPng: "PNG",
  saveFormatWebp: "WebP",
  saveFormatHint: "每档旁都可保存原图：JPEG 保存原始文件，PNG/WebP 在浏览器内按源画质转存。",
  badgeBest: "最高清原图",
  proLine: "一次要取很多条？",
  proLineLink: "Pro 支持每批 50 条链接批量下载",
  // checkout trust line (OfferCard; experiment trust_payment_marks_20261214, design.checkout_methods ["card","alipay","wechat_pay"])
  payTrustMethods: "银行卡 · 支付宝 · 微信支付",
  payTrustPrivacy: "仅在本站结账，不保存您的银行卡信息",
  // pricing page
  billingGroup: "计费周期",
  billingMonthly: "月付",
  billingAnnual: "年付",
  missingTier: "此视频没有这一档",
  tierMaxres: "高清原图",
  tierSd: "标清大图",
  tierHq: "高清小图",
  tierMq: "中图",
  tierDefault: "小图",
  previewAlt: "{tier}封面预览，{size}",
  ladderCaption: "五档封面按真实像素比例排列：从 1280×720 到 120×90。",
  ladderAlt: "五档封面按真实像素比例排列的示意：从 1280×720 逐档缩小到 120×90，最大一档内标注文字安全区。",
  safeAreaAlt: "文字安全区示意：16:9 画框四周各留约 10%，主标题与人脸放在中部约 80% 的范围内。",
  safeAreaCaption: "文字安全区示意：把主标题与人脸放进中部约 80% 的范围，四边各留出约 10%，任何档位裁切后仍完整。",
  tableChecked: "数据核对日期",
  // contact form
  contactName: "称呼（可选）",
  contactNamePh: "怎么称呼都行",
  contactEmail: "邮箱",
  contactEmailPh: "name@example.com",
  contactMessage: "留言",
  contactMessagePh: "请附上视频链接、看到的档位和期望的结果…",
  contactSend: "发送留言",
  contactSending: "正在发送…",
  contactOk: "已收到你的留言，站长会尽快回复。",
  contactInvalid: "请先填写邮箱和留言内容。",
  contactRateLimited: "留言有点频繁，请十分钟后再试。",
  contactFail: "发送失败，请稍后重试。",
} satisfies Record<string, string>;

export type UiStrings = typeof primary;

const catalogs: Record<string, UiStrings> = { zh: primary };

export function uiStringsFor(language?: string): UiStrings {
  if (!language) return primary;
  return catalogs[language] ?? catalogs[language.split("-")[0]] ?? primary;
}

export function formatMessage(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
}
