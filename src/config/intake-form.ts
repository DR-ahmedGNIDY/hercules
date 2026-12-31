import { CLIENT_GOALS } from "@/lib/constants";

/**
 * The new-client questionnaire (from the coach's paper form), as data. The
 * form, the server validation and the coach's read-only view all read this
 * file, so a question is added or reworded here and nowhere else.
 *
 * Answers are stored as a flat string map keyed by question id; the optional
 * free-text detail of a question lives under `<id>_note`, and a "multi" answer is
 * a comma-separated list where "none" stands alone. Never rename an id
 * that clients have already answered.
 */
export type Loc = { ar: string; en: string };

export interface IntakeOption {
  value: string;
  label: Loc;
}

export interface IntakeQuestion {
  id: string;
  label: Loc;
  type: "text" | "area" | "date" | "number" | "choice" | "freq" | "yesno" | "meal" | "multi";
  required?: boolean;
  placeholder?: Loc;
  options?: IntakeOption[];
  /** number only */
  min?: number;
  max?: number;
  step?: number;
  /** Where the slider rests before the client touches it. */
  start?: number;
  unit?: Loc;
  /** Label of the free-text detail. Yes/no: asked on "yes". Choice: see noteWhen. */
  note?: Loc;
  /** Values that reveal the detail (default: "yes" for yes/no, any for the rest). */
  noteWhen?: string[];
  /** The detail must be filled in when it is asked for. */
  noteRequired?: boolean;
  /** Only asked when another answer has this value. */
  showIf?: { id: string; value: string };
  /** These values are highlighted to the coach as something to watch. */
  alertOn?: string[];
}

export interface IntakeChapter {
  id: string;
  title: Loc;
  subtitle: Loc;
  questions: IntakeQuestion[];
}

const o = (value: string, ar: string, en: string): IntakeOption => ({ value, label: { ar, en } });

export const YES_NO: IntakeOption[] = [o("yes", "أيوه", "Yes"), o("no", "لأ", "No")];

/** Ordered from never to several times a day: drawn as a rising meter. */
export const FREQUENCY: IntakeOption[] = [
  o("never", "أبداً", "Never"),
  o("rare", "مرة أو مرتين في الأسبوع", "1–2 times a week"),
  o("often", "٣ لـ ٥ مرات في الأسبوع", "3–5 times a week"),
  o("daily", "كل يوم", "Every day"),
  o("multi", "أكتر من مرة في اليوم", "Several times a day"),
];

const DETAILS: Loc = { ar: "اكتب التفاصيل", en: "Tell me more" };

export const INTAKE_CHAPTERS: IntakeChapter[] = [
  {
    id: "personal",
    title: { ar: "عرّفني بنفسك", en: "About you" },
    subtitle: { ar: "الأرقام اللي هبني عليها خطتك.", en: "The numbers your plan is built on." },
    questions: [
      {
        id: "gender",
        type: "choice",
        required: true,
        label: { ar: "النوع", en: "Gender" },
        options: [o("male", "ذكر", "Male"), o("female", "أنثى", "Female")],
      },
      { id: "birthDate", type: "date", required: true, label: { ar: "تاريخ الميلاد", en: "Date of birth" } },
      {
        id: "weight",
        type: "number",
        required: true,
        label: { ar: "وزنك دلوقتي", en: "Your weight now" },
        min: 30,
        max: 250,
        step: 0.5,
        start: 75,
        unit: { ar: "كجم", en: "kg" },
      },
      {
        id: "height",
        type: "number",
        required: true,
        label: { ar: "طولك", en: "Your height" },
        min: 120,
        max: 220,
        step: 1,
        start: 170,
        unit: { ar: "سم", en: "cm" },
      },
      {
        id: "city",
        type: "text",
        label: { ar: "المدينة / العنوان بالكامل", en: "City / full address" },
      },
      { id: "email", type: "text", label: { ar: "البريد الإلكتروني", en: "Email address" }, placeholder: { ar: "name@example.com", en: "name@example.com" } },
      {
        id: "referral",
        type: "choice",
        label: { ar: "عرفتني منين؟", en: "How did you find me?" },
        options: [
          o("instagram", "إنستجرام", "Instagram"),
          o("tiktok", "تيك توك", "TikTok"),
          o("facebook", "فيسبوك", "Facebook"),
          o("friend", "صاحب أو قريب", "Friend or family"),
          o("gym", "الجيم", "The gym"),
          o("other", "حاجة تانية", "Something else"),
        ],
        note: { ar: "منين؟", en: "Where?" },
        noteWhen: ["other"],
      },
    ],
  },
  {
    id: "goals",
    title: { ar: "عايز توصل لإيه؟", en: "Where are we going?" },
    subtitle: { ar: "الهدف الواضح نص الطريق.", en: "A clear goal is half the work." },
    questions: [
      {
        id: "mainGoal",
        type: "choice",
        required: true,
        label: { ar: "هدفك الأساسي", en: "Your main goal" },
        options: [
          o(CLIENT_GOALS[0], "زيادة كتلة عضلية", "Build muscle"),
          o(CLIENT_GOALS[1], "نزول في الوزن", "Lose fat"),
          o(CLIENT_GOALS[2], "إعداد بدني", "Athletic conditioning"),
        ],
      },
      {
        id: "goal1",
        type: "text",
        required: true,
        label: { ar: "إيه اللي عايز تحققه معايا؟", en: "What do you want to achieve with me?" },
        placeholder: { ar: "مثلاً: أنزل ١٠ كيلو قبل الصيف", en: "e.g. lose 10 kg before summer" },
      },
    ],
  },
  {
    id: "medical",
    title: { ar: "صحتك الأول", en: "Health first" },
    subtitle: { ar: "الإجابات دي بيشوفها الكابتن وفريقه بس، عشان خطتك تبقى آمنة.", en: "Only your coach and their team see this. It keeps your plan safe." },
    questions: [
      {
        id: "conditions",
        type: "yesno",
        required: true,
        label: { ar: "عندك أمراض أو حالات مرضية؟", en: "Any illnesses or medical conditions?" },
        note: { ar: "إيه هي؟", en: "Which ones?" },
        alertOn: ["yes"],
      },
      {
        id: "medications",
        type: "yesno",
        required: true,
        label: { ar: "بتاخد أدوية بانتظام؟", en: "Do you take any regular medication?" },
        note: { ar: "اسم الدواء والجرعة", en: "Name and dose" },
        alertOn: ["yes"],
      },
      {
        id: "injuries",
        type: "yesno",
        required: true,
        label: { ar: "عندك إصابات حالية أو سابقة؟", en: "Any current or past injuries?" },
        note: { ar: "فين الإصابة وإمتى حصلت؟", en: "Where, and when did it happen?" },
        alertOn: ["yes"],
      },
      {
        id: "pregnancy",
        type: "choice",
        required: true,
        label: { ar: "إنتي حامل أو بترضّعي؟", en: "Are you pregnant or breastfeeding?" },
        options: [o("no", "لأ", "No"), o("pregnant", "حامل", "Pregnant"), o("breastfeeding", "برضّع", "Breastfeeding")],
        showIf: { id: "gender", value: "female" },
        alertOn: ["pregnant", "breastfeeding"],
      },
      {
        id: "bloodTest",
        type: "area",
        label: { ar: "أبرز الملاحظات في آخر تحليل دم", en: "Anything notable in your last blood test" },
        placeholder: { ar: "سيبها فاضية لو ما عملتش تحليل قريب", en: "Leave empty if you haven't had one recently" },
      },
      {
        id: "digestion",
        type: "yesno",
        label: { ar: "بتعاني من عسر هضم أو هضم تقيل؟", en: "Indigestion or heavy digestion?" },
        note: DETAILS,
        alertOn: ["yes"],
      },
      {
        id: "bowel",
        type: "choice",
        label: { ar: "بتعاني من إمساك أو إسهال؟", en: "Constipation or diarrhea?" },
        options: [
          o("none", "لأ", "Neither"),
          o("constipation", "إمساك", "Constipation"),
          o("diarrhea", "إسهال", "Diarrhea"),
          o("both", "الاتنين", "Both"),
        ],
        alertOn: ["constipation", "diarrhea", "both"],
      },
      {
        id: "cycle",
        type: "yesno",
        label: { ar: "فيه مشاكل في الدورة الشهرية؟", en: "Any problems with your period?" },
        note: DETAILS,
        showIf: { id: "gender", value: "female" },
        alertOn: ["yes"],
      },
    ],
  },
  {
    id: "activity",
    title: { ar: "يومك ماشي إزاي؟", en: "Your day on the move" },
    subtitle: { ar: "حركتك برّه الجيم بتفرق في حساب السعرات.", en: "What you do outside the gym changes your calories." },
    questions: [
      { id: "job", type: "text", label: { ar: "بتشتغل أو بتدرس إيه؟", en: "Your job or studies" } },
      {
        id: "workHours",
        type: "text",
        label: { ar: "ساعات الشغل", en: "Working hours" },
        placeholder: { ar: "مثلاً: من ٩ الصبح لـ ٥ العصر", en: "e.g. 9 am to 5 pm" },
      },
      {
        id: "workActivity",
        type: "choice",
        label: { ar: "نوع النشاط في الشغل", en: "Activity at work" },
        options: [
          o("sitting", "قاعد أغلب الوقت", "Mostly sitting"),
          o("standing", "واقف أغلب الوقت", "Mostly standing"),
          o("moving", "بتحرك كتير", "Moving a lot"),
          o("hard", "مجهود بدني تقيل", "Hard physical work"),
        ],
      },
      {
        id: "steps",
        type: "choice",
        label: { ar: "متوسط خطواتك في اليوم", en: "Average steps a day" },
        options: [
          o("lt3", "أقل من ٣ آلاف", "Under 3,000"),
          o("3to6", "٣ لـ ٦ آلاف", "3,000–6,000"),
          o("6to10", "٦ لـ ١٠ آلاف", "6,000–10,000"),
          o("gt10", "أكتر من ١٠ آلاف", "Over 10,000"),
          o("unknown", "مش عارف", "Not sure"),
        ],
      },
      {
        id: "transport",
        type: "choice",
        label: { ar: "بتتنقل إزاي؟", en: "How do you get around?" },
        options: [
          o("car", "عربية", "Car"),
          o("public", "مواصلات", "Public transport"),
          o("walk", "مشي", "On foot"),
          o("mix", "شوية وشوية", "A mix"),
        ],
      },
    ],
  },
  {
    id: "food",
    title: { ar: "أكلك في يوم عادي", en: "A normal day of eating" },
    subtitle: { ar: "اكتب اللي بتاكله فعلاً، مش اللي المفروض تاكله.", en: "Write what you really eat, not what you should." },
    questions: [
      {
        id: "meal1",
        type: "meal",
        label: { ar: "الفطار (أو أول وجبة)", en: "Breakfast (or first meal)" },
        placeholder: { ar: "مثلاً: ٢ بيض وعيش وشاي", en: "e.g. 2 eggs, bread and tea" },
      },
      { id: "meal2", type: "meal", label: { ar: "سناك نص الصبح", en: "Mid-morning snack" } },
      { id: "meal3", type: "meal", label: { ar: "الغدا", en: "Lunch" } },
      { id: "meal4", type: "meal", label: { ar: "سناك العصر", en: "Afternoon snack" } },
      { id: "meal5", type: "meal", label: { ar: "العشا وأي وجبات تانية", en: "Dinner and anything else" } },
      {
        id: "dietBefore",
        type: "yesno",
        label: { ar: "مشيت على نظام غذائي قبل كده؟", en: "Have you followed a diet before?" },
        note: { ar: "مين اللي حطهولك؟", en: "Who wrote it for you?" },
      },
      {
        id: "dietResult",
        type: "choice",
        label: { ar: "وصلت لهدفك منه؟", en: "Did it get you to your goal?" },
        options: [o("yes", "أيوه", "Yes"), o("partly", "شوية", "Partly"), o("no", "لأ", "No")],
        note: { ar: "إيه السبب في رأيك؟", en: "Why not, in your opinion?" },
        noteWhen: ["partly", "no"],
        showIf: { id: "dietBefore", value: "yes" },
      },
    ],
  },
  {
    id: "taste",
    title: { ar: "ذوقك في الأكل", en: "Your taste" },
    subtitle: { ar: "على أساسها بنجهّز نظامك، بمساعدة الذكاء الاصطناعي ومراجعة الكابتن.", en: "Your plan is prepared from these, with AI help and your coach's review." },
    questions: [
      {
        id: "allergies",
        type: "multi",
        required: true,
        label: { ar: "عندك حساسية من أكل معيّن؟", en: "Any food allergies?" },
        options: [
          o("none", "مفيش حساسية", "No allergies"),
          o("milk", "اللبن ومنتجاته", "Milk and dairy"),
          o("egg", "البيض", "Eggs"),
          o("fish", "السمك", "Fish"),
          o("shellfish", "الجمبري والبحريات", "Shellfish"),
          o("nuts", "المكسرات والسوداني", "Nuts and peanuts"),
          o("gluten", "القمح (جلوتين)", "Wheat (gluten)"),
          o("legumes", "الفول والبقوليات", "Fava beans and legumes"),
          o("sesame", "السمسم والطحينة", "Sesame and tahini"),
          o("other", "حاجة تانية", "Something else"),
        ],
        note: { ar: "اكتب الأكل اللي عندك حساسية منه", en: "Which foods?" },
        noteWhen: ["other"],
        noteRequired: true,
        alertOn: ["milk", "egg", "fish", "shellfish", "nuts", "gluten", "legumes", "sesame", "other"],
      },
      {
        id: "proteins",
        type: "multi",
        required: true,
        label: { ar: "إيه أكتر أنواع البروتين اللي بتحبها؟ اختار كل اللي يناسبك", en: "Which proteins do you like most? Pick all that suit you" },
        options: [
          o("chicken", "فراخ", "Chicken"),
          o("beef", "لحمة", "Red meat"),
          o("fish", "سمك وتونة", "Fish and tuna"),
          o("seafood", "جمبري وبحريات", "Shrimp and seafood"),
          o("eggs", "بيض", "Eggs"),
          o("dairy", "جبن وزبادي", "Cheese and yogurt"),
          o("legumes", "فول وعدس وبقوليات", "Beans and lentils"),
          o("turkey", "ديك رومي", "Turkey"),
          o("liver", "كبدة", "Liver"),
          o("whey", "بروتين باودر", "Protein powder"),
        ],
      },
      {
        id: "carbsLiked",
        type: "multi",
        label: { ar: "بتحب أنهي نشويات؟", en: "Which carbs do you like?" },
        options: [
          o("rice", "رز", "Rice"),
          o("bread", "عيش بلدي", "Baladi bread"),
          o("pasta", "مكرونة", "Pasta"),
          o("potato", "بطاطس", "Potatoes"),
          o("sweetpotato", "بطاطا", "Sweet potatoes"),
          o("oats", "شوفان", "Oats"),
          o("bulgur", "برغل وفريك", "Bulgur and freekeh"),
          o("toast", "توست", "Toast"),
        ],
      },
      {
        id: "diet",
        type: "choice",
        required: true,
        label: { ar: "نظام أكلك", en: "How do you eat?" },
        options: [
          o("all", "باكل كل حاجة", "I eat everything"),
          o("vegetarian", "نباتي (باكل بيض ولبن)", "Vegetarian"),
          o("vegan", "نباتي صرف", "Vegan"),
        ],
      },
      { id: "favorites", type: "area", label: { ar: "أكلات بتحبها ونفسك تبقى في النظام", en: "Foods you love and want in the plan" } },
      { id: "dislikes", type: "area", label: { ar: "أكلات مش بتحبها ومش عايزها خالص", en: "Foods you dislike and never want" }, placeholder: { ar: "مثلاً: كوسة، سمك، لبن رايب", en: "e.g. zucchini, fish, buttermilk" } },
      {
        id: "mealsPerDay",
        type: "choice",
        required: true,
        label: { ar: "عايز تاكل كام وجبة في اليوم؟", en: "How many meals a day suit you?" },
        options: [
          o("3", "٣ وجبات", "3 meals"),
          o("4", "٤ وجبات", "4 meals"),
          o("5", "٥ وجبات", "5 meals"),
          o("6", "٦ وجبات", "6 meals"),
        ],
      },
      {
        id: "cooking",
        type: "choice",
        label: { ar: "بتجيب أكلك منين؟", en: "Where does your food come from?" },
        options: [
          o("home", "مطبوخ في البيت", "Cooked at home"),
          o("self", "بطبخ لنفسي", "I cook for myself"),
          o("quick", "حاجات سريعة من غير طبخ", "Quick, no cooking"),
          o("out", "أغلبه من برّه", "Mostly from outside"),
        ],
      },
      {
        id: "budget",
        type: "choice",
        label: { ar: "ميزانية الأكل", en: "Food budget" },
        options: [
          o("low", "اقتصادية", "Economical"),
          o("mid", "متوسطة", "Average"),
          o("open", "مفتوحة", "Flexible"),
        ],
      },
    ],
  },
  {
    id: "consumption",
    title: { ar: "بتاكل ده قد إيه؟", en: "How often?" },
    subtitle: { ar: "دوس على العمود اللي يناسبك.", en: "Tap the bar that fits you." },
    questions: [
      {
        id: "water",
        type: "number",
        label: { ar: "بتشرب كام لتر مية في اليوم؟", en: "Litres of water a day" },
        min: 0,
        max: 8,
        step: 0.25,
        start: 2,
        unit: { ar: "لتر", en: "L" },
      },
      {
        id: "vegetables",
        type: "freq",
        label: { ar: "الخضار", en: "Vegetables" },
        note: { ar: "مسلوق ولا مشوي ولا ني؟", en: "Boiled, grilled or raw?" },
        noteWhen: ["rare", "often", "daily", "multi"],
      },
      { id: "fruit", type: "freq", label: { ar: "الفاكهة", en: "Fruit" } },
      { id: "bread", type: "freq", label: { ar: "العيش", en: "Bread" } },
      { id: "pasta", type: "freq", label: { ar: "المكرونة والحلويات والبسكويت", en: "Pasta, sweets and biscuits" } },
      { id: "sugar", type: "freq", label: { ar: "السكر أو الشراب المحلّى المضاف", en: "Added sugar or syrup" } },
      { id: "soda", type: "freq", label: { ar: "المشروبات الغازية", en: "Soft drinks" } },
      { id: "alcohol", type: "freq", label: { ar: "الكحول", en: "Alcohol" } },
      { id: "snacks", type: "freq", label: { ar: "السناكس الجاهزة (بارات، كيك أرز…)", en: "Packaged snacks (bars, rice cakes…)" } },
      { id: "fried", type: "freq", label: { ar: "المقليات والبانيه", en: "Fried and breaded food" } },
      { id: "eatingOut", type: "freq", label: { ar: "الأكل برّه البيت", en: "Eating out" } },
      { id: "dessert", type: "text", label: { ar: "التحلية المعتادة عندك", en: "Your usual dessert" } },
      {
        id: "supplements",
        type: "yesno",
        label: { ar: "بتاخد مكملات غذائية؟", en: "Do you take supplements?" },
        note: { ar: "أنهي مكملات وبأي جرعة؟", en: "Which ones, and how much?" },
      },
      {
        id: "wakeHungry",
        type: "choice",
        label: { ar: "بتصحى جعان ولا بتفطر بحكم العادة؟", en: "Do you wake up hungry, or eat out of habit?" },
        options: [
          o("hungry", "بصحى جعان", "I wake up hungry"),
          o("habit", "بفطر عادة", "I eat out of habit"),
          o("skip", "مش بفطر", "I skip breakfast"),
        ],
      },
    ],
  },
  {
    id: "sleep",
    title: { ar: "نومك وراحتك", en: "Sleep and recovery" },
    subtitle: { ar: "العضل بيتبني وانت نايم.", en: "Muscle is built while you sleep." },
    questions: [
      {
        id: "sleepHours",
        type: "number",
        label: { ar: "بتنام كام ساعة بالليل؟", en: "Hours of sleep a night" },
        min: 2,
        max: 12,
        step: 0.5,
        start: 7,
        unit: { ar: "ساعة", en: "h" },
      },
      { id: "rested", type: "yesno", label: { ar: "بتصحى مرتاح ونشيط؟", en: "Do you wake up rested?" }, alertOn: ["no"] },
      {
        id: "nightWaking",
        type: "yesno",
        label: { ar: "نومك بيتقطع بالليل؟", en: "Do you wake up during the night?" },
        note: { ar: "كام مرة؟", en: "How many times?" },
        alertOn: ["yes"],
      },
      { id: "screens", type: "yesno", label: { ar: "بتستخدم موبايل أو تلفزيون أو كمبيوتر قبل النوم؟", en: "Phone, TV or computer before bed?" } },
      { id: "nap", type: "yesno", label: { ar: "بتاخد قيلولة؟", en: "Do you take naps?" }, note: { ar: "قد إيه؟", en: "For how long?" } },
    ],
  },
  {
    id: "training",
    title: { ar: "خبرتك في التمرين", en: "Your training" },
    subtitle: { ar: "آخر خطوة ونبدأ.", en: "Last stop before we start." },
    questions: [
      {
        id: "gym",
        type: "choice",
        label: { ar: "بتتمرن أو اتمرنت قبل كده في جيم؟", en: "Do you train, or have you trained, in a gym?" },
        options: [
          o("now", "بتمرن دلوقتي", "I train now"),
          o("before", "اتمرنت قبل كده", "I used to"),
          o("never", "أول مرة", "Never"),
        ],
        note: { ar: "بقالك قد إيه وكام يوم في الأسبوع؟", en: "For how long, and how many days a week?" },
        noteWhen: ["now", "before"],
      },
      {
        id: "trainingDays",
        type: "choice",
        required: true,
        label: { ar: "هتتمرن كام يوم في الأسبوع؟", en: "How many days a week will you train?" },
        options: [
          o("none", "مش هتمرن دلوقتي", "Not training now"),
          o("1to2", "يوم أو يومين", "1–2 days"),
          o("3to4", "٣ أو ٤ أيام", "3–4 days"),
          o("5plus", "٥ أيام أو أكتر", "5 or more"),
        ],
      },
      {
        id: "trainingTime",
        type: "choice",
        label: { ar: "بتتمرن إمتى؟", en: "When do you train?" },
        options: [
          o("morning", "الصبح", "Morning"),
          o("afternoon", "العصر", "Afternoon"),
          o("evening", "بالليل", "Evening"),
          o("varies", "بيختلف", "It varies"),
        ],
      },
      { id: "sport", type: "yesno", label: { ar: "بتلعب رياضة معينة؟", en: "Do you play a sport?" }, note: { ar: "إيه هي؟", en: "Which one?" } },
      {
        id: "classes",
        type: "yesno",
        label: { ar: "بتحضر كلاسات زي الكروس فيت أو الزومبا؟", en: "Classes like CrossFit or Zumba?" },
        note: { ar: "أنهي كلاسات؟", en: "Which ones?" },
      },
      {
        id: "cardio",
        type: "yesno",
        label: { ar: "بتجري أو بتركب عجل أو بتمشي؟", en: "Do you run, cycle or walk?" },
        note: { ar: "كام مرة في الأسبوع؟", en: "How many times a week?" },
      },
      {
        id: "other",
        type: "area",
        label: { ar: "فيه حاجة تانية لازم آخد بالي منها؟", en: "Anything else I should take into account?" },
      },
    ],
  },
];

export type IntakeAnswers = Record<string, string>;

export const noteKey = (id: string) => `${id}_note`;

export function isAsked(q: IntakeQuestion, answers: IntakeAnswers): boolean {
  return !q.showIf || answers[q.showIf.id] === q.showIf.value;
}

/** Values of a "multi" answer (a plain answer gives itself). */
export const splitMulti = (v: string | undefined): string[] => (v ? v.split(",").filter(Boolean) : []);

/** Adds or removes one value of a "multi" answer; "none" clears the others. */
export function toggleMulti(current: string | undefined, value: string): string {
  const now = splitMulti(current);
  if (now.includes(value)) return now.filter((x) => x !== value).join(",");
  return (value === "none" ? [value] : [...now.filter((x) => x !== "none"), value]).join(",");
}

/** Answers of this question the coach must notice. */
export const isAlert = (q: IntakeQuestion, answers: IntakeAnswers): boolean =>
  splitMulti(answers[q.id]).some((v) => q.alertOn?.includes(v));

/** Whether the question's free-text detail applies to the current answer. */
export function wantsNote(q: IntakeQuestion, answers: IntakeAnswers): boolean {
  const v = answers[q.id];
  if (!q.note || !v) return false;
  return (q.noteWhen ?? (q.type === "yesno" ? ["yes"] : [v])).some((x) => splitMulti(v).includes(x));
}

export function optionsOf(q: IntakeQuestion): IntakeOption[] {
  if (q.type === "yesno") return YES_NO;
  if (q.type === "freq") return FREQUENCY;
  return q.options ?? [];
}

/** Whole years between a YYYY-MM-DD birth date and today, or null when invalid. */
export function ageFrom(birthDate: string | undefined, now = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate ?? "");
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const real = new Date(Date.UTC(y, mo - 1, d));
  if (real.getUTCMonth() !== mo - 1 || real.getUTCDate() !== d) return null;
  const beforeBirthday = now.getMonth() + 1 < mo || (now.getMonth() + 1 === mo && now.getDate() < d);
  return now.getFullYear() - y - (beforeBirthday ? 1 : 0);
}

const MAX_TEXT = 1000;

/** The answer cleaned up, or null when it isn't a valid value for the question. */
function cleanValue(q: IntakeQuestion, raw: string): string | null {
  const v = raw.trim();
  if (!v) return null;
  switch (q.type) {
    case "choice":
    case "yesno":
    case "freq":
      return optionsOf(q).some((x) => x.value === v) ? v : null;
    case "multi": {
      const picked = optionsOf(q).map((x) => x.value).filter((x) => splitMulti(v).includes(x));
      return picked.length === 0 ? null : (picked.length > 1 ? picked.filter((x) => x !== "none") : picked).join(",");
    }
    case "number": {
      const n = Number(v);
      return Number.isFinite(n) && n >= (q.min ?? -Infinity) && n <= (q.max ?? Infinity) ? String(n) : null;
    }
    case "date": {
      const age = ageFrom(v);
      if (age === null || age < 0) return null;
      return q.id === "birthDate" && (age < 10 || age > 90) ? null : v;
    }
    default:
      return v.slice(0, MAX_TEXT);
  }
}

/**
 * Keeps only known, valid answers to questions that are actually asked.
 * `missing` lists required questions left without a valid answer.
 */
export function cleanIntake(raw: Record<string, unknown>, chapters = INTAKE_CHAPTERS): { answers: IntakeAnswers; missing: string[] } {
  const str = (k: string) => (typeof raw[k] === "string" ? (raw[k] as string) : "");
  const answers: IntakeAnswers = {};
  const questions = chapters.flatMap((c) => c.questions);
  for (const q of questions) {
    const v = cleanValue(q, str(q.id));
    if (v !== null) answers[q.id] = v;
  }
  for (const q of questions) {
    // A chapter checked on its own may depend on an answer from another one.
    if (!isAsked(q, { ...(raw as IntakeAnswers), ...answers })) {
      delete answers[q.id];
      continue;
    }
    if (wantsNote(q, answers)) {
      const n = str(noteKey(q.id)).trim().slice(0, MAX_TEXT);
      if (n) answers[noteKey(q.id)] = n;
    }
  }
  const missing = questions
    .filter((q) => q.required && isAsked(q, { ...(raw as IntakeAnswers), ...answers }) && (!answers[q.id] || (q.noteRequired && wantsNote(q, answers) && !answers[noteKey(q.id)])))
    .map((q) => q.id);
  return { answers, missing };
}
