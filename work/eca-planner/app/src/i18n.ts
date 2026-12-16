import type { Locale } from './types';

const en = {
  appTitle: 'ECA Planner',
  subtitle: 'Term 1 · 2026–2027',
  unofficial: 'Unofficial family planning helper',
  bookingOnly: 'This planner does not book activities or check availability. Complete every booking in the official Parent Portal.',
  parentPortal: 'Open Parent Portal',
  bookingDates: 'Important dates',
  bookingWindow: 'Parent booking windows: 25 August – 3 September',
  ecaStarts: 'All ECAs begin 7 September',
  invoiceNote: 'Invoice dates differ across school notices. Confirm fee-paid choices and deadlines in the Parent Portal.',
  children: 'Your children',
  addChild: 'Add child',
  edit: 'Edit',
  remove: 'Remove',
  childName: 'Name or nickname (optional)',
  nicknamePlaceholder: 'For example, Kira',
  campus: 'Campus',
  grade: 'Class',
  specialPrograms: 'School-assigned programmes',
  save: 'Save',
  cancel: 'Cancel',
  deleteConfirm: 'Remove this child and their saved choices?',
  unnamedChild: 'My child',
  planner: 'Activity planner',
  summary: 'Family summary',
  activities: 'activities',
  noActivities: 'No activities match these filters.',
  selected: 'selected',
  filters: 'Filters',
  search: 'Search',
  searchPlaceholder: 'Activity, teacher or location',
  time: 'Time',
  all: 'All',
  early: 'Early',
  standard: 'After school',
  extended: 'Extended',
  weekend: 'Saturday',
  categories: 'Programme',
  headstart: 'HeadStart',
  paid: 'Fee-paid',
  external: 'External',
  academy: 'Academies',
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  free: 'Free',
  extra: 'Extra HeadStart',
  paidActivities: 'Paid activities',
  total: 'Total',
  freeAllowance: 'included HeadStart ECAs',
  included: 'Included',
  tbc: 'TBC',
  offCampus: 'Off campus',
  inviteOnly: 'Invitation / trial',
  conflictTitle: 'Schedule conflict',
  conflictBody: 'This activity overlaps with an existing choice.',
  replace: 'Replace conflicting choice',
  keepCurrent: 'Keep current schedule',
  back: 'Back',
  openPlanner: 'Choose activities',
  share: 'Share',
  print: 'Print',
  download: 'Download PNG',
  reset: 'Clear local data',
  resetConfirm: 'Clear every child and activity saved on this device?',
  privacyTitle: 'Private by design',
  privacyBody: 'Names and choices stay in this browser. Nothing is uploaded to us.',
  dataUpdated: 'Catalogue snapshot',
  dataSource: 'School source',
  support: 'Say thanks',
  noSelection: 'No activities selected yet.',
  chooseActivities: 'Start planning',
  perTerm: 'Term 1 fee',
  quotaExplanation: 'The first two eligible HeadStart ECAs are included. Each additional one is 5,000 THB.',
  unavailable: 'Schedule unavailable',
  location: 'Location',
  teacher: 'Teacher / coach',
  capacity: 'Group size',
  clearFilters: 'Clear filters',
  totalChildren: 'Children',
  language: 'Language',
  otherWorlds: 'Other worlds',
  booster: 'Boosters',
  boosterHelp: 'Assigned academic support; counts toward the two included ECAs.',
  vapp: 'VAPP',
  vappHelp: 'Invitation-only extension programme; does not use the included allowance.',
  aen: 'AEN',
  aenHelp: 'Additional educational support assigned by school.',
  eal: 'EAL',
  ealHelp: 'English as an Additional Language assigned by school.',
  selectionSaved: 'Your choices are saved on this device.',
  catalogUpdateTitle: 'The school updated the ECA catalogue',
  catalogUpdateBody: 'Updated {date}: {added} activities added, {restored} returned, {retired} no longer listed and {changed} updated, including {schedules} schedule and {fees} fee changes. Please review your family summary before booking.',
  reviewSummary: 'Review family summary',
  understood: 'Got it',
  needsReview: 'Needs review',
  reviewChangesBody: 'Some saved choices changed or are no longer available in the latest school catalogue.',
  retiredActivity: 'No longer listed by the school',
  restoredActivity: 'Listed by the school again; please review the updated activity',
  invalidActivitySource: 'The current school row contains an error',
  unknownActivity: 'Previously selected activity',
  noLongerEligible: 'No longer listed for this class',
  activityUnavailable: 'The latest schedule is unavailable',
  scheduleChanged: 'Schedule changed',
  feeChanged: 'Fee changed',
  gradesChanged: 'Eligible classes changed',
  programTypeChanged: 'Programme type or included allowance changed',
  titleChanged: 'Activity name changed',
  newConflict: 'The updated schedule creates a conflict',
  removeFromPlan: 'Remove from plan',
  findReplacement: 'Find a replacement',
  markReviewed: 'Changes reviewed',
  changesReviewed: 'The catalogue changes were marked as reviewed.',
} as const;

type TranslationKey = keyof typeof en;
type Dictionary = Record<TranslationKey, string>;

const ru: Dictionary = {
  appTitle: 'Выбор ECA', subtitle: 'Триместр 1 · 2026–2027', unofficial: 'Неофициальный семейный планировщик',
  bookingOnly: 'Планировщик не бронирует занятия и не проверяет места. Все записи оформляются в официальном Parent Portal.', parentPortal: 'Открыть Parent Portal',
  bookingDates: 'Важные даты', bookingWindow: 'Окна бронирования: 25 августа — 3 сентября', ecaStarts: 'Все ECA начинаются 7 сентября',
  invoiceNote: 'В уведомлениях школы даты счетов различаются. Проверьте платные занятия и сроки в Parent Portal.', children: 'Ваши дети', addChild: 'Добавить ребёнка',
  edit: 'Изменить', remove: 'Удалить', childName: 'Имя или прозвище (необязательно)', nicknamePlaceholder: 'Например, Кира', campus: 'Кампус', grade: 'Класс',
  specialPrograms: 'Назначенные школой программы', save: 'Сохранить', cancel: 'Отмена', deleteConfirm: 'Удалить ребёнка и сохранённый выбор?', unnamedChild: 'Мой ребёнок',
  planner: 'Планировщик занятий', summary: 'Сводка семьи', activities: 'занятий', noActivities: 'По этим фильтрам ничего не найдено.', selected: 'выбрано', filters: 'Фильтры',
  search: 'Поиск', searchPlaceholder: 'Занятие, преподаватель или место', time: 'Время', all: 'Все', early: 'Ранние', standard: 'После школы', extended: 'Продлённые', weekend: 'Суббота',
  categories: 'Программа', headstart: 'HeadStart', paid: 'Платные', external: 'Внешние', academy: 'Академии', monday: 'Понедельник', tuesday: 'Вторник', wednesday: 'Среда',
  thursday: 'Четверг', friday: 'Пятница', saturday: 'Суббота', free: 'Бесплатно', extra: 'Доп. HeadStart', paidActivities: 'Платные занятия', total: 'Итого',
  freeAllowance: 'включённых HeadStart ECA', included: 'Включено', tbc: 'Уточняется', offCampus: 'Вне кампуса', inviteOnly: 'По приглашению / отбору', conflictTitle: 'Конфликт расписания',
  conflictBody: 'Это занятие пересекается с уже выбранным.', replace: 'Заменить конфликтующее', keepCurrent: 'Оставить текущее', back: 'Назад', openPlanner: 'Выбрать занятия',
  share: 'Поделиться', print: 'Печать', download: 'Скачать PNG', reset: 'Очистить локальные данные', resetConfirm: 'Удалить всех детей и выборы с этого устройства?',
  privacyTitle: 'Приватность по умолчанию', privacyBody: 'Имена и выборы остаются в этом браузере. Мы ничего не загружаем.', dataUpdated: 'Снимок каталога', dataSource: 'Источник школы',
  support: 'Сказать спасибо', noSelection: 'Занятия пока не выбраны.', chooseActivities: 'Начать планирование', perTerm: 'Цена за триместр 1',
  quotaExplanation: 'Первые два подходящих HeadStart ECA включены. Каждое следующее стоит 5 000 THB.', unavailable: 'Расписание недоступно', location: 'Место', teacher: 'Преподаватель / тренер',
  capacity: 'Размер группы', clearFilters: 'Сбросить фильтры', totalChildren: 'Детей', language: 'Язык', otherWorlds: 'Другие миры', booster: 'Boosters', boosterHelp: 'Назначенная учебная поддержка; входит в лимит двух ECA.',
  vapp: 'VAPP', vappHelp: 'Программа по приглашению; не расходует бесплатный лимит.', aen: 'AEN', aenHelp: 'Дополнительная поддержка, назначенная школой.', eal: 'EAL',
  ealHelp: 'English as an Additional Language, назначается школой.', selectionSaved: 'Выбор сохранён на этом устройстве.',
  catalogUpdateTitle: 'Школа обновила каталог ECA', catalogUpdateBody: 'Обновлено {date} Новые занятия: {added}; вернулись в каталог: {restored}; больше не указаны: {retired}; обновлены: {changed}. Изменения расписания: {schedules}, стоимости: {fees}. Перед бронированием перепроверьте семейную сводку.',
  reviewSummary: 'Проверить семейную сводку', understood: 'Ознакомился', needsReview: 'Нужно проверить', reviewChangesBody: 'Некоторые сохранённые занятия изменились или больше недоступны в свежем каталоге школы.', retiredActivity: 'Больше не указано школой', restoredActivity: 'Снова указано школой — перепроверьте обновлённое занятие', invalidActivitySource: 'В текущей строке школы содержится ошибка', unknownActivity: 'Ранее выбранное занятие', noLongerEligible: 'Больше не указано для этого класса', activityUnavailable: 'Актуальное расписание недоступно',
  scheduleChanged: 'Расписание изменилось', feeChanged: 'Стоимость изменилась', gradesChanged: 'Доступные классы изменились', programTypeChanged: 'Изменился тип программы или бесплатный лимит', titleChanged: 'Название занятия изменилось', newConflict: 'Обновлённое расписание создаёт конфликт', removeFromPlan: 'Удалить из плана', findReplacement: 'Подобрать замену', markReviewed: 'Изменения проверены', changesReviewed: 'Изменения каталога отмечены как проверенные.',
};

const zh: Dictionary = {
  appTitle: 'ECA 选择器', subtitle: '第一学期 · 2026–2027', unofficial: '非官方家庭规划工具', bookingOnly: '本工具不预订活动或查询名额。所有报名请在官方家长门户完成。', parentPortal: '打开家长门户',
  bookingDates: '重要日期', bookingWindow: '家长报名时间：8月25日至9月3日', ecaStarts: '所有 ECA 于9月7日开始', invoiceNote: '学校通知中的账单日期不一致，请在家长门户确认付费活动和截止日期。',
  children: '您的孩子', addChild: '添加孩子', edit: '编辑', remove: '删除', childName: '姓名或昵称（可选）', nicknamePlaceholder: '例如 Kira', campus: '校区', grade: '年级', specialPrograms: '学校安排的课程',
  save: '保存', cancel: '取消', deleteConfirm: '删除此孩子及已保存的选择？', unnamedChild: '我的孩子', planner: '活动规划', summary: '家庭汇总', activities: '项活动', noActivities: '没有符合筛选条件的活动。',
  selected: '已选择', filters: '筛选', search: '搜索', searchPlaceholder: '活动、教师或地点', time: '时间', all: '全部', early: '较早', standard: '放学后', extended: '延长', weekend: '周六',
  categories: '项目', headstart: 'HeadStart', paid: '付费', external: '外部机构', academy: '学院', monday: '周一', tuesday: '周二', wednesday: '周三', thursday: '周四', friday: '周五', saturday: '周六',
  free: '免费', extra: '额外 HeadStart', paidActivities: '付费活动', total: '总计', freeAllowance: '项包含的 HeadStart ECA', included: '已包含', tbc: '待确认', offCampus: '校外', inviteOnly: '邀请 / 选拔',
  conflictTitle: '时间冲突', conflictBody: '此活动与已选择的活动重叠。', replace: '替换冲突活动', keepCurrent: '保留当前安排', back: '返回', openPlanner: '选择活动', share: '分享', print: '打印', download: '下载 PNG',
  reset: '清除本地数据', resetConfirm: '清除此设备上保存的所有孩子和活动？', privacyTitle: '隐私优先', privacyBody: '姓名和选择仅保存在此浏览器中，我们不会上传。', dataUpdated: '目录快照', dataSource: '学校来源',
  support: '说声谢谢', noSelection: '尚未选择活动。', chooseActivities: '开始规划', perTerm: '第一学期费用', quotaExplanation: '前两项符合条件的 HeadStart ECA 已包含，每增加一项收费 5,000 THB。',
  unavailable: '时间待确认', location: '地点', teacher: '教师 / 教练', capacity: '小组人数', clearFilters: '清除筛选', totalChildren: '孩子', language: '语言', otherWorlds: '其他世界', booster: '辅导课程', boosterHelp: '学校安排的学业支持，占用两项包含名额。',
  vapp: 'VAPP', vappHelp: '邀请制拓展课程，不占用包含名额。', aen: 'AEN', aenHelp: '学校安排的额外教育支持。', eal: 'EAL', ealHelp: '学校安排的英语附加语言课程。', selectionSaved: '选择已保存在此设备上。',
  catalogUpdateTitle: '学校更新了 ECA 目录', catalogUpdateBody: '更新于 {date}：新增 {added} 项，{restored} 项重新列出，{retired} 项不再列出，{changed} 项已更新，其中包括 {schedules} 项时间调整和 {fees} 项费用调整。报名前请检查家庭汇总。', reviewSummary: '检查家庭汇总', understood: '知道了', needsReview: '需要检查', reviewChangesBody: '部分已保存的选择在最新学校目录中发生变化或已不可用。',
  retiredActivity: '学校已不再列出', restoredActivity: '学校重新列出了此活动，请检查更新内容', invalidActivitySource: '学校当前数据行存在错误', unknownActivity: '之前选择的活动', noLongerEligible: '该年级已不再适用', activityUnavailable: '最新时间表不可用', scheduleChanged: '时间已更改', feeChanged: '费用已更改', gradesChanged: '适用年级已更改', programTypeChanged: '项目类型或免费名额规则已更改', titleChanged: '活动名称已更改', newConflict: '更新后的时间表产生冲突', removeFromPlan: '从计划中移除', findReplacement: '寻找替代活动', markReviewed: '已检查更改', changesReviewed: '目录更改已标记为已检查。',
};

const fr: Dictionary = {
  appTitle: 'Sélecteur ECA', subtitle: 'Trimestre 1 · 2026–2027', unofficial: 'Outil familial non officiel', bookingOnly: 'Ce planificateur ne réserve pas les activités et ne vérifie pas les places. Toute inscription se fait sur le portail officiel.', parentPortal: 'Ouvrir le portail parents',
  bookingDates: 'Dates importantes', bookingWindow: 'Inscriptions parents : du 25 août au 3 septembre', ecaStarts: 'Début de tous les ECA le 7 septembre', invoiceNote: 'Les dates de facturation diffèrent selon les avis. Vérifiez les activités payantes et les délais sur le portail.',
  children: 'Vos enfants', addChild: 'Ajouter un enfant', edit: 'Modifier', remove: 'Supprimer', childName: 'Prénom ou surnom (facultatif)', nicknamePlaceholder: 'Par exemple, Kira', campus: 'Campus', grade: 'Classe', specialPrograms: 'Programmes attribués par l’école',
  save: 'Enregistrer', cancel: 'Annuler', deleteConfirm: 'Supprimer cet enfant et ses choix ?', unnamedChild: 'Mon enfant', planner: 'Planificateur d’activités', summary: 'Récapitulatif familial', activities: 'activités', noActivities: 'Aucune activité ne correspond aux filtres.',
  selected: 'sélectionnées', filters: 'Filtres', search: 'Rechercher', searchPlaceholder: 'Activité, enseignant ou lieu', time: 'Horaire', all: 'Tout', early: 'Tôt', standard: 'Après l’école', extended: 'Prolongé', weekend: 'Samedi', categories: 'Programme',
  headstart: 'HeadStart', paid: 'Payant', external: 'Externe', academy: 'Académies', monday: 'Lundi', tuesday: 'Mardi', wednesday: 'Mercredi', thursday: 'Jeudi', friday: 'Vendredi', saturday: 'Samedi', free: 'Gratuit', extra: 'HeadStart en plus',
  paidActivities: 'Activités payantes', total: 'Total', freeAllowance: 'ECA HeadStart inclus', included: 'Inclus', tbc: 'À confirmer', offCampus: 'Hors campus', inviteOnly: 'Invitation / sélection', conflictTitle: 'Conflit d’horaire', conflictBody: 'Cette activité chevauche un choix existant.',
  replace: 'Remplacer le choix en conflit', keepCurrent: 'Garder le planning actuel', back: 'Retour', openPlanner: 'Choisir les activités', share: 'Partager', print: 'Imprimer', download: 'Télécharger le PNG', reset: 'Effacer les données locales', resetConfirm: 'Effacer tous les enfants et choix de cet appareil ?',
  privacyTitle: 'Privé par conception', privacyBody: 'Les noms et choix restent dans ce navigateur. Rien ne nous est envoyé.', dataUpdated: 'Instantané du catalogue', dataSource: 'Source de l’école', support: 'Dire merci', noSelection: 'Aucune activité sélectionnée.', chooseActivities: 'Commencer', perTerm: 'Tarif du trimestre 1',
  quotaExplanation: 'Les deux premiers ECA HeadStart admissibles sont inclus. Chaque ECA supplémentaire coûte 5 000 THB.', unavailable: 'Horaire indisponible', location: 'Lieu', teacher: 'Enseignant / coach', capacity: 'Taille du groupe', clearFilters: 'Effacer les filtres', totalChildren: 'Enfants', language: 'Langue', otherWorlds: 'Autres mondes',
  booster: 'Boosters', boosterHelp: 'Soutien scolaire attribué ; compte dans les deux ECA inclus.', vapp: 'VAPP', vappHelp: 'Programme sur invitation ; ne réduit pas le quota inclus.', aen: 'AEN', aenHelp: 'Soutien éducatif supplémentaire attribué par l’école.', eal: 'EAL', ealHelp: 'Anglais langue supplémentaire attribué par l’école.', selectionSaved: 'Vos choix sont enregistrés sur cet appareil.',
  catalogUpdateTitle: 'L’école a mis à jour le catalogue ECA', catalogUpdateBody: 'Mis à jour le {date} : {added} activités ajoutées, {restored} sont revenues, {retired} ne sont plus proposées et {changed} ont été modifiées, dont {schedules} horaires et {fees} tarifs. Vérifiez votre récapitulatif familial avant de réserver.', reviewSummary: 'Vérifier le récapitulatif', understood: 'Compris', needsReview: 'À vérifier', reviewChangesBody: 'Certains choix enregistrés ont changé ou ne sont plus disponibles dans le dernier catalogue.',
  retiredActivity: 'N’est plus proposé par l’école', restoredActivity: 'De nouveau proposé par l’école ; vérifiez l’activité mise à jour', invalidActivitySource: 'La ligne actuelle de l’école contient une erreur', unknownActivity: 'Activité choisie précédemment', noLongerEligible: 'N’est plus proposé pour cette classe', activityUnavailable: 'Le nouvel horaire est indisponible', scheduleChanged: 'Horaire modifié', feeChanged: 'Tarif modifié', gradesChanged: 'Classes admissibles modifiées', programTypeChanged: 'Type de programme ou quota inclus modifié', titleChanged: 'Nom de l’activité modifié', newConflict: 'Le nouvel horaire crée un conflit', removeFromPlan: 'Retirer du planning', findReplacement: 'Trouver un remplacement', markReviewed: 'Modifications vérifiées', changesReviewed: 'Les modifications du catalogue ont été vérifiées.',
};

const th: Dictionary = {
  appTitle: 'ตัวเลือก ECA', subtitle: 'ภาคเรียนที่ 1 · 2026–2027', unofficial: 'เครื่องมือวางแผนครอบครัวอย่างไม่เป็นทางการ', bookingOnly: 'เครื่องมือนี้ไม่จองกิจกรรมหรือตรวจสอบที่ว่าง โปรดจองผ่าน Parent Portal อย่างเป็นทางการ', parentPortal: 'เปิด Parent Portal',
  bookingDates: 'วันสำคัญ', bookingWindow: 'ช่วงเวลาจองสำหรับผู้ปกครอง: 25 สิงหาคม – 3 กันยายน', ecaStarts: 'ECA ทั้งหมดเริ่ม 7 กันยายน', invoiceNote: 'วันที่ออกใบแจ้งหนี้ในประกาศของโรงเรียนไม่ตรงกัน โปรดยืนยันกิจกรรมแบบชำระเงินและกำหนดเวลาใน Portal',
  children: 'บุตรหลานของคุณ', addChild: 'เพิ่มบุตรหลาน', edit: 'แก้ไข', remove: 'ลบ', childName: 'ชื่อหรือชื่อเล่น (ไม่บังคับ)', nicknamePlaceholder: 'ตัวอย่าง Kira', campus: 'วิทยาเขต', grade: 'ชั้นเรียน', specialPrograms: 'โปรแกรมที่โรงเรียนกำหนด', save: 'บันทึก', cancel: 'ยกเลิก',
  deleteConfirm: 'ลบบุตรหลานและตัวเลือกที่บันทึกไว้หรือไม่', unnamedChild: 'บุตรหลานของฉัน', planner: 'วางแผนกิจกรรม', summary: 'สรุปครอบครัว', activities: 'กิจกรรม', noActivities: 'ไม่มีกิจกรรมที่ตรงกับตัวกรอง', selected: 'เลือกแล้ว', filters: 'ตัวกรอง', search: 'ค้นหา', searchPlaceholder: 'กิจกรรม ครู หรือสถานที่',
  time: 'เวลา', all: 'ทั้งหมด', early: 'ช่วงต้น', standard: 'หลังเลิกเรียน', extended: 'ช่วงยาว', weekend: 'วันเสาร์', categories: 'โปรแกรม', headstart: 'HeadStart', paid: 'ชำระเงิน', external: 'ผู้ให้บริการภายนอก', academy: 'อะคาเดมี', monday: 'วันจันทร์', tuesday: 'วันอังคาร', wednesday: 'วันพุธ', thursday: 'วันพฤหัสบดี', friday: 'วันศุกร์', saturday: 'วันเสาร์',
  free: 'ฟรี', extra: 'HeadStart เพิ่มเติม', paidActivities: 'กิจกรรมแบบชำระเงิน', total: 'รวม', freeAllowance: 'ECA HeadStart ที่รวมแล้ว', included: 'รวมแล้ว', tbc: 'รอยืนยัน', offCampus: 'นอกวิทยาเขต', inviteOnly: 'เชิญ / คัดเลือก', conflictTitle: 'ตารางเวลาซ้ำกัน', conflictBody: 'กิจกรรมนี้ทับซ้อนกับตัวเลือกเดิม', replace: 'แทนที่กิจกรรมที่ซ้ำ', keepCurrent: 'เก็บตารางเดิม',
  back: 'กลับ', openPlanner: 'เลือกกิจกรรม', share: 'แชร์', print: 'พิมพ์', download: 'ดาวน์โหลด PNG', reset: 'ล้างข้อมูลในเครื่อง', resetConfirm: 'ล้างข้อมูลบุตรหลานและกิจกรรมทั้งหมดในอุปกรณ์นี้หรือไม่', privacyTitle: 'ออกแบบโดยคำนึงถึงความเป็นส่วนตัว', privacyBody: 'ชื่อและตัวเลือกอยู่ในเบราว์เซอร์นี้เท่านั้น ไม่มีการอัปโหลด', dataUpdated: 'สำเนาแคตตาล็อก', dataSource: 'แหล่งข้อมูลโรงเรียน',
  support: 'กล่าวขอบคุณ', noSelection: 'ยังไม่ได้เลือกกิจกรรม', chooseActivities: 'เริ่มวางแผน', perTerm: 'ค่าธรรมเนียมภาคเรียนที่ 1', quotaExplanation: 'ECA HeadStart สองรายการแรกที่เข้าเกณฑ์รวมอยู่แล้ว รายการเพิ่มเติมรายการละ 5,000 บาท', unavailable: 'ไม่มีตารางเวลา', location: 'สถานที่', teacher: 'ครู / โค้ช', capacity: 'ขนาดกลุ่ม', clearFilters: 'ล้างตัวกรอง', totalChildren: 'บุตรหลาน', language: 'ภาษา', otherWorlds: 'โลกอื่น',
  booster: 'Boosters', boosterHelp: 'การสนับสนุนด้านวิชาการที่โรงเรียนกำหนด นับรวมในสอง ECA', vapp: 'VAPP', vappHelp: 'โปรแกรมเชิญเข้าร่วม ไม่นับรวมในโควตา', aen: 'AEN', aenHelp: 'การสนับสนุนด้านการศึกษาเพิ่มเติมจากโรงเรียน', eal: 'EAL', ealHelp: 'ภาษาอังกฤษเป็นภาษาเพิ่มเติมที่โรงเรียนกำหนด', selectionSaved: 'บันทึกตัวเลือกไว้ในอุปกรณ์นี้แล้ว',
  catalogUpdateTitle: 'โรงเรียนอัปเดตรายการ ECA แล้ว', catalogUpdateBody: 'อัปเดตเมื่อ {date}: เพิ่ม {added} กิจกรรม, กลับมา {restored} กิจกรรม, ไม่แสดงแล้ว {retired} กิจกรรม และแก้ไข {changed} กิจกรรม รวมถึงเวลา {schedules} รายการและค่าธรรมเนียม {fees} รายการ โปรดตรวจสอบสรุปครอบครัวก่อนจอง', reviewSummary: 'ตรวจสอบสรุปครอบครัว', understood: 'รับทราบ', needsReview: 'ต้องตรวจสอบ', reviewChangesBody: 'ตัวเลือกที่บันทึกไว้บางรายการเปลี่ยนแปลงหรือไม่มีในรายการล่าสุดของโรงเรียน',
  retiredActivity: 'โรงเรียนไม่แสดงรายการนี้แล้ว', restoredActivity: 'โรงเรียนแสดงกิจกรรมนี้อีกครั้ง โปรดตรวจสอบข้อมูลที่อัปเดต', invalidActivitySource: 'แถวข้อมูลปัจจุบันของโรงเรียนมีข้อผิดพลาด', unknownActivity: 'กิจกรรมที่เคยเลือก', noLongerEligible: 'ไม่แสดงสำหรับชั้นเรียนนี้แล้ว', activityUnavailable: 'ตารางเวลาล่าสุดไม่พร้อมใช้งาน', scheduleChanged: 'ตารางเวลาเปลี่ยนแปลง', feeChanged: 'ค่าธรรมเนียมเปลี่ยนแปลง', gradesChanged: 'ชั้นเรียนที่สมัครได้เปลี่ยนแปลง', programTypeChanged: 'ประเภทโปรแกรมหรือโควตาที่รวมเปลี่ยนแปลง', titleChanged: 'ชื่อกิจกรรมเปลี่ยนแปลง', newConflict: 'ตารางเวลาใหม่เกิดการชนกัน', removeFromPlan: 'นำออกจากแผน', findReplacement: 'หากิจกรรมทดแทน', markReviewed: 'ตรวจสอบการเปลี่ยนแปลงแล้ว', changesReviewed: 'ทำเครื่องหมายว่าตรวจสอบการเปลี่ยนแปลงแล้ว',
};

const es: Dictionary = {
  appTitle: 'Selector de ECA', subtitle: 'Trimestre 1 · 2026–2027', unofficial: 'Planificador familiar no oficial', bookingOnly: 'Este planificador no reserva actividades ni comprueba plazas. Todas las reservas se completan en el Portal de Padres oficial.', parentPortal: 'Abrir Portal de Padres',
  bookingDates: 'Fechas importantes', bookingWindow: 'Reservas para familias: 25 de agosto – 3 de septiembre', ecaStarts: 'Todas las ECA empiezan el 7 de septiembre', invoiceNote: 'Las fechas de facturación varían entre avisos. Confirma las actividades de pago y los plazos en el Portal.', children: 'Tus hijos', addChild: 'Añadir hijo', edit: 'Editar', remove: 'Eliminar',
  childName: 'Nombre o apodo (opcional)', nicknamePlaceholder: 'Por ejemplo, Kira', campus: 'Campus', grade: 'Curso', specialPrograms: 'Programas asignados por el colegio', save: 'Guardar', cancel: 'Cancelar', deleteConfirm: '¿Eliminar este hijo y sus elecciones?', unnamedChild: 'Mi hijo', planner: 'Planificador de actividades', summary: 'Resumen familiar', activities: 'actividades', noActivities: 'Ninguna actividad coincide con los filtros.',
  selected: 'seleccionadas', filters: 'Filtros', search: 'Buscar', searchPlaceholder: 'Actividad, profesor o lugar', time: 'Horario', all: 'Todo', early: 'Temprano', standard: 'Después de clase', extended: 'Ampliado', weekend: 'Sábado', categories: 'Programa', headstart: 'HeadStart', paid: 'De pago', external: 'Externo', academy: 'Academias', monday: 'Lunes', tuesday: 'Martes', wednesday: 'Miércoles', thursday: 'Jueves', friday: 'Viernes', saturday: 'Sábado',
  free: 'Gratis', extra: 'HeadStart adicional', paidActivities: 'Actividades de pago', total: 'Total', freeAllowance: 'ECA HeadStart incluidas', included: 'Incluido', tbc: 'Por confirmar', offCampus: 'Fuera del campus', inviteOnly: 'Invitación / prueba', conflictTitle: 'Conflicto de horario', conflictBody: 'Esta actividad coincide con una elección existente.', replace: 'Sustituir la actividad en conflicto', keepCurrent: 'Mantener horario actual', back: 'Volver', openPlanner: 'Elegir actividades', share: 'Compartir', print: 'Imprimir', download: 'Descargar PNG',
  reset: 'Borrar datos locales', resetConfirm: '¿Borrar todos los hijos y actividades de este dispositivo?', privacyTitle: 'Privacidad por diseño', privacyBody: 'Los nombres y elecciones permanecen en este navegador. No se sube nada.', dataUpdated: 'Copia del catálogo', dataSource: 'Fuente del colegio', support: 'Dar las gracias', noSelection: 'Todavía no hay actividades seleccionadas.', chooseActivities: 'Empezar a planificar', perTerm: 'Precio del trimestre 1', quotaExplanation: 'Las dos primeras ECA HeadStart aptas están incluidas. Cada adicional cuesta 5.000 THB.',
  unavailable: 'Horario no disponible', location: 'Lugar', teacher: 'Profesor / entrenador', capacity: 'Tamaño del grupo', clearFilters: 'Borrar filtros', totalChildren: 'Hijos', language: 'Idioma', otherWorlds: 'Otros mundos', booster: 'Boosters', boosterHelp: 'Apoyo académico asignado; cuenta para las dos ECA incluidas.', vapp: 'VAPP', vappHelp: 'Programa por invitación; no consume el cupo incluido.', aen: 'AEN', aenHelp: 'Apoyo educativo adicional asignado por el colegio.', eal: 'EAL', ealHelp: 'Inglés como lengua adicional asignado por el colegio.', selectionSaved: 'Tus elecciones están guardadas en este dispositivo.',
  catalogUpdateTitle: 'El colegio actualizó el catálogo ECA', catalogUpdateBody: 'Actualizado el {date}: {added} actividades añadidas, {restored} volvieron al catálogo, {retired} ya no aparecen y {changed} fueron actualizadas, incluidos {schedules} cambios de horario y {fees} de precio. Revisa el resumen familiar antes de reservar.', reviewSummary: 'Revisar resumen familiar', understood: 'Entendido', needsReview: 'Requiere revisión', reviewChangesBody: 'Algunas elecciones guardadas cambiaron o ya no están disponibles en el catálogo más reciente.',
  retiredActivity: 'Ya no aparece en la lista del colegio', restoredActivity: 'El colegio vuelve a mostrarla; revisa la actividad actualizada', invalidActivitySource: 'La fila actual del colegio contiene un error', unknownActivity: 'Actividad elegida anteriormente', noLongerEligible: 'Ya no aparece para este curso', activityUnavailable: 'El horario actualizado no está disponible', scheduleChanged: 'El horario cambió', feeChanged: 'El precio cambió', gradesChanged: 'Los cursos admitidos cambiaron', programTypeChanged: 'Cambió el tipo de programa o el cupo incluido', titleChanged: 'El nombre cambió', newConflict: 'El horario actualizado crea un conflicto', removeFromPlan: 'Quitar del plan', findReplacement: 'Buscar alternativa', markReviewed: 'Cambios revisados', changesReviewed: 'Los cambios del catálogo se marcaron como revisados.',
};

const de: Dictionary = {
  appTitle: 'ECA-Auswahl', subtitle: 'Term 1 · 2026–2027', unofficial: 'Inoffizieller Familienplaner', bookingOnly: 'Dieser Planer bucht keine Aktivitäten und prüft keine Plätze. Alle Buchungen erfolgen im offiziellen Elternportal.', parentPortal: 'Elternportal öffnen', bookingDates: 'Wichtige Termine', bookingWindow: 'Buchungsfenster für Eltern: 25. August – 3. September', ecaStarts: 'Alle ECAs beginnen am 7. September', invoiceNote: 'Die Rechnungsdaten unterscheiden sich in den Schulmitteilungen. Bitte kostenpflichtige Angebote und Fristen im Portal prüfen.',
  children: 'Ihre Kinder', addChild: 'Kind hinzufügen', edit: 'Bearbeiten', remove: 'Entfernen', childName: 'Name oder Spitzname (optional)', nicknamePlaceholder: 'Zum Beispiel Kira', campus: 'Campus', grade: 'Klasse', specialPrograms: 'Von der Schule zugewiesene Programme', save: 'Speichern', cancel: 'Abbrechen', deleteConfirm: 'Dieses Kind und seine Auswahl entfernen?', unnamedChild: 'Mein Kind', planner: 'Aktivitätenplaner', summary: 'Familienübersicht', activities: 'Aktivitäten', noActivities: 'Keine Aktivitäten entsprechen den Filtern.',
  selected: 'ausgewählt', filters: 'Filter', search: 'Suchen', searchPlaceholder: 'Aktivität, Lehrkraft oder Ort', time: 'Zeit', all: 'Alle', early: 'Früh', standard: 'Nach der Schule', extended: 'Verlängert', weekend: 'Samstag', categories: 'Programm', headstart: 'HeadStart', paid: 'Kostenpflichtig', external: 'Extern', academy: 'Akademien', monday: 'Montag', tuesday: 'Dienstag', wednesday: 'Mittwoch', thursday: 'Donnerstag', friday: 'Freitag', saturday: 'Samstag',
  free: 'Kostenlos', extra: 'Zusätzliches HeadStart', paidActivities: 'Kostenpflichtige Aktivitäten', total: 'Gesamt', freeAllowance: 'enthaltene HeadStart-ECAs', included: 'Enthalten', tbc: 'Noch offen', offCampus: 'Außerhalb des Campus', inviteOnly: 'Einladung / Auswahl', conflictTitle: 'Terminkonflikt', conflictBody: 'Diese Aktivität überschneidet sich mit einer bestehenden Auswahl.', replace: 'Konflikt ersetzen', keepCurrent: 'Aktuellen Plan behalten', back: 'Zurück', openPlanner: 'Aktivitäten wählen', share: 'Teilen', print: 'Drucken', download: 'PNG herunterladen',
  reset: 'Lokale Daten löschen', resetConfirm: 'Alle auf diesem Gerät gespeicherten Kinder und Aktivitäten löschen?', privacyTitle: 'Privat konzipiert', privacyBody: 'Namen und Auswahl bleiben in diesem Browser. Es wird nichts hochgeladen.', dataUpdated: 'Katalog-Snapshot', dataSource: 'Schulquelle', support: 'Danke sagen', noSelection: 'Noch keine Aktivitäten ausgewählt.', chooseActivities: 'Planung beginnen', perTerm: 'Gebühr für Term 1', quotaExplanation: 'Die ersten zwei passenden HeadStart-ECAs sind enthalten. Jede weitere kostet 5.000 THB.',
  unavailable: 'Zeitplan nicht verfügbar', location: 'Ort', teacher: 'Lehrkraft / Coach', capacity: 'Gruppengröße', clearFilters: 'Filter löschen', totalChildren: 'Kinder', language: 'Sprache', otherWorlds: 'Andere Welten', booster: 'Boosters', boosterHelp: 'Zugewiesene Lernförderung; zählt zu den zwei enthaltenen ECAs.', vapp: 'VAPP', vappHelp: 'Programm auf Einladung; nutzt das enthaltene Kontingent nicht.', aen: 'AEN', aenHelp: 'Zusätzliche schulische Förderung.', eal: 'EAL', ealHelp: 'Englisch als zusätzliche Sprache, von der Schule zugewiesen.', selectionSaved: 'Ihre Auswahl ist auf diesem Gerät gespeichert.',
  catalogUpdateTitle: 'Die Schule hat den ECA-Katalog aktualisiert', catalogUpdateBody: 'Aktualisiert am {date}: {added} Aktivitäten hinzugefügt, {restored} wieder aufgenommen, {retired} nicht mehr aufgeführt und {changed} aktualisiert, darunter {schedules} Zeitplan- und {fees} Preisänderungen. Bitte prüfen Sie vor der Buchung Ihre Familienübersicht.', reviewSummary: 'Familienübersicht prüfen', understood: 'Verstanden', needsReview: 'Prüfung erforderlich', reviewChangesBody: 'Einige gespeicherte Aktivitäten wurden geändert oder sind im neuesten Katalog nicht mehr verfügbar.',
  retiredActivity: 'Von der Schule nicht mehr aufgeführt', restoredActivity: 'Von der Schule wieder aufgeführt; bitte die aktualisierte Aktivität prüfen', invalidActivitySource: 'Die aktuelle Schulzeile enthält einen Fehler', unknownActivity: 'Früher ausgewählte Aktivität', noLongerEligible: 'Für diese Klasse nicht mehr aufgeführt', activityUnavailable: 'Der aktuelle Zeitplan ist nicht verfügbar', scheduleChanged: 'Zeitplan geändert', feeChanged: 'Preis geändert', gradesChanged: 'Zulässige Klassen geändert', programTypeChanged: 'Programmtyp oder enthaltenes Kontingent geändert', titleChanged: 'Aktivitätsname geändert', newConflict: 'Der neue Zeitplan verursacht einen Konflikt', removeFromPlan: 'Aus dem Plan entfernen', findReplacement: 'Ersatz suchen', markReviewed: 'Änderungen geprüft', changesReviewed: 'Die Katalogänderungen wurden als geprüft markiert.',
};

function themedDictionary(overrides: Partial<Dictionary>): Dictionary {
  return { ...en, ...overrides };
}

const tlh: Dictionary = themedDictionary({
  appTitle: "ECA wIvwI'", subtitle: "poH wa'DIch · 2026–2027", unofficial: "tuq nabwI' motlhbe'", bookingOnly: "nabwI' neH. ECA DabuQbe'. Parent PortalDaq yIghItlh.", parentPortal: 'Parent Portal yIpoSmoH',
  bookingDates: 'poHmey potlh', bookingWindow: 'wIv poH: 25 August – 3 September', ecaStarts: '7 September ECA Hoch tagh', children: "puqpu'lIj", addChild: 'puq yIchel', edit: 'yIchoH', remove: 'yIteq',
  childName: 'pong pagh bang pong', nicknamePlaceholder: 'Kira, ghantoH', campus: 'DuSaQ', grade: 'patlh', specialPrograms: 'DuSaQ mIw legh', save: 'yIpol', cancel: 'yIqIl', deleteConfirm: "puqvam wIvDaj je Dateq DaneH'a'?", unnamedChild: "puqwI'",
  planner: "ECA nabwI'", summary: 'tuq nab', activities: "Qu'mey", noActivities: "Qu' tu'lu'be'.", selected: "wIvlu'", filters: 'Dochmey SoH', search: 'yInej', searchPlaceholder: "Qu', ghojmoHwI' pagh Daq", time: 'poH', all: 'Hoch', categories: 'Segh',
  free: 'DIlnISbe', extra: 'HeadStart latlh', paidActivities: "Qu'mey DIl", total: 'Hoch', included: "chelta'", tbc: "Sovbe'lu'", offCampus: 'DuSaQ Hur', inviteOnly: 'rItluDI neH', conflictTitle: 'poH Qagh', conflictBody: "Qu'vam latlh wIv poH rap lo'.", replace: 'wIv ngo yItam', keepCurrent: 'nab DaH yIpol',
  back: 'chegh', openPlanner: "Qu'mey yIwIv", share: 'yInob', print: 'yIghItlh', download: 'PNG yItlhap', reset: 'De yIteq', privacyTitle: 'De pegh', support: 'qatlho', noSelection: "Qu' wIvlu'be'.", chooseActivities: 'nab yItagh', perTerm: "poH wa'DIch Huch", location: 'Daq', teacher: "ghojmoHwI'", capacity: 'ghom', clearFilters: 'Dochmey yIqIl', totalChildren: 'puqpu', language: 'Hol', otherWorlds: "qo'mey latlh", selectionSaved: "Qapla'! janvamDaq polta'.",
});

const qya: Dictionary = themedDictionary({
  appTitle: 'ECA Cilme', subtitle: 'Minassë Minya · 2026–2027', unofficial: 'Hína nossëo sapta', bookingOnly: 'Sin ná plánarë er. Á cara ilya booking i Parent Portalessë.', parentPortal: 'Á latya Parent Portal',
  bookingDates: 'Aurë valdar', bookingWindow: 'Cilme: 25 August – 3 September', ecaStarts: 'Ilyë ECA yestar 7 September', children: 'Hínalyar', addChild: 'Á panyë hína', edit: 'Vista', remove: 'Hepo',
  childName: 'Essë hya epessë', nicknamePlaceholder: 'Ve Kira', campus: 'Nómë', grade: 'Nossë', specialPrograms: 'Centa i parmaosto', save: 'Harya', cancel: 'Avá', deleteConfirm: 'Hepo sina hína ar cilmeri?', unnamedChild: 'Hínanya',
  planner: 'ECA Sapta', summary: 'Nossëo quenta', activities: 'Carmer', noActivities: 'Ú carma hirna.', selected: 'cilina', filters: 'Sámar', search: 'Hirë', searchPlaceholder: 'Carma, sairon hya nómë', time: 'Lúmë', all: 'Ilya', categories: 'Manner',
  monday: 'Isilya', tuesday: 'Aldúya', wednesday: 'Menelya', thursday: 'Eärenya', friday: 'Valanya', saturday: 'Saturnarya', free: 'Lerya', total: 'Ilqua', included: 'Napanna', tbc: 'Ná cenien', offCampus: 'Nómello et', conflictTitle: 'Lúmë ohta', conflictBody: 'Sina carma óta lúmë cilina.', replace: 'Vista i cilme', keepCurrent: 'Harya i sapta',
  back: 'Nanda', openPlanner: 'Á cilë carmer', share: 'Á anta', print: 'Tecë', download: 'Á mapa PNG', privacyTitle: 'Nurta ar varya', support: 'Hantanyel', noSelection: 'Lá carma cilina.', chooseActivities: 'Á yesta', perTerm: 'Minassëo valda', location: 'Nómë', teacher: 'Sairon', capacity: 'Limpë', clearFilters: 'Poita sámar', totalChildren: 'Hínar', language: 'Lambë', otherWorlds: 'Hyana Ambar', selectionSaved: 'Cilmer varyaina sinomë.',
});

const pirate: Dictionary = themedDictionary({
  appTitle: 'ECA Treasure Map', subtitle: 'First Voyage · 2026–2027', unofficial: 'Unofficial family chart, arrr!', bookingOnly: 'This chart books no voyage and checks no berths. Make every booking in the official Parent Portal.', parentPortal: 'Sail to Parent Portal',
  bookingDates: 'Dates on the map', bookingWindow: 'Booking tide: 25 August – 3 September', ecaStarts: 'All adventures begin 7 September', invoiceNote: 'The school scrolls disagree on payment dates. Check the official Portal, matey.', children: 'Yer young crew', addChild: 'Add a deckhand', edit: 'Change the chart', remove: 'Walk the plank',
  childName: 'Name or pirate name', nicknamePlaceholder: 'Cap’n Kira', campus: 'Harbour', grade: 'Crew rank', specialPrograms: 'Admiral-assigned programmes', save: 'Stow it', cancel: 'Belay that', deleteConfirm: 'Send this deckhand and all their choices overboard?', unnamedChild: 'Young matey', planner: 'Adventure chart', summary: 'Crew manifest', activities: 'adventures', noActivities: 'No treasure matches these filters.', selected: 'aboard',
  filters: 'Spyglass filters', search: 'Search the seas', searchPlaceholder: 'Adventure, captain or harbour', time: 'Watch', all: 'All hands', early: 'Dawn watch', standard: 'After school bell', extended: 'Long voyage', weekend: 'Saturday raid', categories: 'Adventure type', paid: 'Costs doubloons', external: 'Foreign crew', academy: 'Academies', monday: 'Moonday', tuesday: 'Tuesday', wednesday: 'Wednesday', thursday: 'Thursday', friday: 'Friday', saturday: 'Saturday',
  free: 'No doubloons', extra: 'Extra HeadStart booty', paidActivities: 'Paid adventures', total: 'Treasure total', freeAllowance: 'HeadStart adventures included', included: 'In the chest', tbc: 'Here be mysteries', offCampus: 'Beyond the harbour', inviteOnly: "Captain's invitation", conflictTitle: 'Two ships, one tide!', conflictBody: 'This adventure sails at the same time as one already aboard.', replace: 'Swap the conflicting voyage', keepCurrent: 'Keep me current course',
  back: 'Back to port', openPlanner: 'Choose adventures', share: 'Send by parrot', print: 'Print the map', download: 'Pocket the PNG', reset: 'Sink local data', resetConfirm: 'Scuttle every deckhand and choice on this device?', privacyTitle: 'Secrets stay aboard', privacyBody: 'Names and choices remain on this device. Nothing is sent over the seas.', support: 'Buy the captain a grog', noSelection: 'No adventures aboard yet.', chooseActivities: 'Chart a course', perTerm: 'Voyage cost', quotaExplanation: 'The first two eligible HeadStart adventures cost no doubloons. Each extra costs 5,000 THB.', unavailable: 'Uncharted waters', location: 'Harbour', teacher: 'Captain / coach', capacity: 'Crew size', clearFilters: 'Clear the spyglass', totalChildren: 'Deckhands', language: 'Tongue', otherWorlds: 'Other realms', selectionSaved: 'Yer choices be safely stowed on this device.',
});

const la: Dictionary = themedDictionary({
  appTitle: 'Elector ECA', subtitle: 'Trimestris I · 2026–2027', unofficial: 'Instrumentum familiare non officiale', bookingOnly: 'Hoc instrumentum actiones non reservat neque loca examinat. Omnes reservationes in Parent Portal officiali perfice.', parentPortal: 'Aperi Parent Portal',
  bookingDates: 'Dies magni', bookingWindow: 'Tempus reservationis: XXV Augusti – III Septembris', ecaStarts: 'Omnes ECA VII Septembris incipiunt', children: 'Liberi tui', addChild: 'Adde puerum', edit: 'Muta', remove: 'Remove', childName: 'Nomen vel cognomen', nicknamePlaceholder: 'Exempli gratia, Kira', campus: 'Campus', grade: 'Classis', specialPrograms: 'Programmata a schola assignata', save: 'Serva', cancel: 'Revoca', deleteConfirm: 'Hunc puerum et electiones delere?', unnamedChild: 'Puer meus',
  planner: 'Ordinator actionum', summary: 'Summa familiae', activities: 'actiones', noActivities: 'Nulla actio his filtris convenit.', selected: 'electae', filters: 'Filtra', search: 'Quaere', searchPlaceholder: 'Actio, magister vel locus', time: 'Tempus', all: 'Omnia', early: 'Mane', standard: 'Post scholam', extended: 'Extensum', weekend: 'Saturni dies', categories: 'Programma', paid: 'Solvendum', external: 'Externum', academy: 'Academiae', monday: 'Lunae dies', tuesday: 'Martis dies', wednesday: 'Mercurii dies', thursday: 'Iovis dies', friday: 'Veneris dies', saturday: 'Saturni dies',
  free: 'Gratis', extra: 'HeadStart additum', paidActivities: 'Actiones solvendae', total: 'Summa', freeAllowance: 'ECA HeadStart inclusae', included: 'Inclusum', tbc: 'Confirmandum', offCampus: 'Extra campum', inviteOnly: 'Invitatione tantum', conflictTitle: 'Conflictus temporis', conflictBody: 'Haec actio cum electione priore concurrit.', replace: 'Muta electionem concurrentem', keepCurrent: 'Serva ordinem praesentem', back: 'Redi', openPlanner: 'Elige actiones', share: 'Communica', print: 'Imprime', download: 'Depone PNG', reset: 'Dele data localia', privacyTitle: 'Privatum consilio', support: 'Gratias age', noSelection: 'Nulla actio adhuc electa.', chooseActivities: 'Incipe ordinare', perTerm: 'Pretium trimestris I', location: 'Locus', teacher: 'Magister / exercitator', capacity: 'Magnitudo gregis', clearFilters: 'Filtra purga', totalChildren: 'Liberi', language: 'Lingua', otherWorlds: 'Alii mundi', selectionSaved: 'Electiones in hoc instrumento servatae sunt.',
});

const hv: Dictionary = themedDictionary({
  appTitle: 'Valyrian ECA Scroll', subtitle: 'First Moon · 2026–2027', unofficial: 'A family scroll, not forged by the school', bookingOnly: 'This scroll plans only. All true bookings must be sealed in the official Parent Portal.', parentPortal: 'Open the Portal gates',
  bookingDates: 'Dates written in flame', bookingWindow: 'The gates open: 25 August – 3 September', ecaStarts: 'All paths begin 7 September', children: 'Your young dragons', addChild: 'Hatch a dragon', edit: 'Rewrite the scroll', remove: 'Consign to flame', childName: 'Name or dragon-name', nicknamePlaceholder: 'For example, Kira', campus: 'Keep', grade: 'Order', specialPrograms: 'Paths assigned by the maesters', save: 'Seal the scroll', cancel: 'Dracarys… no', deleteConfirm: 'Burn this dragon and all their choices from the scroll?', unnamedChild: 'Young dragon',
  planner: 'Path selector', summary: 'House chronicle', activities: 'paths', noActivities: 'No path answers these filters.', selected: 'bound', filters: 'Oracle filters', search: 'Read the flames', searchPlaceholder: 'Path, master or keep', time: 'Hour', all: 'All realms', categories: 'Order', paid: 'Gold required', external: 'Beyond Valyria', academy: 'Academies', free: 'No gold', extra: 'Additional HeadStart oath', paidActivities: 'Gold-bound paths', total: 'House total', included: 'Bound by oath', tbc: 'The flames are silent', offCampus: 'Beyond the walls', inviteOnly: 'By summons',
  conflictTitle: 'The paths converge', conflictBody: 'This path occupies the same hour as an existing oath.', replace: 'Break the old oath', keepCurrent: 'Keep the present oath', back: 'Return', openPlanner: 'Choose the paths', share: 'Send by raven', print: 'Press the chronicle', download: 'Claim the PNG scroll', reset: 'Burn local records', privacyTitle: 'Guarded like dragon eggs', privacyBody: 'Names and choices remain in this browser. Nothing leaves the keep.', support: 'Offer a golden thanks', noSelection: 'No paths sworn yet.', chooseActivities: 'Begin the choosing', perTerm: 'Gold for First Moon', unavailable: 'Hidden by smoke', location: 'Keep', teacher: 'Master / trainer', capacity: 'Order size', clearFilters: 'Silence the oracle', totalChildren: 'Dragons', language: 'Tongue', otherWorlds: 'Other realms', selectionSaved: 'The oath is sealed on this device.',
});

export const dictionaries: Record<Locale, Dictionary> = { en, ru, zh, fr, th, es, de, tlh, qya, pirate, la, hv };

export function translate(locale: Locale, key: TranslationKey): string {
  return dictionaries[locale]?.[key] ?? en[key];
}

export const languageNames: Record<Locale, string> = {
  en: 'English', ru: 'Русский', zh: '中文', fr: 'Français', th: 'ไทย', es: 'Español', de: 'Deutsch',
  tlh: 'tlhIngan Hol', qya: 'Quenya', pirate: 'Pirate English', la: 'Latina', hv: 'High Valyrian',
};

export const numberLocales: Record<Locale, string> = {
  en: 'en-GB', ru: 'ru-RU', zh: 'zh-CN', fr: 'fr-FR', th: 'th-TH', es: 'es-ES', de: 'de-DE',
  tlh: 'en-GB', qya: 'en-GB', pirate: 'en-GB', la: 'en-GB', hv: 'en-GB',
};

export type { TranslationKey };
