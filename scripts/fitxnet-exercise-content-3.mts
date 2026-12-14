/**
 * Content for the third batch of Fitxnet exercises (74 GIF-sourced videos,
 * mostly home / bodyweight moves plus abs, cardio and full-body).
 * Same shape as fitxnet-exercise-content.mts; merged by apply-fitxnet-content.mts.
 */
import type { Content } from "./fitxnet-exercise-content.mts";

type P = [string, string];
const c = (d: P, i: P, m: P, t: P): Content => ({
  d: { ar: d[0], en: d[1] },
  i: { ar: i[0], en: i[1] },
  m: { ar: m[0], en: m[1] },
  t: { ar: t[0], en: t[1] },
});

/** Numbered steps in both languages from [ar, en] pairs. */
const steps = (...s: P[]): P => [
  s.map((x, n) => `${n + 1}. ${x[0]}`).join("\n"),
  s.map((x, n) => `${n + 1}. ${x[1]}`).join("\n"),
];

const PUSHUP_MISTAKES: P = [
  "نزول الوسط أو رفعه لفوق، فرد الكوع لبره زيادة، نزول نص المسافة.",
  "Sagging or piking the hips, flaring the elbows too wide, half reps.",
];
const CURL_MISTAKES: P = [
  "هز الجسم لرفع الوزن، تحريك الكوع لقدام، النزول نص المسافة.",
  "Swinging the body, letting the elbows drift forward, half reps.",
];
const ROW_MISTAKES: P = [
  "تقويس الضهر، الشد بالدراع بدل الضهر، رفع الكتف ناحية الودن.",
  "Rounding the back, pulling with the arms instead of the back, shrugging.",
];
const CRUNCH_MISTAKES: P = [
  "شد الرقبة بالإيد، الحركة بسرعة بالزخم، رفع الضهر السفلي من الأرض.",
  "Pulling on the neck, using momentum, lower back lifting off the floor.",
];
const SQUAT_MISTAKES: P = [
  "الركبة بتدخل لجوه، الكعب بيترفع، تقويس الضهر.",
  "Knees caving in, heels lifting, rounding the back.",
];
const LUNGE_MISTAKES: P = [
  "الركبة الأمامية بتدخل لجوه، الجذع بيميل لقدام زيادة، خطوة قصيرة جدًا.",
  "Front knee caving in, leaning the torso too far forward, stepping too short.",
];

export const CONTENT_3: Record<string, Content> = {
  /* ───────── كارديو / جسم كامل ───────── */
  "كارديو/متسلق الجبل": c(
    ["تمرين كارديو بوزن الجسم بيرفع النبض ويقوي البطن والكتف.", "Bodyweight cardio move that raises the heart rate and works the core and shoulders."],
    steps(
      ["ابدأ في وضع البلانك والإيدين تحت الكتف.", "Start in a high plank, hands under the shoulders."],
      ["هات ركبة ناحية الصدر بسرعة.", "Drive one knee toward the chest."],
      ["رجعها وبدّل بالرجل التانية.", "Return it and switch legs."],
      ["كمّل بالتبادل بإيقاع ثابت والوسط مستقيم.", "Keep alternating at a steady pace with a flat back."],
    ),
    ["رفع الوسط لفوق، نزول الكتف ورا الإيدين، الحركة بالكتف بدل الرجل.", "Hips piking up, shoulders drifting behind the hands, moving the shoulders instead of the legs."],
    ["اشتغل بالوقت (30–45 ثانية) وحافظ على الوسط ثابت.", "Work for time (30–45 s) and keep the hips level."],
  ),
  "كارديو/متسلق الجبل 2": c(
    ["نسخة أبطأ من متسلق الجبل بتركز على تحكم البطن.", "Slower, controlled mountain climber that emphasises core control."],
    steps(
      ["وضع البلانك والإيدين تحت الكتف.", "High plank, hands under shoulders."],
      ["هات الركبة ناحية الصدر ببطء واعصر البطن.", "Bring one knee slowly to the chest and brace."],
      ["رجعها وبدّل.", "Return and switch."],
    ),
    ["هز الوسط يمين وشمال، نزول الضهر.", "Hips rocking side to side, sagging lower back."],
    ["مناسب للمبتدئين قبل النسخة السريعة.", "Great for beginners before the fast version."],
  ),
  "كارديو/بيربي": c(
    ["تمرين كارديو شامل للجسم كله بيحرق سعرات عالية.", "Full-body cardio exercise with a high calorie burn."],
    steps(
      ["اقف والرجلين بعرض الكتف.", "Stand with feet shoulder-width apart."],
      ["انزل اسكوات وحط إيدك على الأرض.", "Squat down and place your hands on the floor."],
      ["ارمي رجلك لورا لوضع البلانك.", "Jump the feet back to a plank."],
      ["رجّع رجلك لقدام واقفز لفوق والإيدين فوق راسك.", "Jump the feet forward and leap up with arms overhead."],
    ),
    ["نزول الضهر في البلانك، الهبوط على الكعب بقوة.", "Sagging in the plank, landing hard on the heels."],
    ["لو صعب شيل القفزة وامشي برجلك لورا وقدام.", "To regress, step back and forward instead of jumping."],
  ),
  "جسم كامل/إنش وورم": c(
    ["تمرين إحماء وحركة بيطول الخلفية ويقوي الكتف والبطن.", "Mobility and warm-up move that stretches the hamstrings and strengthens the shoulders and core."],
    steps(
      ["اقف وانحني لحد ما إيدك تلمس الأرض.", "Stand tall and hinge until your hands touch the floor."],
      ["امشي بإيدك لقدام لحد وضع البلانك.", "Walk your hands forward to a plank."],
      ["امشي بإيدك تاني ناحية رجلك.", "Walk the hands back toward the feet."],
      ["اقف وكرر.", "Stand up and repeat."],
    ),
    ["ثني الركبة زيادة، نزول الوسط في البلانك.", "Bending the knees too much, sagging in the plank."],
    ["ممتاز كإحماء قبل أي تمرين.", "Excellent as a warm-up before any session."],
  ),
  "جسم كامل/كلين بالبار": c(
    ["حركة أولمبية بتبني القوة الانفجارية للرجل والضهر والكتف.", "Olympic-style lift that builds explosive power through the legs, back and shoulders."],
    steps(
      ["اقف والبار فوق نص القدم والإيدين أعرض شوية من الرجل.", "Stand with the bar over mid-foot, hands just outside the legs."],
      ["ارفع البار من الأرض والضهر مستقيم.", "Lift the bar off the floor with a flat back."],
      ["ادفع بالحوض بقوة واسحب البار لفوق.", "Explode through the hips and pull the bar up."],
      ["لف الكوع بسرعة واستقبل البار على الكتف.", "Whip the elbows around and catch the bar on the shoulders."],
    ),
    ["الشد بالدراع بدري، تقويس الضهر، استقبال البار والكوع لتحت.", "Pulling early with the arms, rounding the back, catching with elbows down."],
    ["اتعلم الحركة بوزن خفيف الأول.", "Learn the technique with a light bar first."],
  ),

  /* ───────── بطن ───────── */
  "بطن/رفع الركب معلق على العقلة": c(
    ["تمرين للبطن السفلية وقوة القبضة.", "Targets the lower abs and builds grip strength."],
    steps(
      ["اتعلق على العقلة والدراع مفرود.", "Hang from the bar with straight arms."],
      ["ارفع ركبك ناحية صدرك.", "Raise your knees toward your chest."],
      ["اعصر البطن ثانية.", "Squeeze the abs for a second."],
      ["نزّل ببطء من غير ما تتمرجح.", "Lower slowly without swinging."],
    ),
    ["التمرجح، استخدام الزخم.", "Swinging and using momentum."],
    ["لف الحوض لقدام في الأعلى عشان تشتغل البطن أكتر.", "Tilt the pelvis up at the top to work the abs harder."],
  ),
  "بطن/روسيان تويست بالطارة": c(
    ["تمرين للجنبين (المائلة) وثبات البطن.", "Works the obliques and core stability."],
    steps(
      ["اقعد والركبة مثنية وامسك الطارة قدام صدرك.", "Sit with knees bent, holding a plate at your chest."],
      ["ميّل ضهرك لورا شوية والضهر مستقيم.", "Lean back slightly with a straight back."],
      ["لف الجذع يمين ثم شمال.", "Rotate your torso to the right, then left."],
    ),
    ["لف الدراع بس من غير الجذع، تقويس الضهر.", "Moving only the arms instead of the torso, rounding the back."],
    ["ارفع رجلك من الأرض لصعوبة أكتر.", "Lift your feet off the floor to make it harder."],
  ),
  "بطن/عجلة البطن على الركب": c(
    ["تمرين قوي جدًا لكل عضلات البطن والثبات.", "A very demanding exercise for the whole core."],
    steps(
      ["انزل على ركبك وامسك العجلة تحت كتفك.", "Kneel and hold the wheel under your shoulders."],
      ["زق العجلة لقدام ببطء والبطن مشدودة.", "Roll forward slowly with the abs braced."],
      ["روح لأبعد مسافة من غير ما ضهرك ينزل.", "Go as far as you can without your back sagging."],
      ["ارجع باستخدام البطن.", "Pull back using your abs."],
    ),
    ["نزول الضهر السفلي، الرجوع بالحوض بدل البطن.", "Lower back sagging, pulling back with the hips."],
    ["ابدأ بمسافة قصيرة وزودها تدريجيًا.", "Start with a short range and build up."],
  ),
  "بطن/كرانش بالكابل": c(
    ["تمرين بطن بمقاومة الكابل يسمح بزيادة الوزن تدريجيًا.", "Weighted abs exercise using the cable for progressive overload."],
    steps(
      ["اركع قدام الكابل وامسك الحبل جنب راسك.", "Kneel facing the cable, holding the rope beside your head."],
      ["اثني جذعك لتحت باستخدام البطن.", "Crunch down by flexing your abs."],
      ["قرّب الكوع من الركبة.", "Bring the elbows toward the knees."],
      ["ارجع ببطء.", "Return slowly."],
    ),
    ["الشد بالدراع، النزول بالحوض.", "Pulling with the arms, sitting back with the hips."],
    ["الحوض ثابت والحركة كلها من البطن.", "Keep the hips still; all movement comes from the abs."],
  ),
  "بطن/كرانش بالكابل 2": c(
    ["نسخة تانية من كرانش الكابل على الركب.", "Variation of the kneeling cable crunch."],
    steps(
      ["اركع قدام الكابل والحبل جنب راسك.", "Kneel facing the cable, rope beside your head."],
      ["اعصر البطن وانزل لتحت.", "Brace and crunch down."],
      ["ارجع ببطء وتحكم.", "Return slowly under control."],
    ),
    ["الشد بالدراع، النزول بالحوض.", "Pulling with the arms, sitting back with the hips."],
    ["اعصر في الآخر ثانية.", "Hold the squeeze for a second."],
  ),
  "بطن/في أب": c(
    ["تمرين بطن متقدم بيشغل العليا والسفلية مع بعض.", "Advanced move that works upper and lower abs together."],
    steps(
      ["نام على ضهرك والدراع والرجل مفرودين.", "Lie flat with arms and legs extended."],
      ["ارفع الرجل والجذع مع بعض.", "Raise your legs and torso at the same time."],
      ["حاول تلمس رجلك بإيدك.", "Reach your hands toward your feet."],
      ["انزل ببطء.", "Lower slowly."],
    ),
    ["الحركة بالزخم، ثني الركبة زيادة.", "Using momentum, bending the knees too much."],
    ["لو صعب اثني الركبة شوية.", "Bend the knees slightly to regress."],
  ),
  "بطن/رفرفة الرجلين نايم": c(
    ["تمرين للبطن السفلية والثبات.", "Targets the lower abs and core endurance."],
    steps(
      ["نام على ضهرك والإيدين جنبك.", "Lie on your back, hands by your sides."],
      ["ارفع رجلك شوية من الأرض.", "Lift your legs slightly off the floor."],
      ["حرك الرجلين لفوق وتحت بالتبادل.", "Alternate small up-and-down kicks."],
    ),
    ["الضهر السفلي بيترفع من الأرض.", "Lower back arching off the floor."],
    ["ضهرك لازق في الأرض طول الوقت.", "Keep your lower back pressed into the floor."],
  ),
  "بطن/بيرد دوج": c(
    ["تمرين ثبات للبطن والضهر السفلي، ممتاز للمبتدئين.", "Core and lower-back stability drill, great for beginners."],
    steps(
      ["انزل على الأربع، الإيدين تحت الكتف والركب تحت الحوض.", "Get on all fours, hands under shoulders, knees under hips."],
      ["افرد دراع لقدام والرجل العكسية لورا.", "Extend one arm forward and the opposite leg back."],
      ["اثبت ثانيتين.", "Hold for two seconds."],
      ["ارجع وبدّل.", "Return and switch sides."],
    ),
    ["تقويس الضهر، لف الحوض.", "Arching the back, rotating the hips."],
    ["تخيل إن فيه كوباية مية على ضهرك.", "Imagine balancing a glass of water on your back."],
  ),
  "بطن/لمس القدمين نايم": c(
    ["تمرين للبطن العليا.", "Targets the upper abs."],
    steps(
      ["نام على ضهرك وارفع رجلك لفوق.", "Lie on your back with legs raised straight up."],
      ["مد إيدك ناحية رجلك وارفع كتفك من الأرض.", "Reach toward your toes, lifting the shoulders off the floor."],
      ["انزل ببطء.", "Lower slowly."],
    ),
    CRUNCH_MISTAKES,
    ["الرجل ثابتة والحركة من البطن.", "Keep the legs still; move from the abs."],
  ),
  "بطن/فتح وضم الرجلين لأعلى": c(
    ["تمرين للبطن السفلية والفخذ الداخلية.", "Works the lower abs and inner thighs."],
    steps(
      ["نام على ضهرك وارفع رجلك لفوق.", "Lie on your back with legs straight up."],
      ["افتح الرجلين للجانبين.", "Open the legs out to the sides."],
      ["ضمهم تاني.", "Bring them back together."],
    ),
    ["الضهر السفلي بيترفع.", "Lower back lifting off the floor."],
    ["حط إيدك تحت الحوض لو ضهرك تعبك.", "Place your hands under your hips if your back strains."],
  ),
  "بطن/سيت أب": c(
    ["تمرين بطن كلاسيكي بمدى حركة كامل.", "Classic full-range abs exercise."],
    steps(
      ["نام والركبة مثنية والرجل على الأرض.", "Lie with knees bent, feet flat."],
      ["اطلع بجذعك لحد ما تقعد.", "Curl your torso up to a seated position."],
      ["انزل ببطء.", "Lower slowly."],
    ),
    CRUNCH_MISTAKES,
    ["ثبت رجلك تحت كنبة لو محتاج.", "Anchor your feet under a couch if needed."],
  ),
  "بطن/مقص الرجلين جالس": c(
    ["تمرين للبطن السفلية والثبات.", "Lower abs and core endurance."],
    steps(
      ["اقعد وميّل لورا على كوعك.", "Sit and lean back on your elbows."],
      ["ارفع رجلك من الأرض.", "Lift your legs off the floor."],
      ["حرك الرجلين فوق بعض بالتبادل زي المقص.", "Cross the legs over each other like scissors."],
    ),
    ["تقويس الضهر، الحركة بسرعة من غير تحكم.", "Arching the back, moving too fast."],
    ["كل ما الرجل أوطى كل ما أصعب.", "The lower the legs, the harder it is."],
  ),
  "بطن/بايسكل كرانش": c(
    ["من أقوى تمارين البطن والجنبين.", "One of the best moves for the abs and obliques."],
    steps(
      ["نام والإيدين جنب راسك.", "Lie with hands beside your head."],
      ["قرّب الكوع اليمين من الركبة الشمال.", "Bring the right elbow toward the left knee."],
      ["بدّل الناحية التانية كأنك بتسوق عجلة.", "Switch sides in a pedalling motion."],
    ),
    CRUNCH_MISTAKES,
    ["اللفة من الجذع مش من الكوع.", "Rotate from the torso, not just the elbow."],
  ),

  /* ───────── صدر ───────── */
  "صدر/بنش برس عالي بالبار 2": c(
    ["نسخة من البنش العالي بتركز على الصدر العلوي.", "Incline barbell press variation for the upper chest."],
    steps(
      ["نام على بنش مائل 30–45 درجة.", "Lie on a 30–45° incline bench."],
      ["امسك البار أعرض شوية من الكتف.", "Grip the bar slightly wider than shoulder width."],
      ["نزّل البار لأعلى الصدر.", "Lower the bar to the upper chest."],
      ["ادفع لفوق.", "Press back up."],
    ),
    ["رفع الحوض من البنش، فرد الكوع زيادة.", "Lifting the hips, flaring the elbows."],
    ["الكوع بزاوية 45 درجة من الجسم.", "Keep the elbows about 45° from the body."],
  ),
  "صدر/تفتيح دمبل عالي": c(
    ["تمرين عزل للصدر العلوي.", "Isolation for the upper chest."],
    steps(
      ["نام على بنش مائل والدمبل فوق صدرك.", "Lie on an incline bench, dumbbells over your chest."],
      ["افتح الدراع للجانبين والكوع مثني شوية.", "Open the arms out wide with a slight elbow bend."],
      ["ارجع بالدمبل لفوق واعصر الصدر.", "Bring them back up, squeezing the chest."],
    ),
    ["فرد الكوع خالص، النزول زيادة.", "Locking the elbows, going too deep."],
    ["تخيل إنك بتحضن شجرة.", "Imagine hugging a tree."],
  ),
  "صدر/ضغط صدر بالماكينة جالس": c(
    ["تمرين ضغط صدر آمن ومستقر.", "Safe, stable chest press."],
    steps(
      ["اظبط الكرسي عشان المقابض عند نص الصدر.", "Set the seat so the handles line up with mid-chest."],
      ["ادفع لقدام لحد ما الدراع يتفرد تقريبًا.", "Press forward until the arms are nearly straight."],
      ["ارجع ببطء.", "Return slowly."],
    ),
    ["رفع الكتف، فرد الكوع لآخره.", "Shrugging the shoulders, hard lockout."],
    ["ضهرك لازق في المسند.", "Keep your back against the pad."],
  ),
  "صدر/ضغط مع تمدد الكوبرا": c(
    ["ضغط مع إطالة للبطن والضهر بعد كل عدة.", "Push-up combined with a cobra stretch each rep."],
    steps(
      ["ابدأ في وضع الضغط.", "Start in a push-up position."],
      ["انزل ضغطة.", "Lower into a push-up."],
      ["نزّل الحوض وارفع صدرك لفوق (كوبرا).", "Drop the hips and lift the chest into a cobra."],
      ["ارجع لوضع الضغط.", "Return to the push-up position."],
    ),
    PUSHUP_MISTAKES,
    ["الحركة ببطء في الكوبرا.", "Move slowly into the cobra."],
  ),
  "صدر/ضغط مع نزول الركب": c(
    ["ضغط متدرج مناسب للمبتدئين.", "Beginner-friendly push-up progression."],
    steps(
      ["ابدأ في وضع البلانك.", "Start in a high plank."],
      ["نزّل ركبك على الأرض.", "Lower your knees to the floor."],
      ["اعمل ضغطة على الركب.", "Do a knee push-up."],
      ["ارجع لوضع البلانك.", "Return to the plank."],
    ),
    PUSHUP_MISTAKES,
    ["مرحلة كويسة قبل الضغط الكامل.", "A good step before full push-ups."],
  ),
  "صدر/ضغط مع مد الذراع": c(
    ["ضغط بيشغل الصدر مع ثبات البطن والكتف.", "Push-up with an arm reach for core and shoulder stability."],
    steps(
      ["انزل ضغطة.", "Do a push-up."],
      ["في الأعلى مد دراع لقدام.", "At the top, reach one arm forward."],
      ["رجعها وكرر بالدراع التانية.", "Return it and repeat with the other arm."],
    ),
    ["لف الحوض لما ترفع الإيد.", "Rotating the hips when reaching."],
    ["افتح رجلك شوية لثبات أكتر.", "Widen your feet for more stability."],
  ),
  "صدر/ضغط 3": c(
    ["ضغط عادي بوزن الجسم للصدر والتراي.", "Standard bodyweight push-up for chest and triceps."],
    steps(
      ["الإيدين أعرض شوية من الكتف.", "Hands slightly wider than shoulders."],
      ["انزل لحد ما صدرك يقرب من الأرض.", "Lower until your chest nearly touches the floor."],
      ["ادفع لفوق.", "Push back up."],
    ),
    PUSHUP_MISTAKES,
    ["الجسم خط واحد من الراس للكعب.", "Keep a straight line from head to heels."],
  ),
  "صدر/ضغط على الحائط": c(
    ["أسهل نسخة من الضغط، مناسبة للمبتدئين وكبار السن.", "Easiest push-up variation, ideal for beginners and seniors."],
    steps(
      ["اقف قدام الحيطة وحط إيدك عليها بعرض الكتف.", "Stand facing a wall, hands on it at shoulder width."],
      ["ميّل بجسمك ناحية الحيطة.", "Lean your body toward the wall."],
      ["ادفع وارجع.", "Push back to the start."],
    ),
    ["نزول الوسط، الوقوف قريب جدًا.", "Sagging hips, standing too close."],
    ["كل ما ترجع برجلك لورا كل ما يصعب.", "Step further back to make it harder."],
  ),
  "صدر/ضغط مع لمس الكتف": c(
    ["ضغط مع لمس الكتف لثبات البطن والكتف.", "Push-up with shoulder taps for core and shoulder stability."],
    steps(
      ["انزل ضغطة.", "Do a push-up."],
      ["في الأعلى المس كتفك بالإيد العكسية.", "At the top, tap the opposite shoulder."],
      ["بدّل الإيد.", "Switch hands."],
    ),
    ["هز الحوض يمين وشمال.", "Hips rocking side to side."],
    ["اعصر البطن والمؤخرة طول الوقت.", "Brace your abs and glutes throughout."],
  ),
  "صدر/تفتيح صدر بالفوطة": c(
    ["تفتيح صدر في البيت باستخدام فوطة على أرض ناعمة.", "Home chest fly using towels on a smooth floor."],
    steps(
      ["انزل على ركبك وحط إيدك على فوطتين.", "Kneel with each hand on a towel."],
      ["زحلق الإيدين للجانبين ببطء.", "Slide the hands out to the sides slowly."],
      ["اضغط بالصدر وارجعهم لبعض.", "Squeeze the chest to bring them back together."],
    ),
    ["الفتح زيادة عن قدرتك، نزول الضهر.", "Opening too wide, sagging the back."],
    ["ابدأ بمدى قصير.", "Start with a short range."],
  ),
  "صدر/ضغط على إطار الباب": c(
    ["ضغط واقف باستخدام إطار الباب، سهل ومناسب للبيت.", "Standing push-up using a doorframe, easy and home-friendly."],
    steps(
      ["اقف قدام الباب وامسك الإطار بإيديك.", "Stand in a doorway, hands on the frame."],
      ["ميّل لقدام لحد ما تحس بالصدر.", "Lean forward until you feel the chest."],
      ["ادفع وارجع.", "Push back to the start."],
    ),
    ["نزول الوسط.", "Sagging the hips."],
    ["ممكن تستخدمه كإطالة للصدر كمان.", "Can also be used as a chest stretch."],
  ),

  /* ───────── ظهر ───────── */
  "ظهر/تجديف كابل جالس": c(
    ["تمرين أساسي لسُمك الضهر.", "Staple exercise for back thickness."],
    steps(
      ["اقعد والرجل على المسند وامسك المقبض.", "Sit with feet on the platform, holding the handle."],
      ["اسحب المقبض لبطنك والصدر لقدام.", "Pull the handle to your stomach, chest up."],
      ["اعصر لوحي الكتف.", "Squeeze the shoulder blades."],
      ["ارجع ببطء.", "Return slowly."],
    ),
    ROW_MISTAKES,
    ["متتمرجحش بجسمك لورا.", "Don't rock your torso back."],
  ),
  "ظهر/راك بول": c(
    ["ديدلفت جزئي من الراك لتقوية الضهر العلوي والسفلي.", "Partial deadlift from the rack for upper and lower back strength."],
    steps(
      ["حط البار في الراك تحت الركبة.", "Set the bar in the rack just below the knees."],
      ["امسك البار والضهر مستقيم.", "Grip the bar with a flat back."],
      ["ادفع بالحوض واقف.", "Drive the hips forward to stand."],
      ["نزّل بتحكم.", "Lower under control."],
    ),
    ["تقويس الضهر، الميل لورا في الأعلى.", "Rounding the back, leaning back at lockout."],
    ["بيسمح بوزن أعلى من الديدلفت العادي.", "Allows heavier loads than a full deadlift."],
  ),
  "ظهر/تجديف بالبار 3": c(
    ["نسخة من التجديف بالبار لسُمك الضهر.", "Barbell row variation for back thickness."],
    steps(
      ["انحني والضهر مستقيم والبار متدلي.", "Hinge forward with a flat back, bar hanging."],
      ["اسحب البار لبطنك.", "Row the bar to your stomach."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    ROW_MISTAKES,
    ["الجذع ثابت طول الوقت.", "Keep the torso still."],
  ),
  "ظهر/تجديف دمبل منحني بالإيدين": c(
    ["تجديف بالدمبل بالإيدين مع بعض للضهر.", "Two-arm dumbbell row for the back."],
    steps(
      ["انحني والضهر مستقيم والدمبل متدلي.", "Hinge forward, dumbbells hanging."],
      ["اسحب الدمبل لجنب بطنك.", "Row the dumbbells to your sides."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    ROW_MISTAKES,
    ["فكر إنك بتسحب بالكوع.", "Think about driving the elbows back."],
  ),
  "ظهر/تجديف بالشنطة": c(
    ["تجديف في البيت باستخدام شنطة ضهر تقيلة.", "Home row using a loaded backpack."],
    steps(
      ["املى الشنطة كتب أو مية.", "Load a backpack with books or water."],
      ["انحني والضهر مستقيم وامسكها.", "Hinge forward with a flat back and hold it."],
      ["اسحبها لبطنك.", "Row it to your stomach."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    ROW_MISTAKES,
    ["زوّد الوزن في الشنطة مع الوقت.", "Add weight to the bag over time."],
  ),
  "ظهر/تجديف بالشنطة بذراع واحدة": c(
    ["تجديف بدراع واحدة بالشنطة في البيت.", "One-arm backpack row at home."],
    steps(
      ["سند إيدك على كنبة أو كرسي.", "Support yourself on a couch or chair."],
      ["امسك الشنطة بالإيد التانية.", "Hold the backpack in the other hand."],
      ["اسحبها لجنب بطنك.", "Row it to your hip."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    ROW_MISTAKES,
    ["متلفش جذعك وانت بتسحب.", "Don't rotate your torso."],
  ),
  "ظهر/فتح الذراعين نايم على البطن": c(
    ["تمرين للضهر العلوي والكتف الخلفي من غير أدوات.", "Equipment-free upper-back and rear-delt exercise."],
    steps(
      ["نام على بطنك والدراع للجانبين.", "Lie face down with arms out to the sides."],
      ["ارفع الدراع من الأرض واعصر لوحي الكتف.", "Lift the arms and squeeze the shoulder blades."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    ["رفع الراس زيادة، الحركة بسرعة.", "Over-lifting the head, rushing the reps."],
    ["بص للأرض عشان الرقبة.", "Look at the floor to protect the neck."],
  ),
  "ظهر/فتح الذراعين نايم على البطن 2": c(
    ["نسخة تانية لتقوية الضهر العلوي.", "Variation for upper-back strength."],
    steps(
      ["نام على بطنك والإيدين جنب راسك.", "Lie face down, hands beside your head."],
      ["افرد الدراع للجانبين وارفعها.", "Sweep the arms out and lift them."],
      ["ارجع ببطء.", "Return slowly."],
    ),
    ["رفع الراس زيادة.", "Over-lifting the head."],
    ["اعصر في الأعلى ثانيتين.", "Hold the squeeze for two seconds."],
  ),
  "ظهر/سحب الفوطة نايم على البطن": c(
    ["بديل منزلي للسحب الأمامي بفوطة.", "Home alternative to the lat pulldown using a towel."],
    steps(
      ["نام على بطنك وامسك الفوطة مشدودة قدامك.", "Lie face down holding a taut towel in front."],
      ["اسحب الفوطة لورا راسك والكوع لتحت.", "Pull the towel down behind your head, elbows down."],
      ["ارجع وكرر والفوطة مشدودة.", "Return and repeat, keeping tension on the towel."],
    ),
    ["ترك الفوطة ترتخي، رفع الراس زيادة.", "Letting the towel go slack, over-lifting the head."],
    ["شد الفوطة للجانبين طول الحركة.", "Pull the towel apart throughout."],
  ),
  "ظهر/سوبرمان 2": c(
    ["تمرين للضهر السفلي والمؤخرة.", "Strengthens the lower back and glutes."],
    steps(
      ["نام على بطنك والدراع مفرود لقدام.", "Lie face down with arms extended."],
      ["ارفع الدراع والرجل مع بعض.", "Lift arms and legs together."],
      ["اثبت ثانيتين ونزّل.", "Hold for two seconds and lower."],
    ),
    ["رفع الراس زيادة، الحركة بسرعة.", "Over-lifting the head, rushing."],
    ["اعصر المؤخرة في الأعلى.", "Squeeze the glutes at the top."],
  ),
  "ظهر/سوبرمان مع سحب الذراعين": c(
    ["سوبرمان مع سحب الدراع لتقوية الضهر كله.", "Superman with an arm pull for the whole back."],
    steps(
      ["نام على بطنك والدراع لقدام.", "Lie face down, arms extended."],
      ["ارفع الصدر والدراع.", "Lift the chest and arms."],
      ["اسحب الكوع لجنبك كأنك بتعمل عقلة.", "Pull the elbows to your sides like a pull-up."],
      ["افرد تاني وكرر.", "Reach forward again and repeat."],
    ),
    ["رفع الراس زيادة.", "Over-lifting the head."],
    ["اعصر لوحي الكتف في كل سحبة.", "Squeeze the shoulder blades on every pull."],
  ),
  "ظهر/بول أوفر بالشنطة": c(
    ["بول أوفر في البيت للضهر العريض والصدر.", "Home pullover for the lats and chest."],
    steps(
      ["نام على ضهرك وامسك الشنطة فوق صدرك.", "Lie on your back holding the backpack over your chest."],
      ["نزّلها ورا راسك والدراع مفرود تقريبًا.", "Lower it behind your head with nearly straight arms."],
      ["ارجعها فوق صدرك.", "Bring it back over your chest."],
    ),
    ["ثني الكوع زيادة، تقويس الضهر.", "Bending the elbows too much, arching the back."],
    ["الحركة بطيئة ومتحكم فيها.", "Keep it slow and controlled."],
  ),

  /* ───────── كتف ───────── */
  "كتف/ضغط كتف دمبل جالس 2": c(
    ["نسخة من ضغط الكتف بالدمبل جالس.", "Seated dumbbell shoulder press variation."],
    steps(
      ["اقعد على بنش بمسند والدمبل عند كتفك.", "Sit on an upright bench, dumbbells at shoulder height."],
      ["ادفع لفوق لحد ما الدراع يتفرد.", "Press overhead until the arms are straight."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    ["تقويس الضهر، نزول نص المسافة.", "Arching the back, half reps."],
    ["ضهرك لازق في المسند.", "Keep your back against the pad."],
  ),
  "كتف/ضغط كتف دمبل واقف": c(
    ["ضغط كتف واقف بيشغل الكتف والبطن.", "Standing press for the shoulders and core."],
    steps(
      ["اقف والدمبل عند كتفك.", "Stand with dumbbells at shoulder height."],
      ["ادفع لفوق.", "Press overhead."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    ["تقويس الضهر، استخدام الرجل.", "Arching the back, using leg drive."],
    ["اعصر البطن والمؤخرة.", "Brace your abs and glutes."],
  ),
  "كتف/ضغط لاندماين بذراع واحدة": c(
    ["ضغط كتف بزاوية مريحة للمفصل.", "Shoulder-friendly pressing angle."],
    steps(
      ["امسك طرف البار عند كتفك.", "Hold the end of the bar at your shoulder."],
      ["ادفع لفوق ولقدام.", "Press up and forward."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    ["لف الجذع، تقويس الضهر.", "Rotating the torso, arching the back."],
    ["ممتاز لو الضغط فوق الراس بيوجعك.", "Great if overhead pressing hurts."],
  ),
  "كتف/رفرفة جانبي مع ضغط لأعلى": c(
    ["تمرين مركب للكتف الجانبي والأمامي.", "Combined move for the side and front delts."],
    steps(
      ["اقف والدمبل جنبك.", "Stand with dumbbells at your sides."],
      ["ارفع الدمبل للجانبين لمستوى الكتف.", "Raise them out to shoulder height."],
      ["اثني الكوع وادفع لفوق.", "Bend the elbows and press overhead."],
      ["ارجع بنفس الطريق.", "Reverse the movement."],
    ),
    ["وزن تقيل زيادة، هز الجسم.", "Going too heavy, swinging."],
    ["استخدم وزن خفيف وركز على التحكم.", "Use light weight and focus on control."],
  ),
  "كتف/رفرفة خلفي على بنش مائل 2": c(
    ["تمرين للكتف الخلفي مع سند الصدر.", "Chest-supported rear-delt exercise."],
    steps(
      ["نام على بطنك على بنش مائل.", "Lie chest-down on an incline bench."],
      ["ارفع الدمبل للجانبين.", "Raise the dumbbells out to the sides."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    ["رفع الكتف ناحية الودن، وزن تقيل.", "Shrugging, going too heavy."],
    ["الكوع مثني شوية وثابت.", "Keep a slight, fixed elbow bend."],
  ),
  "كتف/تدوير خارجي بالكابل": c(
    ["تمرين لعضلات الروتاتور كاف لحماية الكتف.", "Rotator-cuff exercise for shoulder health."],
    steps(
      ["اقف جنب الكابل والكوع مثني 90 درجة لازق في جنبك.", "Stand side-on to the cable, elbow bent 90° at your side."],
      ["لف دراعك لبره.", "Rotate the forearm outward."],
      ["ارجع ببطء.", "Return slowly."],
    ),
    ["الكوع بيبعد عن الجسم، وزن تقيل.", "Elbow drifting from the body, going heavy."],
    ["حط فوطة بين الكوع والجسم.", "Tuck a towel between elbow and body."],
  ),
  "كتف/فتح الأستك للجانبين": c(
    ["تمرين بالأستك للكتف الخلفي والضهر العلوي.", "Band exercise for rear delts and upper back."],
    steps(
      ["امسك الأستك قدامك والدراع مفرود.", "Hold the band in front with straight arms."],
      ["افتح الأستك للجانبين.", "Pull the band apart to the sides."],
      ["ارجع ببطء.", "Return slowly."],
    ),
    ["رفع الكتف، ثني الكوع زيادة.", "Shrugging, bending the elbows."],
    ["ممتاز كإحماء قبل الصدر والكتف.", "Great warm-up before chest and shoulders."],
  ),
  "كتف/انزلاق الذراعين على الحائط": c(
    ["تمرين حركة وثبات للكتف والضهر العلوي.", "Mobility and stability drill for the shoulders and upper back."],
    steps(
      ["اسند ضهرك على الحيطة والدراع على شكل W.", "Stand with your back to a wall, arms in a W."],
      ["زحلق الدراع لفوق والدراع لازق في الحيطة.", "Slide the arms up keeping contact with the wall."],
      ["ارجع لتحت.", "Slide back down."],
    ),
    ["تقويس الضهر، الدراع بتبعد عن الحيطة.", "Arching the back, arms leaving the wall."],
    ["مفيد جدًا لتصحيح وضع الكتف.", "Very useful for posture correction."],
  ),
  "كتف/ضغط كتف بالشنطة": c(
    ["ضغط كتف في البيت بشنطة ضهر.", "Home shoulder press with a backpack."],
    steps(
      ["امسك الشنطة عند صدرك.", "Hold the backpack at chest height."],
      ["ادفعها لفوق راسك.", "Press it overhead."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    ["تقويس الضهر.", "Arching the back."],
    ["اعصر البطن طول الحركة.", "Brace your abs throughout."],
  ),
  "كتف/رفرفة جانبي بزجاجات المية": c(
    ["رفرفة جانبي في البيت بزجاجات مية.", "Home lateral raise with water bottles."],
    steps(
      ["امسك زجاجة في كل إيد.", "Hold a bottle in each hand."],
      ["ارفع للجانبين لمستوى الكتف.", "Raise out to shoulder height."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    ["هز الجسم، رفع الكتف.", "Swinging, shrugging."],
    ["زود العدات بما إن الوزن خفيف.", "Use higher reps since the load is light."],
  ),
  "كتف/رفرفة أمامي بزجاجة المية": c(
    ["رفرفة أمامي للكتف الأمامي في البيت.", "Home front raise for the front delts."],
    steps(
      ["امسك الزجاجة بالإيدين قدامك.", "Hold a bottle with both hands in front."],
      ["ارفعها لقدام لمستوى الكتف.", "Raise it forward to shoulder height."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    ["هز الجسم، الرفع أعلى من الكتف.", "Swinging, lifting above shoulder height."],
    ["الدراع مفرود والكوع مثني شوية.", "Keep the arms long with a soft elbow."],
  ),
  "كتف/رفرفة خلفي بزجاجات المية": c(
    ["رفرفة خلفي في البيت للكتف الخلفي.", "Home rear-delt fly with water bottles."],
    steps(
      ["انحني والضهر مستقيم.", "Hinge forward with a flat back."],
      ["ارفع الزجاجات للجانبين.", "Raise the bottles out to the sides."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    ["تقويس الضهر، رفع الكتف.", "Rounding the back, shrugging."],
    ["اعصر لوحي الكتف في الأعلى.", "Squeeze the shoulder blades at the top."],
  ),

  /* ───────── باي ───────── */
  "باي/باي بار 2": c(
    ["تمرين أساسي لحجم الباي.", "Staple biceps mass builder."],
    steps(
      ["اقف وامسك البار بعرض الكتف.", "Stand holding the bar at shoulder width."],
      ["ارفع البار لصدرك والكوع ثابت.", "Curl the bar up with fixed elbows."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    CURL_MISTAKES,
    ["اعصر في الأعلى ثانية.", "Squeeze for a second at the top."],
  ),
  "باي/باي بار 3": c(
    ["نسخة تانية من الباي بالبار.", "Barbell curl variation."],
    steps(
      ["اقف وامسك البار.", "Stand holding the bar."],
      ["ارفع البار والكوع لازق في جنبك.", "Curl up with elbows pinned to your sides."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    CURL_MISTAKES,
    ["النزول البطيء بيبني عضل أكتر.", "Slow negatives build more muscle."],
  ),
  "باي/باي دمبل 4": c(
    ["باي بالدمبل واقف مع لف الرسغ.", "Standing dumbbell curl with supination."],
    steps(
      ["اقف والدمبل جنبك.", "Stand with dumbbells at your sides."],
      ["ارفع الدمبل ولف كف إيدك لفوق.", "Curl up while turning the palms up."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    CURL_MISTAKES,
    ["لف الكف بيشغل الباي أكتر.", "Turning the palm engages the biceps more."],
  ),
  "باي/باي بالأستك": c(
    ["باي في البيت بالأستك.", "Home biceps curl with a resistance band."],
    steps(
      ["اقف على الأستك وامسك الطرفين.", "Stand on the band and hold both ends."],
      ["ارفع الإيدين لكتفك.", "Curl your hands to your shoulders."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    CURL_MISTAKES,
    ["افتح رجلك أكتر عشان مقاومة أعلى.", "Widen your stance for more tension."],
  ),
  "باي/باي دمبل جالس": c(
    ["باي جالس بيقلل الغش.", "Seated curl that limits cheating."],
    steps(
      ["اقعد على طرف البنش والدمبل جنبك.", "Sit on the bench edge, dumbbells at your sides."],
      ["ارفع الدمبل لكتفك.", "Curl the dumbbells to your shoulders."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    CURL_MISTAKES,
    ["الضهر مستقيم والكوع ثابت.", "Keep a straight back and fixed elbows."],
  ),
  "باي/باي دمبل جالس 2": c(
    ["نسخة من الباي جالس بالدمبل.", "Seated dumbbell curl variation."],
    steps(
      ["اقعد والدمبل جنبك.", "Sit with dumbbells at your sides."],
      ["ارفع ولف الكف لفوق.", "Curl up, turning palms up."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    CURL_MISTAKES,
    ["اعصر في الأعلى.", "Squeeze at the top."],
  ),
  "باي/باي بالشنطة": c(
    ["باي في البيت بشنطة ضهر.", "Home biceps curl with a backpack."],
    steps(
      ["امسك الشنطة من اليد قدامك.", "Hold the backpack by its handle in front."],
      ["ارفعها لصدرك والكوع ثابت.", "Curl it to your chest with fixed elbows."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    CURL_MISTAKES,
    ["زوّد الكتب في الشنطة للتقدم.", "Add books to progress."],
  ),

  /* ───────── رجل / مؤخرة ───────── */
  "رجل أمامية/سكوات على الكرسي": c(
    ["سكوات سهل باستخدام كرسي، مناسب للمبتدئين.", "Beginner-friendly squat to a chair."],
    steps(
      ["اقف قدام كرسي والرجل بعرض الكتف.", "Stand in front of a chair, feet shoulder-width."],
      ["انزل لحد ما تلمس الكرسي.", "Sit back until you touch the chair."],
      ["اقف تاني من غير ما تستخدم إيدك.", "Stand back up without using your hands."],
    ),
    SQUAT_MISTAKES,
    ["مفيد جدًا لكبار السن.", "Very useful for older adults."],
  ),
  "رجل أمامية/سكوات بالشنطة": c(
    ["سكوات في البيت بشنطة ضهر لزيادة المقاومة.", "Home squat loaded with a backpack."],
    steps(
      ["البس الشنطة على ضهرك.", "Wear the backpack on your back."],
      ["انزل سكوات لحد ما الفخذ يوازي الأرض.", "Squat until your thighs are parallel."],
      ["اطلع بالكعب.", "Drive up through the heels."],
    ),
    SQUAT_MISTAKES,
    ["زوّد الوزن تدريجيًا.", "Increase the load gradually."],
  ),
  "رجل أمامية/سكوات بوزن الجسم 2": c(
    ["سكوات بوزن الجسم للرجل والمؤخرة.", "Bodyweight squat for legs and glutes."],
    steps(
      ["اقف والرجل بعرض الكتف.", "Stand with feet shoulder-width apart."],
      ["انزل لورا كأنك هتقعد.", "Sit back as if into a chair."],
      ["اطلع بالكعب.", "Drive up through the heels."],
    ),
    SQUAT_MISTAKES,
    ["الصدر لفوق والضهر مستقيم.", "Chest up, back straight."],
  ),
  "رجل أمامية/جوبلت سكوات 2": c(
    ["سكوات بالدمبل قدام الصدر.", "Squat holding a dumbbell at the chest."],
    steps(
      ["امسك الدمبل قدام صدرك.", "Hold a dumbbell at your chest."],
      ["انزل سكوات والكوع بين الركب.", "Squat down, elbows between the knees."],
      ["اطلع بالكعب.", "Drive up through the heels."],
    ),
    SQUAT_MISTAKES,
    ["أحسن سكوات لتعليم الحركة الصح.", "The best squat for learning good form."],
  ),
  "رجل أمامية/طعن جانبي": c(
    ["طعن للجانب للفخذ الداخلية والمؤخرة.", "Side lunge for the inner thighs and glutes."],
    steps(
      ["اقف والرجلين مع بعض.", "Stand with feet together."],
      ["اخطي خطوة واسعة للجنب وانزل على الرجل دي.", "Step wide to the side and sit into that leg."],
      ["الرجل التانية مفرودة.", "Keep the other leg straight."],
      ["ادفع وارجع.", "Push back to the start."],
    ),
    LUNGE_MISTAKES,
    ["ادفع الحوض لورا وانت نازل.", "Push the hips back as you lower."],
  ),
  "رجل أمامية/طعن خلفي": c(
    ["طعن لورا، أريح على الركبة من الطعن لقدام.", "Reverse lunge, easier on the knees than a forward lunge."],
    steps(
      ["اقف مستقيم.", "Stand tall."],
      ["ارجع برجل لورا وانزل.", "Step one leg back and lower."],
      ["الركبتين بزاوية 90 درجة.", "Both knees at about 90°."],
      ["ارجع واقف وبدّل.", "Return and switch legs."],
    ),
    LUNGE_MISTAKES,
    ["الوزن على الرجل الأمامية.", "Keep your weight on the front leg."],
  ),
  "رجل أمامية/طعن بالقفز": c(
    ["طعن انفجاري للرجل والكارديو.", "Explosive lunge for legs and conditioning."],
    steps(
      ["ابدأ في وضع الطعن.", "Start in a lunge position."],
      ["اقفز لفوق وبدّل الرجلين في الهوا.", "Jump and switch legs in the air."],
      ["انزل في وضع الطعن بنعومة.", "Land softly in a lunge."],
    ),
    ["الهبوط بقوة على الركبة، الركبة بتدخل لجوه.", "Landing hard, knees caving in."],
    ["اتقن الطعن العادي الأول.", "Master regular lunges first."],
  ),
  "رجل خلفية/رومانيان ديدلفت بالشنطة": c(
    ["رومانيان ديدلفت في البيت للخلفية والمؤخرة.", "Home Romanian deadlift for hamstrings and glutes."],
    steps(
      ["امسك الشنطة قدامك.", "Hold the backpack in front of you."],
      ["ادفع الحوض لورا والضهر مستقيم.", "Push the hips back with a flat back."],
      ["انزل لحد ما تحس بشد في الخلفية.", "Lower until you feel a hamstring stretch."],
      ["ارجع بالحوض لقدام.", "Drive the hips forward to stand."],
    ),
    ["تقويس الضهر، ثني الركبة زيادة.", "Rounding the back, bending the knees too much."],
    ["الحركة من الحوض مش من الضهر.", "Move from the hips, not the back."],
  ),
  "رجل خلفية/ليج كيرل بالفوطة": c(
    ["ليج كيرل في البيت على أرض ناعمة.", "Home leg curl on a smooth floor."],
    steps(
      ["نام على ضهرك وكعبك على فوطة.", "Lie on your back, heels on a towel."],
      ["ارفع الحوض لفوق.", "Lift your hips."],
      ["افرد رجلك لقدام بزحلقة الفوطة.", "Slide your feet out."],
      ["اسحبهم لورا بالخلفية.", "Pull them back with your hamstrings."],
    ),
    ["نزول الحوض، الحركة بسرعة.", "Hips dropping, rushing the reps."],
    ["الحوض لفوق طول الحركة.", "Keep the hips up throughout."],
  ),
  "رجل خلفية/ديدلفت بالدمبل": c(
    ["ديدلفت بالدمبل للخلفية والضهر والمؤخرة.", "Dumbbell deadlift for hamstrings, back and glutes."],
    steps(
      ["اقف والدمبل قدام رجلك.", "Stand with dumbbells in front of your legs."],
      ["انزل بالحوض والضهر مستقيم.", "Hinge down with a flat back."],
      ["اقف بدفع الحوض.", "Stand by driving the hips."],
    ),
    ["تقويس الضهر.", "Rounding the back."],
    ["الدمبل قريب من رجلك.", "Keep the dumbbells close to your legs."],
  ),
  "سمانة/رفع سمانة جالس بالشنطة": c(
    ["تمرين سمانة في البيت.", "Home calf exercise."],
    steps(
      ["اقعد على كرسي والشنطة على ركبك.", "Sit on a chair with the backpack on your knees."],
      ["ارفع كعبك لفوق.", "Raise your heels."],
      ["اثبت ثانية ونزّل.", "Hold a second and lower."],
    ),
    ["الحركة بسرعة، مدى قصير.", "Rushing, short range."],
    ["حط صوابعك على كتاب لمدى أكبر.", "Put your toes on a book for more range."],
  ),
  "مؤخرة/ركلة خلفية بالكابل 2": c(
    ["نسخة من ركلة الكابل لعزل المؤخرة.", "Cable kickback variation to isolate the glutes."],
    steps(
      ["اربط الكابل في كاحلك واسند على الماكينة.", "Attach the cuff to your ankle and hold the machine."],
      ["ادفع الرجل لورا.", "Kick the leg back."],
      ["اعصر المؤخرة وارجع ببطء.", "Squeeze the glute and return slowly."],
    ),
    ["تقويس الضهر، هز الجسم.", "Arching the back, swinging."],
    ["الحركة من الحوض مش من الضهر.", "Move from the hip, not the lower back."],
  ),
  "مؤخرة/جلوت بريدج 2": c(
    ["جلوت بريدج للمؤخرة والخلفية.", "Glute bridge for glutes and hamstrings."],
    steps(
      ["نام والركبة مثنية والرجل على الأرض.", "Lie with knees bent, feet flat."],
      ["ارفع الحوض لفوق.", "Lift your hips."],
      ["اعصر المؤخرة ثانيتين.", "Squeeze the glutes for two seconds."],
      ["نزّل ببطء.", "Lower slowly."],
    ),
    ["تقويس الضهر في الأعلى.", "Over-arching at the top."],
    ["ادفع بالكعب.", "Push through the heels."],
  ),
  "مؤخرة/هيب ثرست على الكنبة": c(
    ["هيب ثرست في البيت بسند الضهر على كنبة.", "Home hip thrust with your back on a couch."],
    steps(
      ["اسند ضهرك على طرف الكنبة.", "Rest your upper back on the couch edge."],
      ["نزّل الحوض لتحت.", "Lower your hips."],
      ["ادفع لفوق لحد ما الجسم يبقى مستقيم.", "Drive up until your body is level."],
      ["اعصر المؤخرة ونزّل.", "Squeeze the glutes and lower."],
    ),
    ["تقويس الضهر، الدفع بالصوابع.", "Over-arching, pushing through the toes."],
    ["حط شنطة على الحوض لمقاومة أعلى.", "Add a backpack on your hips for resistance."],
  ),
};
