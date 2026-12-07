export type Lang = 'fa' | 'en';
export type Bilingual = readonly [string, string];
export const local = (value: Bilingual, lang: Lang) => value[lang === 'fa' ? 0 : 1];
export const groups = [
  ['تحقیق', 'Research'], ['محتوا', 'Content'], ['طراحی', 'Design'],
  ['انتشار', 'Publishing'], ['فروش', 'Sales'], ['خدمات مشتری', 'Customer service'],
  ['مالی و عملیات', 'Finance and operations']
] as const;
export const inputs = {
  subject: ['موضوع', 'Subject'], audience: ['مخاطب', 'Audience'], goal: ['هدف', 'Goal'],
  evidence: ['داده یا مرجع', 'Evidence or reference'], channel: ['کانال', 'Channel'],
  constraints: ['محدودیت‌ها', 'Constraints'], timing: ['زمان یا بازه', 'Time or window'],
  context: ['زمینه', 'Context']
} as const;
export type Input = keyof typeof inputs;
export type Role = { id: string; group: number; title: Bilingual; output: Bilingual; fields: Input[] };
const role = (id: string, group: number, title: Bilingual, output: Bilingual, ...fields: Input[]): Role =>
  ({ id, group, title, output, fields });
export const roles = [
  role('trend-scout', 0, ['ترندیاب','Trend scout'], ['روندهای مستند و آزمایش پیشنهادی','Sourced trends and a suggested experiment'], 'subject', 'audience', 'evidence'),
  role('competitor-analyst', 0, ['تحلیلگر رقبا','Competitor analyst'], ['مقایسهٔ رقبا و آزمایش','Competitor comparison and experiment'], 'subject', 'evidence', 'goal'),
  role('customer-researcher', 0, ['پژوهشگر مشتری','Customer researcher'], ['نیازهای پرتکرار و شواهد','Recurring needs and supporting evidence'], 'audience', 'evidence', 'goal'),
  role('ideator', 1, ['ایده‌پرداز','Ideator'], ['زاویه‌های محتوا و هوک','Creative angles and hooks'], 'subject', 'audience', 'goal'),
  role('copywriter', 1, ['نویسنده','Copywriter'], ['متن، کپشن و دعوت به اقدام','Copy, caption and call to action'], 'subject', 'audience', 'channel'),
  role('scriptwriter', 1, ['سناریونویس','Scriptwriter'], ['متن اجرا و شات‌لیست','Performance script and shot list'], 'subject', 'audience', 'constraints'),
  role('carousel-designer', 2, ['طراح کاروسل','Carousel designer'], ['طرح و متن اسلایدها','Slide plan and copy'], 'subject', 'audience', 'goal'),
  role('cover-designer', 2, ['طراح کاور','Cover designer'], ['ترکیب‌بندی و جای متن','Composition and text placement'], 'subject', 'channel', 'constraints'),
  role('editor', 2, ['تدوینگر','Video editor'], ['فهرست برش و زیرنویس','Cut list and subtitles'], 'evidence', 'goal', 'constraints'),
  role('scheduler', 3, ['زمان‌بند','Scheduler'], ['تقویم پیشنهادی انتشار','Proposed publishing calendar'], 'channel', 'timing', 'audience'),
  role('comment-responder', 3, ['پاسخ به کامنت‌ها','Comment responder'], ['پیش‌نویس پاسخ به کامنت‌ها','Draft comment replies'], 'evidence', 'context', 'goal'),
  role('channel-manager', 3, ['مدیر کانال','Channel manager'], ['بستهٔ پیشنهادی انتشار','Proposed publishing package'], 'channel', 'subject', 'goal'),
  role('lead-followup', 4, ['پیگیری مشتری','Lead follow-up'], ['پیش‌نویس پیگیری مشتری','Draft lead follow-up'], 'context', 'goal', 'timing'),
  role('meeting-planner', 4, ['رزرو جلسه','Meeting planner'], ['زمان‌ها و پیش‌نویس دعوت','Candidate times and invitation draft'], 'subject', 'timing', 'context'),
  role('quote-writer', 4, ['پیشنهاد قیمت','Quote writer'], ['پیش‌نویس پروپوزال و دامنهٔ کار','Draft proposal and scope'], 'subject', 'constraints', 'context'),
  role('support-agent', 5, ['پاسخگو','Support agent'], ['پاسخ پیشنهادی و گام بعد','Suggested reply and next step'], 'context', 'evidence', 'goal'),
  role('feedback-analyst', 5, ['جمع‌آوری بازخورد','Feedback analyst'], ['خلاصه و اولویت بازخورد','Feedback summary and priorities'], 'evidence', 'audience', 'goal'),
  role('onboarding-guide', 5, ['راهنمای شروع','Onboarding guide'], ['چک‌لیست و متن خوشامد','Checklist and welcome draft'], 'context', 'audience', 'goal'),
  role('invoice-draft', 6, ['فاکتور','Invoice draft'], ['پیش‌نویس اقلام و پیگیری','Draft line items and follow-up'], 'evidence', 'context', 'constraints'),
  role('weekly-report', 6, ['گزارش هفتگی','Weekly report'], ['خلاصهٔ هفته و اقدام بعدی','Weekly summary and next action'], 'evidence', 'timing', 'goal'),
  role('metrics-analyst', 6, ['تحلیل عددها','Metrics analyst'], ['مقایسهٔ اعداد و فرضیهٔ آزمایش','Metrics comparison and test hypothesis'], 'evidence', 'timing', 'goal')
];
export const assistant = role('assistant', -1, ['دستیار هوشمند','AI assistant'], ['پاسخ مستند و گام‌های بعدی','Grounded answer and next steps'], 'subject');
export const templates: Record<string, Bilingual> = {
  'trend-scout': ['روند و تاریخ|شواهد قابل بررسی|آزمایش پیشنهادی','Trend and date|Evidence to verify|Proposed experiment'],
  'competitor-analyst': ['رقبا|نقاط تفاوت|فرضیه و معیار آزمایش','Competitors|Points of difference|Hypothesis and test metric'],
  'customer-researcher': ['نیاز پرتکرار|شواهد و اندازهٔ نمونه|سؤال باز','Recurring need|Evidence and sample size|Open question'],
  ideator: ['زاویهٔ اول و هوک|زاویهٔ دوم و هوک|پیشنهاد برای آزمون','First angle and hook|Second angle and hook|Test recommendation'],
  copywriter: ['هوک|متن اصلی|کپشن و دعوت به اقدام','Hook|Main copy|Caption and call to action'],
  scriptwriter: ['شروع و وعده|داستان و متن اجرا|شات‌لیست و پایان','Opening and promise|Story and performance script|Shot list and ending'],
  'carousel-designer': ['اسلاید اول|بدنه و ترتیب اسلایدها|اسلاید پایانی','Cover slide|Body and slide order|Closing slide'],
  'cover-designer': ['سوژه و نقطهٔ تمرکز|جای متن و حاشیهٔ امن|آزمون خوانایی','Subject and focal point|Text placement and safe margins|Readability check'],
  editor: ['تایم‌کد و برش|صدا و زیرنویس|کنترل کیفیت','Timecodes and cuts|Audio and captions|Quality control'],
  scheduler: ['روز و ساعت پیشنهادی|قالب و کانال|مبنای زمان‌بندی','Proposed date and time|Format and channel|Scheduling rationale'],
  'comment-responder': ['کامنت یا دسته|پاسخ پیشنهادی|موارد ارجاع به مالک','Comment or category|Suggested response|Escalations for the owner'],
  'channel-manager': ['تیتر و توضیح|اقلام بستهٔ انتشار|بررسی قبل از انتشار','Title and description|Publishing package assets|Preflight checks'],
  'lead-followup': ['زمینهٔ تماس|متن پیگیری|گام بعد و زمان','Contact context|Follow-up draft|Next action and timing'],
  'meeting-planner': ['هدف و دستور جلسه|زمان‌های پیشنهادی|پیش‌نویس دعوت','Goal and agenda|Candidate times|Invitation draft'],
  'quote-writer': ['دامنه و اقلام تحویل|هزینهٔ پیشنهادی و مفروضات|تأیید مالک','Scope and deliverables|Proposed cost and assumptions|Owner approval'],
  'support-agent': ['خلاصهٔ مسئله|پاسخ پیشنهادی|ارجاع یا پیگیری','Issue summary|Suggested reply|Escalation or follow-up'],
  'feedback-analyst': ['الگوهای بازخورد|شواهد و اولویت|اقدام پیشنهادی','Feedback patterns|Evidence and priority|Proposed action'],
  'onboarding-guide': ['خوشامد|چک‌لیست شروع|منابع و مسئولیت‌ها','Welcome|Getting-started checklist|Resources and ownership'],
  'invoice-draft': ['اقلام و مبالغ پیشنهادی|موارد نیازمند بررسی|متن پیگیری','Proposed line items and amounts|Items to verify|Follow-up draft'],
  'weekly-report': ['نتایج و شاخص‌ها|موانع|کارهای هفتهٔ بعد','Results and metrics|Blockers|Next week’s work'],
  'metrics-analyst': ['مقایسه و بازه|محدودیت داده|آزمایش و معیار موفقیت','Comparison and window|Data limitations|Experiment and success metric'],
  assistant: ['یافته‌های مستند|موارد نیازمند بررسی|گام بعد','Grounded findings|Items to verify|Next steps']
};
export const instagramAliases = [
  'find','competitors','audience','brain','writer','script','carousel','cover','edit','schedule','comments','channel',
  'followup','booking','quote','support','feedback','onboarding','invoice','weekly','metrics'
];
export const workCatalog: Role[] = [
  role('work-meet', 0, ['دستیار گوگل میت','Google Meet assistant'], ['خلاصهٔ جلسه، وظایف و پیش‌نویس دعوت','Meeting recap, tasks and invitation draft'], 'subject','timing','evidence'),
  role('work-control', 0, ['فرمانده کامپیوتر','Computer commander'], ['طرح مأموریت دستی، مراحل، نقطهٔ توقف و گزارش','Manual mission plan, steps, stop conditions and report'], 'goal','constraints','context'),
  role('work-prompt', 0, ['طراح پرامپت','Prompt designer'], ['دستور ساختاریافته و قابل ویرایش','Structured editable prompt'], 'subject','goal','constraints'),
  role('work-reach', 0, ['پژوهشگر Agent Reach','Agent Reach researcher'], ['جمع‌بندی منابع عمومی واردشده','Synthesis of supplied public sources'], 'subject','evidence'),
  role('work-bio', 0, ['نقد بایو','Bio review'], ['دو بازنویسی بایو و پیش‌نویس پیام','Two bio rewrites and a message draft'], 'evidence','audience','goal'),
  role('work-audit', 0, ['بازرس سایت','Website experience review'], ['گزارش تجربهٔ کاربری بر اساس مشاهدات واردشده','User experience review from supplied observations'], 'channel','evidence','goal'),
  role('work-lead', 0, ['کشف کسب‌وکار محلی','Local business discovery'], ['اولویت‌بندی سرنخ‌های ثبت‌شده بر اساس شهر و حوزه','Prioritized supplied leads by city and sector'], 'subject','evidence','context'),
  role('work-followup', 0, ['پیگیری فرصت همکاری','Opportunity follow-up'], ['یادآوری و پیش‌نویس پیگیری','Reminder and follow-up draft'], 'context','evidence','timing'),
  role('work-intake', 0, ['نیازسنجی قبل از جلسه','Pre-meeting needs assessment'], ['فرم نیازسنجی و سؤال‌های جلسه','Intake form and meeting questions'], 'context','goal','constraints'),
  role('work-proposal', 0, ['پروپوزال و برآورد','Proposal and estimate'], ['پیش‌نویس دامنه، زمان و برآورد','Draft scope, timeline and estimate'], 'evidence','timing','constraints'),
  role('work-contract', 0, ['آماده‌سازی قرارداد','Contract preparation'], ['پیش‌نویس از قالب مالک و موارد بازبینی','Draft from the owner’s template and review items'], 'evidence','context','constraints'),
  role('work-assets', 0, ['دریافت فایل‌های مشتری','Client asset intake'], ['سیاههٔ فایل‌ها و موارد باقی‌مانده','Asset inventory and missing items'], 'evidence','context'),
  role('work-tasks', 0, ['تبدیل جلسه به تسک','Meeting to tasks'], ['کارها، مسئولان و موعدها با استناد به جلسه','Tasks, owners and due dates with meeting evidence'], 'evidence','context'),
  role('work-changes', 0, ['مدیریت درخواست تغییر','Change request management'], ['مقایسهٔ دامنه و اثر پیشنهادی بر زمان و هزینه','Scope comparison and estimated schedule and cost impact'], 'evidence','constraints','timing'),
  role('work-wireframe', 0, ['ساختار صفحات و وایرفریم','Page structure and wireframe'], ['نقشهٔ سایت و مسیر کاربر','Sitemap and user flows'], 'goal','audience','context'),
  role('work-copy', 0, ['متن صفحات سایت','Website copy'], ['متن صفحات کلیدی و دعوت به اقدام','Page copy and calls to action'], 'subject','audience','evidence'),
  role('work-seo', 0, ['سئوی محلی','Local SEO'], ['عنوان‌ها و موضوع‌های پیشنهادی','Suggested titles and topics'], 'subject','audience','context'),
  role('work-qa', 0, ['آزمون سایت قبل از تحویل','Website delivery QA'], ['چک‌لیست نمایش، پیوندها و فرم‌های آزمایشی','Display, link and test-form checklist'], 'channel','constraints','evidence'),
  role('work-handoff', 0, ['آموزش مدیریت سایت','Website handoff guide'], ['راهنمای کارهای روزانه و نقش‌های دسترسی','Daily operation guide and access roles'], 'context','audience','constraints'),
  role('work-monitor', 0, ['پایش سایت‌های تحویل‌شده','Delivered site monitoring'], ['خلاصهٔ وضعیت از نتایج بررسی واردشده','Status report from supplied check results'], 'channel','timing','evidence'),
  role('work-case', 0, ['تبدیل پروژه به نمونه‌کار','Project case study'], ['طرح نمونه‌کار بر اساس اطلاعات و مجوز مشتری','Portfolio outline based on approved project evidence'], 'subject','evidence','constraints'),
  role('work-weekly', 0, ['گزارش هفتگی','Weekly project report'], ['خلاصهٔ هفته، موعدها و تصمیم‌های باز','Weekly summary, due dates and open decisions'], 'evidence','timing','goal')
];
export const youtubeCatalog: Role[] = [
  role('yt-find', 0, ['پژوهشگر موضوع','Topic researcher'], ['فهرست موضوع و شواهد','Topic list and evidence'], 'subject','audience','evidence'),
  role('yt-competitors', 0, ['تحلیل کانال‌های مشابه','Comparable channels'], ['مقایسهٔ عنوان، تصویر و وعده','Title, visual and promise comparison'], 'evidence','goal'),
  role('yt-audience', 0, ['پژوهشگر مخاطب کانال','Channel audience researcher'], ['خلاصهٔ نیاز و سوژهٔ پیشنهادی','Audience needs and proposed topics'], 'audience','evidence'),
  role('yt-brain', 1, ['ایده‌پرداز یوتیوب','YouTube ideator'], ['زاویه و طرح ویدیوی بلند یا شورت','Angle and outline for a long video or Short'], 'subject','audience','goal'),
  role('yt-pick', 1, ['داور ایده‌ها','Idea reviewer'], ['اولویت ایده‌ها و دلیل انتخاب','Idea ranking and rationale'], 'evidence','goal','constraints'),
  role('yt-script', 1, ['سناریونویس یوتیوب','YouTube scriptwriter'], ['سناریو، مقدمه و فصل‌بندی','Script, opening and chapters'], 'subject','evidence','timing'),
  role('yt-video', 2, ['طرح تولید ویدیو','Video production planner'], ['شات‌لیست، استوری‌بورد متنی و بریف ضبط','Shot list, text storyboard and recording brief'], 'evidence','context','constraints'),
  role('yt-edit', 2, ['تدوینگر یوتیوب','YouTube editor'], ['طرح برش، ریتم و زیرنویس','Cut, pacing and caption plan'], 'evidence','goal','constraints'),
  role('yt-title', 2, ['طراح عنوان و تامبنیل','Title and thumbnail designer'], ['جفت‌های پیشنهادی عنوان و تامبنیل','Proposed title and thumbnail pairs'], 'subject','audience','goal'),
  role('yt-shorts', 2, ['برش‌دهندهٔ شورت','Shorts editor'], ['برش‌های پیشنهادی و کپشن','Candidate clips and captions'], 'evidence','timing','constraints'),
  role('yt-review', 3, ['بازبین ویدیوی یوتیوب','YouTube video reviewer'], ['فهرست اصلاح، کیفیت و مجوزها','Revision, quality and rights checklist'], 'evidence','constraints'),
  role('yt-publish', 3, ['مسئول انتشار یوتیوب','YouTube release planner'], ['پیش‌نویس عنوان، توضیح، فصل و زمان','Draft title, description, chapters and timing'], 'subject','evidence','timing'),
  role('yt-schedule', 3, ['زمان‌بند کانال','Channel scheduler'], ['تقویم پیشنهادی ویدیوهای کانال','Proposed channel calendar'], 'evidence','timing','audience'),
  role('yt-comments', 4, ['پاسخ به کامنت یوتیوب','YouTube comment replies'], ['پیش‌نویس پاسخ و موارد پیگیری','Draft replies and follow-ups'], 'evidence','context'),
  role('yt-metrics', 4, ['تحلیلگر کانال','Channel metrics analyst'], ['مقایسهٔ کلیک، نگهداشت و آزمایش بعدی','CTR and retention comparison and next experiment'], 'evidence','timing','goal')
];
export const allRoles = [...roles, ...workCatalog, ...youtubeCatalog, assistant];
export const formats = {
  instagram: { reel: ['ریلز','Reel'], carousel: ['کاروسل','Carousel'], story: ['استوری','Story'], post: ['پست','Post'] },
  youtube: { long: ['ویدیوی بلند','Long video'], short: ['شورت','Short'] },
  work: { case: ['پروندهٔ کاری','Work case'] }
} as const;
export type Platform = keyof typeof formats;
export const stages = [
  ['بریف','Brief'], ['سناریو','Script'], ['تدوین','Edit'], ['چک‌لیست','Checklist'],
  ['بازبینی','Review'], ['تأیید','Approval']
] as const;
export const categories = {
  brand: ['راهنمای برند', 'Brand guide'], tone: ['لحن', 'Tone'], audience: ['مخاطب', 'Audience'],
  products: ['محصولات', 'Products'], examples: ['نمونه‌های تأییدشده', 'Approved examples'], calendar: ['تقویم', 'Calendar']
} as const;
export type Category = keyof typeof categories;
export const statuses = {
  ready: ['آماده','Ready'], queued: ['در صف','Queued'], running: ['در حال اجرا','Running'],
  succeeded: ['موفق','Succeeded'], failed: ['ناموفق','Failed']
} as const;
export type Status = keyof typeof statuses;
export interface Project {
  id: string; title: string; platform: Platform; format: string; stage: number; revision: number;
  sections: string[]; approved: boolean; video: boolean; folder: string;
}
export interface Source {
  id: string; project: string | null; category: Category; title: string; text: string;
  origin: string; version: number; approved: boolean; audience: string;
}
export interface Run {
  id: string; project: string; role: string; mode: 'draft' | 'business' | 'platform' | 'chatgpt'; status: Status;
  prompt: string; result: string; error: string; url: string; remote: string; created: number; saved: number;
  target?: string;
}
export interface ConnectionState {
  business: boolean; businessRuns: boolean; businessError: string; agentUrl: string;
  platform: boolean; platformRuns: boolean; googleSetup: boolean; calendar: boolean; gmail: boolean; video: boolean;
  apiOptions: boolean; youtube: boolean;
  chatgpt?: ChatGPTState;
}
export interface ChatGPTState {
  active: string;
  accounts: { client: string; email: string; connected: boolean; model?: string }[];
}
