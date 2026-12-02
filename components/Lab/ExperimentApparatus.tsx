"use client";

import { motion } from "framer-motion";
import type { Experiment } from "@/types/experiment";
import { resolveToolVisualType } from "@/lib/instruments/visualType";

interface ExperimentApparatusProps {
  experiment: Experiment;
  liquidColor: string;
  finalColor: string;
  fillLevel: number;
  isHeating: boolean;
  isComplete: boolean;
  isActive: boolean;
  focusToolId?: string;
}

export function ExperimentApparatus({
  experiment,
  liquidColor,
  finalColor,
  fillLevel,
  isHeating,
  isComplete,
  isActive,
  focusToolId,
}: ExperimentApparatusProps) {
  const toolIds = new Set(experiment.tools.map((tool) => tool.id));
  const materialIds = new Set(experiment.materials.map((material) => material.id));
  const visualTypes = new Set(experiment.tools.map(resolveToolVisualType));
  const preferredTool = experiment.tools.find((tool) => tool.id === focusToolId);
  const preferredType = preferredTool ? resolveToolVisualType(preferredTool) : undefined;

  if (experiment.subject === "physics" && (toolIds.has("pendulum") || preferredType === "pendulum")) {
    return <PendulumScene active={isActive} />;
  }
  if (experiment.subject === "physics") {
    if (visualTypes.has("multimeter") && !toolIds.has("battery") && !toolIds.has("wires")) {
      return <MultimeterScene active={isComplete} />;
    }
    return <CircuitScene active={isComplete} />;
  }
  if (experiment.subject === "biology" && (toolIds.has("microscope") || preferredType === "microscope")) {
    return <MicroscopeScene active={isActive} />;
  }
  if (experiment.subject === "biology") {
    return <SlideScene color={isComplete ? finalColor : liquidColor} active={isActive} />;
  }
  if (materialIds.has("zinc") || visualTypes.has("erlenmeyer-flask")) {
    return (
      <FlaskScene
        fillLevel={fillLevel}
        liquidColor={liquidColor}
        active={isActive}
        experimentTitle={experiment.title}
      />
    );
  }
  if (preferredType === "test-tube" || (visualTypes.has("test-tube") && !visualTypes.has("beaker"))) {
    return <TestTubeScene liquidColor={liquidColor} fillLevel={fillLevel} active={isActive} />;
  }
  if (preferredType === "graduated-cylinder" && !visualTypes.has("beaker")) {
    return <CylinderScene liquidColor={liquidColor} fillLevel={fillLevel} />;
  }
  if (preferredType === "bunsen-burner" && !visualTypes.has("beaker")) {
    return <BurnerScene isHeating={isHeating} />;
  }
  return (
    <BeakerScene
      fillLevel={fillLevel}
      liquidColor={liquidColor}
      isHeating={isHeating}
      hasDropper={visualTypes.has("dropper")}
    />
  );
}

function MultimeterScene({ active }: { active: boolean }) {
  return (
    <figure className="w-full max-w-[390px]" aria-label="مقياس رقمي متعدد">
      <svg viewBox="0 0 400 320" role="img" aria-labelledby="multimeter-title">
        <title id="multimeter-title">جهاز قياس رقمي للجهد والتيار</title>
        <ellipse cx="200" cy="279" rx="124" ry="15" fill="#020617" opacity=".45" />
        <path d="M118 48q0-18 20-18h124q20 0 20 18v193q0 17-18 17H136q-18 0-18-17Z" fill="#172033" stroke="#94a3b8" strokeWidth="8" />
        <path d="M129 53q0-11 13-11h120q12 0 12 11v91H129Z" fill="#052e2b" stroke="#5eead4" strokeWidth="4" />
        <text x="200" y="106" textAnchor="middle" fill={active ? "#a7f3d0" : "#6ee7b7"} fontFamily="monospace" fontSize="39">{active ? "9.00" : "0.00"}</text>
        <text x="200" y="132" textAnchor="middle" fill="#99f6e4" fontSize="14">V  •  A</text>
        <circle cx="200" cy="194" r="32" fill="#334155" stroke="#cbd5e1" strokeWidth="6" />
        <path d="m200 194 16-18" stroke="#f8fafc" strokeWidth="5" strokeLinecap="round" />
        <circle cx="200" cy="194" r="8" fill="#0f172a" />
        <path d="M156 260q-31 31-63 7m151-7q33 31 64 7" fill="none" stroke="#ef4444" strokeWidth="7" strokeLinecap="round" />
        <path d="M167 47v75" stroke="#fff" strokeWidth="5" opacity=".2" />
      </svg>
      <figcaption className="mt-1 text-center text-xs font-bold text-slate-300">مقياس متعدد · شاشة رقمية</figcaption>
    </figure>
  );
}

function TestTubeScene({
  liquidColor,
  fillLevel,
  active,
}: {
  liquidColor: string;
  fillLevel: number;
  active: boolean;
}) {
  const liquidHeight = Math.min(115, (fillLevel / 78) * 115);
  return (
    <figure className="w-full max-w-[340px]" aria-label="أنبوبة اختبار تحتوي عينة">
      <svg viewBox="0 0 400 320" role="img" aria-labelledby="test-tube-title">
        <title id="test-tube-title">أنبوبة اختبار زجاجية</title>
        <defs>
          <clipPath id="test-tube-clip"><path d="M158 58h84v157q0 48-42 48t-42-48Z" /></clipPath>
        </defs>
        <ellipse cx="200" cy="275" rx="74" ry="12" fill="#020617" opacity=".4" />
        <path d="M158 58h84v157q0 48-42 48t-42-48Z" fill="#dff7ff" fillOpacity=".13" stroke="#e0f7ff" strokeOpacity=".9" strokeWidth="6" />
        <rect x="162" y={258 - liquidHeight} width="76" height={liquidHeight + 20} fill={liquidColor} fillOpacity=".78" clipPath="url(#test-tube-clip)" />
        {liquidHeight > 0 && <ellipse cx="200" cy={258 - liquidHeight} rx="36" ry="5" fill={liquidColor} fillOpacity=".9" stroke="#e0f7ff" strokeOpacity=".48" strokeWidth="1.5" />}
        <ellipse cx="200" cy="60" rx="42" ry="9" fill="#b9e8f4" fillOpacity=".16" stroke="#e0f7ff" strokeWidth="5" />
        <path d="M175 70v105m50-105v107" stroke="#fff" strokeOpacity=".55" strokeWidth="5" />
        {active && <g fill="#e0f7ff">
          <circle cx="188" cy="223" r="5"><animate attributeName="cy" values="223;146;223" dur="1.8s" repeatCount="indefinite" /></circle>
          <circle cx="213" cy="232" r="4"><animate attributeName="cy" values="232;169;232" dur="2.2s" repeatCount="indefinite" /></circle>
        </g>}
        <path d="M171 92h15m-15 24h11m-11 24h15" stroke="#fff" strokeWidth="3" opacity=".65" />
      </svg>
      <figcaption className="mt-1 text-center text-xs font-bold text-slate-300">أنبوبة اختبار · عينة التفاعل</figcaption>
    </figure>
  );
}

function CylinderScene({ liquidColor, fillLevel }: { liquidColor: string; fillLevel: number }) {
  const liquidHeight = Math.min(152, (fillLevel / 78) * 152);
  return (
    <figure className="w-full max-w-[340px]" aria-label="مخبار مدرج لقياس الحجم">
      <svg viewBox="0 0 400 320" role="img" aria-labelledby="cylinder-title">
        <title id="cylinder-title">مخبار مدرج لقياس حجم السائل</title>
        <defs>
          <clipPath id="graduated-cylinder-clip">
            <path d="M166 42h68v192q0 24-34 24t-34-24Z" />
          </clipPath>
        </defs>
        <ellipse cx="200" cy="275" rx="76" ry="11" fill="#020617" opacity=".38" />
        <path d="M166 42h68v192q0 24-34 24t-34-24Z" fill="#dff7ff" fillOpacity=".12" stroke="#e0f7ff" strokeWidth="5" />
        <rect x="168" y={258 - liquidHeight} width="64" height={liquidHeight + 20} fill={liquidColor} fillOpacity=".78" clipPath="url(#graduated-cylinder-clip)" />
        <ellipse cx="200" cy="43" rx="34" ry="7" fill="#c8e8f4" fillOpacity=".2" stroke="#e0f7ff" strokeWidth="4" />
        <path d="M172 72h22m-22 26h15m-15 26h22m-22 26h15m-15 26h22m-22 26h15" stroke="#fff" strokeOpacity=".8" strokeWidth="3" />
        <path d="M177 52v155m46-155v155" stroke="#fff" strokeOpacity=".46" strokeWidth="4" />
        <path d="M163 258h74m-60 12h46" stroke="#cbd5e1" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <figcaption className="mt-1 text-center text-xs font-bold text-slate-300">مخبار مدرج · قراءة الحجم</figcaption>
    </figure>
  );
}

function BurnerScene({ isHeating }: { isHeating: boolean }) {
  return (
    <figure className="w-full max-w-[340px]" aria-label="موقد بنزن افتراضي">
      <svg viewBox="0 0 400 320" role="img" aria-labelledby="burner-title">
        <title id="burner-title">موقد بنزن ولهب أزرق</title>
        <ellipse cx="200" cy="274" rx="95" ry="14" fill="#020617" opacity=".4" />
        <path d="M136 237h128l17 25H119Z" fill="#64748b" stroke="#cbd5e1" strokeWidth="5" />
        <path d="M179 237V153h42v84" fill="#475569" stroke="#e2e8f0" strokeWidth="5" />
        <path d="M172 153h56m-35 79v-65" stroke="#cbd5e1" strokeWidth="5" />
        <circle cx="200" cy="198" r="9" fill="#0f172a" stroke="#e2e8f0" strokeWidth="4" />
        <path d="M200 148q-52-43-5-104 0 37 25 48 30-28 17-55 63 68 8 111Z" fill={isHeating ? "#38bdf8" : "#2563eb"} stroke="#bae6fd" strokeWidth="4" />
        <path d="M197 143q-22-29 5-57 2 24 20 28 12 12 0 29Z" fill="#fef3c7" />
        <path d="M190 61q10-12 18-21m14 43 12-15" stroke="#fff" strokeWidth="5" strokeLinecap="round" opacity=".62" />
      </svg>
      <figcaption className="mt-1 text-center text-xs font-bold text-slate-300">موقد بنزن · لهب افتراضي</figcaption>
    </figure>
  );
}

function BeakerScene({
  fillLevel,
  liquidColor,
  isHeating,
  hasDropper,
}: {
  fillLevel: number;
  liquidColor: string;
  isHeating: boolean;
  hasDropper: boolean;
}) {
  const liquidHeight = Math.min(112, (fillLevel / 78) * 112);
  return (
    <figure className="relative w-full max-w-[390px]" aria-label="كأس زجاجي مدرج لمحلول التجربة">
      <svg viewBox="0 0 400 320" role="img" aria-labelledby="beaker-title">
        <title id="beaker-title">كأس زجاجي مدرج للمحلول</title>
        <defs>
          <clipPath id="beaker-clip">
            <path d="M92 93h216l-12 156q-2 23-25 23H129q-23 0-25-23L92 93Z" />
          </clipPath>
          <linearGradient id="glass-shine" x1="0" x2="1">
            <stop offset="0" stopColor="#dff7ff" stopOpacity=".07" />
            <stop offset=".18" stopColor="#fff" stopOpacity=".32" />
            <stop offset=".38" stopColor="#fff" stopOpacity=".03" />
            <stop offset=".85" stopColor="#dff7ff" stopOpacity=".18" />
            <stop offset="1" stopColor="#fff" stopOpacity=".05" />
          </linearGradient>
        </defs>
        <ellipse cx="200" cy="94" rx="108" ry="15" fill="#c8e8f4" fillOpacity=".08" stroke="#e4f8ff" strokeOpacity=".8" strokeWidth="5" />
        <path d="M92 94h216l-12 155q-2 23-25 23H129q-23 0-25-23L92 94Z" fill="url(#glass-shine)" stroke="#d7f4ff" strokeOpacity=".9" strokeWidth="5" />
        <rect x="95" y={262 - liquidHeight} width="210" height={liquidHeight + 20} fill={liquidColor} fillOpacity=".78" clipPath="url(#beaker-clip)" />
        {liquidHeight > 0 && <ellipse cx="200" cy={262 - liquidHeight} rx="103" ry="7" fill={liquidColor} fillOpacity=".92" stroke="#e0f7ff" strokeOpacity=".54" strokeWidth="2" />}
        <path d="M98 150h17m-17 26h12m-12 26h17m-17 26h12" stroke="#ecfbff" strokeOpacity=".7" strokeWidth="3" />
        <path d="M115 98v128m166-128v128" stroke="#fff" strokeOpacity=".36" strokeWidth="4" />
        {hasDropper && (
          <g transform="rotate(13 292 122)">
            <rect x="287" y="46" width="12" height="128" rx="6" fill="#c8e4ed" fillOpacity=".5" stroke="#e6fbff" strokeWidth="3" />
            <path d="M289 174h8l-4 18Z" fill="#bae6fd" stroke="#e6fbff" strokeWidth="2" />
            <path d="M286 48q7-17 14 0" fill="#fb7185" stroke="#fecdd3" strokeWidth="3" />
          </g>
        )}
        {isHeating && (
          <g aria-label="موقد افتراضي يعمل">
            <path d="M165 295q-17-20 1-37 1 13 10 16 1-19 18-31 2 19 14 28 11-11 13-21 17 20 1 45Z" fill="#fb923c" opacity=".92">
              <animate attributeName="opacity" values=".65;1;.7" dur=".55s" repeatCount="indefinite" />
            </path>
            <path d="M187 295q-8-12 5-24 0 9 7 11 8-8 9-14 10 17-2 27Z" fill="#fde68a" />
          </g>
        )}
        <rect x="75" y="304" width="250" height="8" rx="4" fill="#94a3b8" />
      </svg>
      <figcaption className="mt-1 text-center text-xs font-bold text-slate-300">كأس زجاجي مدرج · وعاء التفاعل</figcaption>
    </figure>
  );
}

function FlaskScene({
  fillLevel,
  liquidColor,
  active,
  experimentTitle,
}: {
  fillLevel: number;
  liquidColor: string;
  active: boolean;
  experimentTitle: string;
}) {
  const liquidHeight = Math.min(112, (fillLevel / 78) * 112);
  return (
    <figure className="w-full max-w-[390px]" aria-label="دورق مخروطي للتفاعل">
      <svg viewBox="0 0 400 320" role="img" aria-labelledby="flask-title">
        <title id="flask-title">دورق مخروطي للمحلول</title>
        <defs>
          <clipPath id="flask-clip">
            <path d="M173 52h54v94l83 119q12 18-15 24H105q-27-6-15-24l83-119V52Z" />
          </clipPath>
        </defs>
        <path d="M173 52h54v94l83 119q12 18-15 24H105q-27-6-15-24l83-119V52Z" fill="#dff7ff" fillOpacity=".11" stroke="#def7ff" strokeOpacity=".92" strokeWidth="5" strokeLinejoin="round" />
        <rect x="88" y={260 - liquidHeight} width="224" height={liquidHeight + 30} fill={liquidColor} fillOpacity=".68" clipPath="url(#flask-clip)" />
        {liquidHeight > 0 && <ellipse cx="200" cy={260 - liquidHeight} rx={Math.min(89, 46 + liquidHeight * 0.35)} ry="7" fill={liquidColor} fillOpacity=".88" stroke="#e0f7ff" strokeOpacity=".5" strokeWidth="2" />}
        <path d="M174 54h52m-50 13h48" stroke="#fff" strokeOpacity=".72" strokeWidth="4" />
        <path d="M117 256q83 12 166 0" fill="none" stroke="#fff" strokeOpacity=".35" strokeWidth="3" />
        <path d="m142 258 14-13 13 14-10 10Zm91 5 12-15 14 13-9 10Zm-53-1 10-10 12 11-8 8Z" fill="#aebbc4" stroke="#e2e8f0" strokeWidth="2" />
        {active && <g fill="#e0f7ff" stroke="#fff" strokeOpacity=".8">
          <circle cx="156" cy="219" r="6"><animate attributeName="cy" values="219;174;219" dur="2.1s" repeatCount="indefinite" /></circle>
          <circle cx="222" cy="230" r="4"><animate attributeName="cy" values="230;184;230" dur="1.7s" repeatCount="indefinite" /></circle>
          <circle cx="190" cy="206" r="5"><animate attributeName="cy" values="206;154;206" dur="2.6s" repeatCount="indefinite" /></circle>
        </g>}
        <ellipse cx="200" cy="306" rx="125" ry="7" fill="#94a3b8" />
      </svg>
      <figcaption className="mt-1 text-center text-xs font-bold text-slate-300">دورق مخروطي · {experimentTitle}</figcaption>
    </figure>
  );
}

function CircuitScene({ active }: { active: boolean }) {
  return (
    <figure className="w-full max-w-[460px]" aria-label="لوحة دائرة كهربائية">
      <svg viewBox="0 0 460 320" role="img" aria-labelledby="circuit-title">
        <title id="circuit-title">دائرة كهربائية ببطارية ومقاومة ومصباح</title>
        <rect x="52" y="48" width="356" height="224" rx="24" fill="#0b1528" stroke="#64748b" strokeWidth="5" />
        <path d="M110 100H335V220H110V100Z" fill="none" stroke={active ? "#38bdf8" : "#cbd5e1"} strokeWidth="7" strokeLinejoin="round" />
        <path d="M110 100v53m0 29v38m225-120v35" fill="none" stroke="#cbd5e1" strokeWidth="7" />
        <rect x="95" y="151" width="30" height="29" rx="5" fill="#1e293b" stroke="#f8fafc" strokeWidth="3" />
        <path d="M101 165h7m8 0h6m-15-7v14" stroke="#f8fafc" strokeWidth="2" />
        <path d="m335 135 3 19-40 20" fill="none" stroke="#facc15" strokeWidth="5" strokeLinecap="round" />
        <circle cx="335" cy="100" r="32" fill={active ? "#fde047" : "#475569"} fillOpacity={active ? ".32" : ".18"} stroke={active ? "#fef08a" : "#cbd5e1"} strokeWidth="5" />
        <path d="m318 83 34 34m0-34-34 34" stroke={active ? "#fff7ae" : "#94a3b8"} strokeWidth="4" />
        {active && <circle cx="335" cy="100" r="43" fill="none" stroke="#fde047" strokeOpacity=".35" strokeWidth="9">
          <animate attributeName="r" values="36;47;36" dur="1.5s" repeatCount="indefinite" />
        </circle>}
        <path d="m209 91 9 9-9 9 9 9-9 9 9 9" fill="none" stroke="#fbbf24" strokeWidth="5" strokeLinejoin="round" />
        <rect x="196" y="86" width="35" height="55" rx="6" fill="#334155" stroke="#fbbf24" strokeWidth="2" />
        <text x="109" y="248" textAnchor="middle" fill="#cbd5e1" fontSize="13">بطارية</text>
        <text x="213" y="164" textAnchor="middle" fill="#cbd5e1" fontSize="13">مقاومة</text>
        <text x="335" y="153" textAnchor="middle" fill="#cbd5e1" fontSize="13">مصباح</text>
        <circle cx="110" cy="100" r="7" fill="#e2e8f0" />
        <circle cx="335" cy="220" r="7" fill="#e2e8f0" />
      </svg>
      <figcaption className="mt-1 text-center text-xs font-bold text-slate-300">لوحة التوصيل · البطارية والمقاومة والمصباح</figcaption>
    </figure>
  );
}

function PendulumScene({ active }: { active: boolean }) {
  return (
    <figure className="w-full max-w-[390px]" aria-label="جهاز البندول لقياس زمن الاهتزاز">
      <svg viewBox="0 0 400 320" role="img" aria-labelledby="pendulum-title">
        <title id="pendulum-title">حامل بندول وخيط وكتلة</title>
        <path d="M96 276h208M118 272V56h164v216M118 75h164" fill="none" stroke="#94a3b8" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M136 275h128" stroke="#64748b" strokeWidth="18" strokeLinecap="round" />
        <motion.g
          style={{ transformOrigin: "200px 76px" }}
          animate={active ? { rotate: [-23, 23, -23] } : { rotate: 0 }}
          transition={active ? { duration: 2.2, repeat: Infinity, ease: "easeInOut" } : { duration: 0.3 }}
        >
          <line x1="200" y1="76" x2="200" y2="224" stroke="#e2e8f0" strokeWidth="5" />
          <circle cx="200" cy="233" r="27" fill="#38bdf8" stroke="#bae6fd" strokeWidth="5" />
          <ellipse cx="191" cy="224" rx="7" ry="11" fill="#fff" fillOpacity=".4" />
        </motion.g>
        <circle cx="200" cy="76" r="9" fill="#f8fafc" />
        <path d="M130 131v88m-8-8 8 9 8-9" stroke="#fbbf24" strokeWidth="3" fill="none" />
        <text x="144" y="181" fill="#fde68a" fontSize="13">الطول</text>
        <text x="200" y="302" textAnchor="middle" fill="#cbd5e1" fontSize="14">حامل بندول · قياس الاهتزاز</text>
      </svg>
      <figcaption className="sr-only">يتأرجح الثقل عند بدء الملاحظة</figcaption>
    </figure>
  );
}

function MicroscopeScene({ active }: { active: boolean }) {
  return (
    <figure className="w-full max-w-[450px]" aria-label="مجهر ضوئي وشريحة العينة">
      <svg viewBox="0 0 460 320" role="img" aria-labelledby="microscope-title">
        <title id="microscope-title">مجهر ضوئي يعرض العينة</title>
        <circle cx="335" cy="139" r="91" fill="#0f172a" stroke="#cbd5e1" strokeWidth="9" />
        <circle cx="335" cy="139" r="79" fill="#dbeafe" fillOpacity=".95" />
        <g fill="#a5b4fc" stroke="#6366f1" strokeWidth="3">
          <rect x="282" y="91" width="43" height="38" rx="8" />
          <rect x="329" y="91" width="44" height="38" rx="8" />
          <rect x="282" y="133" width="43" height="38" rx="8" />
          <rect x="329" y="133" width="44" height="38" rx="8" />
          <rect x="282" y="175" width="43" height="27" rx="8" />
          <rect x="329" y="175" width="44" height="27" rx="8" />
        </g>
        <g fill="#6d28d9" opacity={active ? ".9" : ".35"}>
          <ellipse cx="303" cy="110" rx="6" ry="8" />
          <ellipse cx="350" cy="110" rx="6" ry="8" />
          <ellipse cx="303" cy="152" rx="6" ry="8" />
          <ellipse cx="350" cy="152" rx="6" ry="8" />
          <ellipse cx="303" cy="188" rx="6" ry="6" />
          <ellipse cx="350" cy="188" rx="6" ry="6" />
        </g>
        <path d="M103 272h164q17 0 17-16v-8q0-10-12-10H151l-9-24 74-46q12-8 5-20l-13-22q-9-14-23-4l-93 62q-17 12-7 32l19 37Z" fill="#94a3b8" stroke="#e2e8f0" strokeWidth="5" strokeLinejoin="round" />
        <path d="m180 132-28-39 24-17 33 46m-65 59 34 45m40-115 18-24 34 28-21 27" fill="none" stroke="#cbd5e1" strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M127 272v14h135v-14M77 298h227" fill="none" stroke="#64748b" strokeWidth="12" strokeLinecap="round" />
        <circle cx="174" cy="232" r="14" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="4" />
        <text x="335" y="255" textAnchor="middle" fill="#cbd5e1" fontSize="13">مجال الرؤية ×10</text>
        <text x="175" y="314" textAnchor="middle" fill="#cbd5e1" fontSize="14">مجهر ضوئي · شريحة العينة</text>
      </svg>
      <figcaption className="sr-only">تظهر الخلايا بوضوح بعد ضبط البؤرة</figcaption>
    </figure>
  );
}

function SlideScene({ color, active }: { color: string; active: boolean }) {
  return (
    <figure className="w-full max-w-[390px]" aria-label="شريحة عينة مع كاشف">
      <svg viewBox="0 0 400 320" role="img" aria-labelledby="slide-title">
        <title id="slide-title">شريحة زجاجية للعينة والكاشف</title>
        <ellipse cx="200" cy="261" rx="143" ry="18" fill="#020617" fillOpacity=".3" />
        <path d="M68 136q0-15 16-15h232q16 0 16 15v81q0 15-16 15H84q-16 0-16-15Z" fill="#dff7ff" fillOpacity=".22" stroke="#e0f7ff" strokeWidth="5" />
        <path d="M85 148h230v56H85Z" fill={color} fillOpacity={active ? ".86" : ".36"}>
          <animate attributeName="fill-opacity" values=".36;.85;.36" dur="2.4s" repeatCount="indefinite" />
        </path>
        <ellipse cx="201" cy="176" rx="48" ry="29" fill={color} fillOpacity=".85" />
        <path d="M96 143h44" stroke="#fff" strokeOpacity=".72" strokeWidth="4" strokeLinecap="round" />
        <g transform="rotate(21 282 91)">
          <rect x="271" y="40" width="22" height="112" rx="10" fill="#c8e4ed" fillOpacity=".46" stroke="#e6fbff" strokeWidth="4" />
          <path d="M275 151h14l-7 24Z" fill="#a78bfa" stroke="#e6fbff" strokeWidth="3" />
          <path d="M268 44q14-24 28 0" fill="#fb7185" stroke="#fecdd3" strokeWidth="4" />
        </g>
        <circle cx="283" cy="188" r="7" fill="#c4b5fd"><animate attributeName="cy" values="188;215;188" dur="1.8s" repeatCount="indefinite" /></circle>
        <text x="200" y="293" textAnchor="middle" fill="#cbd5e1" fontSize="15">شريحة العينة · تفاعل الكاشف</text>
      </svg>
      <figcaption className="sr-only">تتغير العينة بعد إضافة الكاشف</figcaption>
    </figure>
  );
}
