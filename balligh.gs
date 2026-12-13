// منظومة «بلِّغ» – Google Apps Script
// ملاحظة: حصة البريد في حساب Google المجاني نحو 100 مستلم يومياً، وأعلى في حسابات Workspace المؤسسية.
const CFG = {
  SCHOOL: 'متوسطة عكاظ',
  AGENT: 'agent@school.example',          // وكيل الشؤون المدرسية
  MAINT: 'maintenance@school.example',    // مسؤول الصيانة
  PRINCIPAL: 'principal@school.example',  // قائد المدرسة
  LOCS: ['فصل 1/1','فصل 1/2','فصل 2/1','فصل 2/2','فصل 3/1','فصل 3/2',
         'معمل العلوم','معمل الحاسب','مصادر التعلم','دورات المياه','المقصف','الملعب'],
  TYPES: ['تكييف','كهرباء وإنارة','سباكة ومياه','أثاث','أجهزة تقنية وعرض','أبواب ونوافذ'],
  PHOTO_ITEM: 'صورة العطل'  // سؤال «تحميل ملف» يُضاف يدوياً من واجهة Forms (لا تدعمه الشيفرة)
};
const HEAD = ['الرقم','الوقت','الموقع','النوع','التأثير','الوصف','الأولوية','المهلة','الحالة','ملاحظة الفني','مرات التكرار'];

function setup() {
  const ss = SpreadsheetApp.create('منظومة بلِّغ – ' + CFG.SCHOOL);
  const sh = ss.getActiveSheet().setName('البلاغات');
  sh.appendRow(HEAD); sh.setFrozenRows(1); sh.setRightToLeft(true);

  const form = FormApp.create('بلاغ عطل – ' + CFG.SCHOOL);
  const locItem = form.addListItem().setTitle('الموقع').setChoiceValues(CFG.LOCS).setRequired(true);
  form.addListItem().setTitle('نوع العطل').setChoiceValues(CFG.TYPES).setRequired(true);
  form.addMultipleChoiceItem().setTitle('التأثير')
      .setChoiceValues(['يهدد السلامة','يعطّل التعلم','بسيط']).setRequired(true);
  form.addParagraphTextItem().setTitle('وصف العطل').setRequired(true);

  // رابط معبأ مسبقاً لكل موقع: يُحوَّل كل رابط إلى باركود QR ويُلصق في موقعه
  const links = ss.insertSheet('روابط الباركود');
  links.appendRow(['الموقع', 'الرابط المعبأ مسبقاً']); links.setFrozenRows(1); links.setRightToLeft(true);
  CFG.LOCS.forEach(loc => {
    const url = form.createResponse().withItemResponse(locItem.createResponse(loc)).toPrefilledUrl();
    links.appendRow([loc, url]);
  });

  const p = PropertiesService.getScriptProperties();
  p.setProperty('SS', ss.getId());
  p.setProperty('NEXT', '101');   // أول بلاغ = 101
  ScriptApp.newTrigger('onReport').forForm(form).onFormSubmit().create();
  ScriptApp.newTrigger('checkOverdue').timeBased().everyDays(1).atHour(7).create();
  Logger.log('رابط النموذج: ' + form.getPublishedUrl());
  Logger.log('رابط الجدول (وفيه ورقة روابط الباركود): ' + ss.getUrl());
}

function sheet_() {
  const id = PropertiesService.getScriptProperties().getProperty('SS');
  return SpreadsheetApp.openById(id).getSheetByName('البلاغات');
}

function onReport(e) {
  const r = {};
  e.response.getItemResponses().forEach(i => r[i.getItem().getTitle()] = i.getResponse());
  const imp = r['التأثير'];
  const pr = imp === 'يهدد السلامة' ? ['عاجل', 1] : imp === 'يعطّل التعلم' ? ['متوسط', 3] : ['عادي', 7];

  // القفل يمنع بلاغين متزامنين من أخذ الرقم نفسه
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  let no, repeats;
  const now = new Date(), due = new Date(now.getTime() + pr[1] * 864e5);
  try {
    const props = PropertiesService.getScriptProperties();
    no = Number(props.getProperty('NEXT') || 101);
    props.setProperty('NEXT', String(no + 1));
    const sh = sheet_();
    repeats = sh.getDataRange().getValues()
        .filter(x => x[2] === r['الموقع'] && x[3] === r['نوع العطل']).length;
    sh.appendRow([no, now, r['الموقع'], r['نوع العطل'], imp, r['وصف العطل'], pr[0], due, 'جديد', '', repeats]);
  } finally {
    lock.releaseLock();
  }

  const to = [CFG.AGENT, CFG.MAINT];
  if (pr[0] === 'عاجل') to.push(CFG.PRINCIPAL);
  let body = 'بلاغ جديد #' + no + '\nالموقع: ' + r['الموقع'] + '\nالنوع: ' + r['نوع العطل'] +
             '\nالوصف: ' + r['وصف العطل'] + '\nالأولوية: ' + pr[0] + ' (المهلة ' + pr[1] + ' يوم)';
  const photo = r[CFG.PHOTO_ITEM];
  if (photo && photo.length) body += '\nالصورة: https://drive.google.com/open?id=' + photo[0];
  if (repeats > 0) body += '\nتنبيه: هذا العطل سُجّل ' + repeats + ' مرة سابقاً في الموقع نفسه.';
  MailApp.sendEmail(to.join(','), '[' + pr[0] + '] بلاغ #' + no + ' – ' + r['الموقع'], body);
}

function checkOverdue() {
  const now = new Date();
  const late = sheet_().getDataRange().getValues().slice(1)
      .filter(x => x[8] !== 'مغلق' && new Date(x[7]) < now);
  if (!late.length) return;
  const list = late.map(x => '#' + x[0] + ' ' + x[2] + ' – ' + x[3] + ' (' + x[6] + ')').join('\n');
  MailApp.sendEmail(CFG.PRINCIPAL, late.length + ' بلاغات تجاوزت مهلتها', 'بلاغات تحتاج تصعيداً:\n' + list);
}
