import type { EngineFood } from "@/lib/generator/types";
import { portionOf } from "./portions";
import { FREQUENCY, INTAKE_CHAPTERS, isAsked, noteKey, optionsOf, splitMulti, type IntakeAnswers } from "@/config/intake-form";
import type { GeneratorGoal, ClientGoal } from "@/lib/constants";

/**
 * Turns questionnaire answers into (1) the foods a client may be given and
 * (2) the lines about them sent to the AI. Allergies are enforced here, by
 * removing foods before the AI sees them: its obedience is not relied on.
 * A match too many only costs variety, so the patterns lean towards excluding.
 */
const EGG = /\begg(s)?\b|omelet|mayonnaise|(^|\s)(ال)?بيض(\s|$)|عجه|اومليت|مايونيز/;
const FISH = /fish(?! ?oil)|tuna|salmon|tilapia|mackerel|sardine|mullet|sea bass|marlin|\broe\b|سمك|تونه|بطارخ|بلطي|سلمون|سردين|ماكريل/;
const SHELLFISH = /shrimp|prawn|calamari|squid|mussel|lobster|\bcrab\b|oyster|clam|sea snail|seafood|جمبري|كاليماري|حبار|بلح البحر|استاكوزا|سرطان|كابوريا|محار|بطلينوس|حلزون/;
const LEGUME = /bean|lentil|chickpea|\bpeas?\b|lupin|soy|tofu|edamame|hummus|falafel|plant protein|(^|\s)(ال)?فول|عدس|حمص|فاصوليا|لوبيا|بازلاء|بسله|ترمس|صويا|طعميه|بروتين نباتي/;
const BAKED = /pancake|waffle|croissant|feteer|fino|roll|biscuit|cookie|cake|luqaimat|بان كيك|وافل|كرواسون|فطير|فينو|بسكويت|كيك|لقيمات/;

const ALLERGY: Record<string, (f: EngineFood, name: string) => boolean> = {
  milk: (f, n) => f.category === "dairy" || BAKED.test(n) || /milk|chees|yogh?urt|whey|cream|butter|ghee|labneh|pudding|lasagna|mashed|protein (shake|powder)|ma'amar|breaded|deli|hot dog|sausage|curry|fajita|shawarma|معمر|بانيه|جبن|حليب|لبن|زبادي|زبده|سمن|قشطه|كريم|واي/.test(n),
  egg: (_f, n) => EGG.test(n) || BAKED.test(n) || /breaded|noodle|fried rice|ma'amar|بانيه|نودلز|معمر/.test(n),
  fish: (_f, n) => FISH.test(n) || /fish oil/.test(n),
  shellfish: (_f, n) => SHELLFISH.test(n),
  nuts: (_f, n) => /almond|walnut|cashew|pistachio|pecan|macadamia|peanut|\bnuts?\b|hazelnut|granola|لوز|بندق|كاجو|فستق|جوز(?! ?(ال)?هند)|بقان|مكاديميا|مكسرات|سوداني|جرانولا/.test(n),
  gluten: (_f, n) => BAKED.test(n) || /wheat|bread|toast|pasta|spaghetti|vermicelli|couscous|bulgur|freekeh|barley|\boats?\b|oatmeal|cereal|flakes|granola|noodle|lasagna|filo|flour|seitan|tortilla|\bmac\b|sausage|hot dog|kofta|deli|pastrami|fried rice|curry|fajita|shawarma|قمح|خبز|عيش|توست|مكرونه|معكرونه|شعريه|كسكس|برغل|فريك|شعير|شوفان|جريش|دقيق|رقاق|بانيه|سيتان|نودلز|لازانيا|جرانولا|كورن فليكس|سيريال/.test(n),
  legumes: (_f, n) => LEGUME.test(n) || /peanut|fried rice|سوداني/.test(n),
  sesame: (_f, n) => /sesame|tahini|hummus|halva|shawarma|سمسم|طحين|حمص/.test(n),
};

/** Which protein answers a food belongs to. */
const PROTEIN: Record<string, RegExp> = {
  chicken: /chicken|quail|دجاج|فراخ|سمان/,
  turkey: /turkey|ديك رومي|حبش/,
  beef: /beef|pastrami|بسطرمه|steak|veal|lamb|kofta|kebab|بقري|بتلو|ضاني|غنم|كفته|كباب|ستيك|لحم/,
  liver: /liver|gizzard|كبده|قوانص/,
  fish: FISH,
  seafood: SHELLFISH,
  eggs: EGG,
  // Never offered as a choice, so never used unless the coach adds it.
  other: /rabbit|duck meat|ارنب|لحم بط/,
  dairy: /chees|yogh?urt|جبن|زبادي/,
  legumes: LEGUME,
  whey: /whey|protein powder|واي|بروتين نباتي/,
};
/** The library's names for each carb answer. */
const CARBS: Record<string, RegExp> = {
  rice: /\brice\b(?! pudding)/,
  bread: /flatbread|pita|whole wheat bread|barley bread|whole grain bread/,
  pasta: /pasta|spaghetti|vermicelli/,
  potato: /(?<!sweet )potato(?!.*chips)/,
  sweetpotato: /sweet potato/,
  oats: /\boat/,
  bulgur: /bulgur|freekeh/,
  toast: /toast/,
};

/** Left out unless chosen. The rest are light breakfast proteins: kept, ranked last. */
const ONLY_IF_CHOSEN = ["chicken", "turkey", "beef", "liver", "fish", "seafood", "whey", "other"];

/** Not meals: raw ingredients, sweets, and pork. */
const NEVER = /\braw\b|flour|filo|\bskin\b|(?<!turkey )bacon|pork|\bham\b|ice cream|mousse|كاسترد|condensed|candy|chocolate|crackers|halva|syrup|دقيق|بيكون|خنزير/;

/** One spelling for Arabic letters people type interchangeably. */
export function normalizeFood(s: string): string {
  return s
    .toLowerCase()
    .replace(/[\u064B-\u0652]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}
const nameOf = (f: EngineFood) => normalizeFood(`${f.nameEn} | ${f.nameAr}`).replace(/\s*\|\s*/g, " ");

function proteinGroups(name: string): string[] {
  const g = Object.keys(PROTEIN).filter((k) => PROTEIN[k].test(name));
  // "لحم مفروم ديك رومي" and "chicken liver" are what the specific word says.
  if (g.includes("liver")) return ["liver"];
  if (g.includes("turkey")) return ["turkey"];
  return g;
}

const STOP = new Set(["حساسيه", "عندي", "انواع", "كل", "من", "اكل", "اي", "حاجه", "شويه", "مش", "بحب", "عايز", "خالص", "غير", "بدون", "with", "and", "the", "dont", "like", "allergy", "allergic", "food", "all"]);
const SAME: Record<string, string> = { فراخ: "دجاج", رز: "ارز", مكرونه: "معكرونه", كابوريا: "سرطان" };

/** The spellings a typed word may have in the library ("والفراخ" -> "دجاج"). */
const spellings = (word: string): string[] =>
  [...new Set([word, word.replace(/^و?ال/, ""), word.replace(/^و/, "")])]
    .flatMap((w) => (SAME[w] ? [w, SAME[w]] : [w]))
    // "مسلوقه" also means "مسلوق", "strawberry" also "strawberries".
    .flatMap((w) => [w, w.length > 3 ? w.replace(/(ه|ies|es|s|y)$/, "") : w])
    .filter((w) => w.length >= 3 && !STOP.has(w));

/** Phrases, each a list of words, each a list of spellings found in the library. */
function typedFoods(text: string, names: string[]): string[][][] {
  // A word found in a big part of the library isn't naming one food.
  const known = (w: string) => {
    const hits = names.filter((n) => n.includes(w)).length;
    return hits > 0 && hits < names.length / 4;
  };
  return normalizeFood(text)
    .split(/[,،.;؛/+()\n-]+|\s(?:و|او|and|or)\s|\s(?=وال)/)
    .map((phrase) => phrase.split(/\s+/).map((w) => spellings(w).filter(known)).filter((w) => w.length > 0))
    .filter((phrase) => phrase.length > 0);
}

/** True when a typed allergy names nothing we recognise, so only the coach can check it. */
export function hasUnknownAllergy(pool: EngineFood[], answers: IntakeAnswers): boolean {
  return (
    splitMulti(answers.allergies).includes("other") &&
    typedFoods(answers[noteKey("allergies")] ?? "", pool.map(nameOf)).length === 0
  );
}

export function foodsForClient(pool: EngineFood[], answers: IntakeAnswers): EngineFood[] {
  const allergies = splitMulti(answers.allergies);
  const names = pool.map(nameOf);
  // For an allergy any of the words is enough; a dislike must match the whole
  // phrase, so "boiled chicken" doesn't take away grilled chicken.
  const typed = allergies.includes("other") ? typedFoods(answers[noteKey("allergies")] ?? "", names).flat(2) : [];
  const disliked = typedFoods(answers.dislikes ?? "", names);
  const liked = splitMulti(answers.proteins);
  const carbs = splitMulti(answers.carbsLiked);
  const out: EngineFood[] = [];
  for (const food of pool) {
    const f = { ...food };
    if (f.category === "snacks" || f.category === "drinks" || f.category === "supplements") continue;
    const name = nameOf(f);
    if (NEVER.test(name)) continue;
    if (allergies.some((a) => ALLERGY[a]?.(f, name))) continue;
    if (typed.some((w) => name.includes(w))) continue;
    if (disliked.some((phrase) => phrase.every((word) => word.some((w) => name.includes(w))))) continue;
    f.portion = portionOf(f);
    if (f.category === "carbs" && carbs.length > 0) f.priority = carbs.some((c) => CARBS[c]?.test(name)) ? 5 : 2;
    if (f.category !== "protein" || liked.length === 0) {
      out.push(f);
      continue;
    }
    const groups = proteinGroups(name);
    if (groups.some((g) => liked.includes(g))) out.push({ ...f, priority: 5 });
    else if (!groups.some((g) => ONLY_IF_CHOSEN.includes(g))) out.push({ ...f, priority: 1 });
  }
  return out;
}

export function generatorGoal(goal: ClientGoal, diet: string | undefined): GeneratorGoal {
  if (diet === "vegetarian" || diet === "vegan") return diet;
  return goal === "fat_loss" ? "weight_loss" : goal === "muscle_building" ? "muscle_gain" : "balanced";
}

/** Removes what could identify the client, or tell their age, from typed text. */
export function scrub(text: string): string {
  return text
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/\S+@\S+/g, "")
    .replace(/https?:\/\/\S+/g, "")
    .replace(/\+?\d[\d\s-]{6,}\d/g, "")
    .replace(/\d{1,3}\s*[- ]?\s*(سنة|سنه|سنين|عام|years?(\s*-?\s*old)?|yrs?|y\/?o)(?![\p{L}])/giu, "")
    .replace(/((سني|عمري|السن|العمر)|\b(my age is|aged?|i am|i'm))\s*:?\s*\d{1,3}(?!\d)/giu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 300);
}

/**
 * Answers the AI gets. Everything else stays here: name, contacts, birth date
 * and city, the whole medical chapter, and the open "anything else" questions
 * where people write such things.
 */
export const SENT_TO_AI = [
  "gender", "weight", "height", "mainGoal",
  "workHours", "workActivity", "steps", "trainingDays", "trainingTime",
  "meal1", "meal2", "meal3", "meal4", "meal5", "wakeHungry",
  "allergies", "proteins", "carbsLiked", "diet", "favorites", "dislikes", "mealsPerDay", "cooking", "budget",
  "vegetables", "fruit", "bread", "pasta", "sugar", "soda", "snacks", "fried", "eatingOut", "dessert",
];

export function clientLinesForAi(answers: IntakeAnswers): string[] {
  const lines: string[] = [];
  for (const q of INTAKE_CHAPTERS.flatMap((c) => c.questions)) {
    const v = answers[q.id];
    if (!SENT_TO_AI.includes(q.id) || !v || !isAsked(q, answers)) continue;
    const options = q.type === "freq" ? FREQUENCY : optionsOf(q);
    const text = options.length
      ? splitMulti(v).map((x) => options.find((o) => o.value === x)?.label.en ?? "").filter(Boolean).join(", ")
      : q.type === "number" ? `${v} ${q.unit?.en ?? ""}`.trim() : scrub(v);
    const note = scrub(answers[noteKey(q.id)] ?? "");
    if (text || note) lines.push(`- ${q.label.en}: ${[text, note && `"${note}"`].filter(Boolean).join(" — ")}`);
  }
  return lines;
}
