import { Language } from './i18n';

export interface OwnerTranslations {
  // Login & Recovery
  loginTitle: string;
  loginSubtitle: string;
  emailLabel: string;
  emailPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  forgotPasswordLink: string;
  loginButton: string;
  verifyingButton: string;
  backTooltip: string;

  // Recovery Request
  recoveryRequestTitle: string;
  recoveryRequestSubtitle: string;
  recoveryRequestDesc: string;
  recoveryEmailLabel: string;
  recoveryEmailPlaceholder: string;
  sendRecoveryButton: string;
  sendingRecoveryButton: string;
  recoveryGeneratedBadge: string;
  openRecoveryLinkButton: string;
  backToLoginLink: string;

  // Recovery Reset
  recoveryResetDesc: string;
  newPasswordLabel: string;
  newPasswordPlaceholder: string;
  confirmPasswordLabel: string;
  confirmPasswordPlaceholder: string;
  saveNewPasswordButton: string;
  savingNewPasswordButton: string;

  // Alerts & Messages
  invalidCredentialsError: string;
  loginSuccessMessage: string;
  passwordUpdatedSuccessMessage: string;
  passwordsMismatchError: string;
  passwordMinLengthError: string;
  instantBackupSuccessMessage: string;

  // Top Banner
  bannerBadge: string;
  bannerTitle: string;
  bannerSubtitle: string;
  instantBackupButton: string;
  logoutButton: string;

  // Tabs
  tabOverview: string;
  tabSections: string;
  tabQuestions: string;
  tabHadith: string;
  tabLibrary: string;
  tabKids: string;
  tabSunnahBidah: string;
  tabTranslations: string;
  tabCompetitions: string;
  tabUsers: string;
  tabBroadcasts: string;
  tabDatabase: string;

  // Overview Stat Cards
  cardTotalQuestionsTitle: string;
  cardTotalQuestionsSub: (uniqueCount: number | string) => string;
  cardSmartQuestionsTitle: string;
  cardSmartQuestionsSub: string;
  cardKidsQuestionsTitle: string;
  cardKidsQuestionsSub: string;
  cardAccountsTitle: string;
  cardAccountsSub: (backupCount: number | string) => string;

  // Hierarchy Card
  hierarchyTitle: string;
  hierarchyItem1Title: string;
  hierarchyItem1Desc: string;
  hierarchyItem2Title: string;
  hierarchyItem2Desc: string;
  hierarchyItem3Title: string;
  hierarchyItem3Desc: string;
}

export const OWNER_I18N: Record<Language, OwnerTranslations> = {
  ar: {
    loginTitle: 'تسجيل دخول المالك',
    loginSubtitle: 'أدخل البريد الإلكتروني وكلمة المرور للوصول إلى لوحة الإدارة',
    emailLabel: 'البريد الإلكتروني',
    emailPlaceholder: 'أدخل البريد الإلكتروني',
    passwordLabel: 'كلمة المرور',
    passwordPlaceholder: 'أدخل كلمة المرور',
    forgotPasswordLink: 'نسيت كلمة المرور؟',
    loginButton: 'تسجيل دخول المالك',
    verifyingButton: 'جاري التحقق...',
    backTooltip: 'رجوع',

    recoveryRequestTitle: 'استعادة كلمة مرور المالك',
    recoveryRequestSubtitle: 'إثبات ملكية الحساب وإعادة تعيين كلمة المرور بأمان',
    recoveryRequestDesc: 'أدخل البريد الإلكتروني المعتمد للمالك لإرسال رابط استعادة آمن ومحدود الصلاحية (٣٠ دقيقة).',
    recoveryEmailLabel: 'البريد الإلكتروني للمالك',
    recoveryEmailPlaceholder: 'أدخل البريد الإلكتروني المعتمد',
    sendRecoveryButton: 'إرسال رابط استعادة كلمة المرور',
    sendingRecoveryButton: 'جاري إرسال رابط الاستعادة...',
    recoveryGeneratedBadge: 'تم التحقق من البريد وإصدار رابط الاستعادة المؤقت (صالح لمدة ٣٠ دقيقة)',
    openRecoveryLinkButton: 'فتح رابط استعادة وتعيين كلمة المرور الجديدة',
    backToLoginLink: 'العودة إلى تسجيل دخول المالك',

    recoveryResetDesc: 'أدخل كلمة المرور الجديدة لحساب المالك بعد التحقق من صلاحية رابط الاستعادة.',
    newPasswordLabel: 'كلمة المرور الجديدة',
    newPasswordPlaceholder: 'أدخل كلمة المرور الجديدة (٦ أحرف على الأقل)',
    confirmPasswordLabel: 'تأكيد كلمة المرور الجديدة',
    confirmPasswordPlaceholder: 'أعد كتابة كلمة المرور الجديدة',
    saveNewPasswordButton: 'حفظ كلمة المرور الجديدة',
    savingNewPasswordButton: 'جاري حفظ كلمة المرور...',

    invalidCredentialsError: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    loginSuccessMessage: 'تم تسجيل دخول المالك بنجاح.',
    passwordUpdatedSuccessMessage: 'تم تحديث كلمة المرور بنجاح. يمكنك الآن تسجيل دخول المالك.',
    passwordsMismatchError: 'كلمتا المرور غير متطابقتين.',
    passwordMinLengthError: 'يجب أن تكون كلمة المرور ٦ أحرف على الأقل.',
    instantBackupSuccessMessage: 'تم إنشاء نسخة احتياطية محلية فورية بنجاح.',

    bannerBadge: 'لوحة إدارة المالك الكاملة ١٠٠٪',
    bannerTitle: 'مركز القيادة والتحكم — مالك تطبيق «ترجمان القرآن»',
    bannerSubtitle: 'تحكم شامل في جميع الأقسام، بنك الأسئلة، الأذكار، المسابقات، المستخدمين، الإشعارات، وقاعدة البيانات.',
    instantBackupButton: 'نسخة احتياطية فورية',
    logoutButton: 'تسجيل الخروج',

    tabOverview: 'نظرة عامة والإحصائيات',
    tabSections: 'أقسام التطبيق',
    tabQuestions: 'الأسئلة والأذكار',
    tabHadith: 'إدارة موسوعة الحديث',
    tabLibrary: 'إدارة المكتبة الإسلامية',
    tabKids: 'موسوعتا الملائكة والصحابة',
    tabSunnahBidah: 'إدارة ١٠٠ سُنّة و١٠٠ بدعة',
    tabTranslations: 'إدارة الترجمات واللغات',
    tabCompetitions: 'المسابقات والذكر الجماعي',
    tabUsers: 'المستخدمون والصلاحيات',
    tabBroadcasts: 'الإشعارات والإعدادات',
    tabDatabase: 'قاعدة البيانات والنسخ',

    cardTotalQuestionsTitle: 'إجمالي بنك الأسئلة الموحد',
    cardTotalQuestionsSub: (unique) => `${unique} سؤال فريد بعد الفلترة الذكية`,
    cardSmartQuestionsTitle: 'الأسئلة الذكية الجديدة (المسابقات)',
    cardSmartQuestionsSub: '٤ خيارات متقاربة وموزونة الطول',
    cardKidsQuestionsTitle: 'أسئلة تعليم الأطفال الجديدة',
    cardKidsQuestionsSub: 'موزعة على ٧ مجالات (٤٠٪ سهل / ٤٠٪ متوسط / ٢٠٪ متقدم)',
    cardAccountsTitle: 'الحسابات والنسخ الاحتياطية',
    cardAccountsSub: (b) => `${b} نسخة احتياطية محفوظة`,

    hierarchyTitle: 'نظام التسلسل الهرمي وصلاحيات الإدارة',
    hierarchyItem1Title: '١. مالك التطبيق (Owner)',
    hierarchyItem1Desc: 'أعلى صلاحية مطلقة في النظام. لا يمكن لأي مشرف أو مستخدم تعديل صلاحياته أو تعطيل حسابه.',
    hierarchyItem2Title: '٢. المشرفون (Moderators)',
    hierarchyItem2Desc: 'يتم تعيينهم أو سحب صلاحياتهم بواسطة مالك التطبيق فقط، ولا يملكون أي صلاحية على حساب المالك.',
    hierarchyItem3Title: '٣. المستخدمون (Users)',
    hierarchyItem3Desc: 'تُحفظ بياناتهم وتقدمهم وأذكارهم ونقاطهم مع نسخ احتياطي تلقائي قبل أي تحديث.'
  },

  en: {
    loginTitle: 'Owner Login',
    loginSubtitle: 'Enter email and password to access the administration panel',
    emailLabel: 'Email Address',
    emailPlaceholder: 'Enter email address',
    passwordLabel: 'Password',
    passwordPlaceholder: 'Enter password',
    forgotPasswordLink: 'Forgot password?',
    loginButton: 'Owner Sign In',
    verifyingButton: 'Verifying...',
    backTooltip: 'Back',

    recoveryRequestTitle: 'Owner Password Recovery',
    recoveryRequestSubtitle: 'Verify account ownership and reset password securely',
    recoveryRequestDesc: 'Enter the approved owner email to send a secure, time-limited recovery link (30 minutes).',
    recoveryEmailLabel: 'Owner Email',
    recoveryEmailPlaceholder: 'Enter approved email',
    sendRecoveryButton: 'Send Password Reset Link',
    sendingRecoveryButton: 'Sending reset link...',
    recoveryGeneratedBadge: 'Email verified and temporary recovery link generated (valid for 30 minutes)',
    openRecoveryLinkButton: 'Open Reset Link & Set New Password',
    backToLoginLink: 'Back to Owner Login',

    recoveryResetDesc: 'Enter the new password for the owner account after verifying the recovery link.',
    newPasswordLabel: 'New Password',
    newPasswordPlaceholder: 'Enter new password (at least 6 characters)',
    confirmPasswordLabel: 'Confirm New Password',
    confirmPasswordPlaceholder: 'Re-enter new password',
    saveNewPasswordButton: 'Save New Password',
    savingNewPasswordButton: 'Saving password...',

    invalidCredentialsError: 'Invalid email address or password.',
    loginSuccessMessage: 'Owner signed in successfully.',
    passwordUpdatedSuccessMessage: 'Password updated successfully. You can now sign in as Owner.',
    passwordsMismatchError: 'Passwords do not match.',
    passwordMinLengthError: 'Password must be at least 6 characters.',
    instantBackupSuccessMessage: 'Instant local database backup created successfully.',

    bannerBadge: 'Full Owner Admin Panel 100%',
    bannerTitle: 'Command & Control Center — Owner of «Turjuman Al-Quran»',
    bannerSubtitle: 'Comprehensive control over all sections, question bank, adhkar, competitions, users, notifications, and database.',
    instantBackupButton: 'Instant Backup',
    logoutButton: 'Sign Out',

    tabOverview: 'Overview & Statistics',
    tabSections: 'App Sections',
    tabQuestions: 'Questions & Adhkar',
    tabHadith: 'Hadith Encyclopedia',
    tabLibrary: 'Islamic Library',
    tabKids: 'Angels & Companions',
    tabSunnahBidah: '100 Sunnah & 100 Bidah',
    tabTranslations: 'Translations & Languages',
    tabCompetitions: 'Competitions & Dhikr',
    tabUsers: 'Users & Permissions',
    tabBroadcasts: 'Notifications & Settings',
    tabDatabase: 'Database & Backups',

    cardTotalQuestionsTitle: 'Total Unified Question Bank',
    cardTotalQuestionsSub: (unique) => `${unique} unique questions after smart filtering`,
    cardSmartQuestionsTitle: 'New Smart Questions (Competitions)',
    cardSmartQuestionsSub: '4 balanced & closely-matched options',
    cardKidsQuestionsTitle: 'New Children’s Education Questions',
    cardKidsQuestionsSub: 'Across 7 categories (40% Easy / 40% Medium / 20% Advanced)',
    cardAccountsTitle: 'Accounts & Backups',
    cardAccountsSub: (b) => `${b} saved backups`,

    hierarchyTitle: 'Hierarchy System & Administrative Permissions',
    hierarchyItem1Title: '1. App Owner (Owner)',
    hierarchyItem1Desc: 'Highest absolute authority in the system. No moderator or user can modify permissions or disable this account.',
    hierarchyItem2Title: '2. Moderators (Moderators)',
    hierarchyItem2Desc: 'Assigned or revoked exclusively by the App Owner; they hold zero authority over the Owner account.',
    hierarchyItem3Title: '3. Users (Users)',
    hierarchyItem3Desc: 'Their data, progress, adhkar, and scores are preserved with automatic backups before any update.'
  },

  tr: {
    loginTitle: 'Yönetici Girişi',
    loginSubtitle: 'Yönetim paneline erişmek için e-posta ve şifrenizi girin',
    emailLabel: 'E-posta Adresi',
    emailPlaceholder: 'E-posta adresinizi girin',
    passwordLabel: 'Şifre',
    passwordPlaceholder: 'Şifrenizi girin',
    forgotPasswordLink: 'Şifrenizi mi unuttunuz?',
    loginButton: 'Yönetici Girişi Yap',
    verifyingButton: 'Doğrulanıyor...',
    backTooltip: 'Geri',

    recoveryRequestTitle: 'Yönetici Şifre Kurtarma',
    recoveryRequestSubtitle: 'Hesap sahipliğini doğrulayın ve şifrenizi güvenle sıfırlayın',
    recoveryRequestDesc: 'Güvenli ve 30 dakika süreli kurtarma bağlantısı göndermek için onaylı yönetici e-postasını girin.',
    recoveryEmailLabel: 'Yönetici E-postası',
    recoveryEmailPlaceholder: 'Onaylı e-postayı girin',
    sendRecoveryButton: 'Şifre Kurtarma Bağlantısı Gönder',
    sendingRecoveryButton: 'Kurtarma bağlantısı gönderiliyor...',
    recoveryGeneratedBadge: 'E-posta doğrulandı ve geçici kurtarma bağlantısı oluşturuldu (30 dakika geçerli)',
    openRecoveryLinkButton: 'Kurtarma Bağlantısını Aç ve Yeni Şifre Belirle',
    backToLoginLink: 'Yönetici Girişine Dön',

    recoveryResetDesc: 'Kurtarma bağlantısının geçerliliği doğrulandıktan sonra yönetici hesabı için yeni şifreyi girin.',
    newPasswordLabel: 'Yeni Şifre',
    newPasswordPlaceholder: 'Yeni şifreyi girin (en az 6 karakter)',
    confirmPasswordLabel: 'Yeni Şifreyi Onayla',
    confirmPasswordPlaceholder: 'Yeni şifreyi tekrar yazın',
    saveNewPasswordButton: 'Yeni Şifreyi Kaydet',
    savingNewPasswordButton: 'Şifre kaydediliyor...',

    invalidCredentialsError: 'Geçersiz e-posta adresi veya şifre.',
    loginSuccessMessage: 'Yönetici girişi başarıyla yapıldı.',
    passwordUpdatedSuccessMessage: 'Şifre başarıyla güncellendi. Artık Yönetici olarak giriş yapabilirsiniz.',
    passwordsMismatchError: 'Şifreler eşleşmiyor.',
    passwordMinLengthError: 'Şifre en az 6 karakter olmalıdır.',
    instantBackupSuccessMessage: 'Anında yerel veritabanı yedeği başarıyla oluşturuldu.',

    bannerBadge: 'Tam Yönetici Paneli %100',
    bannerTitle: 'Komuta ve Kontrol Merkezi — «Tercümanü’l-Kur’an» Sahibi',
    bannerSubtitle: 'Tüm bölümler, soru bankası, zikirler, yarışmalar, kullanıcılar, bildirimler ve veritabanı üzerinde tam kontrol.',
    instantBackupButton: 'Anında Yedekleme',
    logoutButton: 'Çıkış Yap',

    tabOverview: 'Genel Bakış ve İstatistikler',
    tabSections: 'Uygulama Bölümleri',
    tabQuestions: 'Sorular ve Zikirler',
    tabHadith: 'Hadis Ansiklopedisi',
    tabLibrary: 'İslam Kütüphanesi',
    tabKids: 'Melekler ve Sahabeler',
    tabSunnahBidah: '100 Sünnet ve 100 Bid’at',
    tabTranslations: 'Çeviriler ve Diller',
    tabCompetitions: 'Yarışmalar ve Toplu Zikir',
    tabUsers: 'Kullanıcılar ve Yetkiler',
    tabBroadcasts: 'Bildirimler ve Ayarlar',
    tabDatabase: 'Veritabanı ve Yedekler',

    cardTotalQuestionsTitle: 'Toplam Birleşik Soru Bankası',
    cardTotalQuestionsSub: (unique) => `Akıllı filtreleme sonrası ${unique} benzersiz soru`,
    cardSmartQuestionsTitle: 'Yeni Akıllı Sorular (Yarışmalar)',
    cardSmartQuestionsSub: '4 dengeli ve yakın seçenek',
    cardKidsQuestionsTitle: 'Yeni Çocuk Eğitimi Soruları',
    cardKidsQuestionsSub: '7 alanda dağıtılmış (%40 Kolay / %40 Orta / %20 İleri)',
    cardAccountsTitle: 'Hesaplar ve Yedekler',
    cardAccountsSub: (b) => `${b} kayıtlı yedek`,

    hierarchyTitle: 'Hiyerarşi Sistemi ve Yönetim Yetkileri',
    hierarchyItem1Title: '1. Uygulama Sahibi (Owner)',
    hierarchyItem1Desc: 'Sistemdeki en yüksek mutlak yetki. Hiçbir moderatör veya kullanıcı yetkilerini değiştiremez veya hesabı devre dışı bırakamaz.',
    hierarchyItem2Title: '2. Moderatörler (Moderators)',
    hierarchyItem2Desc: 'Yalnızca Uygulama Sahibi tarafından atanır veya yetkileri kaldırılır; Yönetici hesabı üzerinde hiçbir yetkileri yoktur.',
    hierarchyItem3Title: '3. Kullanıcılar (Users)',
    hierarchyItem3Desc: 'Verileri, ilerlemeleri, zikirleri ve puanları her güncellemeden önce otomatik yedeklemeyle korunur.'
  },

  ku: {
    loginTitle: 'چوونەژوورەوەی خاوەن',
    loginSubtitle: 'ئیمەیڵ و تێپەڕەوشە بنووسە بۆ دەستگەیشتن بە تابلۆی کارگێڕی',
    emailLabel: 'ئیمەیڵ',
    emailPlaceholder: 'ئیمەیڵەکەت بنووسە',
    passwordLabel: 'تێپەڕەوشە',
    passwordPlaceholder: 'تێپەڕەوشەکەت بنووسە',
    forgotPasswordLink: 'تێپەڕەوشەت بیرچووە؟',
    loginButton: 'چوونەژوورەوەی خاوەن',
    verifyingButton: 'پشکنین...',
    backTooltip: 'گەڕانەوە',

    recoveryRequestTitle: 'گێڕانەوەی تێپەڕەوشەی خاوەن',
    recoveryRequestSubtitle: 'سەلماندنی خاوەندارێتی و ڕێکخستنەوەی پارێزراوی تێپەڕەوشە',
    recoveryRequestDesc: 'ئیمەیڵی پەسەندکراوی خاوەن بنووسە بۆ ناردنی بەستەری پارێزراوی گێڕانەوە (٣٠ خولەک).',
    recoveryEmailLabel: 'ئیمەیڵی خاوەن',
    recoveryEmailPlaceholder: 'ئیمەیڵی پەسەندکراو بنووسە',
    sendRecoveryButton: 'ناردنی بەستەری گێڕانەوەی تێپەڕەوشە',
    sendingRecoveryButton: 'ناردنی بەستەری گێڕانەوە...',
    recoveryGeneratedBadge: 'ئیمەیڵ دڵنیاکرایەوە و بەستەری کاتیی گێڕانەوە دروستکرا (بۆ ماوەی ٣٠ خولەک کارایە)',
    openRecoveryLinkButton: 'کردنەوەی بەستەر و دانانی تێپەڕەوشەی نوێ',
    backToLoginLink: 'گەڕانەوە بۆ چوونەژوورەوەی خاوەن',

    recoveryResetDesc: 'تێپەڕەوشەی نوێی هەژماری خاوەن بنووسە دوای دڵنیابوونەوە لە دروستی بەستەری گێڕانەوە.',
    newPasswordLabel: 'تێپەڕەوشەی نوێ',
    newPasswordPlaceholder: 'تێپەڕەوشەی نوێ بنووسە (لانیکەم ٦ پیت)',
    confirmPasswordLabel: 'دووپاتکردنەوەی تێپەڕەوشەی نوێ',
    confirmPasswordPlaceholder: 'تێپەڕەوشەی نوێ دووبارە بنووسەرەوە',
    saveNewPasswordButton: 'پاشەکەوتکردنی تێپەڕەوشەی نوێ',
    savingNewPasswordButton: 'پاشەکەوتکردنی تێپەڕەوشە...',

    invalidCredentialsError: 'ئیمەیڵ یان تێپەڕەوشە هەڵەیە.',
    loginSuccessMessage: 'چوونەژوورەوەی خاوەن بە سەرکەوتوویی ئەنجامدرا.',
    passwordUpdatedSuccessMessage: 'تێپەڕەوشە بە سەرکەوتوویی نوێکرایەوە. ئێستا دەتوانیت بچیتە ژوورەوە.',
    passwordsMismatchError: 'تێپەڕەوشەکان وەک یەک نین.',
    passwordMinLengthError: 'تێپەڕەوشە دەبێت لانیکەم ٦ پیت بێت.',
    instantBackupSuccessMessage: 'پاشەکەوتی دەستبەجێی بنکەدراوە بە سەرکەوتوویی دروستکرا.',

    bannerBadge: 'تابلۆی کارگێڕی تەواوی خاوەن ١٠٠٪',
    bannerTitle: 'ناوەندی سەرکردایەتی و کۆنترۆڵ — خاوەنی «تەرجومانی قورئان»',
    bannerSubtitle: 'کۆنترۆڵی گشتگیر بەسەر هەموو بەشەکان، بانکی پرسیارەکان، ئەزکار، پێشبڕکێ، بەکارهێنەران، ئاگادارییەکان، و بنکەدراوە.',
    instantBackupButton: 'پاشەکەوتی دەستبەجێ',
    logoutButton: 'دەرچوون',

    tabOverview: 'تێڕوانینی گشتی و ئامار',
    tabSections: 'بەشەکانی بەرنامە',
    tabQuestions: 'پرسیار و ئەزکار',
    tabHadith: 'بەڕێوەبردنی فەرموودە',
    tabLibrary: 'کتێبخانەی ئیسلامی',
    tabKids: 'فریشتەکان و هاوەڵان',
    tabSunnahBidah: '١٠٠ سوننەت و ١٠٠ بیدعەت',
    tabTranslations: 'وەرگێڕان و زمانەکان',
    tabCompetitions: 'پێشبڕکێ و زیکری بەکۆمەڵ',
    tabUsers: 'بەکارهێنەران و دەسەڵاتەکان',
    tabBroadcasts: 'ئاگادارییەکان و ڕێکخستنەکان',
    tabDatabase: 'بنکەدراوە و پاشەکەوتەکان',

    cardTotalQuestionsTitle: 'سەرجەمی بانکی یەکگرتووی پرسیارەکان',
    cardTotalQuestionsSub: (unique) => `${unique} پرسیاری بێ هاوتا دوای پاڵاوتنی زیرەکانە`,
    cardSmartQuestionsTitle: 'پرسیارە زیرەکە نوێیەکان (پێشبڕکێ)',
    cardSmartQuestionsSub: '٤ بژاردەی هاوسەنگ و نزیک لەیەک',
    cardKidsQuestionsTitle: 'پرسیارە نوێکانی فێرکردنی منداڵان',
    cardKidsQuestionsSub: 'دابەشکراو لەسەر ٧ بوار (٤٠٪ ئاسان / ٤٠٪ مامناوەند / ٢٠٪ پێشکەوتوو)',
    cardAccountsTitle: 'هەژمارەکان و پاشەکەوتەکان',
    cardAccountsSub: (b) => `${b} پاشەکەوتی پارێزراو`,

    hierarchyTitle: 'سیستەمی پلەبەندی و دەسەڵاتەکانی کارگێڕی',
    hierarchyItem1Title: '١. خاوەنی بەرنامە (Owner)',
    hierarchyItem1Desc: 'بەرزترین دەسەڵاتی ڕەها لە سیستەمەکەدا. هیچ سەرپەرشتیارێک یان بەکارهێنەرێک ناتوانێت دەسەڵاتەکانی بگۆڕێت یان هەژمارەکەی ڕابگرێت.',
    hierarchyItem2Title: '٢. سەرپەرشتیاران (Moderators)',
    hierarchyItem2Desc: 'تەنها لەلایەن خاوەنی بەرنامەوە دیاری دەکرێن یان لادەبرێن و هیچ دەسەڵاتێکیان بەسەر هەژماری خاوەندا نییە.',
    hierarchyItem3Title: '٣. بەکارهێنەران (Users)',
    hierarchyItem3Desc: 'داتاکان، بەرەوپێشچوون، ئەزکار و خاڵەکانیان لەگەڵ پاشەکەوتی خۆکار پێش هەر نوێکردنەوەیەک دەپارێزرێت.'
  }
};

/**
 * Converts numbers and percentage characters to language-appropriate presentation:
 * - In English and Turkish: Latin digits (0-9) and standard percent (%)
 * - In Arabic and Kurdish: Arabic-Indic digits (٠-٩) and Arabic percent (٪)
 */
export function formatOwnerNumber(value: number | string, language: Language): string {
  const str = String(value);
  if (language === 'en' || language === 'tr') {
    return str
      .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d).toString())
      .replace(/٪/g, '%');
  }
  return str;
}
