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
/**
 * FDA's nine major food allergens (sources.md S-15), and the foods in this library that are or contain each one.
 * A person's allergies take these foods out of every meal, every stand-in and the grocery list; nothing they tap
 * can put one back. Packaged foods can hold an allergen depending on the brand, which this library can't know, so
 * the page tells them to check those labels (`labelCheck`).
 */
export const ALLERGENS = Object.freeze({
  milk: { label: "Milk", word: "milk", foods: ["greek_yogurt", "cottage_cheese", "milk", "cheddar", "mozzarella", "feta"] },
  egg: { label: "Eggs", word: "egg", foods: ["eggs"] },
  fish: { label: "Fish", word: "fish", foods: ["salmon", "tuna", "cod", "tilapia"] },
  shellfish: { label: "Shellfish", word: "shellfish", foods: ["shrimp"] },
  tree_nuts: { label: "Tree nuts", word: "tree nut", foods: ["almonds", "walnuts", "cashews"] },
  peanuts: { label: "Peanuts", word: "peanut", foods: ["peanut_butter", "peanuts"] },
  wheat: { label: "Wheat", word: "wheat", foods: ["bread", "white_bread", "pasta", "white_pasta", "wheat_tortilla", "flour_tortilla"] },
  soy: { label: "Soy", word: "soy", foods: ["tofu", "tempeh", "edamame", "soy_milk"] },
  sesame: { label: "Sesame", word: "sesame", foods: ["hummus"] },
});
/** The foods a set of allergies rules out. */
export const allergenFoods = (allergies) => new Set([...(allergies ?? [])].flatMap((key) => {
  if (!ALLERGENS[key]) throw new Error(`unknown allergen ${key}`);
  return ALLERGENS[key].foods;
}));
/** True for a food bought with an ingredient list, where a label declares allergens: anything but fresh produce, fresh meat and fish, and eggs. */
export const labelCheck = (food) => FOODS[food].tags.includes("packaged") || !(["Produce", "Meat and fish"].includes(FOODS[food].aisle) || food === "eggs");

/** Swaps the planner may make on its own. The Guidelines name fortified dairy alternatives as an option (S-05). */
const SWAPS = Object.freeze({ milk: "soy_milk" });

// An item is [food, units, role]. Units are in the food's own measure (FOODS[food].unit).
// P = protein food, scaled to the protein target. E = energy food, scaled to the calorie target.
// F = fixed (vegetables, fruit). O = optional topping, left out when the diet excludes it.
// A fourth entry, "keep", marks a food the meal is built around: it is never replaced, so ruling it out drops the meal.
// Square brackets in a name or instruction hold the words for the optional topping; they go when it goes.
// `mins` is about how long the meal takes to make, ours, assuming canned beans and lentils, and rice or quinoa
// cooked ahead or bought ready-cooked. The page shows it and the cooking-time answer uses it.
const m = (id, slot, mins, name, how, ...items) => Object.freeze({ id, slot, mins, name, how, items: Object.freeze(items) });
export const MEALS = Object.freeze([
  m("b-pb-oats", "breakfast", 10, "Peanut butter banana oatmeal", "Cook the oats in the milk. Top with sliced banana and peanut butter.",
    ["oats", 0.5, "E"], ["milk", 1, "P"], ["banana", 1, "F"], ["peanut_butter", 1, "E"]),
  m("b-yogurt-bowl", "breakfast", 5, "Greek yogurt bowl with blueberries and walnuts", "Stir the oats into the yogurt and top with the berries and walnuts.",
    ["greek_yogurt", 1.5, "P"], ["blueberries", 1, "F"], ["walnuts", 0.5, "E"], ["oats", 0.25, "E"]),
  m("b-egg-toast", "breakfast", 10, "Eggs, avocado and tomato on toast", "Cook the eggs the way you like them. Serve on toast with the avocado and tomato.",
    ["eggs", 2, "P"], ["bread", 2, "E"], ["avocado", 0.25, "E"], ["tomato", 0.5, "F"]),
  m("b-omelet", "breakfast", 15, "Veggie omelet with potato and an orange", "Cook the spinach and pepper in the oil, add the beaten eggs[ and the cheese]. Serve with the potato and orange.",
    ["eggs", 3, "P"], ["spinach", 1, "F"], ["bell_pepper", 0.5, "F"], ["cheddar", 0.5, "O"], ["olive_oil", 1, "E"], ["potato", 0.5, "E"], ["orange", 1, "F"]),
  m("b-tofu-scramble", "breakfast", 15, "Tofu scramble on toast", "Crumble the tofu into a pan with the oil, spinach and pepper. Cook until hot and serve on toast.",
    ["tofu", 5, "P", "keep"], ["spinach", 1, "F"], ["bell_pepper", 0.5, "F"], ["olive_oil", 1, "E"], ["bread", 2, "E"]),
  m("b-overnight-oats", "breakfast", 5, "Overnight oats with chia, strawberries and almonds", "Mix the oats, milk and chia the night before. Top with strawberries and almonds.",
    ["oats", 0.5, "E"], ["milk", 1, "P"], ["chia", 0.5, "E"], ["strawberries", 1, "F"], ["almonds", 0.5, "E"]),
  m("b-cottage-fruit", "breakfast", 5, "Cottage cheese with fruit and almonds", "Top the cottage cheese with the strawberries, banana and almonds.",
    ["cottage_cheese", 1, "P"], ["strawberries", 1, "F"], ["banana", 0.5, "F"], ["almonds", 0.5, "E"]),
  m("b-quinoa-bowl", "breakfast", 5, "Warm quinoa bowl with blueberries and walnuts", "Warm the quinoa with the milk. Top with blueberries and walnuts.",
    ["quinoa", 1, "E"], ["milk", 0.5, "P"], ["blueberries", 0.5, "F"], ["walnuts", 0.5, "E"]),
  m("b-bean-hash-eggs", "breakfast", 20, "Sweet potato and black bean hash with eggs", "Cook the onion and pepper in the oil, add the diced sweet potato and beans, and top with the eggs.",
    ["sweet_potato", 1, "E"], ["black_beans", 0.5, "P"], ["eggs", 2, "P"], ["bell_pepper", 0.5, "F"], ["onion", 0.25, "F"], ["olive_oil", 1, "E"]),
  m("b-tofu-hash", "breakfast", 20, "Tofu, sweet potato and kale hash", "Cook the onion in the oil, add the tofu, diced sweet potato and kale, and cook until hot.",
    ["tofu", 5, "P"], ["sweet_potato", 1, "E"], ["kale", 0.5, "F"], ["onion", 0.25, "F"], ["olive_oil", 1, "E"]),
  m("b-bean-tacos", "breakfast", 10, "Black bean and avocado breakfast tacos", "Warm the tortillas and beans. Fill with the beans, avocado and tomato.",
    ["corn_tortilla", 3, "E"], ["black_beans", 0.5, "P"], ["avocado", 0.25, "E"], ["tomato", 0.5, "F"]),
  m("b-oat-seeds", "breakfast", 10, "Oatmeal with banana, chia and pumpkin seeds", "Cook the oats in water. Top with the sliced banana, chia and pumpkin seeds.",
    ["oats", 0.5, "E"], ["banana", 1, "F"], ["chia", 0.5, "E"], ["pumpkin_seeds", 0.5, "E"]),
  m("b-pb-toast", "breakfast", 5, "Peanut butter and banana toast", "Toast the bread. Spread with the peanut butter and top with the sliced banana.",
    ["bread", 2, "E"], ["peanut_butter", 1.5, "E"], ["banana", 1, "F"]),
  m("b-chickpea-hash", "breakfast", 20, "Chickpea, sweet potato and spinach hash", "Cook the onion in the oil, add the diced sweet potato and chickpeas, and stir in the spinach until it wilts.",
    ["chickpeas", 0.75, "P"], ["sweet_potato", 1, "E"], ["spinach", 1, "F"], ["onion", 0.25, "F"], ["olive_oil", 1, "E"]),
  m("b-smoothie", "breakfast", 5, "Strawberry banana smoothie", "Blend everything until smooth.",
    ["greek_yogurt", 1, "P"], ["milk", 1, "P"], ["banana", 1, "F"], ["strawberries", 1, "F"], ["oats", 0.25, "E"]),
  m("b-pb-smoothie", "breakfast", 5, "Peanut butter banana smoothie", "Blend everything until smooth.",
    ["milk", 1.5, "P"], ["banana", 1, "F"], ["peanut_butter", 1, "E", "keep"], ["oats", 0.25, "E"]),
  m("b-shakshuka", "breakfast", 20, "Shakshuka: eggs cooked in tomatoes, with toast", "Cook the onion and pepper in the oil, add the tomatoes and simmer, then crack in the eggs, cover and cook until set. Toast on the side.",
    ["eggs", 2, "P"], ["canned_tomatoes", 1, "F"], ["bell_pepper", 0.5, "F"], ["onion", 0.25, "F"], ["olive_oil", 1, "E"], ["bread", 1, "E"]),
  m("b-egg-burrito", "breakfast", 10, "Egg and black bean breakfast burrito", "Scramble the eggs. Warm the beans and wrap them in the tortilla with the eggs and tomato[ and cheese].",
    ["wheat_tortilla", 1, "E"], ["eggs", 2, "P"], ["black_beans", 0.25, "P"], ["tomato", 0.5, "F"], ["cheddar", 0.5, "O"]),

  m("l-chicken-rice", "lunch", 20, "Chicken, brown rice and broccoli bowl", "Serve the chicken over the rice and broccoli. Drizzle with the oil.",
    ["chicken", 4, "P"], ["brown_rice", 1, "E"], ["broccoli", 1, "F"], ["olive_oil", 1, "E"]),
  m("l-tuna-sandwich", "lunch", 5, "Tuna and cucumber sandwich with an apple", "Mix the tuna with the oil. Make a sandwich with the cucumber and tomato. Apple on the side.",
    ["tuna", 4, "P"], ["bread", 2, "E"], ["olive_oil", 1, "E"], ["cucumber", 0.5, "F"], ["tomato", 0.5, "F"], ["apple", 1, "F"]),
  m("l-burrito-bowl", "lunch", 20, "Turkey and black bean burrito bowl", "Brown the turkey. Serve over the rice with the beans, pepper, tomato and avocado.",
    ["turkey", 3, "P"], ["black_beans", 0.5, "P"], ["brown_rice", 0.75, "E"], ["bell_pepper", 0.5, "F"], ["tomato", 0.5, "F"], ["avocado", 0.25, "E"]),
  m("l-lentil-quinoa", "lunch", 10, "Lentil and quinoa salad[ with feta]", "Toss everything together with the oil.",
    ["lentils", 1, "P"], ["quinoa", 0.75, "E"], ["cucumber", 0.5, "F"], ["tomato", 0.5, "F"], ["feta", 1, "O"], ["olive_oil", 2, "E"]),
  m("l-chickpea-wrap", "lunch", 5, "Chickpea and hummus wrap", "Spread the hummus on the tortilla. Fill with the chickpeas, spinach and carrots.",
    ["wheat_tortilla", 1, "E"], ["hummus", 3, "E"], ["chickpeas", 0.75, "P"], ["spinach", 1, "F"], ["carrots", 0.5, "F"]),
  m("l-salmon-quinoa", "lunch", 20, "Salmon and quinoa salad", "Top the quinoa, spinach and tomato with the salmon. Drizzle with the oil.",
    ["salmon", 4, "P"], ["quinoa", 0.75, "E"], ["spinach", 2, "F"], ["tomato", 0.5, "F"], ["olive_oil", 1, "E"]),
  m("l-greek-chicken", "lunch", 20, "Chicken Greek salad with chickpeas", "Toss the romaine, cucumber, tomato and chickpeas with the oil. Top with the chicken[ and feta].",
    ["chicken", 4, "P"], ["romaine", 2, "F"], ["cucumber", 0.5, "F"], ["tomato", 0.5, "F"], ["chickpeas", 0.5, "E"], ["feta", 1, "O"], ["olive_oil", 2, "E"]),
  m("l-lentil-toast", "lunch", 15, "Lentils with tomatoes and spinach, and toast", "Cook the onion in the oil, add the lentils, tomatoes and spinach, and simmer. Toast on the side.",
    ["lentils", 1, "P"], ["canned_tomatoes", 0.5, "F"], ["spinach", 2, "F"], ["onion", 0.25, "F"], ["olive_oil", 1, "E"], ["bread", 1, "E"]),
  m("l-bean-sweet-potato", "lunch", 15, "Black bean and sweet potato bowl", "Serve the beans and diced sweet potato over the quinoa and spinach. Top with the avocado.",
    ["black_beans", 1, "P"], ["sweet_potato", 1, "E"], ["quinoa", 0.5, "E"], ["avocado", 0.25, "E"], ["spinach", 1, "F"]),
  m("l-tempeh-kale", "lunch", 15, "Tempeh, quinoa and kale bowl", "Brown the tempeh. Serve over the quinoa and kale, with the oil over the top.",
    ["tempeh", 4, "P"], ["quinoa", 0.75, "E"], ["kale", 1, "F"], ["olive_oil", 1, "E"]),
  m("l-edamame-rice", "lunch", 10, "Edamame and brown rice bowl", "Serve the edamame over the rice with the carrots, cucumber, avocado and pumpkin seeds.",
    ["edamame", 1, "P"], ["brown_rice", 0.75, "E"], ["carrots", 0.5, "F"], ["cucumber", 0.5, "F"], ["avocado", 0.25, "E"], ["pumpkin_seeds", 0.5, "E"]),
  m("l-chickpea-rice", "lunch", 10, "Chickpea, brown rice and cucumber salad", "Toss everything together with the oil.",
    ["chickpeas", 1, "P"], ["brown_rice", 0.5, "E"], ["cucumber", 0.5, "F"], ["tomato", 0.5, "F"], ["pumpkin_seeds", 0.5, "E"], ["olive_oil", 2, "E"]),
  m("l-turkey-wrap", "lunch", 15, "Turkey and hummus wrap with an apple", "Brown the turkey. Spread the hummus on the tortilla and fill with the turkey, romaine and tomato.",
    ["turkey", 3, "P"], ["wheat_tortilla", 1, "E"], ["hummus", 2, "E"], ["romaine", 1, "F"], ["tomato", 0.5, "F"], ["apple", 1, "F"]),
  m("l-salmon-bowl", "lunch", 20, "Salmon rice bowl, sushi-style", "Bake or pan-cook the salmon. Serve over the rice with the cucumber, carrots and avocado.",
    ["salmon", 4, "P"], ["brown_rice", 0.75, "E"], ["cucumber", 0.5, "F"], ["carrots", 0.5, "F"], ["avocado", 0.25, "E"]),
  m("l-peanut-noodles", "lunch", 15, "Peanut noodles with edamame", "Cook the pasta. Thin the peanut butter with a little warm water, then toss it with the pasta, edamame, carrots and cucumber.",
    ["pasta", 1, "E"], ["peanut_butter", 1.5, "E", "keep"], ["edamame", 0.75, "P"], ["carrots", 0.5, "F"], ["cucumber", 0.5, "F"]),
  m("l-loaded-potato", "lunch", 15, "Loaded baked potato with black beans and broccoli", "Microwave or bake the potato. Split it and top with the warm beans and broccoli[, the yogurt and the cheese].",
    ["potato", 1, "E"], ["black_beans", 0.5, "P"], ["broccoli", 1, "F"], ["greek_yogurt", 0.5, "O"], ["cheddar", 0.5, "O"]),
  m("l-chickpea-sandwich", "lunch", 10, "Smashed chickpea sandwich", "Mash the chickpeas with the oil. Make a sandwich with the romaine and tomato.",
    ["chickpeas", 0.75, "P"], ["olive_oil", 1, "E"], ["bread", 2, "E"], ["romaine", 1, "F"], ["tomato", 0.5, "F"]),
  m("l-bean-rice-bowl", "lunch", 10, "Black bean, rice and avocado bowl", "Warm the beans and rice. Top with the pepper, tomato, romaine and avocado.",
    ["black_beans", 1, "P"], ["brown_rice", 0.75, "E"], ["bell_pepper", 0.5, "F"], ["tomato", 0.5, "F"], ["romaine", 1, "F"], ["avocado", 0.25, "E"]),
  m("l-lentil-soup", "lunch", 35, "Lentil and vegetable soup with toast", "Cook the onion and carrots in the oil, add the lentils, tomatoes and water to cover, and simmer. Stir in the spinach. Toast on the side.",
    ["lentils", 1, "P"], ["canned_tomatoes", 0.5, "F"], ["carrots", 0.5, "F"], ["onion", 0.25, "F"], ["spinach", 1, "F"], ["olive_oil", 1, "E"], ["bread", 1, "E"]),

  m("d-salmon-sweet-potato", "dinner", 25, "Salmon with sweet potato and green beans", "Bake or pan-cook the salmon. Serve with the sweet potato and the green beans, tossed in the oil.",
    ["salmon", 5, "P"], ["sweet_potato", 1.5, "E"], ["green_beans", 1, "F"], ["olive_oil", 1, "E"]),
  m("d-chicken-pasta", "dinner", 25, "Chicken pasta with tomato sauce and spinach", "Warm the sauce with the spinach and oil. Toss with the pasta and chicken[, and top with the mozzarella].",
    ["chicken", 4, "P"], ["pasta", 1.5, "E"], ["tomato_sauce", 0.5, "F"], ["spinach", 2, "F"], ["mozzarella", 1, "O"], ["olive_oil", 1, "E"]),
  m("d-beef-potato", "dinner", 20, "Lean beef with baked potato and broccoli", "Brown the beef, or shape it into a patty. Serve with the potato and broccoli, with the oil over the top.",
    ["beef", 4, "P"], ["potato", 1, "E"], ["broccoli", 1, "F"], ["olive_oil", 1, "E"]),
  m("d-turkey-chili", "dinner", 30, "Turkey and black bean chili with rice", "Cook the onion and pepper in the oil, brown the turkey, add the beans and tomatoes, and simmer. Serve over the rice.",
    ["turkey", 3, "P"], ["black_beans", 0.5, "P"], ["canned_tomatoes", 1, "F"], ["bell_pepper", 0.5, "F"], ["onion", 0.25, "F"], ["brown_rice", 0.75, "E"], ["olive_oil", 1, "E"]),
  m("d-chicken-quinoa", "dinner", 25, "Chicken with quinoa, zucchini and peppers", "Cook the zucchini and pepper in the oil. Serve with the chicken over the quinoa.",
    ["chicken", 5, "P"], ["quinoa", 1, "E"], ["zucchini", 1, "F"], ["bell_pepper", 0.5, "F"], ["olive_oil", 2, "E"]),
  m("d-tofu-stir-fry", "dinner", 25, "Tofu and vegetable stir-fry with brown rice", "Cook the tofu until golden, add the vegetables and the oil, and serve over the rice.",
    ["tofu", 6, "P"], ["brown_rice", 0.75, "E"], ["broccoli", 1, "F"], ["mushrooms", 1, "F"], ["bell_pepper", 0.5, "F"], ["olive_oil", 1, "E"]),
  m("d-lentil-pasta", "dinner", 20, "Whole-wheat pasta with lentils and tomato sauce", "Warm the lentils in the sauce with the spinach and oil. Toss with the pasta.",
    ["pasta", 1.5, "E"], ["lentils", 0.75, "P"], ["tomato_sauce", 0.75, "F"], ["spinach", 2, "F"], ["olive_oil", 1, "E"]),
  m("d-chickpea-rice", "dinner", 20, "Chickpeas with tomatoes and spinach over rice", "Cook the onion in the oil, add the chickpeas, tomatoes and spinach, and simmer. Serve over the rice.",
    ["chickpeas", 1, "P"], ["canned_tomatoes", 0.75, "F"], ["spinach", 2, "F"], ["onion", 0.25, "F"], ["olive_oil", 1, "E"], ["brown_rice", 0.75, "E"]),
  m("d-bean-tacos", "dinner", 10, "Black bean tacos", "Warm the tortillas and beans. Fill with the beans, avocado, tomato and romaine[, and top with the cheese].",
    ["corn_tortilla", 3, "E"], ["black_beans", 1, "P"], ["avocado", 0.25, "E"], ["tomato", 0.5, "F"], ["romaine", 1, "F"], ["cheddar", 1, "O"]),
  m("d-tempeh-cauliflower", "dinner", 20, "Tempeh with quinoa and cauliflower", "Brown the tempeh. Serve with the quinoa and the cauliflower, tossed in the oil.",
    ["tempeh", 5, "P"], ["quinoa", 0.75, "E"], ["cauliflower", 1, "F"], ["olive_oil", 2, "E"]),
  m("d-egg-hash", "dinner", 20, "Egg and potato hash with spinach", "Cook the onion and pepper in the oil, add the diced potato and spinach, then the eggs[ and cheese].",
    ["eggs", 3, "P"], ["potato", 1, "E"], ["spinach", 2, "F"], ["onion", 0.25, "F"], ["bell_pepper", 0.5, "F"], ["olive_oil", 1, "E"], ["cheddar", 0.5, "O"]),
  m("d-tofu-sweet-potato", "dinner", 25, "Tofu with sweet potato and green beans", "Cook the tofu until golden. Serve with the sweet potato and the green beans, tossed in the oil.",
    ["tofu", 7, "P"], ["sweet_potato", 1.5, "E"], ["green_beans", 1, "F"], ["olive_oil", 2, "E"]),
  m("d-chicken-tacos", "dinner", 20, "Chicken tacos", "Cook the chicken through and slice it. Warm the tortillas and fill them with the chicken, romaine, tomato and avocado[, and top with the cheese].",
    ["corn_tortilla", 3, "E"], ["chicken", 3, "P"], ["romaine", 1, "F"], ["tomato", 0.5, "F"], ["avocado", 0.25, "E"], ["cheddar", 0.5, "O"]),
  m("d-tortilla-pizza", "dinner", 15, "Veggie tortilla pizza with a spinach salad", "Spread the sauce on the tortillas, top with the mozzarella, pepper and mushrooms, and bake at 425°F for 8 to 10 minutes. Serve with the spinach.",
    ["wheat_tortilla", 2, "E"], ["tomato_sauce", 0.25, "F"], ["mozzarella", 2, "P"], ["bell_pepper", 0.5, "F"], ["mushrooms", 0.5, "F"], ["spinach", 2, "F"]),
  m("d-chicken-stir-fry", "dinner", 20, "Chicken and vegetable stir-fry with brown rice", "Cook the chicken in the oil until done, add the broccoli, pepper and carrots, and cook until tender. Serve over the rice.",
    ["chicken", 4, "P"], ["brown_rice", 0.75, "E"], ["broccoli", 1, "F"], ["bell_pepper", 0.5, "F"], ["carrots", 0.5, "F"], ["olive_oil", 1, "E"]),
  m("d-turkey-burger", "dinner", 25, "Turkey burger in a lettuce wrap, with sweet potato wedges", "Shape the turkey into a patty and cook it through. Wrap it in the romaine with the tomato. Toss the sweet potato wedges in the oil and roast or air-fry until soft.",
    ["turkey", 4, "P"], ["romaine", 1, "F"], ["tomato", 0.5, "F"], ["sweet_potato", 1, "E"], ["olive_oil", 1, "E"]),
  m("d-fried-rice", "dinner", 15, "Veggie egg fried rice", "Cook the onion, carrots and pepper in the oil and add the rice. Push it aside, scramble the eggs in the pan, then stir everything together.",
    ["brown_rice", 1, "E"], ["eggs", 3, "P"], ["carrots", 0.5, "F"], ["bell_pepper", 0.5, "F"], ["onion", 0.25, "F"], ["olive_oil", 1, "E"]),
  m("d-lentil-curry", "dinner", 25, "Lentil and spinach curry with brown rice", "Cook the onion in the oil with curry powder, add the lentils and tomatoes and simmer, then stir in the spinach. Serve over the rice.",
    ["lentils", 1, "P"], ["canned_tomatoes", 0.75, "F"], ["spinach", 2, "F"], ["onion", 0.25, "F"], ["olive_oil", 1, "E"], ["brown_rice", 0.75, "E"]),
  m("d-chickpea-stew", "dinner", 35, "Chickpea, sweet potato and kale stew", "Cook the onion in the oil, add the diced sweet potato, chickpeas and tomatoes with a little water, and simmer until soft. Stir in the kale.",
    ["chickpeas", 1, "P"], ["sweet_potato", 1, "E"], ["kale", 1, "F"], ["canned_tomatoes", 0.75, "F"], ["onion", 0.25, "F"], ["olive_oil", 1, "E"]),
  m("d-beef-broccoli", "dinner", 20, "Beef and broccoli with brown rice", "Brown the beef with the onion in the oil, add the broccoli and cook until tender. Serve over the rice.",
    ["beef", 4, "P"], ["broccoli", 1.5, "F"], ["onion", 0.25, "F"], ["olive_oil", 1, "E"], ["brown_rice", 0.75, "E"]),
  m("d-sheet-pan-salmon", "dinner", 35, "Sheet-pan salmon with potatoes and broccoli", "Toss the diced potato and broccoli in the oil and roast at 425°F for 15 minutes. Add the salmon and roast 12 to 15 minutes more.",
    ["salmon", 5, "P"], ["potato", 1, "E"], ["broccoli", 1, "F"], ["olive_oil", 2, "E"]),
  m("d-turkey-meatballs", "dinner", 40, "Turkey meatballs with whole-wheat pasta and zucchini", "Shape the turkey into small balls and bake at 400°F for about 18 minutes, until cooked through. Warm the sauce with the zucchini and the oil, and toss with the pasta and meatballs.",
    ["turkey", 4, "P"], ["pasta", 1.25, "E"], ["tomato_sauce", 0.5, "F"], ["zucchini", 1, "F"], ["olive_oil", 1, "E"]),

  m("s-apple-pb", "snack", 2, "Apple with peanut butter", "", ["apple", 1, "F"], ["peanut_butter", 1, "E"]),
  m("s-yogurt-berries", "snack", 2, "Greek yogurt with strawberries", "", ["greek_yogurt", 1, "P"], ["strawberries", 1, "F"]),
  m("s-almonds-orange", "snack", 2, "Almonds and an orange", "", ["almonds", 1, "E"], ["orange", 1, "F"]),
  m("s-hummus-veg", "snack", 5, "Hummus with carrots and cucumber", "", ["hummus", 4, "E"], ["carrots", 1, "F"], ["cucumber", 0.5, "F"]),
  m("s-cottage-berries", "snack", 2, "Cottage cheese with blueberries", "", ["cottage_cheese", 0.5, "P"], ["blueberries", 0.5, "F"]),
  m("s-eggs-cucumber", "snack", 15, "Hard-boiled eggs with cucumber", "", ["eggs", 2, "P"], ["cucumber", 1, "F"]),
  m("s-edamame", "snack", 5, "Edamame", "", ["edamame", 1, "P", "keep"]),
  m("s-banana-walnuts", "snack", 2, "Banana with walnuts", "", ["banana", 1, "F"], ["walnuts", 0.5, "E"]),
  m("s-cheddar-apple", "snack", 2, "Cheddar and an apple", "", ["cheddar", 1, "E"], ["apple", 1, "F"]),
  m("s-seeds-berries", "snack", 2, "Pumpkin seeds and strawberries", "", ["pumpkin_seeds", 1, "E"], ["strawberries", 1, "F"]),
  m("s-tuna-cucumber", "snack", 5, "Tuna on cucumber slices", "", ["tuna", 3, "P"], ["cucumber", 1, "F", "keep"], ["olive_oil", 1, "E"]),
  m("s-soy-toast", "snack", 5, "Peanut butter toast with soy milk", "", ["soy_milk", 1, "P"], ["bread", 1, "E"], ["peanut_butter", 0.5, "E"]),
  m("s-avocado-toast", "snack", 5, "Avocado toast", "", ["bread", 1, "E"], ["avocado", 0.25, "E"], ["tomato", 0.5, "F"]),
  m("s-roasted-chickpeas", "snack", 30, "Crunchy roasted chickpeas", "Toss the chickpeas in the oil and roast at 400°F for about 25 minutes, until crisp.", ["chickpeas", 0.5, "P", "keep"], ["olive_oil", 1, "E"]),
  m("s-pb-smoothie", "snack", 5, "Peanut butter banana smoothie", "", ["milk", 1, "P"], ["banana", 1, "F"], ["peanut_butter", 1, "E", "keep"]),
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
  { foods: ["chicken", "turkey", "salmon", "beef", "tuna", "tofu", "tempeh", "chicken_thigh", "steak", "pork", "shrimp", "cod", "tilapia"] },
  { foods: ["black_beans", "chickpeas", "lentils", "edamame", "pinto_beans", "kidney_beans"] },
  { foods: ["greek_yogurt", "cottage_cheese"] },
  { foods: ["milk", "soy_milk"] },
  { foods: ["brown_rice", "quinoa", "white_rice"] },
  { foods: ["pasta", "white_pasta"] },
  { foods: ["bread", "white_bread"] },
  { foods: ["wheat_tortilla", "flour_tortilla"] },
  { foods: ["potato", "sweet_potato"] },
  { foods: ["almonds", "walnuts", "pumpkin_seeds", "cashews", "peanuts", "sunflower_seeds"] },
  { foods: ["cheddar", "mozzarella", "feta"] },
  { foods: ["broccoli", "green_beans", "cauliflower", "zucchini", "asparagus", "brussels_sprouts", "peas"], fixedBy: "grams" },
  { foods: ["spinach", "kale"], fixedBy: "grams" },
  { foods: ["cucumber", "tomato", "carrots", "romaine"], fixedBy: "grams" },
  { foods: ["banana", "apple", "strawberries", "blueberries", "orange", "grapes", "pear", "raspberries", "mango", "pineapple", "peach"], fixedBy: "kcal" },
]);
const GROUP_OF = new Map(SWAP_GROUPS.flatMap((group) => group.foods.map((food) => [food, group])));

/**
 * Foods no meal is written with, and the foods each can take the place of, in order (ours). They come into a week
 * only when the person picks one: loving one puts it in place of the first food here that their week has and that
 * they don't also love (`placeStandIns`), and a meal's food sheet offers one only for these foods. The planner never
 * picks one on its own, so ruling out whole-wheat bread doesn't bring in white bread. The pairings were chosen so the
 * meals still read and cook right: shrimp, cod and tilapia go where salmon is, pork and steak where the lean beef is.
 */
export const STANDS_FOR = Object.freeze({
  chicken_thigh: ["chicken"], steak: ["beef", "chicken"], pork: ["beef", "chicken"],
  shrimp: ["salmon", "chicken"], cod: ["salmon", "chicken"], tilapia: ["salmon", "chicken"],
  pinto_beans: ["black_beans", "chickpeas"], kidney_beans: ["black_beans", "chickpeas"],
  white_rice: ["brown_rice"], white_pasta: ["pasta"], white_bread: ["bread"], flour_tortilla: ["wheat_tortilla"],
  cashews: ["almonds", "walnuts"], peanuts: ["almonds", "walnuts"], sunflower_seeds: ["pumpkin_seeds"],
  asparagus: ["green_beans", "broccoli"], brussels_sprouts: ["cauliflower", "broccoli"], peas: ["green_beans", "broccoli"],
  grapes: ["orange", "apple"], pear: ["apple", "orange"], raspberries: ["strawberries", "blueberries"],
  mango: ["strawberries", "blueberries"], pineapple: ["blueberries", "strawberries"], peach: ["blueberries", "strawberries"],
});
for (const [food, list] of Object.entries(STANDS_FOR)) {
  if (!FOODS[food] || list.some((other) => GROUP_OF.get(other) !== GROUP_OF.get(food) || STANDS_FOR[other])) throw new Error(`bad stand-in ${food}`);
}
/** True for a food that only comes into a week as a stand-in the person picked. */
export const isStandIn = (food) => Object.hasOwn(STANDS_FOR, food);

/**
 * How a swappable food is written inside a meal's name and instructions, so a swap can reword them.
 * one: as a describing word ("black bean tacos"); many: as served ("the black beans"); a: with its article;
 * cook: the instruction that cooks it. `also` lists other spellings and which of those forms each one is.
 */
const WORDS = Object.freeze({
  chicken: { one: "chicken", cook: "Cook the chicken through", also: { "Cook the chicken through and slice it": "cookSliced" } },
  turkey: { one: "turkey", cook: "Brown the turkey" },
  salmon: { one: "salmon", cook: "Bake or pan-cook the salmon", also: { "roast 12 to 15 minutes more": "roastMore" } },
  beef: { one: "beef", cook: "Brown the beef, or shape it into a patty", cookSliced: "Brown the beef", also: { "lean beef": "one" } },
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
  brown_rice: { one: "brown rice", short: "rice", also: { rice: "short" } },
  quinoa: { one: "quinoa" },
  pasta: { one: "whole-wheat pasta", short: "pasta", also: { pasta: "short" } },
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
  strawberries: { one: "strawberry", many: "strawberries" },
  blueberries: { one: "blueberry", many: "blueberries", also: { berries: "many" } },
  // Stand-ins: never in a meal as written, so only ever the words a meal is changed to.
  chicken_thigh: { one: "chicken thigh", cook: "Cook the chicken thigh through", cookSliced: "Cook the chicken thigh through and slice it" },
  steak: { one: "steak", cook: "Cook the steak", cookSliced: "Cook the steak and slice it" },
  pork: { one: "pork", cook: "Cook the pork through", cookSliced: "Cook the pork through and slice it" },
  shrimp: { one: "shrimp", cook: "Cook the shrimp until pink", roastMore: "roast 6 to 8 minutes more, until pink" },
  cod: { one: "cod", cook: "Bake or pan-cook the cod" },
  tilapia: { one: "tilapia", cook: "Bake or pan-cook the tilapia", roastMore: "roast 10 to 12 minutes more" },
  pinto_beans: { one: "pinto bean", many: "pinto beans" },
  kidney_beans: { one: "kidney bean", many: "kidney beans" },
  white_rice: { one: "white rice", short: "rice" },
  white_pasta: { one: "pasta" },
  cashews: { one: "cashews" },
  peanuts: { one: "peanuts" },
  sunflower_seeds: { one: "sunflower seeds" },
  asparagus: { one: "asparagus" },
  brussels_sprouts: { one: "Brussels sprouts" },
  peas: { one: "peas" },
  grapes: { one: "grapes", a: "grapes" },
  pear: { one: "pear", a: "a pear" },
  raspberries: { one: "raspberry", many: "raspberries" },
  mango: { one: "mango", many: "mango" },
  pineapple: { one: "pineapple", many: "pineapple" },
  peach: { one: "peach", many: "peaches", a: "a peach" },
});
/** What a form falls back to when the food it changes to has no words of its own for it. */
const FALLBACK = Object.freeze({ a: (w) => w.many ?? w.one, cookSliced: (w) => w.cook, roastMore: (w, found) => found });
const VERB_FORMS = new Set(["cook", "cookSliced"]);
const SPELLINGS = new Map();                        // lower-case spelling → { food, form }
for (const [food, w] of Object.entries(WORDS)) {
  if (isStandIn(food)) continue;                     // a meal is never written with one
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
    const word = w[form] ?? (FALLBACK[form] ?? ((x) => x.one))(w, found);
    if (word === found) return found;
    const upper = /^[A-Z]/.test(found);
    if (VERB_FORMS.has(form)) return upper ? word : word[0].toLowerCase() + word.slice(1);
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
  chicken_thigh: "Chicken thighs", steak: "Steak", pork: "Pork", shrimp: "Shrimp", cod: "Cod", tilapia: "Tilapia",
  pinto_beans: "Pinto beans", kidney_beans: "Kidney beans", white_rice: "White rice", white_pasta: "White pasta",
  white_bread: "White bread", flour_tortilla: "Flour tortillas", cashews: "Cashews", peanuts: "Peanuts",
  sunflower_seeds: "Sunflower seeds", asparagus: "Asparagus", brussels_sprouts: "Brussels sprouts", peas: "Peas",
  grapes: "Grapes", pear: "Pear", raspberries: "Raspberries", mango: "Mango", pineapple: "Pineapple", peach: "Peach",
});

const NO_PREFS = Object.freeze({ dislikes: new Set(), favorites: new Set(), favoriteMeals: new Set(), allergies: new Set(),
  out: new Set(), replace: Object.freeze({}) });
/**
 * Checks a person's food choices and puts them in the shape the planner uses. `out` is every food they can't have:
 * the foods they don't eat and the foods their allergies rule out. An allergy always wins: a food it rules out is
 * dropped from the favourites and can't be a replacement.
 */
function readPrefs(prefs) {
  if (!prefs) return NO_PREFS;
  if (prefs.out instanceof Set) return prefs;
  const known = (food) => { if (!FOODS[food]) throw new Error(`unknown food ${food}`); return food; };
  const allergies = new Set(prefs.allergies ?? []);
  const banned = allergenFoods(allergies);
  const dislikes = new Set([...(prefs.dislikes ?? [])].map(known));
  const replace = {};
  for (const [from, to] of Object.entries(prefs.replace ?? {})) {
    if (GROUP_OF.get(known(from)) !== GROUP_OF.get(known(to)) || from === to || !GROUP_OF.has(from) || isStandIn(from)
      || (isStandIn(to) && !STANDS_FOR[to].includes(from))) throw new Error(`${to} can't stand in for ${from}`);
    if (!banned.has(to)) replace[from] = to;
  }
  const favoriteMeals = new Set([...(prefs.favoriteMeals ?? [])].map((id) => { if (!MEAL_BY_ID.has(id)) throw new Error(`unknown meal ${id}`); return id; }));
  return { dislikes, allergies, replace, favoriteMeals,
    favorites: new Set([...(prefs.favorites ?? [])].map(known).filter((food) => !banned.has(food) && !dislikes.has(food))),
    out: new Set([...dislikes, ...banned]) };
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
    if (!prefs.out.has(line.food) && wanted === undefined) { items.push({ food: line.food, units: line.units, role: line.role }); continue; }
    const group = line.keep ? null : GROUP_OF.get(line.food);
    const fits = (food) => food !== line.food && allowed(food, diet) && !prefs.out.has(food) && prefs.replace[food] === undefined && !taken.has(food);
    // The planner's own choice is never a stand-in: those come in only when the person picks one.
    const to = group ? (wanted !== undefined && fits(wanted) ? wanted : group.foods.find((food) => !isStandIn(food) && fits(food))) : undefined;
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
  return { id: meal.id, slot: meal.slot, mins: meal.mins, name: reword(meal.name, swapped, toppingKept), how: reword(meal.how, swapped, toppingKept), items };
}

/** The foods a person could pick to stand in for `food` on this diet, in the planner's order. */
export function substitutesFor(food, diet = "none", prefs) {
  const { out, replace } = readPrefs(prefs), group = GROUP_OF.get(food);
  if (!group) return [];
  return group.foods.filter((other) => other !== food && allowed(other, diet) && !out.has(other) && replace[other] === undefined
    && (!isStandIn(other) || STANDS_FOR[other].includes(food)));
}

/**
 * Every food the meals use that this diet (and these allergies) allow, for the page's lists of foods to love or rule
 * out. With `standIns`, also each stand-in the diet and allergies allow that has a food in these meals to take the
 * place of (an allergy doesn't stop that: a stand-in can go where a food the allergy rules out was written).
 */
export function foodsOnDiet(diet = "none", allergies, { standIns = false } = {}) {
  const used = new Set(), p = allergies ? readPrefs({ allergies }) : NO_PREFS;
  for (const meal of MEALS) { const made = mealFor(meal, diet, p); if (made) for (const item of made.items) used.add(item.food); }
  if (standIns) {
    const written = allergies ? new Set(foodsOnDiet(diet)) : new Set(used);
    for (const [food, list] of Object.entries(STANDS_FOR)) {
      if (allowed(food, diet) && !p.out.has(food) && list.some((other) => written.has(other))) used.add(food);
    }
  }
  return Object.keys(FOODS).filter((food) => used.has(food));
}

/**
 * Where the stand-ins a person loves go, in the order they picked them: each takes the place of the first food in
 * STANDS_FOR that it would then show up in, in a meal this person eats (the meals of the day in `pattern`, made for
 * their diet, allergies and don't-eat foods), that they don't also love and that nothing already replaces. A pear
 * goes in place of apple only if a meal they eat has apple. `replace` holds the replacements already made. A
 * stand-in already in use, ruled out by the diet or an allergy, or not a stand-in at all is passed over.
 * @returns {{replace: Object<string, string>, unplaced: Array<[string, string[]]>}} the new replacements
 *   (from → stand-in), and each stand-in left without a place, with the foods it could have taken (none when no
 *   meal they eat has any of them).
 */
export function placeStandIns(loved, diet = "none", { favorites = [], replace = {}, allergies = [], dislikes = [], pattern } = {}) {
  const fav = new Set(favorites), banned = allergenFoods(allergies), slots = slotsEaten(pattern);
  const taken = new Set(Object.keys(replace)), inUse = new Set(Object.values(replace));
  const placed = {}, unplaced = [];
  // Whether a meal the person eats would hold the stand-in once it takes the place of `from`.
  const lands = (food, from) => {
    const p = readPrefs({ allergies, dislikes, replace: { ...replace, ...placed, [from]: food } });
    return MEALS.some((meal) => slots.includes(meal.slot) && mealFor(meal, diet, p)?.items.some((item) => item.food === food));
  };
  for (const food of loved) {
    if (!isStandIn(food) || inUse.has(food) || !allowed(food, diet) || banned.has(food)) continue;
    const options = STANDS_FOR[food].filter((other) => allowed(other, diet) && lands(food, other));
    const from = options.find((other) => !fav.has(other) && !taken.has(other));
    if (from) { placed[from] = food; taken.add(from); inUse.add(food); } else unplaced.push([food, options]);
  }
  return { replace: placed, unplaced };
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
/** The most snacks a day gets, whatever else asks for more (ours). */
export const MAX_SNACKS = 4;

/** The fewest meals a slot needs for a week to be worth showing: enough that a day never repeats one (ours). */
export const MIN_OPTIONS = Object.freeze({ breakfast: 2, lunch: 2, dinner: 2, snack: 3 });
/** The slots a person's choices have emptied out, so the page can refuse the choice that did it. */
export function shortSlots(diet, prefs) {
  const p = readPrefs(prefs);
  return SLOTS.filter((slot) => mealOptions(diet, slot, p).length < MIN_OPTIONS[slot]);
}

/**
 * Which meals a person eats. Every main meal and snacks, unless they say otherwise. A skipped main meal becomes
 * one more snack, so the day's food is spread over about as many times of day (ours).
 */
export const MAIN_SLOTS = Object.freeze(["breakfast", "lunch", "dinner"]);
function readPattern(pattern) {
  const pat = { breakfast: true, lunch: true, dinner: true, snacks: true, ...(pattern ?? {}) };
  const mains = MAIN_SLOTS.filter((slot) => pat[slot]);
  if (!mains.length) throw new Error("a day needs at least one meal");
  return { mains, snacks: Boolean(pat.snacks) };
}
/** The slots a meal pattern eats from: its main meals, and snacks if it has them. */
export function slotsEaten(pattern) {
  const { mains, snacks } = readPattern(pattern);
  return snacks ? [...mains, "snack"] : mains;
}
/** How many snacks a day holds for this pattern. `extra` is what the planner adds when the meals can't hold the calories. */
export function snacksFor(calories, pattern, extra = 0) {
  const { mains, snacks } = readPattern(pattern);
  return Math.min(MAX_SNACKS, (snacks ? snackCount(calories) + (MAIN_SLOTS.length - mains.length) : 0) + extra);
}

/**
 * A cooking-time limit keeps the meals that take that long or less, as long as enough are left for a varied week;
 * otherwise the quickest ones. Meals built on a favourite stay whatever their time.
 */
function withinTime(options, slot, maxMinutes, keep) {
  if (!maxMinutes) return options;
  const need = MIN_OPTIONS[slot] + 2;
  const quick = options.filter((meal) => meal.mins <= maxMinutes || keep(meal));
  if (quick.length >= need || quick.length === options.length) return quick;
  const ids = new Set([...quick, ...[...options].sort((a, b) => a.mins - b.mins)].map((meal) => meal.id));
  const chosen = new Set([...ids].slice(0, Math.max(need, quick.length)));
  return options.filter((meal) => chosen.has(meal.id));
}

/** How much a meal holds of what the person asked for: each favourite food in it, and a favourite dish counts double. */
const lovedScore = (p) => (meal) => meal.items.filter((item) => p.favorites.has(item.food)).length + (p.favoriteMeals.has(meal.id) ? 2 : 0);

/**
 * How many different meals each slot draws from, for a person who wants a simpler week (ours). "lots" draws from
 * every meal their answers allow. A day never holds the same snack twice, so snacks keep at least as many as a day has.
 */
export const VARIETY = Object.freeze({
  simple: Object.freeze({ breakfast: 2, lunch: 2, dinner: 3, snack: 2 }),
  mix: Object.freeze({ breakfast: 3, lunch: 4, dinner: 5, snack: 3 }),
  lots: null,
});
export const VARIETY_LEVELS = Object.freeze(Object.keys(VARIETY));

/**
 * Keeps the meals a simpler week draws from, slot by slot (dinners first, then lunches, breakfasts and snacks), one
 * meal at a time: the one holding the most loved foods or dishes not yet kept, then a loved meal, then the one adding
 * the fewest foods the week isn't already buying (so a simple week has a shorter grocery list), then the slot's own
 * order. A loved food or dish the limits still leave out comes back in the meal holding it that adds the fewest new
 * foods. Only the slots the person eats are narrowed.
 */
function narrow(options, limits, p, slots, snacks) {
  const ahead = (a, b) => { const i = a.findIndex((x, j) => x !== b[j]); return i >= 0 && a[i] > b[i]; };
  const score = lovedScore(p), order = ["dinner", "lunch", "breakfast", "snack"].filter((slot) => slots.includes(slot));
  const loves = [...[...p.favoriteMeals].map((id) => (meal) => meal.id === id),
    ...[...p.favorites].map((food) => (meal) => meal.items.some((item) => item.food === food))]
    .filter((test) => order.some((slot) => options[slot].some(test)));
  const keep = Object.fromEntries(order.map((slot) => [slot, []])), buying = new Set();
  const kept = (test) => order.some((slot) => keep[slot].some(test));
  const adds = (meal) => new Set(meal.items.map((item) => item.food).filter((food) => !buying.has(food))).size;
  const take = (slot, meal) => { keep[slot].push(meal); for (const item of meal.items) buying.add(item.food); };
  for (const slot of order) {
    const want = Math.min(options[slot].length, slot === "snack" ? Math.max(limits.snack, snacks) : limits[slot]);
    while (keep[slot].length < want) {
      let best = null, bestKey;
      for (const meal of options[slot]) {
        if (keep[slot].includes(meal)) continue;
        const key = [loves.filter((test) => test(meal) && !kept(test)).length, score(meal) > 0 ? 1 : 0, -adds(meal)];
        if (!best || ahead(key, bestKey)) { best = meal; bestKey = key; }
      }
      take(slot, best);
    }
  }
  for (const test of loves) {
    if (kept(test)) continue;
    let best = null, bestSlot;
    for (const slot of order) for (const meal of options[slot]) if (test(meal) && (!best || adds(meal) < adds(best))) { best = meal; bestSlot = slot; }
    take(bestSlot, best);
  }
  for (const slot of order) options[slot] = options[slot].filter((meal) => keep[slot].includes(meal));
  return options;
}

/** The meals each slot draws from for this person, in the order the rotation uses them. */
function slotOptions({ calories, proteinG, diet, prefs, maxMinutes, snacks = 1, variety = "lots", slots = SLOTS }) {
  if (!(variety in VARIETY)) throw new Error(`unknown variety ${variety}`);
  const p = readPrefs(prefs), score = lovedScore(p);
  const options = Object.fromEntries(SLOTS.map((slot) => [slot, withinTime(mealOptions(diet, slot, p), slot, maxMinutes, (meal) => score(meal) > 0)]));
  for (const slot of SLOTS) if (!options[slot].length) throw new Error(`no ${slot} can be made for this diet and these food choices`);
  const share = (proteinG * 4) / calories;
  // When protein is a large share of the calories, snacks built on a protein food go first.
  if (share >= HIGH_PROTEIN_SHARE) options.snack = [...options.snack.filter(hasProteinFood), ...options.snack.filter((s) => !hasProteinFood(s))];
  // Then each slot keeps only the meals that can reach that share (at least the best
  // three), because the others can't hold that much protein inside the calories.
  if (share >= HIGH_PROTEIN_SHARE) {
    for (const slot of SLOTS) {
      const ranked = [...options[slot]].sort((x, y) => reachableProteinShare(y) - reachableProteinShare(x));
      const able = ranked.filter((meal) => reachableProteinShare(meal) >= share);
      // At least three, and for snacks at least as many as a day holds, so no snack repeats within a day.
      const least = slot === "snack" ? Math.max(3, snacks) : 3;
      const keep = new Set((able.length >= least ? able : ranked.slice(0, least)).map((meal) => meal.id));
      // A favourite stays in even when it can't reach the share on its own: the rest of the day makes up the protein.
      options[slot] = options[slot].filter((meal) => keep.has(meal.id) || score(meal) > 0);
    }
  }
  return VARIETY[variety] ? narrow(options, VARIETY[variety], p, slots, snacks) : options;
}

/**
 * The week's meals before any swap: seven days, each [the main meals the person eats..., snacks...] as meal ids.
 * A plain rotation with a different stride per slot, so the same pairings don't repeat. Meals holding something
 * the person loves get their own turns: every other day, or every day with three or more favourites. Then every
 * favourite the meals can hold is placed at least once.
 */
export function defaultPicks({ calories, proteinG, diet, prefs, pattern, maxMinutes, extraSnacks = 0, variety }) {
  const p = readPrefs(prefs), score = lovedScore(p);
  const { mains } = readPattern(pattern);
  const wantSnacks = snacksFor(calories, pattern, extraSnacks);
  const options = slotOptions({ calories, proteinG, diet, prefs: p, maxMinutes, snacks: wantSnacks, variety,
    slots: wantSnacks ? [...mains, "snack"] : mains });
  // Never more snacks in a day than there are different snacks to give.
  const snacks = Math.min(wantSnacks, options.snack.length);
  const many = p.favorites.size + p.favoriteMeals.size >= 3;
  // A stride that shares no factor with the number of meals visits every one before repeating any.
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const stride = (count, want) => { let k = want; while (gcd(k, count) !== 1) k += 1; return k; };
  const split = (slot) => {
    const all = options[slot];
    const fav = all.filter((meal) => score(meal) > 0).sort((x, y) => score(y) - score(x)), rest = all.filter((meal) => !score(meal));
    return fav.length && rest.length ? { fav, rest } : { fav: [], rest: all };
  };
  const parts = Object.fromEntries(SLOTS.map((slot) => [slot, split(slot)]));
  // Which of lunch and dinner is the loved one today: they take turns, and a slot without loved meals passes.
  const both = ["lunch", "dinner"].filter((slot) => mains.includes(slot));
  const lovedMain = (d) => {
    if (!many && d % 2) return null;
    const turn = many ? d : d / 2;
    const order = turn % 2 ? [...both].reverse() : both;
    return order.find((slot) => parts[slot].fav.length) ?? null;
  };
  const rotation = (slot, want, offset, isLovedDay) => {
    const { fav, rest } = parts[slot], k = stride(rest.length, want);
    let favTurn = 0, restTurn = 0;
    return Array.from({ length: 7 }, (_, d) => (fav.length && isLovedDay(d) ? fav[favTurn++ % fav.length] : rest[(restTurn++ * k + offset) % rest.length]).id);
  };
  const byMain = {
    breakfast: rotation("breakfast", 1, 0, (d) => d % 2 === 0),
    lunch: rotation("lunch", 2, 1, (d) => lovedMain(d) === "lunch"),
    dinner: rotation("dinner", 3, 2, (d) => lovedMain(d) === "dinner"),
  };
  const snackFav = parts.snack.fav, snackRest = parts.snack.rest;
  const days = Array.from({ length: 7 }, (_, d) => {
    const day = mains.map((slot) => byMain[slot][d]);
    // Snacks: on a loved day the first one holds a favourite; the rest come round in turn, never twice in a day.
    let turn = d * snacks;
    for (let s = 0; s < snacks; s++) {
      const loved = snackFav.length && s === 0 && (many || d % 2 === 0);
      const pool = loved ? snackFav : snackRest;
      let pick = null;
      for (let tries = 0; tries < pool.length; tries++) {
        const meal = pool[(loved ? Math.floor(d / (many ? 1 : 2)) + tries : turn++) % pool.length];
        if (!day.includes(meal.id)) { pick = meal; break; }
      }
      day.push((pick ?? pool[0]).id);
    }
    return day;
  });
  // Every favourite the meals can hold shows up at least once: in its slot, on a day whose meal there isn't loved.
  const slotOf = (i) => (i < mains.length ? mains[i] : "snack");
  const has = (test) => days.some((day) => day.some((id) => test(MEAL_BY_ID.get(id))));
  const wanted = [...[...p.favoriteMeals].map((id) => (meal) => meal.id === id),
    ...[...p.favorites].map((food) => (meal) => options[meal.slot]?.some((o) => o.id === meal.id && o.items.some((item) => item.food === food)))];
  for (const test of wanted) {
    if (has(test)) continue;
    let placed = false;
    for (let d = 6; d >= 0 && !placed; d--) {
      for (let i = 0; i < days[d].length && !placed; i++) {
        const slot = slotOf(i), current = options[slot].find((o) => o.id === days[d][i]);
        if (current && score(current) > 0) continue;
        const meal = options[slot].find((o) => test(MEAL_BY_ID.get(o.id)) && !days[d].includes(o.id));
        if (meal) { days[d][i] = meal.id; placed = true; }
      }
    }
  }
  return days;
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
    return { id: meal.id, slot: meal.slot, mins: meal.mins, name: meal.name, how: meal.how, items, totals };
  });
  // What the day's meals add up to as written, before any sizing: the base for other people's shares.
  const writtenKcal = lines.reduce((t, l) => t + amountOf(l.food, l.base).kcal, 0);
  return { meals, totals: total(), writtenKcal };
}

/**
 * One automatic week at one variety level: the default rotation, snacks added while the meals can't hold the
 * calories, then the calorie and sodium trades. Returns the picks, the days and the snacks added.
 */
function autoWeek({ calories, proteinG, diet, p, pattern, maxMinutes, sodiumMaxMg, variety }) {
  let chosen, days, snacksAdded = 0;
  // When the meals a person eats can't hold their calories without stretching past the portion limits, add a
  // snack, up to the most a day has (ours).
  for (;;) {
    chosen = defaultPicks({ calories, proteinG, diet, prefs: p, pattern, maxMinutes, extraSnacks: snacksAdded, variety });
    days = chosen.map((ids) => buildDay(ids, diet, calories, proteinG, p));
    const short = days.some((day) => day.totals.kcal < calories * (1 - CALORIE_TOLERANCE));
    if (!short || snacksFor(calories, pattern, snacksAdded) >= MAX_SNACKS) break;
    snacksAdded += 1;
  }
  const { mains } = readPattern(pattern), snacks = snacksFor(calories, pattern, snacksAdded);
  const options = slotOptions({ calories, proteinG, diet, prefs: p, maxMinutes, snacks, variety,
    slots: snacks ? [...mains, "snack"] : mains }), score = lovedScore(p);
  const slotOf = (i) => (i < mains.length ? mains[i] : "snack");
  const gap = (day) => Math.abs(day.totals.kcal - calories);
  const tolerance = calories * CALORIE_TOLERANCE;
  // The trades below keep the week varied: no meal is used more than about its share of the week, plus one (ours).
  const uses = (id) => chosen.reduce((n, ids) => n + ids.filter((x) => x === id).length, 0);
  const cap = (slot) => {
    const perDay = slot === "snack" ? chosen[0].length - mains.length : 1;
    return Math.max(2, Math.ceil((7 * perDay) / options[slot].length) + 1);
  };
  // Each meal the day could take in place of meal i, built, with the day that makes.
  const alternatives = (d, i) => options[slotOf(i)]
    .filter((meal) => !chosen[d].includes(meal.id) && uses(meal.id) < cap(slotOf(i)))
    .map((meal) => {
      const ids = chosen[d].map((id, j) => (j === i ? meal.id : id));
      return { id: meal.id, ids, day: buildDay(ids, diet, calories, proteinG, p) };
    });
  // A day the portion limits can't bring to its calories trades one meal that isn't a favourite: for the least
  // used meal that brings the day onto its calories, or failing that the one that brings it closest. A few times
  // at most (ours).
  days.forEach((day, d) => {
    for (let tries = 0; tries < 3 && gap(days[d]) > tolerance; tries++) {
      let best = null;
      const better = (alt) => {
        if (!best) return gap(alt.day) < gap(days[d]);
        const inAlt = gap(alt.day) <= tolerance, inBest = gap(best.day) <= tolerance;
        if (inAlt !== inBest) return inAlt;
        return inAlt ? uses(alt.id) < uses(best.id) || (uses(alt.id) === uses(best.id) && gap(alt.day) < gap(best.day)) : gap(alt.day) < gap(best.day);
      };
      days[d].meals.forEach((meal, i) => {
        if (score(MEAL_BY_ID.get(meal.id)) > 0) return;
        for (const alt of alternatives(d, i)) if (better(alt)) best = alt;
      });
      if (!best) break;
      chosen[d] = best.ids; days[d] = best.day;
    }
  });
  // Sodium from the foods alone stays under the person's limit on average: while it is over, the saltiest meal
  // that isn't a favourite gives way to the least salty one its slot can take that day without taking the day
  // off its calories (ours).
  const average = () => days.reduce((t, day) => t + day.totals.sodium, 0) / days.length;
  const tried = new Set();
  for (let guard = 0; guard < 40 && average() > sodiumMaxMg; guard++) {
    let worst = null;
    days.forEach((day, d) => day.meals.forEach((meal, i) => {
      if (tried.has(`${d}-${i}`) || score(MEAL_BY_ID.get(meal.id)) > 0) return;
      if (!worst || meal.totals.sodium > worst.sodium) worst = { d, i, sodium: meal.totals.sodium };
    }));
    if (!worst) break;
    tried.add(`${worst.d}-${worst.i}`);
    let best = null;
    for (const alt of alternatives(worst.d, worst.i)) {
      if (gap(alt.day) > Math.max(tolerance, gap(days[worst.d]))) continue;
      if (alt.day.totals.sodium < (best ? best.day : days[worst.d]).totals.sodium) best = alt;
    }
    if (best) { chosen[worst.d] = best.ids; days[worst.d] = best.day; }
  }
  return { chosen, days, snacksAdded };
}

/**
 * Seven days of meals for these targets.
 * @param {{calories: number, proteinG: number, diet: string, picks?: string[][],
 *   prefs?: {dislikes?: Iterable<string>, favorites?: Iterable<string>, favoriteMeals?: Iterable<string>,
 *     allergies?: Iterable<string>, replace?: Record<string, string>},
 *   pattern?: {breakfast?: boolean, lunch?: boolean, dinner?: boolean, snacks?: boolean},
 *   maxMinutes?: number, sodiumMaxMg?: number, variety?: string}} input
 *   picks replaces the default rotation (the page's "swap" button); every id must be a meal this person can have.
 *   prefs: foods to leave out, foods and dishes to see more of, allergies (keys of ALLERGENS: every food that
 *   holds one is left out of everything), and `replace[food]`, the food to use in its place.
 *   An item that stands in for another food carries `was`, the food it replaced.
 *   pattern: which meals the person eats (all of them by default). maxMinutes: the cooking time a meal should
 *   fit in, kept while enough meals do. sodiumMaxMg: the daily limit the week's average stays under.
 *   variety: a key of VARIETY, how many different meals the week draws from ("lots", every one, by default).
 *   Without picks, the planner adds snacks when the meals can't hold the calories (`snacksAdded` says how many),
 *   trades a meal on any day still off its calories, then trades the saltiest meals while sodium is over. When a
 *   simpler week still leaves a day off its calories or the sodium over the limit, it draws from more meals
 *   instead; `variety` in the result is the level used (undefined when picks were given).
 * @param {{kcal: number[], slots: string[]}} [input.household]
 *   Other people who eat the meals in `slots`, each as the energy their share is sized to (plan-household.mjs).
 *   Their share of a day is the day's meals as written, scaled to that energy; it is added to the person's own
 *   amounts as `cookUnits` / `cookGrams` on each item of a shared meal. The person's own amounts, totals and
 *   numbers don't change. Nothing about the other people is returned except those cooking amounts.
 */
export function planWeek({ calories, proteinG, diet = "none", picks, prefs, household, pattern, maxMinutes, sodiumMaxMg = 2300, variety = "lots" }) {
  if (!DIETS.includes(diet)) throw new Error(`unknown diet ${diet}`);
  if (!(variety in VARIETY)) throw new Error(`unknown variety ${variety}`);
  const p = readPrefs(prefs);
  let chosen = picks, days, snacksAdded = 0, used;
  if (picks) days = picks.map((ids) => buildDay(ids, diet, calories, proteinG, p));
  else {
    // A simpler week that leaves a day off its calories, or the week's sodium over the limit, draws from more meals
    // instead: the first level that keeps both, else the first that keeps the calories, else the widest.
    const tolerance = calories * CALORIE_TOLERANCE, tries = [];
    for (const level of VARIETY_LEVELS.slice(VARIETY_LEVELS.indexOf(variety))) {
      const week = { level, ...autoWeek({ calories, proteinG, diet, p, pattern, maxMinutes, sodiumMaxMg, variety: level }) };
      week.onCalories = week.days.every((day) => Math.abs(day.totals.kcal - calories) <= tolerance);
      week.underSodium = week.days.reduce((t, day) => t + day.totals.sodium, 0) / week.days.length <= sodiumMaxMg;
      tries.push(week);
      if (week.onCalories && week.underSodium) break;
    }
    const best = tries.find((week) => week.onCalories && week.underSodium) ?? tries.find((week) => week.onCalories) ?? tries.at(-1);
    ({ chosen, days, snacksAdded } = best);
    used = best.level;
  }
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
  return { picks: chosen, days, average, grocery: groceryList(days), people: 1 + others.length, sharedSlots: [...shared], snacksAdded, variety: used };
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
