# راهنمای کار با برج ایجنت‌ها

[آموزش فارسی برج و حساب شخصی](https://github.com/Tahazehtabchian/agent-tower/releases/download/v1.0.5/agent-tower-tutorial-fa-creator.mp4) · [آموزش فارسی حساب شخصی و سهمیه](https://github.com/Tahazehtabchian/agent-tower/releases/download/v1.0.5/agent-tower-credits-fa-creator.mp4) · [English guide](#english) · [راهنمای نصب](README.md#نصب-و-اجرا) · [راهنمای به‌روزرسانی](README.md#به‌روزرسانی-برج)

## شروع سریع

۱. پس از نصب طبق README، [برج محلی](http://127.0.0.1:4173/) در مرورگر باز می‌شود. یک رمز عددی ۸ تا ۱۶ رقمی بسازید. در ویندوز برای دفعات بعد **Agent Tower** را در منوی Start جست‌وجو کنید. اگر نسخه را قبلاً در پوشهٔ دیگری نصب کرده‌اید، راهنمای به‌روزرسانی README را در همان پوشه دنبال کنید.

۲. یک ساختمان و قالب انتخاب کنید، پرونده بسازید و موضوع و هدف را در بریف بنویسید. برای نمونه، در اینستاگرام قالب ریلز را انتخاب و مخاطب را «دانشجویان» تعریف کنید.

۳. راهنمای برند را در **پایگاه دانش** اضافه کنید. عنوان، نام فایل یا مرجع، دسته، پرونده و نقش‌های مجاز را مشخص کنید. متن منبع را در کارت خودش تأیید کنید. منابع تأییدشده در دستور نقش با نسخه و شناسهٔ استناد وارد می‌شوند. ویرایش منبع نیاز به تأیید دوباره دارد.

۴. نقش مناسب را باز کنید، ورودی‌ها را پر کنید و پیش‌نویس را آماده کنید. خروجی قابل ویرایش است و می‌توانید همان‌جا آن را ذخیره کنید یا به مرحلهٔ فعلی پرونده ببرید.

۵. بریف، سناریو، تدوین، چک‌لیست، بازبینی و تأیید را طی کنید. پس از تأیید، بستهٔ Markdown را دانلود کنید. ابزار «برش ویدیو» فایل موجود را به یک برش MP4 تبدیل می‌کند و به FFmpeg نیاز دارد.

## انتخاب نقش

| ساختمان | موقعیت | نقش مناسب |
| --- | --- | --- |
| اینستاگرام | ایده از روی شواهد | ترندیاب، تحلیلگر رقبا، پژوهشگر مشتری و ایده‌پرداز |
| اینستاگرام | متن و تصویر | نویسنده، سناریونویس، طراح کاروسل، طراح کاور و تدوینگر |
| اینستاگرام | هماهنگی و ادامهٔ کار | زمان‌بند، پاسخ به کامنت‌ها، مدیر کانال، پیگیری مشتری، رزرو جلسه، پیشنهاد قیمت، پاسخگو، جمع‌آوری بازخورد، راهنمای شروع، فاکتور، گزارش هفتگی و تحلیل عددها |
| یوتیوب | پژوهش و طرح | پژوهشگر موضوع، تحلیل کانال‌های مشابه، پژوهشگر مخاطب، ایده‌پرداز و داور ایده‌ها |
| یوتیوب | ساخت و بازبینی | سناریونویس، طرح تولید ویدیو، تدوینگر، طراح عنوان و تامبنیل، برش‌دهندهٔ شورت، بازبین، مسئول انتشار، زمان‌بند، پاسخ به کامنت و تحلیلگر کانال |
| کاری | پروژهٔ مشتری | دستیار Meet، فرمانده، طراح پرامپت، پژوهش، پیگیری فرصت، نیازسنجی، پروپوزال، آماده‌سازی قرارداد، دریافت فایل‌ها، تبدیل جلسه به تسک و مدیریت تغییر |
| کاری | پروژهٔ وب و گزارش | نقد بایو، بازرس تجربهٔ سایت، کشف کسب‌وکار محلی، وایرفریم، متن سایت، سئوی محلی، چک‌لیست آزمون، آموزش تحویل، خلاصهٔ وضعیت، نمونه‌کار و گزارش هفتگی |

ورودی‌های الزامی و نوع خروجی هر نقش در [کاتالوگ نقش‌ها](src/shared/catalog.ts) و در فرم همان نقش آمده است. برای سؤال از منابع تأییدشده، **دستیار هوشمند** و پروندهٔ مرتبط را انتخاب کنید. **تابلوی تولید** جای دیدن مرحلهٔ هر پرونده است. **صف فرمانده** تاریخچهٔ درخواست‌ها و خروجی‌ها را نشان می‌دهد.

## تنظیمات و حساب‌ها

| تنظیم | مسیر و رفتار |
| --- | --- |
| رمز مالک | از «پنل مالک ← تغییر رمز عددی» استفاده کنید. تغییر رمز نشست‌های قبلی را باطل می‌کند. |
| زبان و تم | دکمه‌های بالا را برای فارسی یا انگلیسی و روشن یا تیره استفاده کنید. |
| حساب ChatGPT Business | در پنل مالک پیوند ایجنت خصوصی را ذخیره کنید. دستور نقش را کپی و در فضای کاری Business اجرا کنید. سپس نتیجه را به همان پرونده برگردانید. |
| Claude و Gemini | کنار پیش‌نویس محلی دکمهٔ سرویس را بزنید، در وب‌سایت آن با حساب خودتان وارد شوید و دستور را همان‌جا اجرا کنید. نتیجه را به پرونده برگردانید. |
| مصرف مستقیم پلن Business | در نسخهٔ عمومی در دسترس نیست. مجوز برنامه و اجازهٔ مدیر Workspace لازم است. [راهنمای OpenAI](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites) |
| یوتیوب | در پروژهٔ Google Cloud خود YouTube Data API v3 را فعال کنید. برای اتصال گوگل، شناسه و راز OAuth را در فایل خصوصی `.env` تنظیم کنید و آدرس دقیق `http://127.0.0.1:4173/api/google/callback` را ثبت کنید. پس از راه‌اندازی دوباره، «اتصال‌ها ← یوتیوب ← اتصال فقط‌خواندنی» را بزنید و مجوز گوگل را تأیید کنید. «نمایش کانال‌های من» نام و پیوند کانال حساب تأییدشده را نشان می‌دهد. |
| Gmail و Calendar/Meet | API مربوط را در Google Cloud فعال و از اتصال‌ها مجوز جداگانه بدهید. دات جلسه‌ها، پیوندهای Meet و سربرگ ایمیل را می‌خواند. دعوت یا پیام در برج به شکل پیش‌نویس است. |
| لغو دسترسی گوگل | دکمهٔ «لغو مجوز گوگل» دسترسی گوگل ثبت‌شده در برج را برمی‌دارد. |

[مستند مجوز یوتیوب](https://developers.google.com/youtube/data/guides/authentication) · [مستند OAuth گوگل](https://developers.google.com/identity/protocols/oauth2/web-server)

---

## English

[English walkthrough and account setup](https://github.com/Tahazehtabchian/agent-tower/releases/download/v1.0.4/agent-tower-tutorial-en.mp4) · [English credits guide](https://github.com/Tahazehtabchian/agent-tower/releases/download/v1.0.4/agent-tower-credits-en.mp4) · [Public preview](https://taha-agent-tower-public.vercel.app/) · [Install Agent Tower](README.md#install-and-run)

### Quick start

1. Follow the installation steps in the README. The [local app](http://127.0.0.1:4173/) opens in your browser so you can create an 8–16 digit PIN. On Windows, search for **Agent Tower** in Start to open it again. For an older installation in a different folder, follow the update instructions in that same folder.
2. Pick a building and format, create a case, and describe your subject and goal in the brief. For example, select Instagram Reel and define the audience as university students.
3. Add your brand guide under **Knowledge Base**. Choose the title, source reference, category, case scope, and allowed roles, then approve the source. Approved versions enter role prompts with citations. Approve the source again after editing it.
4. Open the relevant role, complete its inputs, and prepare a draft. Edit and save the result or add it to the active stage of the case.
5. Move through brief, script, editing, checklist, review, and approval. Download the approved Markdown package. The separate video tool can trim an existing file to MP4 using FFmpeg.

### Choose a role

| Building | Situation | Suggested roles |
| --- | --- | --- |
| Instagram | Evidence-based ideas | Trend researcher, competitor analyst, customer researcher, and idea developer |
| Instagram | Copy and visuals | Copywriter, scriptwriter, carousel designer, cover designer, and video editor |
| Instagram | Coordination and follow-up | Scheduler, comment reply, channel manager, client follow-up, meeting booking, quote preparation, responder, feedback collection, onboarding guide, invoicing, weekly reporting, and metrics analysis |
| YouTube | Research and planning | Topic researcher, similar-channel analyst, audience researcher, ideation, and idea reviewer |
| YouTube | Production and review | Scriptwriter, video production planner, editor, title and thumbnail designer, Shorts editor, reviewer, publishing, scheduling, comment reply, and channel analysis |
| Work | Client projects | Meet assistant, commander, prompt design, research, opportunity follow-up, discovery, proposals, contract preparation, asset intake, converting notes to tasks, and change management |
| Work | Web projects and reporting | Bio critique, website experience review, local business discovery, wireframes, website copy, local SEO, QA checklist, handover training, status summaries, portfolio, and weekly reporting |

The [role catalog](src/shared/catalog.ts) and each role form list required inputs and output types. Use the **Assistant** for questions about approved case sources, the **Production Board** to see each case's stage, and the **Command Queue** for run history and saved results.

### Settings and accounts

| Setting | Path and behavior |
| --- | --- |
| Owner PIN | Open **Owner panel → Change PIN**. Changing it invalidates previous sessions. |
| Language and theme | Use the top controls to switch between Persian and English or light and dark themes. |
| ChatGPT Business account | Save your private agent link in the owner panel. Copy any role prompt, run it in your Business workspace, then paste the result into its case. |
| Claude and Gemini | Open the provider from the local draft, sign in with your own account on its site, and run the copied prompt there. Paste the result back into the case. |
| Direct Business plan use | Unavailable in the public version. App eligibility and workspace administrator permission apply. [OpenAI's plan-use guide](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites) |
| YouTube | Enable YouTube Data API v3 in Google Cloud. Set the OAuth client ID and secret in the installation's private `.env` file and register `http://127.0.0.1:4173/api/google/callback` as the exact redirect URI for the default local installation. Restart, then choose **Connections → YouTube → Connect read-only** and authorize access on Google. **Show my channels** displays the authorized channel name and link. |
| Gmail and Calendar/Meet | Enable the corresponding Google Cloud APIs and authorize each separately in Connections. Dot reads meetings, Meet links, and mail headers. Invitations and messages are handled as drafts. |
| Revoke Google access | Use **Revoke Google permission** under Connections to remove the Google access saved in Agent Tower. |

[YouTube authorization](https://developers.google.com/youtube/data/guides/authentication) · [Google OAuth](https://developers.google.com/identity/protocols/oauth2/web-server)
