import { CONTACT } from "./site-content";

/** Terms of use shown at /terms. Google Play requires them for apps with messaging. */
type T = { ar: string; en: string };

export const TERMS_UPDATED = "2026-12-30";

export const TERMS_SECTIONS: { id: string; title: T; items: T[] }[] = [
  {
    id: "service",
    title: { ar: "الخدمة", en: "The service" },
    items: [
      { ar: "HERCULES – Coaching بيوصّلك ببرنامج التمرين والنظام الغذائي والمتابعة مع الكابتن محمود مصطفى.", en: "HERCULES – Coaching gives you your workout program, nutrition plan and follow-up with Coach Mahmoud Mostafa." },
      { ar: "الخدمة مش بديل عن الدكتور. استشير دكتور قبل ما تبدأ أي برنامج، خصوصاً لو عندك حالة صحية.", en: "The service does not replace a doctor. Consult one before starting any plan, especially if you have a health condition." },
      { ar: "حسابك ليك إنت بس. حافظ على كلمة المرور وماتشاركهاش.", en: "Your account is for you only. Keep your password private." },
    ],
  },
  {
    id: "content",
    title: { ar: "الممنوع في الرسايل والصور", en: "What is not allowed in messages and photos" },
    items: [
      { ar: "الإهانة أو التهديد أو التحرش أو خطاب الكراهية.", en: "Insults, threats, harassment or hate speech." },
      { ar: "المحتوى الجنسي أو العنيف، وأي محتوى فيه استغلال لأطفال.", en: "Sexual or violent content, and any content that exploits children." },
      { ar: "صور أو بيانات حد تاني من غير موافقته.", en: "Photos or data of someone else without their consent." },
      { ar: "الاحتيال والإعلانات المزعجة، والترويج لمواد ممنوعة زي المنشطات.", en: "Fraud, spam, and promoting illegal substances such as steroids." },
    ],
  },
  {
    id: "report",
    title: { ar: "الإبلاغ والحظر", en: "Reporting and blocking" },
    items: [
      { ar: "من قايمة المحادثة تقدر تبلّغ عن المحادثة أو تحظر الطرف التاني في أي وقت.", en: "From the chat menu you can report the conversation or block the other person at any time." },
      { ar: "البلاغ بيوصل لإدارة المنصة ومعاه آخر الرسايل، ومش بيظهر للطرف التاني.", en: "A report goes to the platform's administrators with the latest messages, and is not shown to the other person." },
      { ar: "لو حد خالف الشروط دي ممكن حسابه يتوقف أو يتحذف.", en: "An account that breaks these terms may be suspended or deleted." },
    ],
  },
  {
    id: "contact",
    title: { ar: "التواصل", en: "Contact" },
    items: [
      { ar: `لأي سؤال كلّم الكابتن محمود مصطفى: ${CONTACT.phone}.`, en: `For any question, contact Coach Mahmoud Mostafa: +${CONTACT.whatsapp}.` },
    ],
  },
];
