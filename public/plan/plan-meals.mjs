/**
 * Your Ryva plan: the week of meals and the grocery list.
 *
 * Pure functions: no DOM, no network, no storage, nothing random. The same answers always give the same week.
 * Foods and their nutrient values come from plan-foods.mjs (USDA FoodData Central; sources.md S-10). The meals
 * are ours: plain combinations of those foods, sized by the planner to the person's calorie and protein targets.
 *
 * What the planner does for each day: pick a breakfast, lunch, dinner and one to three snacks the person's diet
 * allows; scale the protein foods by one factor and the energy foods (grains, starches, fats, nuts) by another
 * so the day lands on both targets; round every amount to a measure someone can use; then report what the
 * rounded day actually adds up to. Vegetables and fruit are not scaled.
 *
 * A person can also shape the week (`prefs`): foods they don't eat, foods they want more of, and one food to use
 * in place of another. A food that is ruled out is replaced by a similar one where the meal still makes sense
 * (SWAP_GROUPS), with the amount carried over and the day sized again; otherwise the meal is left out.
 */
import { FOODS } from "./plan-foods.mjs";

export const SLOTS = Object.freeze(["breakfast", "lunch", "dinner", "snack"]);
export const DIETS = Object.freeze(["none", "vegetarian", "vegan", "no_dairy", "no_gluten",
  "vegetarian+no_gluten", "vegan+no_gluten", "no_dairy+no_gluten"]);

/** Food tags a diet leaves out. "gluten" marks wheat (S-11: FDA's gluten-containing grains are wheat, rye, barley). */
const EXCLUDED = Object.freeze({
  none: [], vegetarian: ["meat", "fish"], vegan: ["meat", "fish", "dairy", "egg"], no_dairy: ["dairy"], no_gluten: ["gluten"],
  "vegetarian+no_gluten": ["meat", "fish", "gluten"], "vegan+no_gluten": ["meat", "fish", "dairy", "egg", "gluten"],
  "no_dairy+no_gluten": ["dairy", "gluten"],
});
/** True when the diet leaves out gluten, so the page can say which foods to buy labeled gluten-free. */
export const leavesOutGluten = (diet) => EXCLUDED[diet].includes("gluten");
/** Swaps the planner may make on its own. The Guidelines name fortified dairy alternatives as an option (S-05). */
const SWAPS = Object.freeze({ milk: "soy_milk" });

// An item is [food, units, role]. Units are in the food's own measure (FOODS[food].unit).
// P = protein food, scaled to the protein target. E = energy food, scaled to the calorie target.
// F = fixed (vegetables, fruit). O = optional topping, left out when the diet excludes it.
// A fourth entry, "keep", marks a food the meal is built around: it is never replaced, so ruling it out drops the meal.
// Square brackets in a name or instruction hold the words for the optional topping; they go when it goes.
const m = (id, slot, name, how, ...items) => Object.freeze({ id, slot, name, how, items: Object.freeze(items) });
export const MEALS = Object.freeze([
  m("b-pb-oats", "breakfast", "Peanut butter banana oatmeal", "Cook the oats in the milk. Top with sliced banana and peanut butter.",
    ["oats", 0.5, "E"], ["milk", 1, "P"], ["banana", 1, "F"], ["peanut_butter", 1, "E"]),
  m("b-yogurt-bowl", "breakfast", "Greek yogurt bowl with blueberries and walnuts", "Stir the oats into the yogurt and top with the berries and walnuts.",
    ["greek_yogurt", 1.5, "P"], ["blueberries", 1, "F"], ["walnuts", 0.5, "E"], ["oats", 0.25, "E"]),
  m("b-egg-toast", "breakfast", "Eggs, avocado and tomato on toast", "Cook the eggs the way you like them. Serve on toast with the avocado and tomato.",
    ["eggs", 2, "P"], ["bread", 2, "E"], ["avocado", 0.25, "E"], ["tomato", 0.5, "F"]),
  m("b-omelet", "breakfast", "Veggie omelet with potato and an orange", "Cook the spinach and pepper in the oil, add the beaten eggs[ and the cheese]. Serve with the potato and orange.",
    ["eggs", 3, "P"], ["spinach", 1, "F"], ["bell_pepper", 0.5, "F"], ["cheddar", 0.5, "O"], ["olive_oil", 1, "E"], ["potato", 0.5, "E"], ["orange", 1, "F"]),
  m("b-tofu-scramble", "breakfast", "Tofu scramble on toast", "Crumble the tofu into a pan with the oil, spinach and pepper. Cook until hot and serve on toast.",
    ["tofu", 5, "P", "keep"], ["spinach", 1, "F"], ["bell_pepper", 0.5, "F"], ["olive_oil", 1, "E"], ["bread", 2, "E"]),
  m("b-overnight-oats", "breakfast", "Overnight oats with chia, strawberries and almonds", "Mix the oats, milk and chia the night before. Top with strawberries and almonds.",
    ["oats", 0.5, "E"], ["milk", 1, "P"], ["chia", 0.5, "E"], ["strawberries", 1, "F"], ["almonds", 0.5, "E"]),
  m("b-cottage-fruit", "breakfast", "Cottage cheese with fruit and almonds", "Top the cottage cheese with the strawberries, banana and almonds.",
    ["cottage_cheese", 1, "P"], ["strawberries", 1, "F"], ["banana", 0.5, "F"], ["almonds", 0.5, "E"]),
  m("b-quinoa-bowl", "breakfast", "Warm quinoa bowl with blueberries and walnuts", "Warm the quinoa with the milk. Top with blueberries and walnuts.",
    ["quinoa", 1, "E"], ["milk", 0.5, "P"], ["blueberries", 0.5, "F"], ["walnuts", 0.5, "E"]),
  m("b-bean-hash-eggs", "breakfast", "Sweet potato and black bean hash with eggs", "Cook the onion and pepper in the oil, add the diced sweet potato and beans, and top with the eggs.",
    ["sweet_potato", 1, "E"], ["black_beans", 0.5, "P"], ["eggs", 2, "P"], ["bell_pepper", 0.5, "F"], ["onion", 0.25, "F"], ["olive_oil", 1, "E"]),
  m("b-tofu-hash", "breakfast", "Tofu, sweet potato and kale hash", "Cook the onion in the oil, add the tofu, diced sweet potato and kale, and cook until hot.",
    ["tofu", 5, "P"], ["sweet_potato", 1, "E"], ["kale", 0.5, "F"], ["onion", 0.25, "F"], ["olive_oil", 1, "E"]),
  m("b-bean-tacos", "breakfast", "Black bean and avocado breakfast tacos", "Warm the tortillas and beans. Fill with the beans, avocado and tomato.",
    ["corn_tortilla", 3, "E"], ["black_beans", 0.5, "P"], ["avocado", 0.25, "E"], ["tomato", 0.5, "F"]),

  m("l-chicken-rice", "lunch", "Chicken, brown rice and broccoli bowl", "Serve the chicken over the rice and broccoli. Drizzle with the oil.",
    ["chicken", 4, "P"], ["brown_rice", 1, "E"], ["broccoli", 1, "F"], ["olive_oil", 1, "E"]),
  m("l-tuna-sandwich", "lunch", "Tuna and cucumber sandwich with an apple", "Mix the tuna with the oil. Make a sandwich with the cucumber and tomato. Apple on the side.",
    ["tuna", 4, "P"], ["bread", 2, "E"], ["olive_oil", 1, "E"], ["cucumber", 0.5, "F"], ["tomato", 0.5, "F"], ["apple", 1, "F"]),
  m("l-burrito-bowl", "lunch", "Turkey and black bean burrito bowl", "Brown the turkey. Serve over the rice with the beans, pepper, tomato and avocado.",
    ["turkey", 3, "P"], ["black_beans", 0.5, "P"], ["brown_rice", 0.75, "E"], ["bell_pepper", 0.5, "F"], ["tomato", 0.5, "F"], ["avocado", 0.25, "E"]),
  m("l-lentil-quinoa", "lunch", "Lentil and quinoa salad[ with feta]", "Toss everything together with the oil.",
    ["lentils", 1, "P"], ["quinoa", 0.75, "E"], ["cucumber", 0.5, "F"], ["tomato", 0.5, "F"], ["feta", 1, "O"], ["olive_oil", 2, "E"]),
  m("l-chickpea-wrap", "lunch", "Chickpea and hummus wrap", "Spread the hummus on the tortilla. Fill with the chickpeas, spinach and carrots.",
    ["wheat_tortilla", 1, "E"], ["hummus", 3, "E"], ["chickpeas", 0.75, "P"], ["spinach", 1, "F"], ["carrots", 0.5, "F"]),
  m("l-salmon-quinoa", "lunch", "Salmon and quinoa salad", "Flake the salmon over the quinoa, spinach and tomato. Drizzle with the oil.",
    ["salmon", 4, "P"], ["quinoa", 0.75, "E"], ["spinach", 2, "F"], ["tomato", 0.5, "F"], ["olive_oil", 1, "E"]),
  m("l-greek-chicken", "lunch", "Chicken Greek salad with chickpeas", "Toss the romaine, cucumber, tomato and chickpeas with the oil. Top with the chicken[ and feta].",
    ["chicken", 4, "P"], ["romaine", 2, "F"], ["cucumber", 0.5, "F"], ["tomato", 0.5, "F"], ["chickpeas", 0.5, "E"], ["feta", 1, "O"], ["olive_oil", 2, "E"]),
  m("l-lentil-toast", "lunch", "Lentils with tomatoes and spinach, and toast", "Cook the onion in the oil, add the lentils, tomatoes and spinach, and simmer. Toast on the side.",
    ["lentils", 1, "P"], ["canned_tomatoes", 0.5, "F"], ["spinach", 2, "F"], ["onion", 0.25, "F"], ["olive_oil", 1, "E"], ["bread", 1, "E"]),
  m("l-bean-sweet-potato", "lunch", "Black bean and sweet potato bowl", "Serve the beans and diced sweet potato over the quinoa and spinach. Top with the avocado.",
    ["black_beans", 1, "P"], ["sweet_potato", 1, "E"], ["quinoa", 0.5, "E"], ["avocado", 0.25, "E"], ["spinach", 1, "F"]),
  m("l-tempeh-kale", "lunch", "Tempeh, quinoa and kale bowl", "Brown the tempeh. Serve over the quinoa and kale, with the oil over the top.",
    ["tempeh", 4, "P"], ["quinoa", 0.75, "E"], ["kale", 1, "F"], ["olive_oil", 1, "E"]),
  m("l-edamame-rice", "lunch", "Edamame and brown rice bowl", "Serve the edamame over the rice with the carrots, cucumber, avocado and pumpkin seeds.",
    ["edamame", 1, "P"], ["brown_rice", 0.75, "E"], ["carrots", 0.5, "F"], ["cucumber", 0.5, "F"], ["avocado", 0.25, "E"], ["pumpkin_seeds", 0.5, "E"]),
  m("l-chickpea-rice", "lunch", "Chickpea, brown rice and cucumber salad", "Toss everything together with the oil.",
    ["chickpeas", 1, "P"], ["brown_rice", 0.5, "E"], ["cucumber", 0.5, "F"], ["tomato", 0.5, "F"], ["pumpkin_seeds", 0.5, "E"], ["olive_oil", 2, "E"]),
  m("l-turkey-wrap", "lunch", "Turkey and hummus wrap with an apple", "Brown the turkey. Spread the hummus on the tortilla and fill with the turkey, romaine and tomato.",
    ["turkey", 3, "P"], ["wheat_tortilla", 1, "E"], ["hummus", 2, "E"], ["romaine", 1, "F"], ["tomato", 0.5, "F"], ["apple", 1, "F"]),

  m("d-salmon-sweet-potato", "dinner", "Salmon with sweet potato and green beans", "Bake or pan-cook the salmon. Serve with the sweet potato and the green beans, tossed in the oil.",
    ["salmon", 5, "P"], ["sweet_potato", 1.5, "E"], ["green_beans", 1, "F"], ["olive_oil", 1, "E"]),
  m("d-chicken-pasta", "dinner", "Chicken pasta with tomato sauce and spinach", "Warm the sauce with the spinach and oil. Toss with the pasta and chicken[, and top with the mozzarella].",
    ["chicken", 4, "P"], ["pasta", 1.5, "E"], ["tomato_sauce", 0.5, "F"], ["spinach", 2, "F"], ["mozzarella", 1, "O"], ["olive_oil", 1, "E"]),
  m("d-beef-potato", "dinner", "Lean beef with baked potato and broccoli", "Brown the beef, or shape it into a patty. Serve with the potato and broccoli, with the oil over the top.",
    ["beef", 4, "P"], ["potato", 1, "E"], ["broccoli", 1, "F"], ["olive_oil", 1, "E"]),
  m("d-turkey-chili", "dinner", "Turkey and black bean chili with rice", "Cook the onion and pepper in the oil, brown the turkey, add the beans and tomatoes, and simmer. Serve over the rice.",
    ["turkey", 3, "P"], ["black_beans", 0.5, "P"], ["canned_tomatoes", 1, "F"], ["bell_pepper", 0.5, "F"], ["onion", 0.25, "F"], ["brown_rice", 0.75, "E"], ["olive_oil", 1, "E"]),
  m("d-chicken-quinoa", "dinner", "Chicken with quinoa, zucchini and peppers", "Cook the zucchini and pepper in the oil. Serve with the chicken over the quinoa.",
    ["chicken", 5, "P"], ["quinoa", 1, "E"], ["zucchini", 1, "F"], ["bell_pepper", 0.5, "F"], ["olive_oil", 2, "E"]),
  m("d-tofu-stir-fry", "dinner", "Tofu and vegetable stir-fry with brown rice", "Cook the tofu until golden, add the vegetables and the oil, and serve over the rice.",
    ["tofu", 6, "P"], ["brown_rice", 0.75, "E"], ["broccoli", 1, "F"], ["mushrooms", 1, "F"], ["bell_pepper", 0.5, "F"], ["olive_oil", 1, "E"]),
  m("d-lentil-pasta", "dinner", "Whole-wheat pasta with lentils and tomato sauce", "Warm the lentils in the sauce with the spinach and oil. Toss with the pasta.",
    ["pasta", 1.5, "E"], ["lentils", 0.75, "P"], ["tomato_sauce", 0.75, "F"], ["spinach", 2, "F"], ["olive_oil", 1, "E"]),
  m("d-chickpea-rice", "dinner", "Chickpeas with tomatoes and spinach over rice", "Cook the onion in the oil, add the chickpeas, tomatoes and spinach, and simmer. Serve over the rice.",
    ["chickpeas", 1, "P"], ["canned_tomatoes", 0.75, "F"], ["spinach", 2, "F"], ["onion", 0.25, "F"], ["olive_oil", 1, "E"], ["brown_rice", 0.75, "E"]),
  m("d-bean-tacos", "dinner", "Black bean tacos", "Warm the tortillas and beans. Fill with the beans, avocado, tomato and romaine[, and top with the cheese].",
    ["corn_tortilla", 3, "E"], ["black_beans", 1, "P"], ["avocado", 0.25, "E"], ["tomato", 0.5, "F"], ["romaine", 1, "F"], ["cheddar", 1, "O"]),
  m("d-tempeh-cauliflower", "dinner", "Tempeh with quinoa and cauliflower", "Brown the tempeh. Serve with the quinoa and the cauliflower, tossed in the oil.",
    ["tempeh", 5, "P"], ["quinoa", 0.75, "E"], ["cauliflower", 1, "F"], ["olive_oil", 2, "E"]),
  m("d-egg-hash", "dinner", "Egg and potato hash with spinach", "Cook the onion and pepper in the oil, add the diced potato and spinach, then the eggs[ and cheese].",
    ["eggs", 3, "P"], ["potato", 1, "E"], ["spinach", 2, "F"], ["onion", 0.25, "F"], ["bell_pepper", 0.5, "F"], ["olive_oil", 1, "E"], ["cheddar", 0.5, "O"]),
  m("d-tofu-sweet-potato", "dinner", "Tofu with sweet potato and green beans", "Cook the tofu until golden. Serve with the sweet potato and the green beans, tossed in the oil.",
    ["tofu", 7, "P"], ["sweet_potato", 1.5, "E"], ["green_beans", 1, "F"], ["olive_oil", 2, "E"]),

  m("s-apple-pb", "snack", "Apple with peanut butter", "", ["apple", 1, "F"], ["peanut_butter", 1, "E"]),
  m("s-yogurt-berries", "snack", "Greek yogurt with strawberries", "", ["greek_yogurt", 1, "P"], ["strawberries", 1, "F"]),
  m("s-almonds-orange", "snack", "Almonds and an orange", "", ["almonds", 1, "E"], ["orange", 1, "F"]),
  m("s-hummus-veg", "snack", "Hummus with carrots and cucumber", "", ["hummus", 4, "E"], ["carrots", 1, "F"], ["cucumber", 0.5, "F"]),
  m("s-cottage-berries", "snack", "Cottage cheese with blueberries", "", ["cottage_cheese", 0.5, "P"], ["blueberries", 0.5, "F"]),
  m("s-eggs-cucumber", "snack", "Hard-boiled eggs with cucumber", "", ["eggs", 2, "P"], ["cucumber", 1, "F"]),
  m("s-edamame", "snack", "Edamame", "", ["edamame", 1, "P", "keep"]),
  m("s-banana-walnuts", "snack", "Banana with walnuts", "", ["banana", 1, "F"], ["walnuts", 0.5, "E"]),
  m("s-cheddar-apple", "snack", "Cheddar and an apple", "", ["cheddar", 1, "E"], ["apple", 1, "F"]),
  m("s-seeds-berries", "snack", "Pumpkin seeds and strawberries", "", ["pumpkin_seeds", 1, "E"], ["strawberries", 1, "F"]),
  m("s-tuna-cucumber", "snack", "Tuna on cucumber slices", "", ["tuna", 3, "P"], ["cucumber", 1, "F", "keep"], ["olive_oil", 1, "E"]),
  m("s-soy-toast", "snack", "Peanut butter toast with soy milk", "", ["soy_milk", 1, "P"], ["bread", 1, "E"], ["peanut_butter", 0.5, "E"]),
]);
const MEAL_BY_ID = new Map(MEALS.map((meal) => [meal.id, meal]));

/** How far the planner may stretch a portion from the meal as written (ours). */
export const SCALE = Object.freeze({ protein: [0.5, 2.5], energy: [0.25, 2.75] });

const allowed = (food, diet) => !FOODS[food].tags.some((t) => EXCLUDED[diet].includes(t));

const toStep = (units, step) => Math.max(step, Math.round(units / step) * step);

/**
 * Foods that can stand in for each other in a meal (ours). The order is the planner's own choice when a person
 * rules a food out without naming a replacement. `fixedBy` says how an amount of vegetables or fruit carries
 * over; a protein food carries over by its protein, anything else by its calories.
 */
export const SWAP_GROUPS = Object.freeze([
  { foods: ["chicken", "turkey", "salmon", "beef", "tuna", "tofu", "tempeh"] },
  { foods: ["black_beans", "chickpeas", "lentils", "edamame"] },
  { foods: ["greek_yogurt", "cottage_cheese"] },
  { foods: ["milk", "soy_milk"] },
  { foods: ["brown_rice", "quinoa"] },
  { foods: ["potato", "sweet_potato"] },
  { foods: ["almonds", "walnuts", "pumpkin_seeds"] },
  { foods: ["cheddar", "mozzarella", "feta"] },
  { foods: ["broccoli", "green_beans", "cauliflower", "zucchini"], fixedBy: "grams" },
  { foods: ["spinach", "kale"], fixedBy: "grams" },
  { foods: ["cucumber", "tomato", "carrots", "romaine"], fixedBy: "grams" },
  { foods: ["banana", "apple", "strawberries", "blueberries", "orange"], fixedBy: "kcal" },
]);
const GROUP_OF = new Map(SWAP_GROUPS.flatMap((group) => group.foods.map((food) => [food, group])));

/**
 * How a swappable food is written inside a meal's name and instructions, so a swap can reword them.
 * one: as a describing word ("black bean tacos"); many: as served ("the black beans"); a: with its article;
 * cook: the instruction that cooks it. `also` lists other spellings and which of those forms each one is.
 */
const WORDS = Object.freeze({
  chicken: { one: "chicken", cook: "Cook the chicken through" },
  turkey: { one: "turkey", cook: "Brown the turkey" },
  salmon: { one: "salmon", cook: "Bake or pan-cook the salmon" },
  beef: { one: "beef", cook: "Brown the beef, or shape it into a patty", also: { "lean beef": "one" } },
  tuna: { one: "tuna", cook: "Drain the tuna" },
  tofu: { one: "tofu", cook: "Cook the tofu until golden" },
  tempeh: { one: "tempeh", cook: "Brown the tempeh" },
  black_beans: { one: "black bean", many: "black beans", also: { beans: "many" } },
  chickpeas: { one: "chickpea", many: "chickpeas" },
  lentils: { one: "lentil", many: "lentils" },
  edamame: { one: "edamame", many: "edamame" },
  greek_yogurt: { one: "Greek yogurt", also: { yogurt: "one" } },
  cottage_cheese: { one: "cottage cheese" },
  milk: { one: "milk" },
  soy_milk: { one: "soy milk" },
  brown_rice: { one: "brown rice", also: { rice: "one" } },
  quinoa: { one: "quinoa" },
  potato: { one: "potato" },
  sweet_potato: { one: "sweet potato" },
  almonds: { one: "almonds" },
  walnuts: { one: "walnuts" },
  pumpkin_seeds: { one: "pumpkin seeds" },
  cheddar: { one: "cheddar" },
  mozzarella: { one: "mozzarella" },
  feta: { one: "feta" },
  broccoli: { one: "broccoli" },
  green_beans: { one: "green beans" },
  cauliflower: { one: "cauliflower" },
  zucchini: { one: "zucchini" },
  kale: { one: "kale" },
  spinach: { one: "spinach" },
  cucumber: { one: "cucumber" },
  tomato: { one: "tomato" },
  carrots: { one: "carrots" },
  romaine: { one: "romaine" },
  apple: { one: "apple", a: "an apple" },
  banana: { one: "banana", a: "a banana" },
  orange: { one: "orange", a: "an orange" },
  strawberries: { one: "strawberries" },
  blueberries: { one: "blueberries", also: { berries: "one" } },
});
const SPELLINGS = new Map();                        // lower-case spelling → { food, form }
for (const [food, w] of Object.entries(WORDS)) {
  for (const form of ["one", "many", "a", "cook"]) if (w[form]) SPELLINGS.set(w[form].toLowerCase(), { food, form });
  for (const [spelling, form] of Object.entries(w.also ?? {})) SPELLINGS.set(spelling.toLowerCase(), { food, form });
}
// Longest spelling first, so "sweet potato" is never read as "potato" and "green beans" never as "beans".
const SPELLING_PATTERN = new RegExp(`\\b(?:${[...SPELLINGS.keys()].sort((a, b) => b.length - a.length)
  .map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "gi");

/** A meal's name or instruction with the optional words kept or dropped and every swapped food renamed. */
function reword(text, swapped, toppingKept) {
  const plain = text.replace(/\[([^\]]*)\]/g, toppingKept ? "$1" : "");
  if (!swapped.length) return plain;
  const to = new Map(swapped.map(({ from, to: food }) => [from, food]));
  return plain.replace(SPELLING_PATTERN, (found) => {
    const { food, form } = SPELLINGS.get(found.toLowerCase());
    if (!to.has(food)) return found;
    const w = WORDS[to.get(food)];
    const word = w[form] ?? (form === "a" ? w.many ?? w.one : w.one);
    const upper = /^[A-Z]/.test(found);
    if (form === "cook") return upper ? word : word[0].toLowerCase() + word.slice(1);
    return upper ? word[0].toUpperCase() + word.slice(1) : word;
  });
}

/** The amount of `to` that stands in for `units` of `from` in the same role. */
function carryOver(from, to, units, role) {
  const basis = role === "P" ? "protein" : role === "F" ? GROUP_OF.get(from).fixedBy : "kcal";
  const per = (food) => (basis === "grams" ? FOODS[food].grams : (FOODS[food].per100[basis] * FOODS[food].grams) / 100);
  return toStep((units * per(from)) / per(to), FOODS[to].step);
}

/** A short name for each food, for the page's buttons and lists. */
export const FOOD_LABELS = Object.freeze({
  chicken: "Chicken", turkey: "Ground turkey", beef: "Lean beef", salmon: "Salmon", tuna: "Tuna", eggs: "Eggs", tofu: "Tofu",
  tempeh: "Tempeh", lentils: "Lentils", black_beans: "Black beans", chickpeas: "Chickpeas", edamame: "Edamame",
  peanut_butter: "Peanut butter", almonds: "Almonds", walnuts: "Walnuts", chia: "Chia seeds", pumpkin_seeds: "Pumpkin seeds",
  greek_yogurt: "Greek yogurt", cottage_cheese: "Cottage cheese", milk: "Milk", soy_milk: "Soy milk", cheddar: "Cheddar",
  mozzarella: "Mozzarella", feta: "Feta", hummus: "Hummus", oats: "Oats", brown_rice: "Brown rice", quinoa: "Quinoa",
  pasta: "Whole-wheat pasta", bread: "Whole-wheat bread", wheat_tortilla: "Wheat tortillas", corn_tortilla: "Corn tortillas",
  sweet_potato: "Sweet potato", potato: "Potato", olive_oil: "Olive oil", avocado: "Avocado", tomato_sauce: "Tomato sauce",
  canned_tomatoes: "Canned tomatoes", spinach: "Spinach", broccoli: "Broccoli", bell_pepper: "Bell pepper", tomato: "Tomato",
  cucumber: "Cucumber", carrots: "Carrots", romaine: "Romaine", zucchini: "Zucchini", onion: "Onion", green_beans: "Green beans",
  cauliflower: "Cauliflower", mushrooms: "Mushrooms", kale: "Kale", banana: "Banana", apple: "Apple", orange: "Orange",
  blueberries: "Blueberries", strawberries: "Strawberries",
});

const NO_PREFS = Object.freeze({ dislikes: new Set(), favorites: new Set(), replace: Object.freeze({}) });
/** Checks a person's food choices and puts them in the shape the planner uses. */
function readPrefs(prefs) {
  if (!prefs) return NO_PREFS;
  if (prefs.dislikes instanceof Set && prefs.favorites instanceof Set) return prefs;
  const known = (food) => { if (!FOODS[food]) throw new Error(`unknown food ${food}`); return food; };
  const replace = {};
  for (const [from, to] of Object.entries(prefs.replace ?? {})) {
    if (GROUP_OF.get(known(from)) !== GROUP_OF.get(known(to)) || from === to || !GROUP_OF.has(from)) throw new Error(`${to} can't stand in for ${from}`);
    replace[from] = to;
  }
  return { dislikes: new Set([...(prefs.dislikes ?? [])].map(known)), favorites: new Set([...(prefs.favorites ?? [])].map(known)), replace };
}

/**
 * A meal as this person eats it: the diet's own swaps made, optional toppings dropped, ruled-out foods replaced,
 * its name and instructions reworded. Null when it can't be made for them.
 */
function mealFor(meal, diet, prefs = NO_PREFS) {
  const staged = [], swapped = [];
  let toppingKept = true;
  for (const [food, units, role, keep] of meal.items) {
    if (allowed(food, diet)) { staged.push({ food, units, role, keep: keep === "keep" }); continue; }
    if (SWAPS[food] && allowed(SWAPS[food], diet)) { staged.push({ food: SWAPS[food], units, role, keep: false }); swapped.push({ from: food, to: SWAPS[food] }); continue; }
    if (role === "O") { toppingKept = false; continue; }
    return null;
  }
  const taken = new Set(staged.map((line) => line.food));
  const items = [];
  for (const line of staged) {
    const wanted = prefs.replace[line.food];
    if (!prefs.dislikes.has(line.food) && wanted === undefined) { items.push({ food: line.food, units: line.units, role: line.role }); continue; }
    const group = line.keep ? null : GROUP_OF.get(line.food);
    const fits = (food) => food !== line.food && allowed(food, diet) && !prefs.dislikes.has(food) && prefs.replace[food] === undefined && !taken.has(food);
    const to = group ? (wanted !== undefined && fits(wanted) ? wanted : group.foods.find(fits)) : undefined;
    if (!to) {
      if (line.role === "O") { toppingKept = false; taken.delete(line.food); continue; }
      return null;
    }
    taken.delete(line.food); taken.add(to);
    items.push({ food: to, units: carryOver(line.food, to, line.units, line.role), role: line.role, was: line.food });
    // The words in the meal's text are the original food's, even when the diet had already swapped it.
    const earlier = swapped.find((swap) => swap.to === line.food);
    if (earlier) earlier.to = to; else swapped.push({ from: line.food, to });
  }
  return { id: meal.id, slot: meal.slot, name: reword(meal.name, swapped, toppingKept), how: reword(meal.how, swapped, toppingKept), items };
}

/** The foods a person could pick to stand in for `food` on this diet, in the planner's order. */
export function substitutesFor(food, diet = "none", prefs) {
  const { dislikes, replace } = readPrefs(prefs), group = GROUP_OF.get(food);
  if (!group) return [];
  return group.foods.filter((other) => other !== food && allowed(other, diet) && !dislikes.has(other) && replace[other] === undefined);
}

/** Every food the meals use that this diet allows, for the page's list of foods to rule out or ask for more of. */
export function foodsOnDiet(diet = "none") {
  const used = new Set();
  for (const meal of MEALS) { const made = mealFor(meal, diet); if (made) for (const item of made.items) used.add(item.food); }
  return Object.keys(FOODS).filter((food) => used.has(food));
}

/** The meals a person can choose from for one slot, in the library's order. */
export function mealOptions(diet, slot, prefs) {
  const p = readPrefs(prefs);
  return MEALS.filter((meal) => meal.slot === slot).map((meal) => mealFor(meal, diet, p)).filter(Boolean);
}

const hasProteinFood = (meal) => meal.items.some((item) => item.role === "P");
/** Protein's share of calories from which the planner narrows to protein-dense meals (ours). */
export const HIGH_PROTEIN_SHARE = 0.2;
/** The largest share of a meal's calories that protein can reach: protein foods at their most, energy foods at their least. */
const reachableProteinShare = (meal) => {
  let kcal = 0, protein = 0;
  for (const { food, units, role } of meal.items) {
    const scale = role === "P" ? SCALE.protein[1] : role === "E" ? Math.max(SCALE.energy[0], FOODS[food].step / units) : 1;
    const g = units * scale * FOODS[food].grams;
    kcal += (FOODS[food].per100.kcal * g) / 100; protein += (FOODS[food].per100.protein * g) / 100;
  }
  return (protein * 4) / kcal;
};

/** One to three snacks, by how many calories the day has to hold (ours). */
export const snackCount = (calories) => (calories < 1700 ? 1 : calories < 2700 ? 2 : 3);

/** The fewest meals a slot needs for a week to be worth showing: enough that a day never repeats one (ours). */
export const MIN_OPTIONS = Object.freeze({ breakfast: 2, lunch: 2, dinner: 2, snack: 3 });
/** The slots a person's choices have emptied out, so the page can refuse the choice that did it. */
export function shortSlots(diet, prefs) {
  const p = readPrefs(prefs);
  return SLOTS.filter((slot) => mealOptions(diet, slot, p).length < MIN_OPTIONS[slot]);
}

/**
 * The week's meals before any swap: seven days, each [breakfast, lunch, dinner, snack...] as meal ids.
 * A plain rotation with a different stride per slot, so the same pairings don't repeat. Meals holding a food
 * the person asked for more of get every other day.
 */
export function defaultPicks({ calories, proteinG, diet, prefs }) {
  const p = readPrefs(prefs);
  const options = Object.fromEntries(SLOTS.map((slot) => [slot, mealOptions(diet, slot, p)]));
  const share = (proteinG * 4) / calories;
  // When protein is a large share of the calories, snacks built on a protein food go first.
  if (share >= HIGH_PROTEIN_SHARE) options.snack = [...options.snack.filter(hasProteinFood), ...options.snack.filter((s) => !hasProteinFood(s))];
  // Then each slot keeps only the meals that can reach that share (at least the best
  // three), because the others can't hold that much protein inside the calories.
  if (share >= HIGH_PROTEIN_SHARE) {
    for (const slot of SLOTS) {
      const ranked = [...options[slot]].sort((x, y) => reachableProteinShare(y) - reachableProteinShare(x));
      const able = ranked.filter((meal) => reachableProteinShare(meal) >= share);
      const keep = new Set((able.length >= 3 ? able : ranked.slice(0, 3)).map((meal) => meal.id));
      options[slot] = options[slot].filter((meal) => keep.has(meal.id));
    }
  }
  const snacks = snackCount(calories);
  // A stride that shares no factor with the number of meals visits every one before repeating any.
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const stride = (count, want) => { let k = want; while (gcd(k, count) !== 1) k += 1; return k; };
  const loved = (meal) => meal.items.some((item) => p.favorites.has(item.food));
  // Every other day is a day for loved foods: its breakfast has one, and its lunch or its dinner, taking turns
  // (or whichever of the two has such a meal). The other days run the plain rotation over the rest.
  const split = (slot) => {
    const all = options[slot], fav = all.filter(loved), rest = all.filter((meal) => !loved(meal));
    return fav.length && rest.length ? { fav, rest } : { fav: [], rest: all };
  };
  const parts = Object.fromEntries(SLOTS.map((slot) => [slot, split(slot)]));
  const lovedSlot = (d) => {
    if (d % 2) return null;
    const first = (d / 2) % 2 ? "dinner" : "lunch", second = first === "lunch" ? "dinner" : "lunch";
    return parts[first].fav.length ? first : parts[second].fav.length ? second : null;
  };
  const rotation = (slot, want, offset, isLovedDay) => {
    const { fav, rest } = parts[slot], k = stride(rest.length, want);
    let favTurn = 0, restTurn = 0;
    return Array.from({ length: 7 }, (_, d) => (fav.length && isLovedDay(d) ? fav[favTurn++ % fav.length] : rest[(restTurn++ * k + offset) % rest.length]).id);
  };
  const breakfasts = rotation("breakfast", 1, 0, (d) => d % 2 === 0);
  const lunches = rotation("lunch", 2, 1, (d) => lovedSlot(d) === "lunch");
  const dinners = rotation("dinner", 3, 2, (d) => lovedSlot(d) === "dinner");
  const snackFav = options.snack.filter(loved), snackRest = options.snack.filter((meal) => !loved(meal));
  const snack = (d, s) => {
    // With a loved snack food: on its days the first snack has it; every other snack comes from the rest in turn.
    if (snackFav.length && snackRest.length >= snacks) {
      if (d % 2) return snackRest[(d * snacks + s) % snackRest.length].id;
      return (s === 0 ? snackFav[(d / 2) % snackFav.length] : snackRest[(d * (snacks - 1) + s - 1) % snackRest.length]).id;
    }
    return options.snack[(d * snacks + s) % options.snack.length].id;
  };
  return Array.from({ length: 7 }, (_, d) => [breakfasts[d], lunches[d], dinners[d], ...Array.from({ length: snacks }, (_, s) => snack(d, s))]);
}

const NUTRIENTS = ["kcal", "protein", "fibre", "satFat", "sodium"];
const amountOf = (food, units) => {
  const grams = units * FOODS[food].grams;
  const out = {};
  for (const n of NUTRIENTS) out[n] = ((FOODS[food].per100[n] ?? 0) * grams) / 100;
  return out;
};
const add = (a, b) => { for (const n of NUTRIENTS) a[n] += b[n]; return a; };
const zero = () => Object.fromEntries(NUTRIENTS.map((n) => [n, 0]));
const clamp = (x, [lo, hi]) => Math.min(hi, Math.max(lo, x));

/** Calories are the fixed target. Protein may land anywhere from the target to this far above it (ours). */
export const PROTEIN_HEADROOM = 1.15;
/** A day may miss its calories by this share after rounding to usable measures (ours). */
export const CALORIE_TOLERANCE = 0.03;

/** Scale one day's meals to the targets, round to usable measures, and add it up. */
function buildDay(mealIds, diet, calories, proteinG, prefs) {
  const lines = [];                                 // every item of the day, flat
  const made = mealIds.map((id, mealIndex) => {
    const meal = MEAL_BY_ID.has(id) ? mealFor(MEAL_BY_ID.get(id), diet, prefs) : null;
    if (!meal) throw new Error(`meal ${id} can't be made for this diet and these food choices`);
    for (const { food, units, role, was } of meal.items) lines.push({ mealIndex, food, base: units, role, units, was });
    return meal;
  });
  const sum = (roles) => lines.filter((l) => roles.includes(l.role)).reduce((t, l) => add(t, amountOf(l.food, l.base)), zero());
  const P = sum("P"), E = sum("E"), F = sum("FO");
  const proteinTop = Math.max(proteinG, Math.min(proteinG * PROTEIN_HEADROOM, (calories * 0.35) / 4));

  // First the same scale for everything, which keeps each meal as written. Only when that leaves protein
  // outside its band are the protein foods and the energy foods scaled apart (two unknowns, two targets).
  const needK = calories - F.kcal;
  let p = needK / (P.kcal + E.kcal), e = p;
  const uniformProtein = F.protein + p * (P.protein + E.protein);
  const aim = uniformProtein < proteinG ? proteinG : uniformProtein > proteinTop ? proteinTop : null;
  if (aim !== null) {
    const det = P.kcal * E.protein - E.kcal * P.protein;
    if (det) p = (needK * E.protein - E.kcal * (aim - F.protein)) / det;
  }
  p = clamp(p, SCALE.protein);
  e = clamp(E.kcal ? (needK - p * P.kcal) / E.kcal : 1, SCALE.energy);
  if (P.kcal) p = clamp((needK - e * E.kcal) / P.kcal, SCALE.protein);   // calories come first when a limit is hit

  for (const l of lines) {
    const step = FOODS[l.food].step;
    l.units = l.role === "P" ? toStep(l.base * p, step) : l.role === "E" ? toStep(l.base * e, step) : l.base;
    l.solved = l.units;
  }
  const total = () => lines.reduce((t, l) => add(t, amountOf(l.food, l.units)), zero());

  // Rounding moves the day a little. Walk it back one measure at a time. A step is taken only if the day
  // stays inside the calorie tolerance (or gets closer to it), so protein never buys extra calories. Once
  // the calories are in tolerance, no food moves more than two measures from where the scaling put it, so each
  // meal keeps its shape.
  const tolerance = calories * CALORIE_TOLERANCE;
  const cost = (t) => Math.abs(t.kcal - calories) / calories
    + 0.5 * Math.max(0, proteinG - t.protein) / proteinG + 0.25 * Math.max(0, t.protein - proteinTop) / proteinG;
  for (let guard = 0; guard < 80; guard++) {
    const now = total(), nowGap = Math.abs(now.kcal - calories), nowCost = cost(now);
    let best = null;
    for (const l of lines) {
      if (l.role !== "P" && l.role !== "E") continue;
      const step = FOODS[l.food].step, [lo, hi] = l.role === "P" ? SCALE.protein : SCALE.energy;
      for (const dir of [1, -1]) {
        const units = l.units + dir * step;
        if (units < Math.max(step, l.base * lo - step / 2) || units > l.base * hi + step / 2) continue;
        if (nowGap <= tolerance && Math.abs(units - l.solved) > 2 * step + 1e-9) continue;
        const next = add({ ...now }, amountOf(l.food, dir * step));
        const gap = Math.abs(next.kcal - calories);
        if (gap > tolerance && gap >= nowGap) continue;
        const gain = nowCost - cost(next);
        if (gain > 1e-9 && (!best || gain > best.gain)) best = { l, units, gain };
      }
    }
    if (!best) break;
    best.l.units = best.units;
  }

  const meals = made.map((meal, mealIndex) => {
    const items = lines.filter((l) => l.mealIndex === mealIndex)
      .map((l) => ({ food: l.food, units: l.units, grams: l.units * FOODS[l.food].grams, base: l.base, ...(l.was ? { was: l.was } : {}) }));
    const totals = items.reduce((t, i) => add(t, amountOf(i.food, i.units)), zero());
    return { id: meal.id, slot: meal.slot, name: meal.name, how: meal.how, items, totals };
  });
  // What the day's meals add up to as written, before any sizing: the base for other people's shares.
  const writtenKcal = lines.reduce((t, l) => t + amountOf(l.food, l.base).kcal, 0);
  return { meals, totals: total(), writtenKcal };
}

/**
 * Seven days of meals for these targets.
 * @param {{calories: number, proteinG: number, diet: string, picks?: string[][],
 *   prefs?: {dislikes?: Iterable<string>, favorites?: Iterable<string>, replace?: Record<string, string>}}} input
 *   picks replaces the default rotation (the page's "swap" button); every id must be a meal this person can have.
 *   prefs: foods to leave out, foods to see more of, and `replace[food]`, the food to use in its place.
 *   An item that stands in for another food carries `was`, the food it replaced.
 * @param {{kcal: number[], slots: string[]}} [input.household]
 *   Other people who eat the meals in `slots`, each as the energy their share is sized to (plan-household.mjs).
 *   Their share of a day is the day's meals as written, scaled to that energy; it is added to the person's own
 *   amounts as `cookUnits` / `cookGrams` on each item of a shared meal. The person's own amounts, totals and
 *   numbers don't change. Nothing about the other people is returned except those cooking amounts.
 */
export function planWeek({ calories, proteinG, diet = "none", picks, prefs, household }) {
  if (!DIETS.includes(diet)) throw new Error(`unknown diet ${diet}`);
  const p = readPrefs(prefs);
  const chosen = picks ?? defaultPicks({ calories, proteinG, diet, prefs: p });
  const days = chosen.map((ids) => buildDay(ids, diet, calories, proteinG, p));
  const others = household?.kcal ?? [];
  if (others.some((k) => !(k > 0 && k < 6000))) throw new Error("household energy must be a positive number of kcal");
  const shared = new Set(others.length ? household.slots ?? SLOTS : []);
  for (const slot of shared) if (!SLOTS.includes(slot)) throw new Error(`unknown slot ${slot}`);
  if (shared.size) {
    const otherKcal = others.reduce((a, b) => a + b, 0);
    for (const day of days) {
      const share = otherKcal / day.writtenKcal;
      for (const meal of day.meals) {
        if (!shared.has(meal.slot)) continue;
        meal.shared = true;
        for (const item of meal.items) {
          const step = FOODS[item.food].step;
          // The others' share is rounded up to a measure someone can use: short is the wrong way to miss when
          // cooking for children. So every shared food gets at least one measure more than the person's own portion.
          item.cookUnits = item.units + Math.max(step, Math.ceil((share * item.base) / step - 1e-9) * step);
          item.cookGrams = item.cookUnits * FOODS[item.food].grams;
        }
      }
    }
  }
  const average = zero();
  for (const day of days) add(average, day.totals);
  for (const n of NUTRIENTS) average[n] /= days.length;
  return { picks: chosen, days, average, grocery: groceryList(days), people: 1 + others.length, sharedSlots: [...shared] };
}

export const AISLES = Object.freeze(["Produce", "Meat and fish", "Dairy and eggs", "Refrigerated", "Frozen", "Bakery", "Pantry"]);

/** Everything the week uses, for everyone who eats it, added up and turned into what to buy, rounded up. */
export function groceryList(days) {
  const grams = new Map();
  for (const day of days) for (const meal of day.meals) for (const item of meal.items) {
    grams.set(item.food, (grams.get(item.food) ?? 0) + (item.cookGrams ?? item.grams));
  }
  return AISLES.map((aisle) => ({
    aisle,
    items: [...grams].filter(([food]) => FOODS[food].aisle === aisle).map(([food, eaten]) => {
      const { buy, tags } = FOODS[food];
      const toBuy = eaten * (buy.rawPerCooked ?? 1);
      const count = Math.max(buy.step, Math.ceil(toBuy / buy.grams / buy.step - 1e-9) * buy.step);
      const name = buy.name[0].toUpperCase() + buy.name.slice(1);
      const amount = `${fraction(count)}${buy.unit ? ` ${count > 1 ? buy.plural : buy.unit}` : ""}`;
      return { food, eatenGrams: eaten, buyGrams: toBuy, count, name, amount, text: `${name}: ${amount}`, checkLabel: tags.includes("packaged") };
    }).sort((a, b) => a.name.localeCompare(b.name, "en")),
  })).filter((group) => group.items.length);
}

const FRACTIONS = { 25: "¼", 50: "½", 75: "¾" };
/** 1.5 → "1½". Amounts are always whole quarters by the time they are shown. */
export function fraction(n) {
  const whole = Math.trunc(n), part = FRACTIONS[Math.round((n - whole) * 100)];
  return part ? (whole ? `${whole}${part}` : part) : String(Math.round(n));
}

const plural = (name) => (/o$/.test(name) ? `${name}es` : `${name}s`);
/** Just the amount: "4 oz", "1½ cups", "2", "1 medium". For "yours: 4 oz" beside a cooking amount. */
export function amountWords({ food, units }) {
  const f = FOODS[food];
  if (!f.unit) return fraction(units);
  if (f.unit === "medium") return `${fraction(units)} medium`;
  return `${fraction(units)} ${units > 1 ? f.plural : f.unit}`;
}
/** "1½ cups brown rice, cooked", "2 large eggs", "¼ avocado", "1 medium banana". */
export function describeItem({ food, units }) {
  const f = FOODS[food];
  if (!f.unit) return `${fraction(units)} ${units > 1 ? plural(f.name) : f.name}`;
  if (f.unit === "medium") return `${fraction(units)} medium ${units > 1 ? plural(f.name) : f.name}`;
  return `${fraction(units)} ${units > 1 ? f.plural : f.unit} ${f.name}`;
}
