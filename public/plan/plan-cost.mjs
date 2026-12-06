/**
 * Your Ryva plan: what the week's grocery list should cost.
 *
 * Pure functions: no DOM, no network, no storage. Prices are US averages from plan-prices.mjs, which
 * tools/build-prices.mjs makes from BLS and USDA ERS data (sources.md S-17). They are estimates: a store, a region
 * or a brand can be well above or below them, and the older USDA prices brought forward to this month were a median
 * 11 to 18% off BLS's own prices for the foods both cover. So the page rounds them and calls them estimates.
 */
import { FOODS } from "./plan-foods.mjs";
import { PRICES, PRICE_MONTH } from "./plan-prices.mjs";

export { PRICE_MONTH };

/** Dollars for one grocery line as written (its amount rounded up to what you buy), or null when no source prices it. */
export function lineCost(line) {
  const perGram = PRICES[line.food]?.perGram;
  return perGram == null ? null : line.count * FOODS[line.food].buy.grams * perGram;
}

/** The list priced: the total of the lines that have a price, and the foods that don't (in list order). */
export function groceryCost(grocery) {
  let total = 0;
  const unpriced = [];
  for (const line of grocery.flatMap((group) => group.items)) {
    const cost = lineCost(line);
    if (cost == null) unpriced.push(line.food);
    else total += cost;
  }
  return { total, unpriced };
}

/** One line's cost as the page shows it: "under $1", or whole dollars. */
export const lineWords = (cost) => (cost < 1 ? "under $1" : `about $${Math.round(cost)}`);

/** The week's total as the page shows it, to the nearest $5 (never $0): the estimate is too rough for cents. */
export const weekDollars = (total) => Math.max(5, Math.round(total / 5) * 5);

/** A day's share, to the nearest dollar (never $0). */
export const dayDollars = (total) => Math.max(1, Math.round(total / 7));
