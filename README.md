# برج ایجنت‌ها · Agent Tower

| آموزش با نریشن | فارسی | English |
| --- | --- | --- |
| کار با برج و حساب شخصی | [ویدیوی فارسی](https://github.com/Tahazehtabchian/agent-tower/releases/download/v1.0.5/agent-tower-tutorial-fa-creator.mp4) | [English walkthrough](https://github.com/Tahazehtabchian/agent-tower/releases/download/v1.0.4/agent-tower-tutorial-en.mp4) |
| استفاده با حساب خودت و سهمیه | [ویدیوی فارسی به‌روزشده](https://github.com/Tahazehtabchian/agent-tower/releases/download/v1.0.6/agent-tower-accounts-fa.mp4) · [متن زمان‌دار ویدیو](docs/CHATGPT-VIDEO.fa.md) | [English credits guide](https://github.com/Tahazehtabchian/agent-tower/releases/download/v1.0.4/agent-tower-credits-en.mp4) |

برج ایجنت‌ها یک فضای خصوصی برای پیش‌بردن پرونده‌های مشتری و تولید محتواست. می‌توانی کار را به نقش‌های تحقیق، نویسندگی، طراحی یا بازبینی بسپاری، راهنمای برند را به دستور هر نقش اضافه کنی و پس از تأیید، بستهٔ تولید بگیری. رابط فارسی و انگلیسی، تم روشن و تیره و پنل مالک با رمز عددی دارد.

[پیش‌نمایش عمومی](https://taha-agent-tower-public.vercel.app/) · [نمای پنل مالک](https://taha-agent-tower-public.vercel.app/#admin)

[راهنمای دوزبانهٔ کار با برج](USER-GUIDE.fa.md) · [English README](#english)

[طرح‌های پیشنهادی ساختمان‌ها و پالت رنگ](docs/VISUALS.md)

| بخش | کاربرد |
| --- | --- |
| استودیوی اینستاگرام | بریف، سناریو، تدوین و بازبینی ریلز، کاروسل، استوری و پست با نقشهٔ ۲۱ نقش |
| استودیوی یوتیوب | پژوهش، سناریو، شات‌لیست، تامبنیل، تدوین و بازبینی ویدیوی بلند و شورت |
| ساختمان ایجنت‌های کاری | پیش‌نویس جلسه، پیگیری مشتری، نیازسنجی، پیشنهاد، گزارش و کارهای تحویل پروژه |
| پایگاه دانش و دستیار | استفاده از راهنمای برند، منابع تأییدشده و گزیده‌های مرتبط با استناد به پرونده |
| تابلوی تولید و صف فرمانده | پیگیری مراحل، مشاهدهٔ درخواست‌ها، ویرایش خروجی و دریافت بستهٔ Markdown تأییدشده |
| پنل مالک | تغییر رمز، تنظیم پیوند ایجنت ChatGPT و دسترسی به تنظیمات اتصال و منابع |

## نصب و اجرا

[Node.js](https://nodejs.org/en/download) نسخهٔ ۲۴ یا بالاتر و [Git](https://git-scm.com/install/) را یک‌بار نصب کن. سپس ترمینال تازه‌ای باز کن.

### Windows · PowerShell

```powershell
& {
  $towerDir = Join-Path $env:LOCALAPPDATA 'AgentTower'
  if (-not (Test-Path -LiteralPath $towerDir)) {
    git clone https://github.com/Tahazehtabchian/agent-tower.git $towerDir
    if ($LASTEXITCODE -ne 0) { throw 'Agent Tower download failed.' }
  }
  Push-Location -LiteralPath $towerDir -ErrorAction Stop
  try {
    npm.cmd ci
    if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
    npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'Agent Tower build failed.' }
    $menu = [Environment]::GetFolderPath('Programs')
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut((Join-Path $menu 'Agent Tower.lnk'))
    $shortcut.TargetPath = $env:ComSpec
    $shortcut.Arguments = '/d /k npm.cmd run open'
    $shortcut.WorkingDirectory = $towerDir
    $shortcut.Description = 'Open Agent Tower'
    $shortcut.Save()
    npm.cmd run open
  } finally { Pop-Location }
}
```

### macOS · Terminal

```bash
(
  set -e
  tower_dir="$HOME/Library/Application Support/AgentTower"
  mkdir -p "$(dirname "$tower_dir")"
  if [ ! -d "$tower_dir" ]; then
    git clone https://github.com/Tahazehtabchian/agent-tower.git "$tower_dir"
  fi
  cd "$tower_dir"
  npm ci
  npm run build
  npm run open
)
```

این دستورها برای نصب تازه‌اند. ویندوز برنامه را زیر `%LOCALAPPDATA%\AgentTower` می‌گذارد و میان‌بُر **Agent Tower** را در منوی Start می‌سازد. مک برنامه را در `~/Library/Application Support/AgentTower` می‌گذارد. در هر دو سیستم مرورگر بعد از راه‌اندازی باز می‌شود.

در ویندوز برای دفعات بعد در Start عبارت **Agent Tower** را جست‌وجو کن. در مک، در Terminal دستور `cd "$HOME/Library/Application Support/AgentTower" && npm run open` را اجرا کن. ترمینالِ سرور را هنگام کار باز نگه دار. بار اول در [برج محلی](http://127.0.0.1:4173/) یک رمز ۸ تا ۱۶ رقمی بساز. برای داشتن پنجرهٔ مستقل، در Chrome یا Edge از گزینهٔ نصب برنامه استفاده کن. برای ابزار برش ویدیو، [FFmpeg](https://ffmpeg.org/download.html) روی PATH یا در `TOWER_FFMPEG` لازم است.

**قبلاً نصب کرده‌ای؟** اگر سرور هنوز اجراست، [برج محلی](http://127.0.0.1:4173/) را روی همان لپ‌تاپ باز کن. اگر بسته شده، از همان پوشهٔ قبلی `npm.cmd start` (ویندوز) یا `npm start` (مک) را اجرا کن. برای حفظ داده‌ها، بخش به‌روزرسانی را در همان پوشه دنبال کن. پس از به‌روزرسانی می‌توانی `npm.cmd run open` یا `npm run open` را برای بازشدن خودکار مرورگر اجرا کنی.

داده‌ها در `data/` همان نصب ذخیره می‌شوند. نصب روی لپ‌تاپ دیگر، فضای جداگانه‌ای می‌سازد. برای مهاجرت خصوصی، هر دو سرور را متوقف کن و کل پوشهٔ داده، شامل SQLite، کلید محلی و رسانه‌ها را از راهی امن منتقل کن. مخزن عمومی فقط کد، مستندات و تصاویر رابط را دارد.

## به‌روزرسانی برج

برج با هر بار بازشدن، آخرین انتشار عمومی گیت‌هاب را بررسی می‌کند. اگر نسخهٔ جدیدتری پیدا کند، نشان **به‌روزرسانی موجود است** در نوار بالا ظاهر می‌شود. روی نشان بزن. در دموی عمومی، **تازه‌کردن پیش‌نمایش** آخرین نسخه‌ای را که روی سایت مستقر شده بار می‌کند. در نسخهٔ نصب‌شده، **کپی دستور** را برای سیستم‌عامل خودت بزن و دستور را در ترمینال اجرا کن.

اگر اعلان را ندیدی، می‌توانی هفته‌ای یا ماهی یک‌بار همین دستورها را دستی اجرا کنی. اول در پنجره‌ای که سرور برج اجراست **Ctrl+C** بزن. اگر طبق راهنمای نصب پیش رفته‌ای، مسیر پیش‌فرض ویندوز `$env:LOCALAPPDATA\AgentTower` و مسیر مک `$HOME/Library/Application Support/AgentTower` است. در همان پوشه‌ای که برج را با Git نصب کردی، یکی از بلوک‌های زیر را کامل اجرا کن. دستورها شاخهٔ `main` را به‌روز می‌کنند، برج را می‌سازند و دوباره باز می‌کنند. پوشهٔ `data/` و فایل `.env` در نصب فعلی باقی می‌مانند. اگر کد را ویرایش کرده‌ای، ابتدا تغییرها را در شاخه‌ای جدا ذخیره کن. [آخرین انتشار گیت‌هاب](https://github.com/Tahazehtabchian/agent-tower/releases/latest)

### Windows / macOS · PowerShell

```powershell
& {
  if ((git branch --show-current) -ne 'main' -or (git status --porcelain --untracked-files=no)) { throw 'Open a clean Agent Tower main branch first.' }
  git pull --ff-only https://github.com/Tahazehtabchian/agent-tower.git main
  if ($LASTEXITCODE -ne 0) { throw 'Git update failed.' }
  $towerNpm = if ($env:OS -eq 'Windows_NT') { 'npm.cmd' } else { 'npm' }
  & $towerNpm ci
  if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
  & $towerNpm run build
  if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
  & $towerNpm run open
}
```

### macOS · Terminal

```bash
(
  set -e
  if [ "$(git branch --show-current)" != main ] || [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    echo 'Open a clean Agent Tower main branch first.' >&2
    exit 1
  fi
  git pull --ff-only https://github.com/Tahazehtabchian/agent-tower.git main
  npm ci
  npm run build
  npm run open
)
```

## راهنمای پایگاه دانش

1. از منو وارد **پایگاه دانش** شو و منبع را با متن مستقیم یا فایل `.txt` یا `.md` اضافه کن.
2. بخش مناسب را انتخاب کن. **راهنمای برند** برای قواعد هویت و پیام، **لحن** برای شیوهٔ نوشتن، **مخاطب** برای نیاز و دغدغه، **محصولات** برای مشخصات و پیشنهادها، **نمونه‌های تأییدشده** برای سبک مطلوب و **تقویم** برای زمان‌بندی است.
3. عنوان، نام فایل یا مرجع، پروندهٔ مربوط و نقش‌های مجاز را تعیین کن. منابع مشترک با دامنهٔ «همهٔ پرونده‌ها» برای نقش‌های مجاز در هر پرونده قابل استفاده‌اند.
4. متن را بازبینی و **تأیید منبع** را انتخاب کن. منبعِ تأییدشده همراه نسخه و شناسهٔ استناد وارد دستور نقش یا پاسخ دستیار می‌شود. پس از ویرایش باید نسخهٔ تازه را دوباره تأیید کنی.

## استفاده از حساب ChatGPT Business

**هر نصب برای حساب‌های خود نصب‌کننده است.** بخش «اتصال حساب‌های خودتان» مسیر ChatGPT و مجوزهای Google را نشان می‌دهد. فایل نمونهٔ پیکربندی بدون کلید است و فایل `.env` و پوشهٔ `data/` محلی‌اند. پیش‌نویس محلی به سرویس مدل درخواست نمی‌فرستد و در اجرای دستی، مصرف تابع حسابی است که کاربر در ChatGPT واردش می‌شود. برای Gmail، تقویم و YouTube هم کاربر از پروژهٔ OAuth و حساب Google خودش استفاده می‌کند. استودیوها محتوای اینستاگرام و یوتیوب را برای بازبینی و انتشار دستی آماده می‌کنند.

1. در ChatGPT وارد فضای کاری Business شو و پیوند رسمی ایجنت خصوصی خودت را بردار.
2. در **پنل مالک ← پیوند ایجنت خصوصی در ChatGPT** آن را ذخیره کن. این تنظیم برای مستقیم بازکردن ایجنت است.
3. در یک پرونده، نقش و ورودی‌ها را انتخاب کن و از مسیر **پیش‌نویس محلی و دستور ChatGPT** استفاده کن.
4. روی **کپی دستور** و **بازکردن ChatGPT** بزن. دستور را در گفت‌وگوی Business اجرا کن و پاسخ را به بخش خروجی همان درخواست برگردان.

این مسیر کلید API نمی‌خواهد. مصرف مستقیم پلن در رابط برج در نسخهٔ عمومی در دسترس نیست. این اتصال به مجوز برنامه، اجازهٔ مدیر Business و رضایت کاربر نیاز دارد. [راهنمای رسمی استفاده از پلن Business در برنامه‌های دیگر](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites)

برای **Claude یا Gemini** از همان پرونده پیش‌نویس محلی بساز، دستور را کپی کن و سرویس را با یکی از دکمه‌های کنار پیش‌نویس باز کن. در وب‌سایت همان سرویس با حساب خودت وارد شو و پاسخ را دستی به پرونده برگردان. آماده‌کردن دستور در برج سهمیهٔ آنلاین مصرف نمی‌کند. ارسال آن به سرویس انتخابی تابع محدودیت‌های حساب و پلن همان سرویس است.

### ورود از خود برج و درخواست مجوز

- **برای کاربران، همین حالا** در نسخهٔ نصب‌شده از «اتصال‌ها» یا کنار پیش‌نویس، سرویس را باز کن. در صفحهٔ رسمی سرویس با حساب خودت وارد شو، دستور را آنجا اجرا کن و جواب را به پرونده برگردان. برای این مسیر فرم یا پیام به OpenAI و Anthropic لازم نیست.
- **برای اتصال مستقیم در نصب محلی** برج را روی `127.0.0.1` باز کن. در «اتصال‌ها» روی **Continue with ChatGPT** بزن و در صفحهٔ رسمی OpenAI، حساب یا فضای کاری خودت را انتخاب کن و اجازه بده. سپس در هر پرونده، مسیر «اجرا با پلن ChatGPT خودم» را انتخاب و اجرا را تأیید کن. این مسیر کلید API نمی‌خواهد. استفاده از پلن Business به اجازهٔ مدیر فضای کاری و محدودیت‌های همان پلن بستگی دارد. [راهنمای OpenAI برای کاربران](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites) · [راهنمای توسعهٔ نصب محلی](https://developers.openai.com/siwc/token-sharing-open-source)
- **برای سایت میزبانی‌شده** سازندهٔ برنامه باید مجوز جداگانهٔ OpenAI را دریافت کند. [راهنمای دریافت شناسهٔ برنامه](https://developers.openai.com/siwc/request-client-id)
- **برای Claude**، قابلیت رسمی Linked Billing به سازمان Claude Console و برنامه‌های پشتیبانی‌شده مربوط است. اشتراک‌های گفت‌وگوی Claude قابل اتصال از این مسیر نیستند. برج فعلاً دکمهٔ بازکردن Claude را برای اجرای دستی دارد. [راهنمای Anthropic](https://support.claude.com/en/articles/18467148-use-your-claude-platform-account-in-a-third-party-app)

متن زیر را سازندهٔ برنامه می‌تواند در بخش توضیح محصول وارد کند. گزینهٔ **Sign in and ChatGPT plan use for AI requests** را انتخاب کنید. [فرم رسمی OpenAI](https://openai.com/form/sign-in-with-chatgpt-interest/)

> Hello OpenAI team, I maintain Agent Tower, a local-first application for organizing client work and producing content. It currently prepares editable prompts for Instagram, YouTube, and work roles. Users can open ChatGPT with their own account, run a prompt there, and save the reply back to their case in Agent Tower. The hosted demo is read-only.
>
> I’d like to add Sign in with ChatGPT and optional ChatGPT plan usage for eligible requests in a future hosted version. Each user would authorize their own account, and Business usage would require the workspace administrator’s permission. We do not need access to conversation history or memories. Could you confirm eligibility and onboarding requirements for the hosted version and whether our downloadable local app should follow the separate local integration path?
>
> Public repository — https://github.com/Tahazehtabchian/agent-tower
>
> Read-only demo — https://taha-agent-tower-public.vercel.app/

## پیش‌نمایش روی Vercel

بیلد `npm run build:preview` یک سایت ایستا با پرونده‌های نمایشی می‌سازد. داشبورد و پنل مالک برای بازدید در دسترس‌اند. فرم‌ها در پیش‌نمایش غیرفعال‌اند و دادهٔ خصوصی، اعتبارنامه یا سرور ورود در خروجی قرار نمی‌گیرد. برای کار واقعی از اجرای محلی استفاده کن. استقرار نسخهٔ کامل به فرایند پایدار Node، ذخیره‌سازی پایدار، HTTPS و احراز هویت مناسب نیاز دارد. فایل‌سیستم موقت Vercel Functions محل نگهداری SQLite یا ویدیوهای مالک نیست. [مستند فایل‌سیستم Vercel Functions](https://vercel.com/docs/functions/runtimes#file-system-support)

## گردش تولید

- استودیوی اینستاگرام ۲۱ نقش در هفت گروه دارد. مالک نقش بیست‌ودوم و مرجع تأیید نهایی است. استودیوی یوتیوب ۱۵ نقش و ساختمان کاری ۲۲ نقش نوع‌دار دارند.
- برای هر پرونده از بریف، سناریو، تدوین، چک‌لیست، بازبینی و تأیید عبور کنید. سطرهای فهرستِ سناریو به کارت‌های استوری‌بورد تبدیل می‌شوند. خروجی ذخیره‌شدهٔ ایجنت را می‌توان به مرحلهٔ فعلی اضافه کرد. بازکردن یک مرحلهٔ قدیمی، تأیید بسته را برمی‌دارد. لینک Markdown بعد از تأیید ظاهر می‌شود. برش محلی از فایل واقعی MP4، WebM یا QuickTime خروجی MP4 می‌سازد و لینک ویدیو بعد از آماده‌شدن فایل ظاهر می‌شود.
- پایگاه دانش در شروع خالی است. فایل متنی یا Markdown را بارگذاری کنید، عنوان و شیوهٔ استناد را ثبت کنید، دامنهٔ پرونده و نقش را انتخاب کنید و منبع را تأیید کنید. با ویرایش، منبع نسخهٔ جدید می‌گیرد و برای تأیید برمی‌گردد. دستیار محلی گزیده‌های مرتبط را همراه شناسهٔ استناد نشان می‌دهد. مسیر مدل در صورت فعال‌بودن از همین گزیده‌های مجاز استفاده می‌کند.
- حذف منبع روی بازیابی و اجراهای بعدی اعمال می‌شود. تاریخچهٔ دستورهای آماده‌شده یا ارسال‌شده و متن خروجی‌های ذخیره‌شده، سابقهٔ مستقل پرونده‌اند. برای دادهٔ حساس، پیش از فرستادن دستور به سرویس بررسی کنید که اشتراک آن برای همین پرونده مجاز باشد.
- دات می‌تواند با مجوز صریح مالک، تقویم و پیوندهای Meet موجود و سربرگ‌های صندوق Gmail را بخواند. متن دعوت و پیگیری در پرونده آماده می‌شود. برنامه اقدام‌های خارجی را در مرحلهٔ پیش‌نویس نگه می‌دارد.

## اتصال‌های اختیاری برای مدیر نصب

صفحه‌های تنظیم API به‌طور پیش‌فرض پنهان‌اند. حالت پیش‌فرض برای استفاده با حساب ChatGPT همان مسیر بالاست. اتصال‌های پیشرفته فقط در صورت تنظیم اعتبارنامه‌های مناسب در سرور یا فعال‌کردن `TOWER_SHOW_API_SETTINGS` در نصب محلی نمایش داده می‌شوند.

| مسیر | مجوز و رفتار |
| --- | --- |
| ورود مالک | PIN محلی، هش scrypt، نشست HttpOnly، محدودیت تلاش و کنترل دسترسی سرور. ورود محلی حق مصرف اشتراک ایجاد نمی‌کند. |
| اجرای دستی ChatGPT | دستور را کپی کنید، Agent را در ChatGPT باز کنید و خروجی را از گفت‌وگو به همان درخواست برگردانید. پیوند رسمی ایجنت خصوصی را در پنل مالک یا `TOWER_CHATGPT_AGENT_URL` تنظیم کنید. بدون تنظیم آن، لینک به صفحهٔ اصلی ChatGPT می‌رود. |
| Workspace Agent API | شناسهٔ Trigger و توکن Workspace Agent را در پنل مالک یا با `TOWER_BUSINESS_TRIGGER_ID` و `TOWER_BUSINESS_TOKEN` تنظیم کنید. ارسال پیش‌فرض خاموش است. پیش از فعال‌کردن، مالک باید شرایط مصرف همان Workspace را بررسی کند و اتصال‌دهنده‌هایی را که می‌توانند پیام بفرستند، رویداد بسازند یا اقدامی بیرون از برج انجام دهند از Agent مخصوص اجرا بردارد. هر ارسال تأیید صریح دارد. |
| Sign in with ChatGPT | «اتصال‌ها» در نصب محلی. هر کاربر حساب خودش را در صفحهٔ OpenAI تأیید می‌کند. برای استفاده از پلن Business اجازهٔ مدیر فضای کاری لازم است. |
| OpenAI Platform API | کلید را در پنل مالک یا محیط سرور تنظیم کنید. کلید ذخیره‌شده در پنل با AES-GCM رمز می‌شود و در پاسخ API قرار نمی‌گیرد. فعال‌کردن ارسال و تأیید هر درخواست دو عمل مستقل‌اند. صورتحساب این مسیر مستقل از Business است. |
| Google Calendar و Gmail | در پروژهٔ OAuth مالک، Calendar API و Gmail API را فعال کنید. callback دقیق `TOWER_ORIGIN/api/google/callback` را ثبت کنید و `GOOGLE_CLIENT_ID` و `GOOGLE_CLIENT_SECRET` را سمت سرور بگذارید. برای اجرای محلی بهتر است از HTTPS یا نام میزبان لوپ‌بک پذیرفته‌شده در تنظیمات Google استفاده کنید. مجوزها جداگانه درخواست می‌شوند، با state و PKCE بررسی می‌شوند و refresh token رمز می‌شود. |
| YouTube | همان تنظیم OAuth گوگل را انجام دهید و YouTube Data API v3 را فعال کنید. در «اتصال‌ها» مجوز فقط‌خواندنی یوتیوب را جداگانه صادر کنید. پس از تأیید، برج عنوان و پیوند کانال حساب مجاز را نمایش می‌دهد. |

برای تنظیم از فایل نمونهٔ `.env.example` استفاده کنید. `202` یعنی درخواست در صف است. «به‌روزرسانی وضعیت» آخرین وضعیت مسیر رسمی را می‌گیرد. برای خواندن متن پاسخ، گفت‌وگوی رسمی را باز کنید و نتیجه را دستی در پرونده ذخیره کنید. اگر شبکه هنگام ارسال قطع شود، تلاش مجدد Business همان کلید تکرارنشدن را می‌فرستد. خطای `insufficient_workspace_credits` وضعیت ناموفق ثبت می‌کند و نتیجهٔ قبلی حفظ می‌شود. هیچ‌یک از آزمون‌ها از حساب Business، اعتبار Platform یا حساب Google استفاده نمی‌کنند.

مستندات رسمی [Workspace Agent API](https://developers.openai.com/workspace-agents/trigger-runs)، [Sign in with ChatGPT](https://developers.openai.com/siwc/quickstart) و [Google OAuth](https://developers.google.com/identity/protocols/oauth2/web-server).

## معماری

TypeScript در کل پروژه و سه بخش `client`، `server` و `shared`. رابط از ES modules و HTML استفاده می‌کند. سرور HTTP کوچک و SQLite داخلی Node نصب روی ویندوز را ساده می‌کنند. SQLite با نسخهٔ طرح و کلید خارجی، نشست‌ها، پرونده‌ها، منابع و درخواست‌ها را نگه می‌دارد. فایل ویدیو در مسیر خصوصی است و فقط از مسیر احرازشده خوانده می‌شود. تمام رابط‌ها به اتصال‌دهنده‌های سمت سرور می‌رسند.

## آزمون

```powershell
npm.cmd test
npm.cmd run test:browser
```

تست مرورگر روی Edge نصب‌شده در ویندوز اجرا می‌شود. با `TOWER_BROWSER` می‌شود مسیر Edge یا Chromium دیگری را تعیین کرد. تصاویر از ۳۹۰ و ۱۴۴۰ پیکسل به پوشهٔ محلی `test-results/` می‌روند.

## رنگ و تصاویر

ترکیب فعال زیتونی `#292E23`، جنگلی `#374031`، سبز دکمه `#4A613C`، کرم `#F9F7EF`، گردویی `#654638` و طلایی `#D2A461` است. دو ترکیب پیشنهادی برای معرفی عمومی

- جنگلی و برنز گرم — `#253429`، `#F4EFE3`، `#9A643F`، `#D4AA6D`
- زیتونی و سفالی — `#363D2C`، `#FCF7EE`، `#A45538`، `#DCAA75`

عکس‌ها تحت [مجوز Pexels](https://www.pexels.com/license/) در زمینهٔ طراحی رابط استفاده شده‌اند.

| فایل | عکاس و منبع |
| --- | --- |
| city.jpg | [Adamant Edindon · Skyscrapers in City at Night](https://www.pexels.com/photo/skyscrapers-in-city-at-night-20143271/) |
| instagram.jpg | [Alan Quirván · Smartphone on a Tripod Recording a Woman](https://www.pexels.com/photo/smartphone-on-a-tripod-recording-a-woman-14540962/) |
| youtube.jpg | [Fuka jaz · Professional Video Editing Interface on Computer Screen](https://www.pexels.com/photo/professional-video-editing-interface-on-computer-screen-31718971/) |
| work.jpg | [ANTONI SHKRABA production · Coworkers Discussing Documents](https://www.pexels.com/photo/coworkers-discussing-documents-8837564/) |

Estedad تحت SIL Open Font License عرضه می‌شود. متن مجوز در `public/assets/estedad-license.txt` است. نشان برج در این پروژه رسم شده است.

---

## English

**Agent Tower** is a private workspace for client projects and content production. Assign work to research, writing, design, editing, or review roles. Add approved brand sources to role prompts, then export a production package after the owner signs off. The interface supports Persian and English, light and dark themes, and an owner panel protected by a PIN.

[Public preview](https://taha-agent-tower-public.vercel.app/) · [Owner panel preview](https://taha-agent-tower-public.vercel.app/#admin) · [English walkthrough](https://github.com/Tahazehtabchian/agent-tower/releases/download/v1.0.4/agent-tower-tutorial-en.mp4) · [English credits guide](https://github.com/Tahazehtabchian/agent-tower/releases/download/v1.0.4/agent-tower-credits-en.mp4) · [User guide](USER-GUIDE.fa.md#english)

| Area | What you can do |
| --- | --- |
| Instagram Studio | Brief, script, edit, and review Reels, carousels, Stories, and posts across 21 roles in seven teams. |
| YouTube Studio | Plan long-form videos and Shorts with 15 roles covering research, scripting, shot lists, thumbnails, editing, and review. |
| Work Agents | Use 22 roles for meeting preparation, client follow-up, discovery, proposals, project reporting, and handover. |
| Knowledge Base and Assistant | Approve brand sources, limit them by case and role, and ask the assistant for relevant excerpts with references. |
| Production Board and Command Queue | Track case stages and role runs, edit results, and export approved Markdown packages. |
| Owner Panel | Manage your PIN, save your private ChatGPT agent link, and reach connection and knowledge settings. |

### Install and run

Install [Node.js 24 or later](https://nodejs.org/en/download) and [Git](https://git-scm.com/install/), then open a new terminal.

**Windows PowerShell**

```powershell
& {
  $towerDir = Join-Path $env:LOCALAPPDATA 'AgentTower'
  if (-not (Test-Path -LiteralPath $towerDir)) {
    git clone https://github.com/Tahazehtabchian/agent-tower.git $towerDir
    if ($LASTEXITCODE -ne 0) { throw 'Agent Tower download failed.' }
  }
  Push-Location -LiteralPath $towerDir -ErrorAction Stop
  try {
    npm.cmd ci
    if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
    npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'Agent Tower build failed.' }
    $menu = [Environment]::GetFolderPath('Programs')
    $shell = New-Object -ComObject WScript.Shell
    $shortcut = $shell.CreateShortcut((Join-Path $menu 'Agent Tower.lnk'))
    $shortcut.TargetPath = $env:ComSpec
    $shortcut.Arguments = '/d /k npm.cmd run open'
    $shortcut.WorkingDirectory = $towerDir
    $shortcut.Description = 'Open Agent Tower'
    $shortcut.Save()
    npm.cmd run open
  } finally { Pop-Location }
}
```

**macOS Terminal**

```bash
(
  set -e
  tower_dir="$HOME/Library/Application Support/AgentTower"
  mkdir -p "$(dirname "$tower_dir")"
  if [ ! -d "$tower_dir" ]; then
    git clone https://github.com/Tahazehtabchian/agent-tower.git "$tower_dir"
  fi
  cd "$tower_dir"
  npm ci
  npm run build
  npm run open
)
```

These commands are for a new install. Windows keeps the project in `%LOCALAPPDATA%\AgentTower` and creates an **Agent Tower** shortcut in Start. macOS keeps the project in `~/Library/Application Support/AgentTower`. Both open the browser when the server is ready.

On Windows, search Start for **Agent Tower** next time. On macOS, run `cd "$HOME/Library/Application Support/AgentTower" && npm run open` in Terminal. Keep the server terminal open and create an 8–16 digit PIN on your first visit to the [local app](http://127.0.0.1:4173/). Chrome and Edge can also install it as a standalone window. Video trimming requires [FFmpeg](https://ffmpeg.org/download.html) on PATH or a path set through `TOWER_FFMPEG`.

**Already installed?** If the server is running, open the [local app](http://127.0.0.1:4173/) on that laptop. Otherwise run `npm.cmd start` on Windows or `npm start` on macOS from your existing project folder. Update that same folder to keep its data. After updating, `npm.cmd run open` or `npm run open` can start the server and open the browser.

Each installation keeps its private data in its own `data/` directory. For a private migration, stop both instances and transfer the entire directory securely, including SQLite, the local encryption key, and media.

### Update Agent Tower

Agent Tower checks the latest public GitHub release each time it opens. If it finds a newer version, the top bar displays an **Update available** badge. Open it and select **Reload preview** in the public demo to load the latest deployed version. For a local installation, select **Copy command** for your operating system and run the command in your terminal.

If you miss the badge, you can run the same commands manually once a week or once a month. Stop the running server with **Ctrl+C**. If you followed the installation guide, the default folder is `$env:LOCALAPPDATA\AgentTower` on Windows or `$HOME/Library/Application Support/AgentTower` on macOS. Run one block below from your existing Git installation folder. The commands update the `main` branch, rebuild the app, and open it again. Your `data/` folder and `.env` stay in place. Save tracked code changes on a separate branch before updating. [Latest GitHub release](https://github.com/Tahazehtabchian/agent-tower/releases/latest)

#### Windows / macOS · PowerShell

```powershell
& {
  if ((git branch --show-current) -ne 'main' -or (git status --porcelain --untracked-files=no)) { throw 'Open a clean Agent Tower main branch first.' }
  git pull --ff-only https://github.com/Tahazehtabchian/agent-tower.git main
  if ($LASTEXITCODE -ne 0) { throw 'Git update failed.' }
  $towerNpm = if ($env:OS -eq 'Windows_NT') { 'npm.cmd' } else { 'npm' }
  & $towerNpm ci
  if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
  & $towerNpm run build
  if ($LASTEXITCODE -ne 0) { throw 'Build failed.' }
  & $towerNpm run open
}
```

#### macOS · Terminal

```bash
(
  set -e
  if [ "$(git branch --show-current)" != main ] || [ -n "$(git status --porcelain --untracked-files=no)" ]; then
    echo 'Open a clean Agent Tower main branch first.' >&2
    exit 1
  fi
  git pull --ff-only https://github.com/Tahazehtabchian/agent-tower.git main
  npm ci
  npm run build
  npm run open
)
```

### Use the Knowledge Base

1. Paste text or upload a `.txt` or `.md` file under **Knowledge Base**.
2. Choose the brand guide, voice, audience, products, approved examples, or calendar category.
3. Set the title, source reference, case scope, and allowed roles. A source scoped to all cases is available to its allowed roles across projects.
4. Approve the source. The approved version and citation can enter a role's prompt or assistant answer. Edits create a new version for approval. Removal affects future retrieval and runs. Existing run and case history follows its own lifecycle.

### Work with ChatGPT Business

**Each installation is for the installer's own accounts.** Open **Connect your own accounts** to find the ChatGPT workflow and Google permissions. The public repository ships a blank environment template. Local drafts make no model request. Manual runs follow the account the installer signs into in ChatGPT. Gmail, Calendar, and YouTube use the installer's own Google Cloud OAuth project and account. Both publishing studios prepare content for owner review and manual publication.

1. Sign in to your Business workspace in ChatGPT and copy the link to your private agent.
2. Save the link under **Owner panel → Private ChatGPT agent link**.
3. Open a case, select a role, and prepare a local draft with its ChatGPT prompt.
4. Copy the prompt, run it in the private agent inside ChatGPT, and paste the result back into the case.

All three buildings can use that single private agent link. This workflow uses your ChatGPT session in ChatGPT and requires no Platform API key. Direct Business plan usage inside Agent Tower is unavailable in the public version. App eligibility, workspace administrator permission, and user consent apply to that connection. [OpenAI's guide to using your plan in other apps](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites)

For **Claude or Gemini**, prepare a local draft in the same case and copy its prompt. Open the provider using the buttons next to the draft, sign in on the provider's site, and paste the result back into Agent Tower. Draft preparation uses no online allowance. Submitting the prompt follows the limits of the account and plan you select with the provider.

### Account authorization in Agent Tower

- **Users today** can open ChatGPT, Claude, or Gemini from **Connections** or a local draft in the installed app. Sign in on the provider’s site, run the copied prompt, and paste the reply back into the case. This workflow requires no support request to OpenAI or Anthropic.
- **For direct access on a local install**, open Agent Tower on `127.0.0.1`, go to **Connections**, and click **Continue with ChatGPT**. Choose your account or workspace and authorize it on OpenAI’s sign-in page. In a case, choose **Run with my ChatGPT plan** and confirm the run. This requires no Platform API key. Business plan usage depends on workspace administrator permission and the plan’s limits. [ChatGPT plan usage guide](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites) · [Local integration developer guide](https://developers.openai.com/siwc/token-sharing-open-source)
- **For the hosted site**, the maintainer needs separate approval from OpenAI. [Client registration guide](https://developers.openai.com/siwc/request-client-id) · [Official interest form](https://openai.com/form/sign-in-with-chatgpt-interest/) · [Copyable maintainer request](#ورود-از-خود-برج-و-درخواست-مجوز)
- **For Claude**, Anthropic’s linked billing is for eligible Claude Console organizations in participating apps. Claude chat subscriptions cannot be linked through it. Agent Tower currently opens Claude for the manual workflow. [Anthropic linked billing guide](https://support.claude.com/en/articles/18467148-use-your-claude-platform-account-in-a-third-party-app)

### Produce and review

Create a case in the relevant building and choose a format. Work through brief, script, editing, checklist, review, and approval. Script list items can turn into storyboard cards. A role result can be added to the current stage and edited before review. Reopening a stage clears the approval. Once approved, the Markdown download becomes available. The separate trim tool can create an MP4 clip from an existing MP4, WebM, or QuickTime file.

### Optional connections for an installation administrator

Advanced API settings are hidden by default. They become visible if the relevant credentials are configured on the server or `TOWER_SHOW_API_SETTINGS` is enabled.

| Connection | Authorization and behavior |
| --- | --- |
| Owner login | Local PIN with scrypt hashing, an HttpOnly session, and server-side authorization. |
| ChatGPT handoff | Opens the saved private agent link. Set it in the owner panel or through `TOWER_CHATGPT_AGENT_URL`. |
| Workspace Agent API | Optional configuration through the owner panel or `TOWER_BUSINESS_TRIGGER_ID` and `TOWER_BUSINESS_TOKEN`. Sending starts disabled and each send needs explicit confirmation. A `202` response indicates queuing. Read the response in the official conversation and return it to the case manually. |
| OpenAI Platform API | Optional key-based access with separate billing. The settings require explicit enablement and each send requires confirmation. |
| Google Calendar and Gmail | Enable the corresponding Google Cloud APIs. Register the exact `TOWER_ORIGIN/api/google/callback` URL, then set `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` on the server. Authorize each scope separately. Dot can read meetings, Meet links, and Gmail message headers. Invitations and messages remain drafts. |
| YouTube | Enable YouTube Data API v3 in the same Google Cloud project and separately approve read-only access. The app displays the authorized channel's name and link. |

See [the environment template](.env.example), [Workspace Agent API](https://developers.openai.com/workspace-agents/trigger-runs), and [Google OAuth](https://developers.google.com/identity/protocols/oauth2/web-server).

### Architecture, demo, and tests

The app uses TypeScript, HTML and ES modules, Node HTTP, and SQLite. It stores sessions, cases, sources, and requests locally and serves private videos through authenticated routes. The static Vercel demo uses sample cases and disables forms. Run `npm run build:preview` to build it. A full hosted installation needs a persistent Node process, durable storage, HTTPS, and owner authentication.

Run `npm test` for server tests and `npm run test:browser` for browser checks. The browser tests use Edge on Windows. Set `TOWER_BROWSER` for a different Edge or Chromium executable. Screenshots are saved locally in `test-results/`.

The app uses Estedad under the SIL Open Font License, available in [the font license](public/assets/estedad-license.txt). The Persian section above lists the live interface's photo credits. The [bilingual visual board](docs/VISUALS.md#english) shows the proposed color palettes and generated cover concepts.
