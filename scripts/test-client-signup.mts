/**
 * Client sign-up + packages checks, run against a throwaway in-memory MongoDB:
 *
 *   npx tsx scripts/test-client-signup.mts
 */
process.env.MONGOMS_DOWNLOAD_DIR ||= "G:\\mongo-memory-server-cache\\binaries";
process.env.TEMP = "G:\\mongo-memory-server-cache\\tmp";
process.env.TMP = "G:\\mongo-memory-server-cache\\tmp";

const { MongoMemoryServer } = await import("mongodb-memory-server");
const mem = await MongoMemoryServer.create({ instance: { launchTimeout: 120_000 } });
process.env.MONGODB_URI = mem.getUri();
process.env.MONGODB_DB = "client_signup_test";

const mongoose = (await import("mongoose")).default;
const { User } = await import("@/models/User");
const { Settings } = await import("@/models/Settings");
const { Notification } = await import("@/models/Notification");
const coachSvc = await import("@/lib/services/coach-account");
const pkgSvc = await import("@/lib/services/coaching-packages");
const signup = await import("@/lib/services/client-signup");
const { getClientAccessState } = await import("@/lib/services/subscription");
const { listClients, coachClientStats, deleteClient, createClient, updateClient, findClientsByPhone } = await import("@/lib/services/clients");
const { normalizePhone, phoneTail, looksLikePhone } = await import("@/lib/phone");
const intake = await import("@/lib/services/intake");
const { INTAKE_CHAPTERS, cleanIntake, ageFrom } = await import("@/config/intake-form");
const { ClientIntake } = await import("@/models/ClientIntake");
const { PACKAGES } = await import("@/config/site-content");
const { clientRegisterSchema, packageSchema } = await import("@/lib/validations/client-signup");

let failed = 0;
function check(name: string, cond: unknown) {
  console.log(`${cond ? "✓" : "✗"} ${name}`);
  if (!cond) failed++;
}
async function codeOf(fn: () => Promise<unknown>): Promise<string> {
  try {
    await fn();
    return "";
  } catch (e) {
    return (e as { code?: string }).code ?? "THREW";
  }
}

const base = {
  name: "Mona Ali",
  phone: "+201012345678",
  password: "Passw0rd!",
};

try {
  await (await import("@/lib/db")).connectToDatabase();
  await Settings.create({ key: "global" });

  // ---- No primary coach yet ----
  check(
    "sign-up is closed without a primary coach",
    (await codeOf(() => signup.registerClientAccount({ ...base, packageId: "x" }))) === "SIGNUP_CLOSED",
  );

  const { coachId } = await coachSvc.createCoachAccount({ name: "HERCULES", username: "ahmed", password: "Passw0rd!" });

  // ---- Packages ----
  await pkgSvc.ensureDefaultPackages(coachId);
  await pkgSvc.ensureDefaultPackages(coachId);
  let packages = await pkgSvc.listPackages(coachId);
  check("default packages are seeded once", packages.length === PACKAGES.length);
  check("every seeded package is offered at sign-up", (await pkgSvc.listPackages(coachId, { activeOnly: true })).length === PACKAGES.length);
  const p1 = packages.find((p) => p.months === 1)!;
  const p3 = packages.find((p) => p.months === 3)!;
  check("1-month package: 600 EGP, no discount", p1?.price === 600 && p1.originalPrice === null);
  check("3-month package is the popular one at 1,800", p3?.popular && p3.price === 1800);

  const newId = await pkgSvc.createPackage(coachId, {
    nameAr: "شهرين",
    nameEn: "2 Months",
    months: 2,
    price: 900,
    originalPrice: 800, // not above price → dropped
    featuresAr: ["ميزة ١", "ميزة ٢"],
    featuresEn: ["Feature 1"],
    popular: true,
    isActive: true,
  });
  packages = await pkgSvc.listPackages(coachId);
  const created = packages.find((p) => p.id === newId)!;
  check("new package is appended last", packages[packages.length - 1].id === newId);
  check("original price not above price is dropped", created.originalPrice === null);
  check("features keep both languages per line", created.features.length === 2 && created.features[0].en === "Feature 1");
  check("only one package is popular", packages.filter((p) => p.popular).length === 1 && created.popular);

  await pkgSvc.movePackage(coachId, newId, -1);
  packages = await pkgSvc.listPackages(coachId);
  check("move up changes the order", packages[packages.length - 2].id === newId);

  await pkgSvc.updatePackage(coachId, p1.id, {
    nameAr: p1.name.ar,
    nameEn: p1.name.en,
    months: 1,
    price: 600,
    originalPrice: 1000,
    featuresAr: [],
    featuresEn: [],
    popular: false,
    isActive: false,
  });
  check("hidden package is not offered", !(await pkgSvc.listPackages(coachId, { activeOnly: true })).some((p) => p.id === p1.id));
  check("hide/show toggle brings a package back", (await pkgSvc.setPackageActive(coachId, p1.id, true)) && !!(await pkgSvc.getActivePackage(coachId, p1.id)));
  await pkgSvc.setPackageActive(coachId, p1.id, false);
  check("hidden package can't be chosen", (await pkgSvc.getActivePackage(coachId, p1.id)) === null);

  const other = await coachSvc.createCoachAccount({ name: "Other", username: "other", password: "Passw0rd!" });
  check("another coach can't hide the package", !(await pkgSvc.setPackageActive(other.coachId, p3.id, false)));
  check("another coach can't edit the package", !(await pkgSvc.deletePackage(other.coachId, p3.id)));

  // ---- Sign-up ----
  check(
    "hidden package is rejected at sign-up",
    (await codeOf(() => signup.registerClientAccount({ ...base, packageId: p1.id }))) === "PACKAGE_UNAVAILABLE",
  );

  const { clientId } = await signup.registerClientAccount({ ...base, email: "Mona@X.com", packageId: p3.id });
  const doc = await User.findById(clientId).lean();
  check("client is attached to the primary coach", String(doc?.clientProfile?.coach) === coachId);
  check("email is normalized and a username is generated", !!doc?.username && doc?.email === "mona@x.com");

  // ---- Phone is the client's sign-in identifier ----
  check("phone is stored normalized", doc?.phone === "+201012345678");
  const byPhone = async (typed: string) => (await findClientsByPhone(typed)).map((u) => String(u._id));
  check("local form finds the client", (await byPhone("01012345678")).includes(clientId));
  check("international form finds the client", (await byPhone("+20 101 234 5678")).includes(clientId));
  check("00 prefix form finds the client", (await byPhone("00201012345678")).includes(clientId));
  check("a different number finds nobody", (await byPhone("01099999999")).length === 0);
  check("too-short input finds nobody", (await byPhone("123")).length === 0);
  check("phone lookup never returns non-clients", !(await byPhone("01012345678")).includes(coachId));
  check("helpers", normalizePhone(" +20 (101) 234-5678 ") === "+201012345678" && phoneTail("0101") === null && looksLikePhone("01012345678") && !looksLikePhone("mona.ali"));
  check("client starts pending", doc?.clientProfile?.signupStatus === "pending");
  check("client gets a client code", /^TRG\d{5}$/.test(doc?.clientProfile?.clientCode ?? ""));
  check(
    "requested package snapshot is stored",
    doc?.clientProfile?.requestedPackage?.price === 1800 && doc.clientProfile.requestedPackage.months === 3,
  );
  check("no subscription dates before activation", !doc?.clientProfile?.subscriptionStartDate && !doc?.clientProfile?.subscriptionEndDate);
  check("password is hashed", !!doc?.passwordHash && doc.passwordHash !== base.password);

  check(
    "duplicate phone rejected on sign-up (any form)",
    (await codeOf(() => signup.registerClientAccount({ ...base, phone: "01012345678", packageId: p3.id }))) === "PHONE_TAKEN",
  );
  check(
    "coach cannot add a client with a taken phone",
    (await codeOf(() => createClient(coachId, { name: "Dup", phone: "+2001012345678" }))) === "PHONE_TAKEN",
  );
  const added = await createClient(coachId, { name: "Hany", phone: "+20 0111 222 3333" });
  check("coach-created client returns the login phone", added.credentials.phone === "+2001112223333");
  check("coach-created client is found by the local number", (await byPhone("01112223333")).includes(added.clientId));
  check(
    "editing a client onto a taken phone is rejected",
    (await codeOf(() => updateClient(coachId, added.clientId, { phone: "01012345678" }))) === "PHONE_TAKEN",
  );
  check("re-saving a client's own phone is allowed", await updateClient(coachId, added.clientId, { phone: "+2001112223333" }));
  await deleteClient(coachId, added.clientId);
  check(
    "duplicate email rejected",
    (await codeOf(() => signup.registerClientAccount({ ...base, phone: "+201055555555", email: "mona@x.com", packageId: p3.id }))) === "EMAIL_TAKEN",
  );

  check("pending client is locked out", (await getClientAccessState(clientId)).frozen === true);
  check("pending client is not in the coach's client list", (await listClients(coachId)).length === 0);
  check("pending client is not counted in stats", (await coachClientStats(coachId)).total === 0);
  check("pending client shows in the requests inbox", (await signup.listSignupRequests(coachId)).length === 1);
  check("requests count is 1", (await signup.countSignupRequests(coachId)) === 1);
  check("other coach sees no requests", (await signup.listSignupRequests(other.coachId)).length === 0);
  check(
    "coach is notified of the request",
    (await Notification.countDocuments({ recipient: coachId, type: "new_client", link: "/coach/requests" })) === 1,
  );
  const state = await signup.getSignupState(clientId);
  check("waiting screen state: pending with package", state?.pending === true && state.package?.price === 1800);

  // ---- Questionnaire ----
  check("new sign-up is asked for the questionnaire", state?.needsIntake === true);
  const full = {
    gender: "female", birthDate: "1998-05-20", weight: "70.5", height: "165", mainGoal: "fat_loss", goal1: "  Lose 8 kg ",
    conditions: "no", conditions_note: "stale note", medications: "yes", medications_note: "Vitamin D", injuries: "no",
    pregnancy: "no", trainingDays: "3to4", allergies: "none", proteins: "chicken,eggs", diet: "all", mealsPerDay: "4",
    cycle: "yes", cycle_note: "irregular", vegetables: "daily", vegetables_note: "raw", hacker: "x", steps: "bogus", water: "99",
  };
  const cleaned = cleanIntake(full);
  check("complete answers have nothing missing", cleaned.missing.length === 0);
  check("unknown, invalid and out-of-range answers are dropped", !("hacker" in cleaned.answers) && !cleaned.answers.steps && !cleaned.answers.water);
  check("detail is kept on yes and dropped on no", cleaned.answers.medications_note === "Vitamin D" && !("conditions_note" in cleaned.answers));
  check("period question is asked of women only", cleaned.answers.cycle === "yes" && !cleanIntake({ ...full, gender: "male" }).answers.cycle && !cleanIntake({ ...full, gender: "male" }).answers.cycle_note);
  check("impossible, too young or future birth dates are rejected", ["1998-02-31", "2099-01-01", String(new Date().getFullYear() - 3) + "-01-01", "x"].every((b) => cleanIntake({ ...full, birthDate: b }).missing.includes("birthDate")));
  check("age counts the birthday", ageFrom("2000-06-15", new Date(2026, 5, 14)) === 25 && ageFrom("2000-06-15", new Date(2026, 5, 15)) === 26);
  check("removed questions are no longer stored", ["nationalId", "firstContact", "goal2", "goal3"].every((k) => !(k in cleanIntake({ ...full, [k]: "2020-01-01" }).answers)));
  const ids = INTAKE_CHAPTERS.flatMap((c) => c.questions.map((q) => q.id));
  check("question ids are unique", new Set(ids).size === ids.length);

  await intake.saveIntakeDraft(clientId, { gender: "female", weight: "70" }, 2);
  const draft = await intake.getMyIntake(clientId);
  check("draft is saved and resumes at its chapter", draft?.step === 2 && draft.answers.weight === "70" && draft.submittedAt === null);
  check("coach doesn't see a draft", Object.keys(await intake.getSubmittedIntakes(coachId, [clientId])).length === 0);
  check("incomplete questionnaire isn't sent", (await intake.submitIntake(clientId, { gender: "female" })).includes("birthDate") && (await signup.getSignupState(clientId))?.needsIntake === true);
  check("complete questionnaire is sent", (await intake.submitIntake(clientId, full)).length === 0);
  const filled = await User.findById(clientId).lean();
  check("basics are copied to the profile", filled?.clientProfile?.height === 165 && filled.clientProfile.startWeight === 70.5 && filled.clientProfile.currentWeight === 70.5 && filled.clientProfile.goal === "fat_loss" && filled.clientProfile.age === ageFrom("1998-05-20"));
  check("payment screen comes next", (await signup.getSignupState(clientId))?.needsIntake === false && (await signup.getSignupState(clientId))?.pending === true);
  check("coach reads the answers", (await intake.getSubmittedIntakes(coachId, [clientId]))[clientId]?.answers.goal1 === "Lose 8 kg");
  check("another coach can't read them", Object.keys(await intake.getSubmittedIntakes(other.coachId, [clientId])).length === 0);
  check("coach is told once", (await Notification.countDocuments({ recipient: coachId, titleEn: "Mona Ali completed the questionnaire" })) === 1);
  check("a sent questionnaire can't be changed", (await codeOf(() => intake.submitIntake(clientId, full))) === "INTAKE_CLOSED" && (await codeOf(() => intake.saveIntakeDraft(clientId, {}, 0))) === "INTAKE_CLOSED");

  // ---- Activation ----
  check(
    "another coach can't activate the request",
    (await codeOf(() => signup.activateSignup(other.coachId, clientId))) === "NOT_FOUND",
  );

  const before = Date.now();
  const { endDate } = await signup.activateSignup(coachId, clientId);
  const months = (endDate.getFullYear() - new Date(before).getFullYear()) * 12 + endDate.getMonth() - new Date(before).getMonth();
  check("activation grants the requested 3 months", months === 3);
  const active = await User.findById(clientId).lean();
  check("client is approved with dates", active?.clientProfile?.signupStatus === "approved" && !!active.clientProfile.subscriptionStartDate);
  check("active client has access", (await getClientAccessState(clientId)).frozen === false);
  check("active client appears in the client list", (await listClients(coachId)).length === 1);
  check("requests inbox is empty after activation", (await signup.countSignupRequests(coachId)) === 0);
  check(
    "client is notified of activation",
    (await Notification.countDocuments({ recipient: clientId, type: "subscription_activated" })) === 1,
  );
  check("waiting screen state: no longer pending", (await signup.getSignupState(clientId))?.pending === false);
  check("activating twice is rejected", (await codeOf(() => signup.activateSignup(coachId, clientId))) === "NOT_FOUND");

  // Activate a second client on a different package than requested.
  const second = await signup.registerClientAccount({ ...base, phone: "+201066666666", packageId: p3.id });
  const twoMonth = await signup.activateSignup(coachId, second.clientId, { packageId: newId });
  const m2 = (twoMonth.endDate.getFullYear() - new Date().getFullYear()) * 12 + twoMonth.endDate.getMonth() - new Date().getMonth();
  const secondDoc = await User.findById(second.clientId).lean();
  check("coach can activate on a different package (2 months)", m2 === 2 && secondDoc?.clientProfile?.requestedPackage?.price === 900);

  // Decline = delete the pending account.
  const third = await signup.registerClientAccount({ ...base, phone: "+201077777777", packageId: p3.id });
  await intake.saveIntakeDraft(third.clientId, { gender: "male" }, 1);
  check("declining removes the pending account", (await deleteClient(coachId, third.clientId)) && !(await User.exists({ _id: third.clientId })));
  check("declining removes the questionnaire too", (await ClientIntake.countDocuments({ client: third.clientId })) === 0);

  // ---- Validation ----
  const form = { ...base, confirmPassword: base.password, packageId: p3.id };
  check("sign-up needs only name, phone, password and plan", clientRegisterSchema.safeParse(form).success);
  check("missing phone is rejected", !clientRegisterSchema.safeParse({ ...form, phone: "" }).success);
  check("mismatched passwords are rejected", !clientRegisterSchema.safeParse({ ...form, confirmPassword: "nope" }).success);
  check("package form rejects 0 months", !packageSchema.safeParse({ nameAr: "x", months: 0, price: 10 }).success);
} finally {
  await mongoose.disconnect();
  await mem.stop();
}

console.log(failed ? `\n${failed} check(s) FAILED` : "\nall checks passed");
process.exit(failed ? 1 : 0);
