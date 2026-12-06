/**
 * Your Ryva plan: the food search on the "foods you love" and "foods you don't eat" questions.
 * Pure: no page, no network. Run its tests with: node --test web/lead/plan/plan-search.test.mjs
 *
 * The catalog is what the meal library can actually serve: every food in it, a few words that name several foods
 * at once ("fish", "cheese", "beans"), and dishes, each pointing at the meals that make it. A search only ever
 * offers these, so whatever a person picks changes their week. Anything else is "not in our meals yet".
 */
import { FOODS } from "./plan-foods.mjs";
import { ALLERGENS, FOOD_LABELS, SLOTS, STANDS_FOR, allergenFoods, foodsOnDiet, isStandIn, mealOptions, placeStandIns } from "./plan-meals.mjs";

/** The most foods and dishes a person picks on one question (ours). */
export const MAX_PICKS = 10;

/** Other words people use for a food, beyond its label (ours). */
const FOOD_WORDS = Object.freeze({
  chicken: ["chicken breast"], turkey: ["turkey", "ground turkey"], beef: ["beef", "ground beef", "hamburger meat"],
  salmon: ["salmon"], tuna: ["tuna", "canned tuna"], eggs: ["egg", "eggs", "omelet", "omelette"], tofu: ["tofu", "bean curd"],
  tempeh: ["tempeh"], lentils: ["lentil", "dal", "dhal"], black_beans: ["black bean"], chickpeas: ["chickpea", "garbanzo"],
  edamame: ["edamame", "soybean"], peanut_butter: ["pb", "peanut butter", "peanut"], almonds: ["almond"], walnuts: ["walnut"],
  chia: ["chia", "chia seed"], pumpkin_seeds: ["pumpkin seed", "pepita"], greek_yogurt: ["yogurt", "yoghurt", "greek yoghurt"],
  cottage_cheese: ["cottage cheese"], milk: ["milk", "dairy milk", "cow's milk"], soy_milk: ["soy milk", "soymilk"],
  cheddar: ["cheddar"], mozzarella: ["mozzarella"], feta: ["feta"], hummus: ["hummus", "houmous"],
  oats: ["oat", "oatmeal", "porridge", "rolled oats"], brown_rice: ["rice", "brown rice"], quinoa: ["quinoa"],
  pasta: ["pasta", "spaghetti", "penne", "noodle", "whole wheat pasta"], bread: ["bread", "toast", "whole wheat bread"],
  wheat_tortilla: ["tortilla", "wrap", "whole wheat tortilla"], corn_tortilla: ["corn tortilla", "tortilla"],
  sweet_potato: ["sweet potato", "yam"], potato: ["potato", "baked potato"], olive_oil: ["olive oil"], avocado: ["avocado", "avo", "guacamole"],
  tomato_sauce: ["tomato sauce", "marinara"], canned_tomatoes: ["canned tomato", "chopped tomato"], spinach: ["spinach"],
  broccoli: ["broccoli"], bell_pepper: ["pepper", "bell pepper", "capsicum"], tomato: ["tomato"], cucumber: ["cucumber"],
  carrots: ["carrot"], romaine: ["lettuce", "romaine"], zucchini: ["zucchini", "courgette"], onion: ["onion"],
  green_beans: ["green bean", "string bean"], cauliflower: ["cauliflower"], mushrooms: ["mushroom"], kale: ["kale"],
  banana: ["banana"], apple: ["apple"], orange: ["orange"], blueberries: ["blueberry"], strawberries: ["strawberry"],
  chicken_thigh: ["chicken thigh", "thigh", "dark meat"], steak: ["steak", "sirloin", "beef steak"],
  pork: ["pork", "pork chop", "pork loin", "pork tenderloin"], shrimp: ["shrimp", "prawn", "shellfish"],
  cod: ["cod", "white fish", "whitefish"], tilapia: ["tilapia", "white fish", "whitefish"],
  pinto_beans: ["pinto", "pinto bean"], kidney_beans: ["kidney bean", "red kidney bean", "red bean"],
  white_rice: ["rice", "white rice", "jasmine rice", "basmati rice", "jasmine", "basmati"],
  white_pasta: ["pasta", "spaghetti", "white pasta", "regular pasta"], white_bread: ["bread", "white bread", "sandwich bread"],
  flour_tortilla: ["flour tortilla", "tortilla"], cashews: ["cashew"], peanuts: ["peanut"], sunflower_seeds: ["sunflower seed", "sunflower"],
  asparagus: ["asparagus"], brussels_sprouts: ["brussels sprout", "brussel sprout", "sprout"], peas: ["pea", "green pea", "garden pea"],
  grapes: ["grape"], pear: ["pear"], raspberries: ["raspberry"], mango: ["mango"], pineapple: ["pineapple"], peach: ["peach", "peaches"],
});

/**
 * Words that name several foods at once (ours). Ruling one out rules out every food in it. Loving one loves the
 * foods in it that the meals are written with: a stand-in (white rice, shrimp) changes the week, so it is loved only
 * when picked by name.
 */
const GROUPS = Object.freeze([
  ["fish", "Fish", ["salmon", "tuna", "cod", "tilapia"], ["fish"]],
  ["seafood", "Fish and seafood", ["salmon", "tuna", "cod", "tilapia", "shrimp"], ["seafood"]],
  ["cheese", "Cheese", ["cheddar", "mozzarella", "feta", "cottage_cheese"], ["cheese"]],
  ["beans", "Beans", ["black_beans", "chickpeas", "pinto_beans", "kidney_beans"], ["bean", "legume"]],
  ["nuts", "Nuts", ["almonds", "walnuts", "cashews"], ["nut", "tree nut"]],
  ["seeds", "Seeds", ["chia", "pumpkin_seeds", "sunflower_seeds"], ["seed"]],
  ["berries", "Berries", ["blueberries", "strawberries", "raspberries"], ["berry", "berries"]],
  ["meat", "Meat", ["chicken", "turkey", "beef", "chicken_thigh", "steak", "pork"], ["meat"]],
  ["poultry", "Poultry", ["chicken", "turkey", "chicken_thigh"], ["poultry"]],
  ["red_meat", "Red meat", ["beef", "steak", "pork"], ["red meat"]],
  ["dairy", "Dairy", ["greek_yogurt", "cottage_cheese", "milk", "cheddar", "mozzarella", "feta"], ["dairy"]],
  ["leafy_greens", "Leafy greens", ["spinach", "kale", "romaine"], ["greens", "leafy green", "salad greens"]],
]);

/** Dishes: a name people search for, and the meals in the library that are that dish (ours). */
const DISHES = Object.freeze([
  ["tacos", "Tacos", ["taco"], ["d-chicken-tacos", "d-bean-tacos", "b-bean-tacos"]],
  ["burrito", "Burritos and burrito bowls", ["burrito", "burrito bowl", "mexican"], ["b-egg-burrito", "l-burrito-bowl", "l-bean-rice-bowl"]],
  ["pizza", "Pizza", ["pizza", "flatbread"], ["d-tortilla-pizza"]],
  ["stir_fry", "Stir-fry", ["stir fry", "stirfry", "chinese", "wok"], ["d-chicken-stir-fry", "d-tofu-stir-fry", "d-beef-broccoli"]],
  ["fried_rice", "Fried rice", ["fried rice"], ["d-fried-rice"]],
  ["sushi", "Sushi-style bowls", ["sushi", "poke", "poke bowl", "japanese"], ["l-salmon-bowl"]],
  ["curry", "Curry", ["curry", "indian", "dal", "dhal"], ["d-lentil-curry"]],
  ["chili", "Chili", ["chili", "chilli"], ["d-turkey-chili"]],
  ["burger", "Burgers", ["burger", "hamburger", "turkey burger"], ["d-turkey-burger"]],
  ["meatballs", "Meatballs", ["meatball", "spaghetti and meatballs"], ["d-turkey-meatballs"]],
  ["pasta_dishes", "Pasta dishes", ["pasta dish", "italian", "spaghetti"], ["d-chicken-pasta", "d-lentil-pasta", "d-turkey-meatballs"]],
  ["noodles", "Noodles", ["noodle", "peanut noodle", "thai"], ["l-peanut-noodles"]],
  ["soup", "Soups and stews", ["soup", "stew"], ["l-lentil-soup", "d-chickpea-stew", "d-turkey-chili"]],
  ["salad", "Salads", ["salad", "greek salad"], ["l-greek-chicken", "l-lentil-quinoa", "l-salmon-quinoa", "l-chickpea-rice"]],
  ["bowls", "Grain bowls", ["bowl", "grain bowl", "rice bowl", "buddha bowl"],
    ["l-chicken-rice", "l-bean-sweet-potato", "l-tempeh-kale", "l-edamame-rice", "l-bean-rice-bowl", "l-salmon-bowl"]],
  ["sandwich", "Sandwiches and wraps", ["sandwich", "wrap", "sub"], ["l-tuna-sandwich", "l-chickpea-wrap", "l-turkey-wrap", "l-chickpea-sandwich"]],
  ["toast", "Toast", ["toast", "avocado toast", "on toast"], ["b-egg-toast", "b-pb-toast", "s-avocado-toast"]],
  ["baked_potato", "Baked potatoes", ["baked potato", "jacket potato", "loaded potato"], ["l-loaded-potato", "d-beef-potato"]],
  ["hash", "Breakfast hash", ["hash", "skillet"], ["b-bean-hash-eggs", "b-tofu-hash", "b-chickpea-hash", "d-egg-hash"]],
  ["oatmeal", "Oatmeal", ["oatmeal", "porridge", "overnight oats"], ["b-pb-oats", "b-overnight-oats", "b-oat-seeds"]],
  ["smoothie", "Smoothies", ["smoothie", "shake"], ["b-smoothie", "b-pb-smoothie", "s-pb-smoothie"]],
  ["omelet", "Omelets and scrambles", ["omelet", "omelette", "scramble", "scrambled eggs"], ["b-omelet", "b-tofu-scramble"]],
  ["shakshuka", "Shakshuka", ["shakshuka", "eggs in tomato"], ["b-shakshuka"]],
  ["yogurt_bowl", "Yogurt bowls", ["yogurt bowl", "parfait"], ["b-yogurt-bowl"]],
  ["sheet_pan", "Sheet-pan dinners", ["sheet pan", "tray bake", "traybake", "roast dinner"], ["d-sheet-pan-salmon"]],
]);

const DIET_WORDS = Object.freeze({ vegetarian: "vegetarian", vegan: "vegan", no_dairy: "dairy-free", no_gluten: "gluten-free" });
/** The foods a diet's meals use, worked out once per diet. */
const ON_DIET = new Map();
const onDiet = (diet) => { if (!ON_DIET.has(diet)) ON_DIET.set(diet, new Set(foodsOnDiet(diet, undefined, { standIns: true }))); return ON_DIET.get(diet); };

/** Lower case, no accents or punctuation, and each word's simple plural made singular, so "Tomatoes" finds "tomato". */
export function normalize(text) {
  return String(text).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9' ]+/g, " ")
    .replace(/'/g, "").split(/\s+/).filter(Boolean).map((word) => {
      if (word.length > 4 && word.endsWith("ies")) return `${word.slice(0, -3)}y`;
      if (word.length > 4 && word.endsWith("oes")) return word.slice(0, -2);
      if (word.length > 3 && word.endsWith("s") && !word.endsWith("ss") && !word.endsWith("us")) return word.slice(0, -1);
      return word;
    }).join(" ");
}

const entry = (key, kind, label, words, foods, meals) => Object.freeze({
  key, kind, label, foods: Object.freeze(foods), meals: Object.freeze(meals),
  plain: normalize(label), names: Object.freeze([...new Set([label, ...words].map(normalize))]),
});
/** Everything a person can search for. Keys are unique across kinds: `food:salmon`, `group:fish`, `dish:tacos`. */
export const CATALOG = Object.freeze([
  ...Object.keys(FOODS).filter((food) => food !== "olive_oil").map((food) => entry(`food:${food}`, "food", FOOD_LABELS[food], FOOD_WORDS[food] ?? [], [food], [])),
  ...GROUPS.map(([key, label, foods, words]) => entry(`group:${key}`, "group", label, words, foods, [])),
  ...DISHES.map(([key, label, words, meals]) => entry(`dish:${key}`, "dish", label, words, [], meals)),
]);
export const BY_KEY = new Map(CATALOG.map((item) => [item.key, item]));

/** At most one letter added, dropped or changed: "salmom" still finds salmon. */
function closeEnough(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, edits = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++edits > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return edits + (a.length - i) + (b.length - j) <= 1;
}

/** How well a query matches one name: whole name, start of the name, start of a word in it, a near miss. 0 is no match. */
function matchScore(query, name) {
  if (name === query) return 100;
  if (name.startsWith(query)) return 80;
  const words = name.split(" ");
  if (words.some((word) => word.startsWith(query))) return 60;
  if (query.length >= 4 && name.includes(query)) return 40;
  if (query.length >= 5 && words.some((word) => closeEnough(word, query))) return 30;
  if (query.length >= 5 && closeEnough(name, query)) return 30;
  return 0;
}

const allergyWord = (food, allergies) => ALLERGENS[[...allergies].find((key) => ALLERGENS[key].foods.includes(food))].word;
const dietWord = (food, diet) => { const part = diet.split("+").find((d) => !onDiet(d).has(food)) ?? diet; return DIET_WORDS[part] ?? part; };
/** Why a person can't love a food: an allergy, the diet, or their don't-eat list. "" when they can. */
function whyNot(food, { diet = "none", allergies = [], dislikes = [] } = {}) {
  return allergenFoods(allergies).has(food) ? `Left out for your ${allergyWord(food, allergies)} allergy`
    : !onDiet(diet).has(food) ? `Not in a ${dietWord(food, diet)} week`
    : dislikes.includes(food) ? "On your don't-eat list" : "";
}
/** The foods loving an entry names: a group's foods the meals are written with, or the one food. */
const lovable = (item) => (item.kind === "group" ? item.foods.filter((food) => !isStandIn(food)) : item.foods);
const label = (food) => FOOD_LABELS[food].replace(/^(?!Greek|Brussels)\w/, (c) => c.toLowerCase());
const orList = (words) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} or ${words.at(-1)}`);
const andList = (words) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);

/**
 * Why a loved stand-in has no place, after "It" or its name: `options` are the foods it could take the place of in
 * the meals the person eats (from `placeStandIns`), `favorites` the foods they love, `took` the words for a food
 * another stand-in or swap already replaced.
 */
export function noPlace(food, options, { diet = "none", favorites = [], took = "your other picks took" } = {}) {
  if (!options.length) {
    const all = STANDS_FOR[food].filter((other) => onDiet(diet).has(other));
    return `would replace ${orList(all.map(label))}, which ${all.length > 1 ? "aren't" : "isn't"} in the meals you eat`;
  }
  const loved = options.filter((other) => favorites.includes(other)), taken = options.filter((other) => !favorites.includes(other));
  const parts = [loved.length ? `you love ${andList(loved.map(label))}` : "", taken.length ? `${took} ${andList(taken.map(label))}` : ""];
  return `would replace ${orList(options.map(label))}: ${parts.filter(Boolean).join(" and ")}`;
}

/**
 * Where a loved stand-in would go, given the foods loved so far (`loves`, in the order picked) and the rest of the
 * person's answers: the food it takes the place of, or why it has none. Picks before it in `loves` take their places
 * first, as they will in the week.
 */
function standInPlace(food, { diet, allergies, dislikes, pattern, loves }) {
  const favorites = loves.filter((other) => other !== food);
  const before = loves.includes(food) ? loves.slice(0, loves.indexOf(food)) : loves;
  const context = { favorites, allergies, dislikes, pattern };
  const { replace } = placeStandIns(before, diet, context);
  const placed = placeStandIns([food], diet, { ...context, replace });
  const [from] = Object.keys(placed.replace);
  if (from) return { instead: from, why: "" };
  return { instead: null, why: `It ${noPlace(food, placed.unplaced[0]?.[1] ?? [], { diet, favorites })}` };
}

/**
 * Whether a person can have an entry, and what picking it adds. `mode` is "love" or "avoid".
 * Loving adds the foods they can have, or a dish's meals they can have; a loved stand-in also says which food it
 * would take the place of (`instead`), given the other foods loved (`loves`, foods in the order picked) and the
 * meals of the day they eat (`pattern`, as the planner takes it). Avoiding
 * adds the foods not already out.
 * @returns {{ok: boolean, foods: string[], meals: string[], why: string, instead?: string}}
 */
export function availability(item, { diet = "none", allergies = [], dislikes = [], loves = [], pattern, mode = "love" } = {}) {
  const banned = allergenFoods(allergies), out = new Set(dislikes);
  if (item.kind === "dish") {
    if (mode === "avoid") return { ok: false, foods: [], meals: [], why: "Pick the foods instead" };
    const prefs = { allergies, dislikes: [...out] };
    const can = new Set(SLOTS.flatMap((slot) => mealOptions(diet, slot, prefs).map((meal) => meal.id)));
    const meals = item.meals.filter((id) => can.has(id));
    return meals.length ? { ok: true, foods: [], meals, why: "" }
      : { ok: false, foods: [], meals: [], why: `Can't be made with your ${banned.size ? "allergies and " : ""}choices` };
  }
  if (mode === "avoid") {
    const foods = item.foods.filter((food) => !banned.has(food) && onDiet(diet).has(food));
    if (foods.length) return { ok: true, foods, meals: [], why: "" };
    const first = item.foods[0];
    return { ok: false, foods: [], meals: [], why: banned.has(first) ? `Already out for your ${allergyWord(first, allergies)} allergy` : `Already out of a ${dietWord(first, diet)} week` };
  }
  const context = { diet, allergies, dislikes };
  const named = lovable(item);
  const foods = named.filter((food) => !whyNot(food, context));
  if (!foods.length) return { ok: false, foods: [], meals: [], why: whyNot(named[0], context) };
  if (item.kind === "food" && isStandIn(foods[0])) {
    const { instead, why } = standInPlace(foods[0], { diet, allergies, dislikes, pattern, loves });
    return instead ? { ok: true, foods, meals: [], why: "", instead } : { ok: false, foods: [], meals: [], why };
  }
  return { ok: true, foods, meals: [], why: "" };
}

/**
 * The foods a list of love picks adds, in the order picked: each food entry's food and each group's foods, less
 * those the diet, allergies or dislikes rule out. Dishes add meals, not foods. This is what `loves` means above.
 */
export function lovedFoods(keys, context = {}) {
  return [...new Set(keys.flatMap((key) => {
    const item = BY_KEY.get(key);
    return item && item.kind !== "dish" ? lovable(item).filter((food) => !whyNot(food, context)) : [];
  }))];
}

/**
 * The entries that match what a person typed, best first, each with whether they can have it.
 * Avoid mode leaves dishes out: a person rules out foods, and the meals follow.
 */
export function search(query, context = {}, limit = 8) {
  const q = normalize(query);
  if (!q) return [];
  const mode = context.mode ?? "love";
  const kindOrder = { food: 0, group: 1, dish: 2 };
  return CATALOG
    .filter((item) => mode === "love" || item.kind !== "dish")
    // A name that is exactly the entry's own label beats the same words as another entry's alias: "oatmeal" is the dish.
    .map((item) => ({ item, score: item.plain === q ? 101 : Math.max(...item.names.map((name) => matchScore(q, name))) }))
    .filter((hit) => hit.score > 0)
    // On a tie, a food the meals are written with comes before a stand-in: "pasta" lists whole-wheat pasta first.
    .sort((a, b) => b.score - a.score || kindOrder[a.item.kind] - kindOrder[b.item.kind]
      || Number(isStandIn(a.item.foods[0] ?? "")) - Number(isStandIn(b.item.foods[0] ?? "")) || a.item.label.localeCompare(b.item.label, "en"))
    .slice(0, limit)
    .map(({ item }) => ({ ...item, ...availability(item, { ...context, mode }) }));
}

/** Quick picks shown before anything is typed: the most asked-for foods and dishes the person can have (ours). */
const QUICK = Object.freeze({
  love: ["food:chicken", "food:salmon", "food:eggs", "food:avocado", "dish:tacos", "dish:stir_fry", "dish:pasta_dishes",
    "food:greek_yogurt", "food:sweet_potato", "dish:curry", "dish:smoothie", "dish:oatmeal", "food:tofu", "food:lentils"],
  avoid: ["food:mushrooms", "food:tofu", "group:fish", "food:eggs", "food:cottage_cheese", "group:beans", "food:kale",
    "food:spinach", "food:tempeh", "food:quinoa", "food:onion", "food:avocado"],
});
export function quickPicks(context = {}, count = 8) {
  const mode = context.mode ?? "love";
  return QUICK[mode].map((key) => ({ ...BY_KEY.get(key), ...availability(BY_KEY.get(key), { ...context, mode }) }))
    .filter((item) => item.ok).slice(0, count);
}
