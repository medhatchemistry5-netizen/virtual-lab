import type { Experiment } from "@/types/experiment";

const beaker = { id: "beaker", nameAr: "كأس زجاجي", nameEn: "Beaker", icon: "🥛", visualType: "beaker" as const, capacity: 250, unit: "ml" };
const graduatedCylinder = { id: "graduated-cylinder", nameAr: "مخبار مدرج", nameEn: "Graduated cylinder", icon: "🧪", visualType: "graduated-cylinder" as const, capacity: 100, unit: "ml" };
const bunsenBurner = { id: "bunsen-burner", nameAr: "موقد افتراضي", nameEn: "Virtual burner", icon: "🔥", visualType: "bunsen-burner" as const, unit: "°C" };
const battery = { id: "battery", nameAr: "بطارية", nameEn: "Battery", icon: "🔋", visualType: "battery" as const, capacity: 9, unit: "V" };
const wires = { id: "wires", nameAr: "أسلاك توصيل", nameEn: "Wires", icon: "〰️", visualType: "wire" as const };
const pendulum = { id: "pendulum", nameAr: "البندول", nameEn: "Pendulum", icon: "🕰️", visualType: "pendulum" as const };
const microscope = { id: "microscope", nameAr: "مجهر ضوئي", nameEn: "Microscope", icon: "🔬", visualType: "microscope" as const, capacity: 40, unit: "×" };
const slide = { id: "slide", nameAr: "شريحة زجاجية", nameEn: "Glass slide", icon: "▱", visualType: "slide" as const };
const dropper = { id: "dropper", nameAr: "قطارة", nameEn: "Dropper", icon: "💧", visualType: "dropper" as const };

const acid = { id: "hydrochloric-acid", nameAr: "حمض الهيدروكلوريك", nameEn: "Hydrochloric acid", color: "#e8eef4", icon: "⚗️", concentration: "0.1 M", quantityUnit: "ml" as const };
const base = { id: "sodium-hydroxide", nameAr: "هيدروكسيد الصوديوم", nameEn: "Sodium hydroxide", color: "#daeafa", icon: "⚗️", concentration: "0.1 M", quantityUnit: "ml" as const };
const indicator = { id: "phenolphthalein", nameAr: "كاشف الفينولفثالين", nameEn: "Phenolphthalein", color: "#f7b3ca", icon: "🧴", quantityUnit: "drops" as const };
const zinc = { id: "zinc", nameAr: "خارصين", nameEn: "Zinc", color: "#9aa4ad", icon: "⬢", quantityUnit: "g" as const };
const starch = { id: "starch", nameAr: "عينة نشا", nameEn: "Starch sample", color: "#f6f1dd", icon: "🌾", quantityUnit: "g" as const };
const iodine = { id: "iodine", nameAr: "كاشف اليود", nameEn: "Iodine", color: "#6f3f1f", icon: "🧴", quantityUnit: "drops" as const };

export const seedExperiments: Experiment[] = [
  {
    id: "acid-base-indicator",
    title: "تفاعل حمض وقاعدة مع الكاشف",
    titleEn: "Acid-base indicator reaction",
    subject: "chemistry",
    grade: "الصف الثاني الثانوي",
    difficulty: "medium",
    objective: "ملاحظة تغير pH واللون عند المعايرة.",
    theory: "تفاعل التعادل ينتج ملحاً وماءً. يعمل الفينولفثالين ككاشف في الوسط القاعدي.",
    durationMinutes: 25,
    visible: true,
    safetyNotes: ["ارتدِ نظارات المختبر.", "لا تلمس المواد الكيميائية مباشرة.", "التسخين مؤثر بصري تعليمي، وأوقفه عند ظهور تحذير الغاز."],
    tools: [beaker, graduatedCylinder, dropper, bunsenBurner],
    materials: [acid, base, indicator],
    steps: [
      { id: "pour-acid", title: "إضافة الحمض", instruction: "اسكب 50 مل من حمض الهيدروكلوريك في الكأس الزجاجي.", action: "pour", condition: { toolId: "beaker", materialId: "hydrochloric-acid", action: "pour", quantity: 50 }, hint: "اختر الكأس أولاً ثم اسكب الحمض بكمية 50 مل.", visualEffect: "pour", safetyWarning: "احرص على النظارات عند التعامل مع الحمض." },
      { id: "add-base", title: "إضافة القاعدة", instruction: "أضف 25 مل من هيدروكسيد الصوديوم وراقب التغير.", action: "pour", condition: { toolId: "beaker", materialId: "sodium-hydroxide", action: "pour", quantity: 25 }, hint: "أضف القاعدة للكأس مع كمية 25 مل.", visualEffect: "mix" },
      { id: "add-indicator", title: "إضافة الكاشف", instruction: "أضف قطرتين من الفينولفثالين.", action: "apply-reagent", condition: { toolId: "dropper", materialId: "phenolphthalein", action: "apply-reagent", quantity: 2 }, hint: "استخدم القطارة وأضف قطرتين فقط.", visualEffect: "mix" },
      { id: "observe-change", title: "تسجيل النتيجة", instruction: "لاحظ تغير اللون وسجل الملاحظة النهائية.", action: "observe", condition: { toolId: "beaker", action: "observe" }, hint: "سجل اللون والنطاق التقريبي لـpH.", visualEffect: "observe" },
    ],
    outcome: { finalColor: "#f7b3ca", bubbles: false, gasType: "none", temperature: 33, meterReadings: { pH: 8.2, temperature: 33 }, observations: ["تغير لون المحلول تدريجياً.", "أصبح الوسط قاعدياً تقريباً."], conclusion: "بيّنت إضافة القاعدة والكاشف حدوث تفاعل تعادل وتغيراً ظاهراً في الوسط." },
    quiz: [{ id: "acid-base-q1", prompt: "ماذا يمثل تغير لون الفينولفثالين؟", options: ["تغير درجة الحرارة", "وجود وسط قاعدي", "تكون غاز"], answerIndex: 1 }],
  },
  {
    id: "zinc-hydrochloric-acid",
    title: "الخارصين وحمض الهيدروكلوريك",
    titleEn: "Zinc and hydrochloric acid",
    subject: "chemistry",
    grade: "الصف الأول الثانوي",
    difficulty: "medium",
    objective: "تتبع تكون غاز الهيدروجين والفقاعات.",
    theory: "الخارصين أكثر نشاطاً ويحل محل الهيدروجين في الحمض مع تطور غاز الهيدروجين.",
    durationMinutes: 20,
    visible: true,
    safetyNotes: ["لا تقرب الشعلة من الغازات.", "استخدم زجاجاً متناسباً.", "ارتدِ نظارات المختبر."],
    tools: [beaker, graduatedCylinder],
    materials: [acid, zinc],
    steps: [
      { id: "measure-acid", title: "قياس الحمض", instruction: "قِس 40 مل من حمض الهيدروكلوريك.", action: "measure", condition: { toolId: "graduated-cylinder", materialId: "hydrochloric-acid", action: "measure", quantity: 40 }, hint: "استخدم المخبار المدرج لقياس الكمية بدقة.", visualEffect: "pour" },
      { id: "add-zinc", title: "إضافة الخارصين", instruction: "أضف 5 جرام من الخارصين إلى الكأس.", action: "add", condition: { toolId: "beaker", materialId: "zinc", action: "add", quantity: 5 }, hint: "ضع كتلة 5 جرام فقط.", visualEffect: "mix" },
      { id: "observe-gas", title: "مراقبة الغاز", instruction: "راقب الفقاعات وسجل صعود درجة الحرارة.", action: "observe", condition: { toolId: "beaker", action: "observe" }, hint: "انتظر ظهور فقاعات على سطح الخارصين.", visualEffect: "bubble" },
    ],
    outcome: { finalColor: "#cbd5df", bubbles: true, gasType: "hydrogen", temperature: 43, meterReadings: { temperature: 43, gasIntensity: 82 }, observations: ["ظهرت فقاعات غازية.", "ارتفعت حرارة المحلول."], conclusion: "تكون غاز الهيدروجين، وهو ناتج تفاعل الخارصين مع الحمض." },
  },
  {
    id: "series-parallel-circuit",
    title: "دائرة التوالي والتوازي",
    titleEn: "Series and parallel circuit",
    subject: "physics",
    grade: "الصف الثالث الإعدادي",
    difficulty: "medium",
    objective: "قياس التيار والجهد وحساب المقاومة والقوة.",
    theory: "في التوالي تتوزع الجهود وتبقى شدة التيار ثابتة، وفي التوازي يتوزع التيار وتبقى الجهود ثابتة.",
    durationMinutes: 30,
    visible: true,
    safetyNotes: ["استخدم جهد بطارية منخفضاً.", "افصل الطاقة قبل تغيير الأسلاك."],
    tools: [battery, wires],
    materials: [],
    steps: [
      { id: "connect-circuit", title: "توصيل الدائرة", instruction: "صل البطارية والمصباح والأسلاك لتكوين دائرة مغلقة.", action: "connect", condition: { toolId: "wires", action: "connect" }, hint: "تأكد من اكتمال مسار التوصيل.", visualEffect: "observe" },
      { id: "switch-on", title: "تشغيل الدائرة", instruction: "أدر مفتاح التشغيل وقِس التيار والجهد.", action: "switch-on", condition: { toolId: "battery", action: "switch-on" }, hint: "شغل البطارية بعد اكتمال التوصيل.", visualEffect: "measure" },
    ],
    outcome: { finalColor: "#fde047", bubbles: false, gasType: "none", temperature: 28, meterReadings: { voltage: 9, current: 0.45, resistance: 20, power: 4.05 }, observations: ["يضيء المصباح.", "تغيرت قراءات الأميتر والفولتميتر بحسب التوصيل."], conclusion: "يمكن حساب القدرة من حاصل الجهد والتيار، وتؤثر طريقة التوصيل في القراءات." },
  },
  {
    id: "simple-pendulum",
    title: "البندول البسيط",
    titleEn: "Simple pendulum",
    subject: "physics",
    grade: "الصف الأول الثانوي",
    difficulty: "easy",
    objective: "دراسة العلاقة بين طول البندول ومدة الاهتزاز.",
    theory: "تزيد مدة الاهتزاز مع الارتفاع النسبي للجذر التربيعي لطول الخيط.",
    durationMinutes: 25,
    visible: true,
    safetyNotes: ["حافظ على مسافة خالية حول البندول.", "لا تجرحه بقوة.", "ثبت العمود جيداً."],
    tools: [pendulum],
    materials: [],
    steps: [
      { id: "set-pendulum", title: "ضبط طول الخيط", instruction: "اضبط طول البندول وسجل القيمة.", action: "measure", condition: { toolId: "pendulum", action: "measure", quantity: 50 }, hint: "ابدأ بطول 50 سم.", visualEffect: "measure" },
      { id: "observe-period", title: "قياس الزمن", instruction: "أطلق البندول وراقب عشرة اهتزازات.", action: "observe", condition: { toolId: "pendulum", action: "observe" }, hint: "ابدأ المؤقت عند مرور الخيط بالنقطة المتوسطة.", visualEffect: "observe" },
    ],
    outcome: { finalColor: "#60a5fa", bubbles: false, gasType: "none", temperature: 24, meterReadings: { lengthCm: 50, periodSeconds: 1.42 }, observations: ["اهتز البندول دورياً.", "اقتربت الفترة من القيمة النظرية."], conclusion: "تزداد الفترة بزيادة طول البندول تقريباً مع الجذر التربيعي للطول." },
  },
  {
    id: "onion-cells-microscope",
    title: "فحص خلايا البصل بالمجهر",
    titleEn: "Onion cells under a microscope",
    subject: "biology",
    grade: "الصف الأول الإعدادي",
    difficulty: "easy",
    objective: "تحديد جدار الخلية والنواة والسيتوبلازم.",
    theory: "خلايا البصل النباتية لها جدار خلوى والعديد من الخلايا ذات جدران واضحة ونواة ظاهرة.",
    durationMinutes: 20,
    visible: true,
    safetyNotes: ["احمل المجهر من ذراعه وقاعدته.", "لا تلمس العدسات بأصابعك.", "استخدم ضوءاً منخفضاً عند البدء."],
    tools: [microscope, slide],
    materials: [{ id: "onion-sample", nameAr: "خلية بصل", nameEn: "Onion sample", color: "#ede9fe", icon: "🧅", quantityUnit: "g" }],
    steps: [
      { id: "place-slide", title: "وضع الشريحة", instruction: "ضع شريحة خلايا البصل على المنصة.", action: "add", condition: { toolId: "slide", materialId: "onion-sample", action: "add" }, hint: "ثبت الشريحة تحت المشابك.", visualEffect: "observe" },
      { id: "adjust-lens", title: "تغيير العدسة", instruction: "ابدأ بالعدسة ×10 واضبط الوضوح.", action: "adjust-lens", condition: { toolId: "microscope", action: "adjust-lens" }, hint: "اضبط المركز حتى تصبح حدود الخلايا واضحة.", visualEffect: "observe" },
    ],
    outcome: { finalColor: "#ede9fe", bubbles: false, gasType: "none", temperature: 24, meterReadings: { magnification: 100, focus: 86 }, observations: ["ظهرت جدران الخلايا.", "تباينت النواة والسيتوبلازم."], conclusion: "تتكون خلايا البصل من جدار خلوى وسيتوبلازم ونواة، ويمكن تمييزها بالمجهر." },
  },
  {
    id: "iodine-starch-test",
    title: "كشف النشا باليود",
    titleEn: "Iodine starch test",
    subject: "biology",
    grade: "الصف الثاني الإعدادي",
    difficulty: "easy",
    objective: "استخدام اليود للكشف عن النشا في العينات.",
    theory: "يتكون معقد أزرق داكن عند تفاعل اليود مع النشا، ويكون التغير دليلًا كيميائيًا على وجوده.",
    durationMinutes: 15,
    visible: true,
    safetyNotes: ["لا تلمس اليود.", "استخدم قطرة واحدة فقط.", "اغسل يدك بعد الانتهاء."],
    tools: [dropper, slide],
    materials: [starch, iodine],
    steps: [
      { id: "place-starch", title: "تحضير العينة", instruction: "ضع عينة النشا على الشريحة.", action: "add", condition: { toolId: "slide", materialId: "starch", action: "add", quantity: 1 }, hint: "ضع كمية صغيرة من العينة.", visualEffect: "observe" },
      { id: "apply-iodine", title: "إضافة اليود", instruction: "أضف قطرة واحدة من محلول اليود.", action: "apply-reagent", condition: { toolId: "dropper", materialId: "iodine", action: "apply-reagent", quantity: 1 }, hint: "قطرة واحدة تكفي لمعرفة التغير.", visualEffect: "mix" },
    ],
    outcome: { finalColor: "#3d2a63", bubbles: false, gasType: "none", temperature: 24, meterReadings: { reagentDrops: 1 }, observations: ["تحولت العينة إلى اللون الأزرق الداكن.", "يؤكد اللون وجود النشا."], conclusion: "الاختبار إيجابي للنشا لأن اليود تسبب في تغير لون العينة إلى الأزرق الداكن." },
  },
];
