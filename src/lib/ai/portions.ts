import type { EngineFood } from "@/lib/generator/types";

/**
 * Smallest and largest portion a person would really be served in one meal, in
 * grams. First match wins, on the lower-case English name.
 */
const RULES: [RegExp, [number, number]][] = [
  // Tiny amounts wherever they are filed
  [/ butter$/, [10, 30]],
  [/ oil$|ghee|^butter$|mayonnaise|^(white )?honey$|عسل/, [5, 15]],
  [/garlic$|parsley|cilantro|^mint|tomato paste|sun-dried|^lemon$|^lime$/, [5, 30]],
  [/onion|pickle|gherkin/, [20, 80]],
  [/cream|qeshta|spread/, [10, 30]],
  [/powdered milk|parmesan/, [10, 30]],
  [/breaded/, [80, 200]],
  [/mac and|cheesy|with oil/, [80, 250]],
  // Protein
  [/protein powder|whey/, [25, 40]],
  [/egg white/, [60, 200]],
  [/\begg(s)?\b|omelet/, [50, 165]],
  [/hummus/, [40, 100]],
  [/lupin/, [40, 120]],
  [/bean|lentil|chickpea|peas|soybean|edamame/, [100, 250]],
  [/pastrami|deli|sausage|hot dog|smoked|bacon|\broe\b/, [40, 90]],
  [/cottage/, [50, 200]],
  [/yogh?urt|milk|buttermilk/, [100, 250]],
  [/cheese|labneh/, [25, 70]],
  // Carbs
  [/corn flakes|cereal|granola/, [30, 60]],
  [/popcorn|chips|biscuit|cracker/, [20, 40]],
  [/croissant|waffle|pancake|feteer|luqaimat/, [40, 100]],
  [/bread|toast|fino|pita|tortilla/, [30, 135]],
  [/oatmeal/, [150, 300]],
  // Fruit and fats
  [/dried|raisin|prune|khoshaf/, [15, 40]],
  [/dates|coconut/, [20, 60]],
  [/avocado/, [40, 120]],
  [/olives/, [20, 50]],
  [/pudding/, [100, 200]],
];

const BY_CATEGORY: Partial<Record<EngineFood["category"], [number, number]>> = {
  protein: [80, 230],
  carbs: [80, 330],
  vegetables: [60, 200],
  fruits: [80, 220],
  healthy_fats: [10, 35],
  dairy: [50, 250],
};

export function portionOf(food: EngineFood): [number, number] | undefined {
  const name = food.nameEn.trim().toLowerCase();
  return RULES.find(([re]) => re.test(name))?.[1] ?? BY_CATEGORY[food.category];
}
