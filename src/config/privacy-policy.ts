import { CONTACT } from "./site-content";

/**
 * Privacy policy text shown at /privacy and linked from Google Play.
 *
 * Every statement describes what the code really does, so change it together
 * with the code: a new kind of collected data, a new outside service, or a new
 * place client data is stored (see services/client-deletion.ts). Google Play's
 * Data safety form must match it as well.
 */
type T = { ar: string; en: string };
export interface PolicySection {
  id: string;
  title: T;
  body?: T[];
  items?: T[];
}

export const POLICY_UPDATED = "2026-12-31";

export const POLICY_INTRO: T = {
  ar: "السياسة دي بتوضّح إيه البيانات اللي تطبيق وموقع HERCULES – Coaching (hercules.fitxnet.com) بيجمعها، وبنستخدمها في إيه، ومين بيشوفها، وإزاي تمسحها. الخدمة بيقدّمها الكابتن محمود مصطفى.",
  en: "This policy explains what data the HERCULES – Coaching app and website (hercules.fitxnet.com) collect, what it is used for, who sees it, and how to delete it. The service is provided by Coach Mahmoud Mostafa.",
};

export const POLICY_SECTIONS: PolicySection[] = [
  {
    id: "collect",
    title: { ar: "البيانات اللي بنجمعها", en: "Data we collect" },
    items: [
      { ar: "بيانات الحساب: الاسم، رقم الموبايل، وكلمة المرور (بتتحفظ مشفّرة ومحدش يقدر يقراها).", en: "Account data: your name, phone number and password (stored only as a one-way hash that nobody can read)." },
      { ar: "بيانات الاستمارة: النوع، تاريخ الميلاد، الطول والوزن، المدينة، الهدف، والإيميل لو كتبته.", en: "Questionnaire data: gender, date of birth, height and weight, city, goal, and your email if you enter it." },
      { ar: "بيانات صحية بتكتبها بنفسك: الأمراض، الأدوية، الإصابات، التحاليل، الهضم، الدورة الشهرية للستات، الحمل أو الرضاعة، حساسية الأكل، النوم، الأكل والشرب، والنشاط والتمرين.", en: "Health data you enter yourself: conditions, medications, injuries, blood tests, digestion, menstrual cycle, pregnancy or breastfeeding for women, food allergies, sleep, food and drink, activity and training." },
      { ar: "بيانات المتابعة: القياسات، صور التقدّم، تسجيل التمارين والوجبات، والمية والفيتامينات والتذكيرات.", en: "Follow-up data: measurements, progress photos, workout and meal logs, water, vitamins and reminders." },
      { ar: "الرسايل والصور اللي بتبعتها للكابتن جوه التطبيق. ولو حد فيكم بلّغ عن المحادثة، بنحفظ نسخة من آخر 20 رسالة مع البلاغ.", en: "Messages and images you send to the coach inside the app. If either of you reports the chat, a copy of the last 20 messages is kept with the report." },
      { ar: "بيانات تقنية: عنوان الإنترنت (IP) لحماية تسجيل الدخول، وبيانات جهازك لو فعّلت الإشعارات، وسجل الأعطال.", en: "Technical data: your IP address to protect sign-in, your device's details if you turn notifications on, and error logs." },
    ],
  },
  {
    id: "use",
    title: { ar: "بنستخدمها في إيه", en: "What we use it for" },
    items: [
      { ar: "عمل برنامج تمرين ونظام غذائي مناسبين لحالتك ومتابعة تقدّمك.", en: "Building a workout and nutrition plan that suits you, and following your progress." },
      { ar: "التواصل بينك وبين الكابتن، وإرسال التذكيرات والإشعارات.", en: "Letting you and the coach communicate, and sending reminders and notifications." },
      { ar: "تشغيل حسابك واشتراكك، وحماية الخدمة، وإصلاح الأعطال.", en: "Running your account and subscription, protecting the service, and fixing errors." },
    ],
    body: [
      { ar: "مش بنبيع بياناتك، ومفيش إعلانات في التطبيق، ومش بنستخدم بياناتك في الإعلانات.", en: "We do not sell your data, the app has no ads, and your data is never used for advertising." },
    ],
  },
  {
    id: "share",
    title: { ar: "مين بيشوفها", en: "Who can see it" },
    items: [
      { ar: "الكابتن وفريقه المصرّح ليهم، عشان يتابعوك.", en: "The coach and the team members the coach authorises, in order to coach you." },
      { ar: "إدارة المنصة، في حدود تشغيل الخدمة وحل المشاكل التقنية ومراجعة البلاغات.", en: "The platform's administrators, only as needed to run the service, solve technical problems and review reports." },
      { ar: "شركات بتشغّل الخدمة بالنيابة عننا: Vercel لاستضافة الموقع، MongoDB Atlas لقاعدة البيانات، وCloudinary لحفظ الصور، وGoogle Firebase لإشعارات تطبيق الأندرويد، وخدمة إشعارات المتصفح لو فعّلتها. سيرفراتهم ممكن تكون برّه بلدك.", en: "Companies that run the service on our behalf: Vercel for hosting, MongoDB Atlas for the database, Cloudinary for images, Google Firebase for notifications in the Android app, and your browser's push service if you turn notifications on. Their servers may be outside your country." },
      { ar: "Google Gemini (ذكاء اصطناعي) لتجهيز مسودة نظامك الغذائي اللي الكابتن بيراجعها. بنبعتله من غير اسمك ولا سنك ولا رقمك ولا إيميلك ولا مدينتك: النوع، الوزن والطول، الهدف، النشاط والتمرين، وأكلك وتفضيلاتك وحساسية الأكل. الأمراض والأدوية والإصابات مش بتتبعت. النظام ده مش بيتعمل للي أقل من 18 سنة ولا للحوامل والمرضعات.", en: "Google Gemini (AI), to prepare a draft of your nutrition plan that the coach reviews. It is sent without your name, age, phone, email or city: gender, weight and height, goal, activity and training, and your eating habits, food preferences and food allergies. Conditions, medications and injuries are not sent. These drafts are not made for anyone under 18, pregnant or breastfeeding." },
      { ar: "جهة رسمية لو القانون ألزمنا بده.", en: "An official authority, if the law requires us to." },
    ],
    body: [
      { ar: "الدفع بيتم برّه التطبيق، والتطبيق مش بيطلب ولا بيحفظ بيانات كارت أو حساب بنكي. ولو كلّمت الكابتن على واتساب، المحادثة دي بتخضع لسياسة واتساب.", en: "Payment happens outside the app, and the app never asks for or stores card or bank details. If you contact the coach on WhatsApp, that chat is covered by WhatsApp's own policy." },
      { ar: "صور \"قبل وبعد\" مش بتتنشر على الموقع إلا بموافقتك.", en: "Before-and-after photos are published on the website only with your consent." },
    ],
  },
  {
    id: "security",
    title: { ar: "الحماية ومدة الحفظ", en: "Security and retention" },
    body: [
      { ar: "الاتصال بالخدمة مشفّر (HTTPS)، وكل عميل بيشوف بياناته هو بس. مفيش نظام آمن 100%، فاختار كلمة مرور قوية وماتشاركهاش.", en: "Connections to the service are encrypted (HTTPS), and each client can see only their own data. No system is 100% secure, so choose a strong password and keep it private." },
      { ar: "بنحتفظ ببياناتك طول ما حسابك موجود. سجل الأعطال بيتمسح لوحده بعد 90 يوم من آخر مرة حصل فيها العطل.", en: "We keep your data for as long as your account exists. Error logs are removed automatically 90 days after the error last occurred." },
    ],
  },
  {
    id: "rights",
    title: { ar: "حقوقك وحذف الحساب", en: "Your rights and deleting your account" },
    body: [
      { ar: "تقدر تعدّل بياناتك من صفحة \"حسابي\"، أو تطلب من الكابتن نسخة منها أو تصحيحها.", en: "You can edit your details on your Profile page, or ask the coach for a copy or a correction." },
      { ar: "تقدر تحذف حسابك في أي وقت من صفحة حذف الحساب. الحذف فوري ونهائي، وبيشمل بياناتك الصحية وصورك ورسايلك وبرامجك. ممكن تفضل نسخ مؤقتة في النسخ الاحتياطية لشركات الاستضافة لحد ما تتمسح تلقائياً.", en: "You can delete your account at any time from the delete account page. Deletion is immediate and permanent, and covers your health data, photos, messages and plans. Temporary copies may remain in our hosting providers' backups until they expire automatically." },
    ],
  },
  {
    id: "children",
    title: { ar: "السن", en: "Age" },
    body: [
      { ar: "الخدمة مش موجّهة للأطفال. لو عمرك أقل من 18 سنة، لازم ولي أمرك يوافق قبل ما تسجّل.", en: "The service is not directed at children. If you are under 18, a parent or guardian must agree before you sign up." },
    ],
  },
  {
    id: "medical",
    title: { ar: "تنبيه صحي", en: "Health notice" },
    body: [
      { ar: "التطبيق مش جهاز طبي، ومش بيشخّص ولا بيعالج ولا بيمنع أي مرض. استشير دكتور قبل ما تبدأ أي برنامج تمرين أو نظام غذائي، خصوصاً لو عندك حالة صحية.", en: "The app is not a medical device and does not diagnose, treat, cure or prevent any medical condition. Consult a doctor before starting any workout or nutrition plan, especially if you have a health condition." },
    ],
  },
  {
    id: "contact",
    title: { ar: "التواصل والتعديلات", en: "Contact and changes" },
    body: [
      { ar: `لأي سؤال عن خصوصيتك كلّم الكابتن محمود مصطفى على واتساب أو تليفون: ${CONTACT.phone}. لو السياسة اتغيّرت هنحدّث الصفحة دي وتاريخها.`, en: `For any privacy question, contact Coach Mahmoud Mostafa by WhatsApp or phone: +${CONTACT.whatsapp}. If this policy changes, we will update this page and its date.` },
    ],
  },
];
