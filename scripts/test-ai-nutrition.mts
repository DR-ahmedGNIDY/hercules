/**
 * Questionnaire -> AI nutrition draft -> coach approval, against a throwaway
 * in-memory MongoDB and a faked Gemini:
 *
 *   npx tsx scripts/test-ai-nutrition.mts
 */
process.env.MONGOMS_DOWNLOAD_DIR ||= "G:\\mongo-memory-server-cache\\binaries";
process.env.TEMP = "G:\\mongo-memory-server-cache\\tmp";
process.env.TMP = "G:\\mongo-memory-server-cache\\tmp";
process.env.GEMINI_API_KEY = "test-key";
delete process.env.GEMINI_MODEL;

const { MongoMemoryServer } = await import("mongodb-memory-server");
const mem = await MongoMemoryServer.create({ instance: { launchTimeout: 120_000 } });
process.env.MONGODB_URI = mem.getUri();
process.env.MONGODB_DB = "ai_nutrition_test";

const mongoose = (await import("mongoose")).default;
const { Types } = mongoose;
const { User } = await import("@/models/User");
const { Food } = await import("@/models/Food");
const { ClientIntake } = await import("@/models/ClientIntake");
const { NutritionPlan } = await import("@/models/NutritionPlan");
const { Notification } = await import("@/models/Notification");
const { cleanIntake, toggleMulti } = await import("@/config/intake-form");
const { dailyTargets } = await import("@/lib/generator/targets");
const { foodsForClient, scrub, SENT_TO_AI, hasUnknownAllergy } = await import("@/lib/ai/intake-foods");
const drafts = await import("@/lib/services/nutrition-draft");
const { getOwnActivePlan } = await import("@/lib/services/client-self");
const { setMealDone } = await import("@/lib/services/meal-logs");
const { loadFoodPool } = await import("@/lib/services/nutrition-generator");

let failed = 0;
function check(name: string, cond: unknown, detail?: unknown) {
  console.log(`${cond ? "✓" : "✗"} ${name}${cond || detail === undefined ? "" : ` — ${JSON.stringify(detail)}`}`);
  if (!cond) failed++;
}

// ---- Fake Gemini: always picks the first foods it was offered ----
let sent: string[] = [];
let mode: "ok" | "down" = "ok";
const realFetch = globalThis.fetch;
globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
  if (!String(url).includes("generativelanguage.googleapis.com")) return realFetch(url, init);
  sent.push(String(init?.body));
  if (mode === "down") return new Response("{}", { status: 400 });
  const meals = [0, 1, 2, 3, 4, 5].map((meal) => ({ meal, foods: [0, 1, 2] }));
  return Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ meals }) }] }, finishReason: "STOP" }] });
}) as typeof fetch;

type Row = [string, string, string, number, number, number];
const FOODS: Row[] = [
  ["صدر دجاج مشوي", "Grilled Chicken Breast", "protein", 31, 0, 4], ["سمك بلطي مشوي", "Grilled Tilapia", "protein", 26, 0, 3],
  ["تونة معلبة في الماء", "Canned Tuna (in water)", "protein", 26, 0, 1], ["بيض مسلوق", "Boiled Egg", "protein", 13, 1, 11],
  ["لحم بقري مشوي", "Grilled Beef", "protein", 27, 0, 10], ["عدس مطبوخ", "Cooked Lentils", "protein", 9, 20, 0.4],
  ["جبنة قريش", "Cottage Cheese", "protein", 11, 3, 4], ["ديك رومي مشوي", "Roast Turkey Breast", "protein", 29, 0, 2],
  ["أرز أبيض مطبوخ", "Cooked White Rice", "carbs", 2.7, 28, 0.3], ["خبز بلدي", "Egyptian Flatbread", "carbs", 9, 55, 1],
  ["بطاطس مسلوقة", "Boiled Potato", "carbs", 2, 20, 0.1], ["شوفان مطبوخ بالماء", "Oatmeal (cooked)", "carbs", 2.5, 12, 1.5],
  ["خيار", "Cucumber", "vegetables", 0.7, 3.6, 0.1], ["كوسة", "Zucchini", "vegetables", 1.2, 3, 0.3], ["جزر", "Carrot", "vegetables", 0.9, 10, 0.2],
  ["موز", "Banana", "fruits", 1.1, 23, 0.3], ["تفاح", "Apple", "fruits", 0.3, 14, 0.2], ["فراولة", "Strawberries", "fruits", 0.7, 8, 0.3],
  ["لوز", "Almonds", "healthy_fats", 21, 22, 50], ["زيت زيتون", "Olive Oil", "healthy_fats", 0, 0, 100], ["طحينة", "Tahini", "healthy_fats", 17, 21, 54],
  ["زبادي قليل الدسم", "Low-Fat Yogurt", "dairy", 5, 7, 1.5], ["حليب كامل الدسم", "Whole Milk", "dairy", 3.2, 4.8, 3.3],
  ["دونات", "Donut", "snacks", 5, 50, 25], ["دقيق أبيض", "White Flour", "carbs", 10, 76, 1],
];
const answers = {
  gender: "male", birthDate: "1990-04-17", weight: "90", height: "178", city: "Tanta", email: "secret@example.com",
  mainGoal: "fat_loss", goal1: "GOALTEXT", conditions: "yes", conditions_note: "DIABETES", medications: "yes", medications_note: "METFORMIN", injuries: "no",
  workActivity: "sitting", steps: "3to6", trainingDays: "3to4", other: "OTHERTEXT",
  allergies: "nuts", proteins: "chicken,eggs", diet: "all", mealsPerDay: "4",
  favorites: "رز بلبن، كلمني 01012345678 عمري 36 سنة", dislikes: "كوسة",
};

try {
  await (await import("@/lib/db")).connectToDatabase();
  for (const [nameAr, nameEn, category, protein, carbs, fat] of FOODS) {
    await Food.create({ nameAr, nameEn, category, protein, carbs, fat, calories: protein * 4 + carbs * 4 + fat * 9, fiber: 1, unit: "100g", unitGrams: 100, isSystem: true });
  }
  const coach = await User.create({ username: "coach", name: "Coach", role: "coach", passwordHash: "x" });
  const coachId = String(coach._id);
  const newClient = async (n: string, a: Record<string, string>, signupStatus = "approved") => {
    const u = await User.create({ username: n, name: `NAME${n}`, phone: "+201000000000", role: "client", passwordHash: "x", clientProfile: { coach: coach._id, signupStatus } });
    await ClientIntake.create({ client: u._id, coach: coach._id, answers: cleanIntake(a).answers, submittedAt: new Date() });
    return String(u._id);
  };
  const pool = await loadFoodPool({ role: "coach", coachId });
  check("food library loaded", pool.length === FOODS.length, pool.length);

  // ---- Questionnaire ----
  check("test answers are complete", cleanIntake(answers).missing.length === 0, cleanIntake(answers).missing);
  check("multi answers: unknown values dropped, 'none' stands alone",
    cleanIntake({ ...answers, proteins: "fish,bogus,chicken" }).answers.proteins === "chicken,fish" &&
      cleanIntake({ ...answers, allergies: "none,egg" }).answers.allergies === "egg" && cleanIntake({ ...answers, proteins: "bogus" }).missing.includes("proteins"));
  check("multi toggling", toggleMulti("egg,fish", "none") === "none" && toggleMulti("none", "egg") === "egg" && toggleMulti("egg", "egg") === "");
  check("'something else' allergy needs its detail", cleanIntake({ ...answers, allergies: "other" }).missing.includes("allergies") && !cleanIntake({ ...answers, allergies: "other", allergies_note: "موز" }).missing.includes("allergies"));
  check("pregnancy is asked of women only", cleanIntake({ ...answers, gender: "female" }).missing.includes("pregnancy"));

  // ---- Targets ----
  const t = dailyTargets({ gender: "male", age: 36, weight: 90, height: 178, goal: "fat_loss", workActivity: "sitting", trainingDays: "3to4" });
  // BMR 10*90 + 6.25*178 - 5*36 + 5 = 1837.5; x1.4 = 2572.5; x0.8 = 2058
  check("calories follow the formula", t.bmr === 1838 && t.maintenance === 2573 && t.calories === 2100, t);
  check("macro shares add up to 100", t.ratio.protein! + t.ratio.carbs! + t.ratio.fat! === 100, t.ratio);
  const small = dailyTargets({ gender: "female", age: 60, weight: 45, height: 150, goal: "fat_loss" });
  check("never under the safe minimum", small.calories >= 1200 && small.warnings.includes("raised_to_minimum"), small);
  const thin = dailyTargets({ gender: "female", age: 25, weight: 45, height: 170, goal: "fat_loss" });
  check("no cut for an underweight client", thin.warnings.includes("underweight") && thin.calories >= thin.maintenance, thin);

  // ---- Foods allowed ----
  const names = (a: Record<string, string>) => foodsForClient(pool, a).map((f) => f.nameEn);
  const has = (a: Record<string, string>, ...n: string[]) => n.filter((x) => names(a).includes(x));
  check("sweets and raw flour are left out", has({}, "Donut", "White Flour").length === 0);
  check("allergies: milk", has({ allergies: "milk" }, "Cottage Cheese", "Low-Fat Yogurt", "Whole Milk").length === 0);
  check("allergies: egg, fish, gluten, sesame, legumes",
    has({ allergies: "egg,fish,gluten,sesame,legumes" }, "Boiled Egg", "Grilled Tilapia", "Canned Tuna (in water)", "Egyptian Flatbread", "Oatmeal (cooked)", "Tahini", "Cooked Lentils").length === 0);
  check("allergies: typed in Arabic or English", has({ allergies: "other", allergies_note: "عندي حساسية من الموز والفراولة" }, "Banana", "Strawberries").length === 0 && has({ allergies: "other", allergies_note: "strawberry" }, "Strawberries").length === 0);
  check("unknown typed allergy is flagged", hasUnknownAllergy(pool, { allergies: "other", allergies_note: "xyzzy" }) && !hasUnknownAllergy(pool, { allergies: "other", allergies_note: "موز" }));
  check("unchosen meats are left out, chosen ones ranked first", has({ proteins: "chicken" }, "Grilled Tilapia", "Grilled Beef", "Roast Turkey Breast").length === 0 && foodsForClient(pool, { proteins: "chicken" }).find((f) => f.nameEn === "Grilled Chicken Breast")?.priority === 5);
  check("dislikes are left out", has({ dislikes: "كوسة، السمك" }, "Zucchini", "Grilled Tilapia").length === 0);
  check("a dislike must match the whole phrase", has({ dislikes: "فراخ مسلوقة" }, "Grilled Chicken Breast", "Boiled Potato").length === 2);

  // ---- What reaches the AI ----
  check("age isn't in the allowed answers", !SENT_TO_AI.some((k) => ["birthDate", "city", "email", "conditions", "medications", "injuries", "pregnancy", "cycle", "other", "goal1"].includes(k)));
  check("typed ages and numbers are removed", ["عندي ٣٦ سنة", "عمري 36", "I'm 36 years old", "a@b.com", "0101 234 5678"].every((s) => !/\d|@/.test(scrub(s))), ["عندي ٣٦ سنة", "عمري 36", "I'm 36 years old"].map(scrub));
  check("quantities are kept", scrub("3 بيضات و 200 جم فراخ") === "3 بيضات و 200 جم فراخ", scrub("3 بيضات و 200 جم فراخ"));

  // ---- Draft ----
  const id = await newClient("anna", answers);
  const res = await drafts.generateDraftFromIntake(coachId, id);
  check("draft is generated", res.ok, res);
  const body = sent.join("\n");
  const leaked = ["1990", "04-17", "36", "سنة", "NAMEanna", "0101234", "+2010", "Tanta", "secret@", "DIABETES", "METFORMIN", "GOALTEXT", "OTHERTEXT", id, coachId].filter((x) => body.includes(x));
  check("nothing identifying, no age, nothing medical is sent", sent.length === 1 && leaked.length === 0, leaked);
  check("likes, allergies and body data are sent", ["Chicken, Eggs", "Nuts and peanuts", "رز بلبن", "90 kg", "كوسة", "4 meals"].every((x) => body.includes(x)));
  const state = await drafts.getDraftState(coachId, id);
  const items = (state.plan?.meals ?? []).flatMap((m) => m.items.map((i) => i.nameEn));
  check("draft has 4 meals and no allergens or dislikes", state.plan?.meals.length === 4 && !items.some((n) => ["Almonds", "Zucchini", "Grilled Tilapia"].includes(n)), items);
  const meals = state.plan?.meals ?? [];
  check("every main meal has a protein", meals.filter((m) => m.type !== "snack").every((m) => m.items.some((i) => FOODS.some((f) => f[1] === i.nameEn && f[2] === "protein"))), items);
  check("portions are realistic", meals.flatMap((m) => m.items).every((i) => i.quantity <= 330 && (i.nameEn !== "Boiled Egg" || i.quantity <= 165) && (i.nameEn !== "Olive Oil" || i.quantity <= 15)), meals.flatMap((m) => m.items.map((i) => [i.nameEn, i.quantity])));
  check("draft is close to the target", Math.abs(state.plan!.totals.calories - state.plan!.ai!.calories) / state.plan!.ai!.calories < 0.1, [state.plan?.totals, state.plan?.ai]);
  check("coach is notified, client isn't", (await Notification.countDocuments({ recipient: coachId, type: "new_nutrition_plan" })) === 1 && (await Notification.countDocuments({ recipient: id })) === 0);
  check("client doesn't see the draft", (await getOwnActivePlan(id)) === null);
  check("client can't log a draft's meals", await setMealDone(id, String(state.plan!._id), 0, true).then(() => false, () => true));

  // ---- Run rules ----
  await drafts.autoGenerateDraft(id);
  check("automatic run doesn't repeat", sent.length === 1);
  const again = await Promise.all([drafts.generateDraftFromIntake(coachId, id), drafts.generateDraftFromIntake(coachId, id)]);
  check("two clicks run once", again.filter((r) => r.ok).length === 1 && again.some((r) => !r.ok && r.code === "RUNNING"), again);
  check("regenerating replaces the draft", (await NutritionPlan.countDocuments({ client: id })) === 1);
  mode = "down";
  const before = (await drafts.getDraftState(coachId, id)).plan?._id;
  const bad = await drafts.generateDraftFromIntake(coachId, id);
  const after = await drafts.getDraftState(coachId, id);
  check("a failed run keeps the draft and says why", !bad.ok && String(after.plan?._id) === String(before) && after.error !== null && !after.running, [bad, after.error]);
  mode = "ok";
  const calls = sent.length;
  const teen = await newClient("teen", { ...answers, birthDate: `${new Date().getFullYear() - 15}-01-01` });
  const preg = await newClient("preg", { ...answers, gender: "female", pregnancy: "pregnant" });
  const r1 = await drafts.generateDraftFromIntake(coachId, teen);
  const r2 = await drafts.generateDraftFromIntake(coachId, preg);
  check("under 18 and pregnant clients never reach the AI", !r1.ok && r1.code === "UNDER_18" && !r2.ok && r2.code === "PREGNANCY" && sent.length === calls, [r1, r2]);
  const pending = await newClient("pending", answers, "pending");
  await drafts.autoGenerateDraft(pending);
  check("nothing runs before activation", sent.length === calls);
  const auto = await newClient("auto", answers);
  await drafts.autoGenerateDraft(auto);
  check("runs by itself after activation", (await drafts.getDraftState(coachId, auto)).plan !== null);
  const other = String(new Types.ObjectId());
  check("another coach can't generate or approve", (await drafts.generateDraftFromIntake(other, id).then(() => false, () => true)) && (await drafts.approveDraft(other, String(before), []).then(() => false, () => true)));

  // ---- Approval ----
  await NutritionPlan.create({ client: id, coach: coach._id, nameAr: "قديم", nameEn: "Old", meals: [], status: "active" });
  const plan = (await drafts.getDraftState(coachId, id)).plan!;
  const edited = JSON.parse(JSON.stringify(plan.meals.slice(0, 3)));
  await drafts.approveDraft(coachId, String(plan._id), edited);
  const mine = await getOwnActivePlan(id);
  check("client gets the approved plan with the coach's edits", String(mine?._id) === String(plan._id) && mine?.meals.length === 3);
  check("the old plan is archived", (await NutritionPlan.countDocuments({ client: id, status: "active" })) === 1);
  check("client is notified", (await Notification.countDocuments({ recipient: id, type: "new_nutrition_plan", link: "/client/nutrition" })) === 1);
  check("a plan can't be approved twice", await drafts.approveDraft(coachId, String(plan._id), edited).then(() => false, () => true));
} finally {
  await mongoose.disconnect();
  await mem.stop();
}
console.log(failed ? `\n${failed} failed` : "\nAll passed");
process.exit(failed ? 1 : 0);
