import type { Language } from '../types/tracker';

export interface Translations {
  brandName: string;
  nav: {
    dashboard: string;
    log: string;
    history: string;
    analytics: string;
    settings: string;
  };
  actions: {
    newDayCta: string;
    save: string;
    update: string;
    cancel: string;
    edit: string;
    delete: string;
    confirmDelete: string;
    close: string;
    details: string;
    reset: string;
    exportCsv: string;
    exportJson: string;
    exportHtml: string;
    printReport: string;
    downloadBackup: string;
    restoreBackup: string;
    installApp: string;
    installIos: string;
  };
  offline: {
    offlineBanner: string;
    iosGuideTitle: string;
    iosGuideStep1: string;
    iosGuideStep2: string;
  };
  dashboard: {
    heroLabel: string;
    heroSubEmpty: string;
    heroSubActive: string;
    todayEarnings: string;
    monthEarnings: string;
    weekEarnings: string;
    yearEarnings: string;
    vsYesterday: string;
    vsLastWeek: string;
    vsLastMonth: string;
    vsLastYear: string;
    noPriorData: string;
    newPeriod: string;
    operationalTitle: string;
    totalDelivered: string;
    totalReturned: string;
    totalProcessed: string;
    workDays: string;
    avgDeliveredPerDay: string;
    avgDailyEarnings: string;
    avgRatePerParcel: string;
    highestDailyEarnings: string;
    bestParcelsDay: string;
    lowestProductivityDay: string;
    emptyTitle: string;
    emptyBody: string;
    recentDays: string;
    viewAllHistory: string;
    parcelsUnit: string;
    daysUnit: string;
    returnRateLabel: string;
    companyAll: string;
    companyBreakdownTitle: string;
    companyShare: string;
    recordsUnit: string;
    highlightsTitle: string;
  };
  logForm: {
    createTitle: string;
    editTitle: string;
    subtitle: string;
    dateLabel: string;
    companyLabel: string;
    deliveredLabel: string;
    returnedLabel: string;
    rateLabel: string;
    notesLabel: string;
    notesPlaceholder: string;
    rateHintLast: string;
    rateHintDefault: string;
    previewTitle: string;
    previewEarnings: string;
    previewProcessed: string;
    previewReturnRate: string;
    previewFormulaNote: string;
    duplicateWarningTitle: string;
    duplicateWarningBody: string;
    switchToEditBtn: string;
    errInvalidDate: string;
    errNegativeNumber: string;
    errZeroParcels: string;
    savedSuccess: string;
    updatedSuccess: string;
  };
  history: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    monthAll: string;
    yearAll: string;
    companyAll: string;
    sortNewest: string;
    sortOldest: string;
    colDate: string;
    colCompany: string;
    colDelivered: string;
    colReturned: string;
    colRate: string;
    colEarnings: string;
    colNotes: string;
    colActions: string;
    emptyTitle: string;
    emptyFiltered: string;
    deleteTitle: string;
    deleteMessage: string;
    deletedSuccess: string;
    detailsTitle: string;
    processedItems: string;
    returnShare: string;
    noNotes: string;
    showingCount: string;
  };
  analytics: {
    tabCharts: string;
    tabReports: string;
    chartsTitle: string;
    granularityDaily: string;
    granularityWeekly: string;
    granularityMonthly: string;
    granularityYearly: string;
    fromDate: string;
    toDate: string;
    clearRange: string;
    earningsChartTitle: string;
    parcelsChartTitle: string;
    deliveredSeries: string;
    returnedSeries: string;
    earningsSeries: string;
    periodEarningsComp: string;
    periodParcelsComp: string;
    productivityTrend: string;
    avgPeriodEarnings: string;
    bestPeriod: string;
    worstPeriod: string;
    returnRatio: string;
    insufficientComparison: string;
    emptyCharts: string;
    reportsTitle: string;
    scopeDaily: string;
    scopeWeekly: string;
    scopeMonthly: string;
    scopeYearly: string;
    scopeCustom: string;
    selectDate: string;
    selectMonth: string;
    selectYear: string;
    reportPeriodLabel: string;
    reportWorkDays: string;
    reportDelivered: string;
    reportReturned: string;
    reportEarnings: string;
    reportAvgEarnings: string;
    reportAvgParcels: string;
    reportBestIncomeDay: string;
    reportBestProdDay: string;
    reportEmpty: string;
    officialStatementBadge: string;
    documentTitleLabel: string;
    defaultDocumentTitle: string;
    personNameLabel: string;
    personNamePlaceholder: string;
    unspecifiedPerson: string;
    referenceLabel: string;
    issueDateLabel: string;
    companyScopeLabel: string;
    currencyLabel: string;
    customizeExportTitle: string;
    toggleSummary: string;
    toggleCompanyBreakdown: string;
    toggleDailyTable: string;
    toggleNotes: string;
    toggleSignature: string;
    companyBreakdownTitle: string;
    shareLabel: string;
    signaturePersonLabel: string;
    signatureDateLabel: string;
    signatureNote: string;
  };
  settings: {
    title: string;
    subtitle: string;
    generalSection: string;
    driverNameLabel: string;
    driverNamePlaceholder: string;
    driverNameHint: string;
    defaultRateLabel: string;
    defaultRateHint: string;
    defaultCompanyLabel: string;
    companiesSection: string;
    companiesDesc: string;
    companyNameCol: string;
    companyRateCol: string;
    addCompanyPlaceholder: string;
    addCompanyBtn: string;
    deleteCompanyBtn: string;
    lastCompanyHint: string;
    errCompanyEmpty: string;
    errCompanyExists: string;
    companyAddedSuccess: string;
    companyDeletedSuccess: string;
    currencyLabel: string;
    languageLabel: string;
    dateFormatLabel: string;
    saveSettingsBtn: string;
    settingsSaved: string;
    backupSection: string;
    autoSaveInfo: string;
    lastBackupLabel: string;
    neverBackedUp: string;
    reminderDaysLabel: string;
    backupReminderAlert: string;
    restoreHint: string;
    restoreModeReplace: string;
    restoreModeMerge: string;
    restoreSuccess: string;
    restoreInvalidJson: string;
    restoreInvalidStructure: string;
    restoreInvalidRecord: string;
    restoreDuplicateDate: string;
    backupDownloaded: string;
    dangerSection: string;
    dangerDesc: string;
    wipeBtn: string;
    wipeStep1Title: string;
    wipeStep1Body: string;
    wipeStep2Prompt: string;
    wipeConfirmWord: string;
    wipeFinalBtn: string;
    wipeSuccess: string;
    appSection: string;
    appDesc: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  ar: {
    brandName: 'متتبع الطرود',
    nav: {
      dashboard: 'الرئيسية',
      log: 'تسجيل يوم',
      history: 'السجل',
      analytics: 'الإحصائيات',
      settings: 'الإعدادات',
    },
    actions: {
      newDayCta: '+ تسجيل يوم جديد',
      save: 'حفظ اليوم',
      update: 'حفظ التعديلات',
      cancel: 'إلغاء',
      edit: 'تعديل',
      delete: 'حذف',
      confirmDelete: 'تأكيد الحذف',
      close: 'إغلاق',
      details: 'التفاصيل',
      reset: 'إعادة ضبط',
      exportCsv: 'تصدير CSV',
      exportJson: 'تصدير JSON',
      exportHtml: 'تصدير مستند رسمي HTML',
      printReport: 'طباعة / حفظ PDF',
      downloadBackup: 'تنزيل نسخة احتياطية JSON',
      restoreBackup: 'استعادة نسخة احتياطية',
      installApp: 'تثبيت التطبيق على الجهاز',
      installIos: 'تثبيت على iPhone / iPad',
    },
    offline: {
      offlineBanner: 'وضع عدم الاتصال — يتم الحفظ محلياً في المتصفح',
      iosGuideTitle: 'تثبيت التطبيق على iPhone / iPad',
      iosGuideStep1: '1. اضغط على زر المشاركة (Share) في شريط Safari.',
      iosGuideStep2: '2. اختر "إضافة إلى الشاشة الرئيسية" (Add to Home Screen).',
    },
    dashboard: {
      heroLabel: 'إجمالي الأرباح منذ بداية التسجيل',
      heroSubEmpty: 'ابدأ بتسجيل أول يوم عمل لمتابعة دخلك وإنتاجيتك بدقة',
      heroSubActive: 'محسوبة من الطرود الموزعة بنجاح حسب أجرة كل يوم',
      todayEarnings: 'أرباح اليوم',
      monthEarnings: 'أرباح الشهر الحالي',
      weekEarnings: 'أرباح الأسبوع الحالي',
      yearEarnings: 'أرباح السنة الحالية',
      vsYesterday: 'مقارنة بالأمس',
      vsLastWeek: 'مقارنة بالأسبوع الماضي',
      vsLastMonth: 'مقارنة بالشهر الماضي',
      vsLastYear: 'مقارنة بالسنة الماضية',
      noPriorData: 'لا توجد فترة سابقة',
      newPeriod: 'فترة جديدة',
      operationalTitle: 'مؤشرات العمل والإنتاجية',
      totalDelivered: 'إجمالي الطرود الموزعة',
      totalReturned: 'إجمالي الطرود المرتجعة',
      totalProcessed: 'إجمالي العناصر المعالجة',
      workDays: 'عدد أيام العمل',
      avgDeliveredPerDay: 'متوسط الطرود الموزعة يومياً',
      avgDailyEarnings: 'متوسط الدخل اليومي',
      avgRatePerParcel: 'متوسط أجرة الطرد',
      highestDailyEarnings: 'أعلى دخل يومي',
      bestParcelsDay: 'أفضل يوم (عدد الطرود)',
      lowestProductivityDay: 'أقل يوم إنتاجية',
      emptyTitle: 'لا توجد أيام عمل مسجلة بعد',
      emptyBody: 'قاعدة البيانات المحلية فارغة حالياً. سجّل يوم عملك الأول لحساب الأرباح وعرض الرسوم البيانية والتقارير.',
      recentDays: 'أحدث أيام العمل',
      viewAllHistory: 'عرض السجل الكامل',
      parcelsUnit: 'طرد',
      daysUnit: 'يوم',
      returnRateLabel: 'نسبة المرتجعات',
      companyAll: 'كل الشركات',
      companyBreakdownTitle: 'توزيع الأداء حسب الشركة',
      companyShare: 'الحصة من الأرباح',
      recordsUnit: 'سجل',
      highlightsTitle: 'أرقام قياسية',
    },
    logForm: {
      createTitle: 'تسجيل يوم عمل جديد',
      editTitle: 'تعديل سجل يوم العمل',
      subtitle: 'إدخال سريع وحساب فوري للأجر قبل الحفظ',
      dateLabel: 'تاريخ العمل',
      companyLabel: 'الشركة / نوع الباكيت',
      deliveredLabel: 'الطرود الموزعة بنجاح',
      returnedLabel: 'الطرود المرتجعة',
      rateLabel: 'أجرة توزيع الطرد الواحد',
      notesLabel: 'ملاحظات اختيارية',
      notesPlaceholder: 'مثال: منطقة وسط المدينة، طرود ثقيلة، ضغط عمل...',
      rateHintLast: 'تم استخدام آخر أجرة محفوظة تلقائياً ويمكنك تعديلها لهذا اليوم',
      rateHintDefault: 'تم استخدام الأجرة الافتراضية من الإعدادات ويمكنك تعديلها',
      previewTitle: 'المعاينة المباشرة للحساب',
      previewEarnings: 'إجمالي الأجر المتوقع',
      previewProcessed: 'إجمالي العناصر المعالجة',
      previewReturnRate: 'نسبة المرتجعات',
      previewFormulaNote: 'يُحسب الأجر على الطرود الموزعة فقط (الموزعة × أجرة الطرد)',
      duplicateWarningTitle: 'هذا التاريخ مسجل مسبقاً لهذه الشركة',
      duplicateWarningBody: 'يوجد سجل محفوظ لهذا التاريخ وهذه الشركة بالفعل. يمكنك تعديل السجل الموجود أو اختيار شركة/تاريخ آخر.',
      switchToEditBtn: 'تعديل سجل هذا اليوم',
      errInvalidDate: 'يرجى إدخال تاريخ صحيح.',
      errNegativeNumber: 'يجب أن تكون القيم أرقاماً موجبة أو صفراً.',
      errZeroParcels: 'لا يمكن حفظ يوم عمل بدون طرود موزعة أو مرتجعة.',
      savedSuccess: 'تم حفظ يوم العمل بنجاح في قاعدة البيانات المحلية.',
      updatedSuccess: 'تم تحديث سجل اليوم بنجاح وإعادة حساب الإحصائيات.',
    },
    history: {
      title: 'سجل أيام العمل',
      subtitle: 'عرض وتعديل والبحث في جميع السجلات المحفوظة',
      searchPlaceholder: 'ابحث بالتاريخ (مثل 13.12.2026) أو الملاحظات...',
      monthAll: 'كل الأشهر',
      yearAll: 'كل السنوات',
      companyAll: 'كل الشركات',
      sortNewest: 'الأحدث أولاً',
      sortOldest: 'الأقدم أولاً',
      colDate: 'التاريخ',
      colCompany: 'الشركة',
      colDelivered: 'الموزعة',
      colReturned: 'المرتجعة',
      colRate: 'أجرة الطرد',
      colEarnings: 'إجمالي الأرباح',
      colNotes: 'الملاحظات',
      colActions: 'إجراءات',
      emptyTitle: 'السجل فارغ حالياً',
      emptyFiltered: 'لا توجد سجلات تطابق معايير البحث أو التصفية الحالية.',
      deleteTitle: 'تأكيد حذف السجل',
      deleteMessage: 'هل أنت متأكد من حذف سجل يوم',
      deletedSuccess: 'تم حذف السجل وتحديث جميع الإحصائيات.',
      detailsTitle: 'تفاصيل يوم العمل',
      processedItems: 'إجمالي العناصر المعالجة',
      returnShare: 'نسبة المرتجعات',
      noNotes: 'لا توجد ملاحظات',
      showingCount: 'عدد السجلات المعروضة',
    },
    analytics: {
      tabCharts: 'الرسوم البيانية والتحليل',
      tabReports: 'التقارير والتصدير',
      chartsTitle: 'تحليل الأداء والأرباح',
      granularityDaily: 'يومي',
      granularityWeekly: 'أسبوعي',
      granularityMonthly: 'شهري',
      granularityYearly: 'سنوي',
      fromDate: 'من تاريخ',
      toDate: 'إلى تاريخ',
      clearRange: 'مسح النطاق',
      earningsChartTitle: 'مخطط الأرباح',
      parcelsChartTitle: 'الطرود الموزعة مقابل المرتجعة',
      deliveredSeries: 'الطرود الموزعة',
      returnedSeries: 'الطرود المرتجعة',
      earningsSeries: 'الأرباح',
      periodEarningsComp: 'مقارنة أرباح الفترة الأخيرة',
      periodParcelsComp: 'مقارنة طرود الفترة الأخيرة',
      productivityTrend: 'اتجاه نمو الإنتاجية',
      avgPeriodEarnings: 'متوسط الأرباح لكل فترة',
      bestPeriod: 'أفضل فترة',
      worstPeriod: 'أقل فترة',
      returnRatio: 'نسبة المرتجعات من الإجمالي',
      insufficientComparison: 'يتطلب فترتين على الأقل للمقارنة',
      emptyCharts: 'سجّل أيام عمل لعرض الرسوم البيانية التفاعلية والتحليلات.',
      reportsTitle: 'مولّد التقارير المالية والتشغيلية',
      scopeDaily: 'تقرير يومي',
      scopeWeekly: 'تقرير أسبوعي',
      scopeMonthly: 'تقرير شهري',
      scopeYearly: 'تقرير سنوي',
      scopeCustom: 'فترة مخصصة',
      selectDate: 'اختر التاريخ',
      selectMonth: 'الشهر',
      selectYear: 'السنة',
      reportPeriodLabel: 'نطاق التقرير',
      reportWorkDays: 'عدد أيام العمل',
      reportDelivered: 'مجموع الطرود الموزعة',
      reportReturned: 'مجموع الطرود المرتجعة',
      reportEarnings: 'مجموع الأرباح',
      reportAvgEarnings: 'متوسط الأرباح اليومية',
      reportAvgParcels: 'متوسط الطرود يومياً',
      reportBestIncomeDay: 'أعلى يوم دخلاً',
      reportBestProdDay: 'أعلى يوم إنتاجية',
      reportEmpty: 'لا توجد سجلات عمل ضمن نطاق هذا التقرير.',
      officialStatementBadge: 'كشف رسمي لتوزيع الطرود والأرباح',
      documentTitleLabel: 'عنوان التقرير الرسمي',
      defaultDocumentTitle: 'كشف حساب توزيع الطرود والأرباح',
      personNameLabel: 'اسم الشخص / السائق',
      personNamePlaceholder: 'أدخل الاسم ليظهر في التقرير',
      unspecifiedPerson: 'غير محدد',
      referenceLabel: 'رقم المرجع',
      issueDateLabel: 'تاريخ الإصدار',
      companyScopeLabel: 'نطاق الشركات',
      currencyLabel: 'العملة',
      customizeExportTitle: 'خيارات التصدير المرن ومحتوى التقرير',
      toggleSummary: 'ملخص المؤشرات المالية',
      toggleCompanyBreakdown: 'تفصيل حسب الشركة',
      toggleDailyTable: 'جدول الأيام التفصيلي',
      toggleNotes: 'عمود الملاحظات',
      toggleSignature: 'خانة التوقيع والاعتماد',
      companyBreakdownTitle: 'ملخص الأداء حسب الشركة',
      shareLabel: 'الحصة %',
      signaturePersonLabel: 'اسم وتوقيع الشخص المعني',
      signatureDateLabel: 'التاريخ والاعتماد',
      signatureNote: 'صادر إلكترونياً من سجل متتبع الطرود المحلي — جميع المبالغ محسوبة حسب السجلات المعتمدة.',
    },
    settings: {
      title: 'الإعدادات والنسخ الاحتياطي',
      subtitle: 'تخصيص البيانات الشخصية والشركات وأجور الطرود والنسخ الاحتياطي',
      generalSection: 'البيانات الشخصية والتفضيلات الأساسية',
      driverNameLabel: 'اسم الشخص / السائق',
      driverNamePlaceholder: 'مثال: أحمد محمد',
      driverNameHint: 'يظهر تلقائياً في ترويسة التقارير الرسمية والمستندات المُصدّرة.',
      defaultRateLabel: 'أجرة الطرد',
      defaultRateHint: 'تُطبق على الأيام الجديدة القادمة فقط لكل شركة ولا تعدّل أجور الأيام السابقة.',
      defaultCompanyLabel: 'الشركة الافتراضية',
      companiesSection: 'الشركات وأجرة الطرد لكل شركة',
      companiesDesc: 'عدّل أجرة الطرد لكل شركة بشكل منفصل، أو أضف شركة جديدة أو احذف شركة من القائمة.',
      companyNameCol: 'اسم الشركة',
      companyRateCol: 'أجرة الطرد',
      addCompanyPlaceholder: 'اسم شركة جديدة (مثل DHL أو DPD)',
      addCompanyBtn: 'إضافة شركة',
      deleteCompanyBtn: 'حذف الشركة',
      lastCompanyHint: 'يجب الإبقاء على شركة واحدة على الأقل.',
      errCompanyEmpty: 'يرجى إدخال اسم الشركة.',
      errCompanyExists: 'هذه الشركة موجودة بالفعل.',
      companyAddedSuccess: 'تمت إضافة الشركة بنجاح.',
      companyDeletedSuccess: 'تم حذف الشركة من القائمة (السجلات التاريخية السابقة تبقى محفوظة).',
      currencyLabel: 'العملة',
      languageLabel: 'لغة الواجهة واتجاه العرض',
      dateFormatLabel: 'تنسيق عرض التاريخ',
      saveSettingsBtn: 'حفظ الإعدادات والأجور',
      settingsSaved: 'تم حفظ الإعدادات والأجور بنجاح.',
      backupSection: 'النسخ الاحتياطي واستعادة البيانات',
      autoSaveInfo: 'يتم حفظ جميع السجلات تلقائياً في قاعدة البيانات المحلية IndexedDB بعد كل عملية.',
      lastBackupLabel: 'آخر نسخة احتياطية',
      neverBackedUp: 'لم يتم تنزيل نسخة احتياطية بعد',
      reminderDaysLabel: 'تذكير بالنسخ الاحتياطي كل (أيام)',
      backupReminderAlert: 'مرّ وقت منذ آخر نسخة احتياطية. يُنصح بتنزيل ملف JSON لحماية سجلاتك.',
      restoreHint: 'اختر ملف JSON تم تصديره من هذا التطبيق لاستعادة سجلاتك.',
      restoreModeReplace: 'استبدال البيانات الحالية بالنسخة الاحتياطية',
      restoreModeMerge: 'دمج السجلات الجديدة فقط دون حذف الحالية',
      restoreSuccess: 'تمت استعادة البيانات بنجاح.',
      restoreInvalidJson: 'ملف غير صالح: تعذر قراءة صيغة JSON.',
      restoreInvalidStructure: 'بنية الملف غير متوافقة مع نسخة التطبيق الاحتياطية.',
      restoreInvalidRecord: 'يحتوي الملف على سجل غير صالح أو قيم غير صحيحة.',
      restoreDuplicateDate: 'يحتوي الملف على تواريخ مكررة.',
      backupDownloaded: 'تم تنزيل ملف النسخة الاحتياطية JSON بنجاح.',
      dangerSection: 'منطقة الخطر',
      dangerDesc: 'حذف جميع سجلات العمل والإعدادات من قاعدة البيانات المحلية نهائياً. لا يمكن التراجع عن هذه الخطوة.',
      wipeBtn: 'حذف جميع البيانات',
      wipeStep1Title: 'تأكيد حذف جميع البيانات',
      wipeStep1Body: 'سيتم حذف جميع السجلات المحفوظة نهائياً من الجهاز. للانتقال للخطوة الأخيرة، اكتب كلمة التأكيد أدناه.',
      wipeStep2Prompt: 'اكتب كلمة "حذف" للتأكيد النهائي:',
      wipeConfirmWord: 'حذف',
      wipeFinalBtn: 'نعم، احذف جميع البيانات نهائياً',
      wipeSuccess: 'تم حذف جميع البيانات وإعادة تهيئة التطبيق.',
      appSection: 'التطبيق والعمل دون إنترنت',
      appDesc: 'يعمل التطبيق بالكامل بدون إنترنت ويحفظ بياناتك محلياً على جهازك فقط.',
    },
  },
  de: {
    brandName: 'PaketTracker',
    nav: {
      dashboard: 'Übersicht',
      log: 'Tag erfassen',
      history: 'Verlauf',
      analytics: 'Statistik',
      settings: 'Einstellungen',
    },
    actions: {
      newDayCta: '+ Neuen Tag erfassen',
      save: 'Tag speichern',
      update: 'Änderungen speichern',
      cancel: 'Abbrechen',
      edit: 'Bearbeiten',
      delete: 'Löschen',
      confirmDelete: 'Endgültig löschen',
      close: 'Schließen',
      details: 'Details',
      reset: 'Zurücksetzen',
      exportCsv: 'CSV exportieren',
      exportJson: 'JSON exportieren',
      exportHtml: 'Offiziellen HTML-Bericht',
      printReport: 'Drucken / Als PDF speichern',
      downloadBackup: 'JSON-Backup herunterladen',
      restoreBackup: 'Backup wiederherstellen',
      installApp: 'App installieren',
      installIos: 'Auf iPhone / iPad installieren',
    },
    offline: {
      offlineBanner: 'Offline-Modus — Daten werden lokal gespeichert',
      iosGuideTitle: 'Auf iPhone / iPad installieren',
      iosGuideStep1: '1. Tippen Sie in Safari auf das Teilen-Symbol (Share).',
      iosGuideStep2: '2. Wählen Sie "Zum Home-Bildschirm".',
    },
    dashboard: {
      heroLabel: 'Gesamtverdienst seit Beginn',
      heroSubEmpty: 'Erfassen Sie Ihren ersten Arbeitstag, um Einkommen und Leistung zu verfolgen',
      heroSubActive: 'Berechnet aus erfolgreich zugestellten Paketen zum jeweiligen Tagessatz',
      todayEarnings: 'Verdienst heute',
      monthEarnings: 'Aktueller Monat',
      weekEarnings: 'Aktuelle Woche',
      yearEarnings: 'Aktuelles Jahr',
      vsYesterday: 'vs. gestern',
      vsLastWeek: 'vs. Vorwoche',
      vsLastMonth: 'vs. Vormonat',
      vsLastYear: 'vs. Vorjahr',
      noPriorData: 'Keine Vorperiode',
      newPeriod: 'Neu',
      operationalTitle: 'Leistungskennzahlen',
      totalDelivered: 'Zugestellte Pakete gesamt',
      totalReturned: 'Retouren gesamt',
      totalProcessed: 'Bearbeitete Sendungen gesamt',
      workDays: 'Arbeitstage',
      avgDeliveredPerDay: 'Ø zugestellte Pakete / Tag',
      avgDailyEarnings: 'Ø Tagesverdienst',
      avgRatePerParcel: 'Ø Vergütung pro Paket',
      highestDailyEarnings: 'Höchster Tagesverdienst',
      bestParcelsDay: 'Bester Tag (Paketanzahl)',
      lowestProductivityDay: 'Tag mit geringster Leistung',
      emptyTitle: 'Noch keine Arbeitstage erfasst',
      emptyBody: 'Die lokale Datenbank ist leer. Erfassen Sie Ihren ersten Arbeitstag, um Verdienst, Diagramme und Berichte zu sehen.',
      recentDays: 'Letzte Arbeitstage',
      viewAllHistory: 'Gesamten Verlauf anzeigen',
      parcelsUnit: 'Pakete',
      daysUnit: 'Tage',
      returnRateLabel: 'Retourenquote',
      companyAll: 'Alle Anbieter',
      companyBreakdownTitle: 'Leistung nach Paketdienst',
      companyShare: 'Anteil am Verdienst',
      recordsUnit: 'Einträge',
      highlightsTitle: 'Bestwerte & Extremwerte',
    },
    logForm: {
      createTitle: 'Neuen Arbeitstag erfassen',
      editTitle: 'Arbeitstag bearbeiten',
      subtitle: 'Schnelle Eingabe mit sofortiger Verdienstberechnung',
      dateLabel: 'Arbeitstag (Datum)',
      companyLabel: 'Paketanbieter / Unternehmen',
      deliveredLabel: 'Erfolgreich zugestellte Pakete',
      returnedLabel: 'Retouren / Rücksendungen',
      rateLabel: 'Vergütung pro Paket',
      notesLabel: 'Optionale Notizen',
      notesPlaceholder: 'z. B. Innenstadt-Tour, schwere Pakete, hohes Aufkommen...',
      rateHintLast: 'Zuletzt gespeicherter Satz wurde automatisch übernommen (pro Tag anpassbar)',
      rateHintDefault: 'Standardsatz aus den Einstellungen übernommen (pro Tag anpassbar)',
      previewTitle: 'Live-Berechnung vor dem Speichern',
      previewEarnings: 'Voraussichtlicher Verdienst',
      previewProcessed: 'Bearbeitete Sendungen gesamt',
      previewReturnRate: 'Retourenquote',
      previewFormulaNote: 'Vergütung basiert nur auf zugestellten Paketen (Zugestellt × Satz)',
      duplicateWarningTitle: 'Eintrag für Datum & Anbieter vorhanden',
      duplicateWarningBody: 'Für dieses Datum und diesen Paketanbieter existiert bereits ein Eintrag. Sie können den bestehenden Eintrag direkt bearbeiten oder ein anderes Datum/Unternehmen wählen.',
      switchToEditBtn: 'Bestehenden Tag bearbeiten',
      errInvalidDate: 'Bitte geben Sie ein gültiges Datum ein.',
      errNegativeNumber: 'Werte dürfen nicht negativ sein.',
      errZeroParcels: 'Ein Arbeitstag muss mindestens ein zugestelltes oder retourniertes Paket enthalten.',
      savedSuccess: 'Arbeitstag erfolgreich lokal gespeichert.',
      updatedSuccess: 'Arbeitstag aktualisiert und alle Statistiken neu berechnet.',
    },
    history: {
      title: 'Verlauf der Arbeitstage',
      subtitle: 'Alle gespeicherten Einträge durchsuchen, filtern und bearbeiten',
      searchPlaceholder: 'Nach Datum (z. B. 13.12.2026) oder Notiz suchen...',
      monthAll: 'Alle Monate',
      yearAll: 'Alle Jahre',
      companyAll: 'Alle Anbieter',
      sortNewest: 'Neueste zuerst',
      sortOldest: 'Älteste zuerst',
      colDate: 'Datum',
      colCompany: 'Anbieter',
      colDelivered: 'Zugestellt',
      colReturned: 'Retouren',
      colRate: 'Satz',
      colEarnings: 'Verdienst',
      colNotes: 'Notizen',
      colActions: 'Aktionen',
      emptyTitle: 'Noch keine Einträge im Verlauf',
      emptyFiltered: 'Keine Arbeitstage entsprechen den aktuellen Filterkriterien.',
      deleteTitle: 'Eintrag löschen',
      deleteMessage: 'Möchten Sie den Arbeitstag wirklich löschen:',
      deletedSuccess: 'Eintrag gelöscht und Statistiken aktualisiert.',
      detailsTitle: 'Tagesdetails',
      processedItems: 'Bearbeitete Sendungen',
      returnShare: 'Retourenanteil',
      noNotes: 'Keine Notizen',
      showingCount: 'Angezeigte Einträge',
    },
    analytics: {
      tabCharts: 'Diagramme & Analyse',
      tabReports: 'Berichte & Export',
      chartsTitle: 'Verdienst- und Leistungsanalyse',
      granularityDaily: 'Täglich',
      granularityWeekly: 'Wöchentlich',
      granularityMonthly: 'Monatlich',
      granularityYearly: 'Jährlich',
      fromDate: 'Von Datum',
      toDate: 'Bis Datum',
      clearRange: 'Zeitraum zurücksetzen',
      earningsChartTitle: 'Verdienstverlauf',
      parcelsChartTitle: 'Zugestellte Pakete vs. Retouren',
      deliveredSeries: 'Zugestellt',
      returnedSeries: 'Retouren',
      earningsSeries: 'Verdienst',
      periodEarningsComp: 'Verdienstvergleich (letzte Periode)',
      periodParcelsComp: 'Paketvergleich (letzte Periode)',
      productivityTrend: 'Produktivitätstrend',
      avgPeriodEarnings: 'Ø Verdienst pro Zeitraum',
      bestPeriod: 'Bester Zeitraum',
      worstPeriod: 'Schwächster Zeitraum',
      returnRatio: 'Retourenanteil gesamt',
      insufficientComparison: 'Mindestens 2 Zeiträume nötig',
      emptyCharts: 'Erfassen Sie Arbeitstage, um interaktive Diagramme anzuzeigen.',
      reportsTitle: 'Berichte & Export',
      scopeDaily: 'Tagesbericht',
      scopeWeekly: 'Wochenbericht',
      scopeMonthly: 'Monatsbericht',
      scopeYearly: 'Jahresbericht',
      scopeCustom: 'Benutzerdefiniert',
      selectDate: 'Datum wählen',
      selectMonth: 'Monat',
      selectYear: 'Jahr',
      reportPeriodLabel: 'Berichtszeitraum',
      reportWorkDays: 'Arbeitstage',
      reportDelivered: 'Zugestellte Pakete',
      reportReturned: 'Retouren',
      reportEarnings: 'Gesamtverdienst',
      reportAvgEarnings: 'Ø Tagesverdienst',
      reportAvgParcels: 'Ø Pakete pro Tag',
      reportBestIncomeDay: 'Einkommensstärkster Tag',
      reportBestProdDay: 'Produktivster Tag',
      reportEmpty: 'Keine Arbeitstage in diesem Berichtszeitraum vorhanden.',
      officialStatementBadge: 'Offizielle Paket- und Verdienstabrechnung',
      documentTitleLabel: 'Offizieller Berichtstitel',
      defaultDocumentTitle: 'Leistungs- und Verdienstabrechnung',
      personNameLabel: 'Name der Person / Fahrer',
      personNamePlaceholder: 'Name für den offiziellen Bericht',
      unspecifiedPerson: 'Nicht angegeben',
      referenceLabel: 'Beleg-Nr.',
      issueDateLabel: 'Ausstellungsdatum',
      companyScopeLabel: 'Anbieterumfang',
      currencyLabel: 'Währung',
      customizeExportTitle: 'Flexible Export- und Berichtsoptionen',
      toggleSummary: 'Finanz-Zusammenfassung',
      toggleCompanyBreakdown: 'Aufschlüsselung nach Anbieter',
      toggleDailyTable: 'Detaillierte Tagestabelle',
      toggleNotes: 'Notizspalte einschließen',
      toggleSignature: 'Unterschriftsfeld anzeigen',
      companyBreakdownTitle: 'Leistungsübersicht nach Paketanbieter',
      shareLabel: 'Anteil %',
      signaturePersonLabel: 'Name & Unterschrift',
      signatureDateLabel: 'Datum & Freigabe',
      signatureNote: 'Elektronisch erstellt über den lokalen PaketTracker — alle Beträge gemäß erfasster Tagesdaten.',
    },
    settings: {
      title: 'Einstellungen & Backup',
      subtitle: 'Persönliche Angaben, Anbieter-Vergütungen und lokale Datensicherung verwalten',
      generalSection: 'Persönliche Daten & Allgemeine Einstellungen',
      driverNameLabel: 'Name der Person / Fahrer',
      driverNamePlaceholder: 'z. B. Max Mustermann',
      driverNameHint: 'Erscheint automatisch im Kopf offizieller Berichte und Exporte.',
      defaultRateLabel: 'Paketvergütung',
      defaultRateHint: 'Gilt nur für zukünftige Einträge je Unternehmen und ändert niemals frühere Arbeitstage.',
      defaultCompanyLabel: 'Standard-Paketanbieter',
      companiesSection: 'Unternehmen & separate Paketvergütung',
      companiesDesc: 'Vergütung pro Unternehmen separat anpassen, neue Unternehmen hinzufügen oder entfernen.',
      companyNameCol: 'Unternehmen',
      companyRateCol: 'Vergütung pro Paket',
      addCompanyPlaceholder: 'Neuer Anbieter (z. B. DHL oder DPD)',
      addCompanyBtn: 'Hinzufügen',
      deleteCompanyBtn: 'Unternehmen löschen',
      lastCompanyHint: 'Mindestens ein Unternehmen muss aktiv bleiben.',
      errCompanyEmpty: 'Bitte geben Sie einen Unternehmensnamen ein.',
      errCompanyExists: 'Dieses Unternehmen existiert bereits.',
      companyAddedSuccess: 'Unternehmen erfolgreich hinzugefügt.',
      companyDeletedSuccess: 'Unternehmen entfernt (frühere Verlaufsdaten bleiben erhalten).',
      currencyLabel: 'Währung',
      languageLabel: 'Sprache & Textrichtung',
      dateFormatLabel: 'Datumsformat',
      saveSettingsBtn: 'Einstellungen & Vergütungen speichern',
      settingsSaved: 'Einstellungen und Vergütungen gespeichert.',
      backupSection: 'Datensicherung & Wiederherstellung',
      autoSaveInfo: 'Alle Änderungen werden automatisch nach jeder Aktion lokal in IndexedDB gespeichert.',
      lastBackupLabel: 'Letztes Backup',
      neverBackedUp: 'Noch kein Backup erstellt',
      reminderDaysLabel: 'Backup-Erinnerung alle (Tage)',
      backupReminderAlert: 'Ihr letztes Backup liegt schon länger zurück. Laden Sie regelmäßig eine JSON-Sicherung herunter.',
      restoreHint: 'Wählen Sie eine zuvor exportierte JSON-Sicherungsdatei aus.',
      restoreModeReplace: 'Aktuelle Daten durch Backup ersetzen',
      restoreModeMerge: 'Nur neue Tage hinzufügen (bestehende behalten)',
      restoreSuccess: 'Daten erfolgreich wiederhergestellt.',
      restoreInvalidJson: 'Ungültige Datei: Kein gültiges JSON-Format.',
      restoreInvalidStructure: 'Dateistruktur entspricht nicht dem PaketTracker-Backup-Format.',
      restoreInvalidRecord: 'Die Datei enthält ungültige Datensätze oder negative Werte.',
      restoreDuplicateDate: 'Die Sicherungsdatei enthält doppelte Datumseinträge.',
      backupDownloaded: 'JSON-Backup erfolgreich heruntergeladen.',
      dangerSection: 'Gefahrenbereich',
      dangerDesc: 'Alle gespeicherten Arbeitstage und Einstellungen unwiderruflich aus der lokalen Datenbank löschen.',
      wipeBtn: 'Alle Daten löschen',
      wipeStep1Title: 'Alle Daten löschen?',
      wipeStep1Body: 'Alle erfassten Arbeitstage werden dauerhaft entfernt. Geben Sie zur Bestätigung das Wort unten ein.',
      wipeStep2Prompt: 'Geben Sie "LÖSCHEN" zur endgültigen Bestätigung ein:',
      wipeConfirmWord: 'LÖSCHEN',
      wipeFinalBtn: 'Ja, alle Daten endgültig löschen',
      wipeSuccess: 'Alle Daten wurden gelöscht.',
      appSection: 'Offline & App-Installation',
      appDesc: 'Funktioniert vollständig offline und speichert alle Daten ausschließlich lokal auf Ihrem Gerät.',
    },
  },
};
