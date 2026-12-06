/**
 * Your Ryva plan: the calculation.
 *
 * Pure functions only: no DOM, no network, no storage. The page runs this in the visitor's browser, so height,
 * weight, age and sex never leave their device (spec: docs/marketing/guides/ryva-plan/README.md).
 *
 * Every constant names its source by the ID used in docs/marketing/guides/ryva-plan/sources.md. A choice that is
 * ours and not the source's lives in RULES, so an owner decision changes one line here and one test.
 */

/** S-01. National Academies, Dietary Reference Intakes for Energy (2023), Table 5-16. Adults 19 and over.
 *  kcal a day = constant + age × years + height × cm + weight × kg. */
export const EER_COEFFICIENTS = Object.freeze({
  male: Object.freeze({
    inactive: [753.07, -10.83, 6.5, 14.1],
    low_active: [581.47, -10.83, 8.3, 14.94],
    active: [1004.82, -10.83, 6.52, 15.91],
    very_active: [-517.88, -10.83, 15.61, 19.11],
  }),
  female: Object.freeze({
    inactive: [584.9, -7.01, 5.72, 11.71],
    low_active: [575.77, -7.01, 6.6, 12.14],
    active: [710.25, -7.01, 6.54, 12.34],
    very_active: [511.83, -7.01, 9.07, 12.56],
  }),
});

export const SEXES = Object.freeze(["female", "male", "unspecified"]);
export const ACTIVITY_LEVELS = Object.freeze(["inactive", "low_active", "active", "very_active"]);
/** The six goals, each one of the app's DietGoal cases (spec decision 4). */
export const GOALS = Object.freeze([
  "lose_weight", "build_muscle", "maintain", "more_protein", "heart_healthy", "lower_carb",
]);

/** S-05. Dietary Guidelines for Americans, 2025–2030: Daily Servings by Calorie Level.
 *  A pair is the table's own range; fats are teaspoons. */
export const SERVINGS_BY_CALORIE_LEVEL = Object.freeze({
  1000: { protein: [1, 1.5], dairy: 2, vegetables: 1.25, fruits: 1, wholeGrains: [1, 2], healthyFats: 2.5 },
  1200: { protein: [1.5, 2], dairy: 2.5, vegetables: 1.75, fruits: 1, wholeGrains: [1.5, 2.75], healthyFats: 2.5 },
  1400: { protein: [2, 2.5], dairy: 2.5, vegetables: 1.75, fruits: 1.5, wholeGrains: [1.75, 3.25], healthyFats: 2.5 },
  1600: { protein: [2.5, 3.5], dairy: 3, vegetables: 2.5, fruits: 1.5, wholeGrains: [1.75, 3.25], healthyFats: 3.5 },
  1800: { protein: [2.5, 3.5], dairy: 3, vegetables: 3, fruits: 1.5, wholeGrains: [2, 4], healthyFats: 4 },
  2000: { protein: [3, 4], dairy: 3, vegetables: 3, fruits: 2, wholeGrains: [2, 4], healthyFats: 4.5 },
  2200: { protein: [3.5, 4.5], dairy: 3, vegetables: 3.5, fruits: 2, wholeGrains: [2.25, 4.5], healthyFats: 4.5 },
  2400: { protein: [3.5, 4.5], dairy: 3, vegetables: 3.5, fruits: 2, wholeGrains: [2.75, 5.25], healthyFats: 5 },
  2600: { protein: [3.5, 4.5], dairy: 3, vegetables: 4.25, fruits: 2, wholeGrains: [3, 6], healthyFats: 5.5 },
  2800: { protein: [4, 5], dairy: 3, vegetables: 4.25, fruits: 2.5, wholeGrains: [3.25, 6.5], healthyFats: 6 },
  3000: { protein: [4, 5], dairy: 3, vegetables: 4.75, fruits: 2.5, wholeGrains: [3.25, 6.5], healthyFats: 7 },
  3200: { protein: [4, 5], dairy: 3, vegetables: 4.75, fruits: 2.5, wholeGrains: [3.25, 6.5], healthyFats: 8 },
});

/**
 * Every figure the plan applies. "Source" figures should change only when the source does; "ours" are the
 * choices the spec asks the owners to approve.
 */
export const RULES = Object.freeze({
  // Ours (decision 3): the adult equations start at 19 (S-01) and CDC's adult BMI categories at 20 (S-07).
  minAge: 20,
  // Ours: input sanity only, so a typo can't produce a plan. Not a statement about anyone's body.
  maxAge: 100,
  heightCm: Object.freeze({ min: 120, max: 230 }),
  weightKg: Object.freeze({ min: 30, max: 300 }),

  // Source, S-06: "Prescribe a 500-kcal/d or 750-kcal/d energy deficit".
  deficitKcal: 500,
  // Ours (decision 6): a deficit only from CDC's "overweight" line up (S-07), the group S-06 is written for.
  deficitFromBmi: 25,
  // Ours: the low ends of S-06's prescribed ranges, used as floors. "unspecified" takes the higher one.
  floorKcal: Object.freeze({ female: 1200, male: 1500, unspecified: 1500 }),
  // Ours (decision 7): no surplus until a source for its size is checked.
  surplusKcal: 0,
  // Ours: the plan never shows a calorie figure under this, whatever the goal. Answers that would produce one
  // are outside what a general estimate can cover, and the page says to talk to a doctor instead.
  minShownKcal: 1200,

  // Source, S-04: "1.2–1.6 grams of protein per kilogram of body weight per day". Which end per goal is ours.
  proteinGPerKg: Object.freeze({
    lose_weight: 1.6, build_muscle: 1.6, more_protein: 1.6, maintain: 1.2, heart_healthy: 1.2, lower_carb: 1.2,
  }),
  // Source, S-03: "the AMDR for protein is 10 to 35 percent of energy."
  proteinMaxShareOfCalories: 0.35,

  // Source, S-03 Table S-3: Adequate Intake, grams a day, by sex and age band (to 50, 51 and over).
  fibreG: Object.freeze({ male: [38, 30], female: [25, 21] }),
  fibreOlderFromAge: 51,
  // Source, S-03: "Based on 14 g/1,000 kcal of required energy." Used when sex isn't stated.
  fibreGPer1000Kcal: 14,

  // Source, S-04: saturated fat "should not exceed 10% of total daily calories".
  saturatedFatMaxShareOfCalories: 0.1,
  // Source, S-04: "less than 2,300 mg per day of sodium", ages 14 and above.
  sodiumMaxMg: 2300,

  // Ours: the equation's own error is a few hundred kcal either way (S-01, Table 5-8), so 10s would overstate it.
  roundKcalTo: 50,
  roundProteinGTo: 5,

  // Source, S-07: CDC adult categories. Underweight is "less than 18.5".
  underweightBelowBmi: 18.5,
});

const KCAL_PER_G_PROTEIN = 4;
const KCAL_PER_G_FAT = 9;
const SERVING_LEVELS = Object.keys(SERVINGS_BY_CALORIE_LEVEL).map(Number);

const roundTo = (value, step) => Math.round(value / step) * step;
const floorTo = (value, step) => Math.floor(value / step) * step;

export const poundsToKg = (lb) => lb * 0.45359237;
export const feetInchesToCm = (feet, inches = 0) => (feet * 12 + inches) * 2.54;

/** kg / m². Used only to decide whether a deficit is shown; the page never prints it or a category name. */
export function bodyMassIndex(heightCm, weightKg) {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

function eerFor(sex, activity, age, heightCm, weightKg) {
  const [constant, perYear, perCm, perKg] = EER_COEFFICIENTS[sex][activity];
  return constant + perYear * age + perCm * heightCm + perKg * weightKg;
}

/**
 * The equations are separate fits per activity category, so at the edge of their data a higher category can come
 * out lower (a man under about 150 cm: "very active" below "active"). More activity must never lower the
 * estimate, so each category is at least the one below it (ours).
 */
function eerNeverBelowLowerLevel(sex, activity, age, heightCm, weightKg) {
  const upTo = ACTIVITY_LEVELS.indexOf(activity);
  let best = -Infinity;
  for (let i = 0; i <= upTo; i++) best = Math.max(best, eerFor(sex, ACTIVITY_LEVELS[i], age, heightCm, weightKg));
  return best;
}

/**
 * Energy to stay the same weight, kcal a day, unrounded (S-01).
 * The report has no equation for "unspecified", so that is the mean of the two (ours).
 */
export function estimateEnergy({ sex, activity, age, heightCm, weightKg }) {
  if (sex === "unspecified") {
    return (eerNeverBelowLowerLevel("female", activity, age, heightCm, weightKg)
      + eerNeverBelowLowerLevel("male", activity, age, heightCm, weightKg)) / 2;
  }
  return eerNeverBelowLowerLevel(sex, activity, age, heightCm, weightKg);
}

/**
 * The first screen. Returns the reason no numbers are shown, or null when the plan can go ahead.
 * These are the groups the energy report itself leaves out (S-01), plus anyone under the plan's minimum age.
 */
export function screenOut({ underMinAge, pregnantOrBreastfeeding, conditionOrPrescribedDiet, eatingDisorder }) {
  // Checked first so the page can lead with the support lines (S-09) whatever else was ticked.
  if (eatingDisorder) return "eating_disorder";
  if (underMinAge) return "under_min_age";
  if (pregnantOrBreastfeeding) return "pregnant_or_breastfeeding";
  if (conditionOrPrescribedDiet) return "condition_or_prescribed_diet";
  return null;
}

/** Why an input can't be used, or null. Bounds are sanity checks (RULES), not health judgements. */
export function inputProblem(input, rules = RULES) {
  const { sex, activity, goal, age, heightCm, weightKg } = input ?? {};
  if (!SEXES.includes(sex)) return "sex";
  if (!ACTIVITY_LEVELS.includes(activity)) return "activity";
  if (!GOALS.includes(goal)) return "goal";
  if (!Number.isFinite(age) || age < rules.minAge || age > rules.maxAge) return "age";
  if (!Number.isFinite(heightCm) || heightCm < rules.heightCm.min || heightCm > rules.heightCm.max) return "height";
  if (!Number.isFinite(weightKg) || weightKg < rules.weightKg.min || weightKg > rules.weightKg.max) return "weight";
  return null;
}

/** The servings column nearest to a calorie figure (S-05). A tie takes the lower column (ours). */
export function servingsFor(calories) {
  let level = SERVING_LEVELS[0];
  for (const candidate of SERVING_LEVELS) {
    if (Math.abs(candidate - calories) < Math.abs(level - calories)) level = candidate;
  }
  return { calorieLevel: level, ...SERVINGS_BY_CALORIE_LEVEL[level] };
}

function fibreTarget(sex, age, energyKcal, rules) {
  if (sex === "unspecified") return Math.round((energyKcal / 1000) * rules.fibreGPer1000Kcal);
  const [younger, older] = rules.fibreG[sex];
  return age >= rules.fibreOlderFromAge ? older : younger;
}

/**
 * The plan's numbers for one person.
 *
 * @param {{sex: string, activity: string, goal: string, age: number, heightCm: number, weightKg: number}} input
 * `problem` is the field that can't be used, or "outside_range" when the answers together give an estimate too
 * low to show.
 * @returns {{ok: false, problem: string} | {ok: true, calories: number, energyKcal: number,
 *   deficitApplied: boolean, deficitWithheld: boolean, floorApplied: boolean, belowHealthyRange: boolean,
 *   proteinG: number, proteinCapped: boolean, fibreG: number, saturatedFatMaxG: number, sodiumMaxMg: number,
 *   servings: object}}
 */
export function buildPlan(input, rules = RULES) {
  const problem = inputProblem(input, rules);
  if (problem) return { ok: false, problem };

  const { sex, goal, age, heightCm, weightKg } = input;
  const energy = estimateEnergy(input);
  const energyKcal = roundTo(energy, rules.roundKcalTo);
  if (energyKcal < rules.minShownKcal) return { ok: false, problem: "outside_range" };
  const bmi = bodyMassIndex(heightCm, weightKg);

  let calories = energyKcal;
  let deficitApplied = false;
  let floorApplied = false;
  const wantsDeficit = goal === "lose_weight";
  if (wantsDeficit && bmi >= rules.deficitFromBmi) {
    deficitApplied = true;
    const floor = rules.floorKcal[sex];
    const target = roundTo(energy - rules.deficitKcal, rules.roundKcalTo);
    floorApplied = target < floor;
    calories = Math.max(floor, target);
  } else if (goal === "build_muscle") {
    calories = roundTo(energy + rules.surplusKcal, rules.roundKcalTo);
  }

  const proteinByWeight = roundTo(rules.proteinGPerKg[goal] * weightKg, rules.roundProteinGTo);
  const proteinCeiling = floorTo(
    (calories * rules.proteinMaxShareOfCalories) / KCAL_PER_G_PROTEIN, rules.roundProteinGTo,
  );
  const proteinCapped = proteinByWeight > proteinCeiling;

  return {
    ok: true,
    calories,
    energyKcal,
    deficitApplied,
    // True when someone asked to lose weight and the plan shows stay-the-same calories instead.
    deficitWithheld: wantsDeficit && !deficitApplied,
    floorApplied,
    // The page adds "talk to your doctor" here; it never names a category.
    belowHealthyRange: bmi < rules.underweightBelowBmi,
    proteinG: Math.min(proteinByWeight, proteinCeiling),
    proteinCapped,
    fibreG: fibreTarget(sex, age, energy, rules),
    saturatedFatMaxG: Math.floor((calories * rules.saturatedFatMaxShareOfCalories) / KCAL_PER_G_FAT),
    sodiumMaxMg: rules.sodiumMaxMg,
    servings: servingsFor(calories),
  };
}

const FRACTIONS = { 0.25: "¼", 0.5: "½", 0.75: "¾" };

/** 3.5 → "3½", [2.25, 4.5] → "2¼–4½", as the Guidelines' table prints them. */
export function formatServings(value) {
  if (Array.isArray(value)) return `${formatServings(value[0])}–${formatServings(value[1])}`;
  const whole = Math.trunc(value);
  const fraction = FRACTIONS[value - whole];
  if (!fraction) return String(whole);
  return whole === 0 ? fraction : `${whole}${fraction}`;
}
