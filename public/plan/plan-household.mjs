/**
 * Your Ryva plan: the other people who eat the week's meals.
 *
 * Pure functions: no DOM, no network, no storage. Nothing about these people is asked beyond an age, an optional
 * sex and a rough activity level, and nothing about them is ever shown as a number. Their share only sets how much
 * food to cook and buy.
 *
 * The values are the National Academies' Estimated Energy Requirements for Americans of median height and weight
 * for their age and sex (2023 report, Tables 7-5 to 7-10; sources.md S-12). The report's own advice for planning
 * food for a group whose heights and weights aren't known is to use these reference values (its Table 7-4).
 */

/** Boys and girls 3 to 18, kcal a day by activity category: [inactive, low active, active, very active]. Table 7-7. */
const BOYS = Object.freeze({
  3: [1078, 1220, 1216, 1245], 4: [1188, 1318, 1340, 1393], 5: [1318, 1437, 1488, 1567], 6: [1421, 1530, 1603, 1703],
  7: [1578, 1678, 1785, 1918], 8: [1700, 1798, 1928, 2086], 9: [1803, 1898, 2047, 2224], 10: [1959, 2082, 2252, 2460],
  11: [2134, 2267, 2467, 2712], 12: [2234, 2356, 2579, 2843], 13: [2482, 2626, 2889, 3205], 14: [2623, 2771, 3061, 3407],
  15: [2744, 2924, 3226, 3596], 16: [2755, 2941, 3243, 3615], 17: [2859, 3072, 3384, 3777], 18: [2856, 3058, 3373, 3764],
});
/** Table 7-8. */
const GIRLS = Object.freeze({
  3: [1075, 1108, 1170, 1217], 4: [1166, 1225, 1289, 1374], 5: [1241, 1328, 1392, 1517], 6: [1325, 1437, 1503, 1665],
  7: [1396, 1520, 1593, 1770], 8: [1470, 1614, 1690, 1896], 9: [1606, 1767, 1855, 2083], 10: [1737, 1909, 2013, 2253],
  11: [1856, 2056, 2166, 2445], 12: [2009, 2203, 2340, 2607], 13: [2017, 2226, 2360, 2648], 14: [2139, 2346, 2503, 2784],
  15: [2082, 2288, 2441, 2720], 16: [2138, 2342, 2506, 2781], 17: [2178, 2377, 2553, 2819], 18: [2114, 2318, 2485, 2760],
});
/** Adults 19 and over, the report's "19+" row (Tables 7-9 and 7-10). */
const MEN = Object.freeze([2581, 2799, 2994, 3345]);
const WOMEN = Object.freeze([2014, 2178, 2317, 2543]);
/**
 * Two-year-olds: the report gives no activity categories under 3, only a value for each three months of age
 * (Tables 7-5 and 7-6). These are the 24–26, 27–29, 30–32 and 33–35 month values.
 */
const TWO = Object.freeze({ male: [1058, 1136, 1183, 1213], female: [1011, 1051, 1122, 1192] });

/** The ages a person can be added at. Under 2 is offered only so the page can say why it isn't covered. */
export const AGES = Object.freeze(["under2", ...Array.from({ length: 17 }, (_, i) => String(i + 2)), "adult"]);
export const SEXES = Object.freeze(["female", "male", "unspecified"]);
/**
 * Three activity choices, ours. The report's four categories are quarters of each age group (25th, 50th and 75th
 * percentiles), so "about average" is the mean of the two middle categories.
 */
export const ACTIVITY = Object.freeze(["less", "average", "more"]);
/** The most people the page lets someone add besides themselves (ours). */
export const MAX_PEOPLE = 9;

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
const pick = (row, activity) => (activity === "less" ? row[0] : activity === "more" ? row[3] : (row[1] + row[2]) / 2);

/** Why a person can't be added, or "" when they can. */
export function personProblem({ age, sex, activity }) {
  if (!AGES.includes(age)) return "age";
  if (age === "under2") return "under2";
  if (!SEXES.includes(sex)) return "sex";
  if (!ACTIVITY.includes(activity)) return "activity";
  return "";
}

/** The reference energy, kcal a day, the planner uses to size this person's share. Never shown on the page. */
export function referenceEnergy({ age, sex, activity }) {
  const problem = personProblem({ age, sex, activity });
  if (problem) throw new Error(`can't size this person: ${problem}`);
  const bySex = (male, female) => (sex === "male" ? male : sex === "female" ? female : (male + female) / 2);
  if (age === "2") return bySex(mean(TWO.male), mean(TWO.female));
  if (age === "adult") return bySex(pick(MEN, activity), pick(WOMEN, activity));
  return bySex(pick(BOYS[age], activity), pick(GIRLS[age], activity));
}

/** True for a child under 4, for whom the page lists this week's foods the AAP says to hold back or change (S-13). */
export const underFour = ({ age }) => age === "2" || age === "3";
/** True for a child 5 to 10: the Guidelines' line on full-fat dairy sits under "Middle Childhood (5–10 Years)" (S-04). */
export const youngChild = ({ age }) => age !== "adult" && age !== "under2" && Number(age) >= 5 && Number(age) <= 10;

/**
 * Foods in the meal library that the choking lists name, and how to serve them to a child under 4. The AAP's list
 * (S-13) gives the age, "until 4 years of age or older, depending on each child's development"; CDC's list (S-14)
 * adds whole beans and uncut berries. Each entry: [foods, what to do, source], worded to fit one food or several. The page says it in plain words and
 * puts the source in a footnote.
 */
export const CHOKING = Object.freeze([
  [["almonds", "walnuts", "pumpkin_seeds", "chia", "cashews", "peanuts", "sunflower_seeds"], "leave out of their portion", "S-13"],
  [["peanut_butter"], "spread thinly, never in thick chunks", "S-13"],
  [["carrots"], "cook until soft, or grate", "S-13"],
  [["apple", "pear"], "grate, or cook until soft", "S-13"],
  [["peach", "mango", "pineapple"], "cut into pieces no bigger than half an inch", "S-13"],
  [["chicken", "turkey", "beef", "chicken_thigh", "steak", "pork"], "cut into pieces no bigger than half an inch", "S-13"],
  [["cheddar", "mozzarella", "feta"], "grate, or cut small", "S-13"],
  [["black_beans", "chickpeas", "edamame", "pinto_beans", "kidney_beans"], "mash", "S-14"],
  [["blueberries", "strawberries", "raspberries", "grapes"], "cut up", "S-14"],
]);
