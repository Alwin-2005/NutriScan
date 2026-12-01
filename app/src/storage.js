import AsyncStorage from '@react-native-async-storage/async-storage';

const HISTORY_KEY = '@nutriscan_history_v1';
const PROFILE_KEY = '@nutriscan_profile_v1';
const FAVORITES_KEY = '@nutriscan_favorites_v1';
const AUTH_KEY = '@nutriscan_auth_v1';
const SETTINGS_KEY = '@nutriscan_settings_v1';
const GROCERY_KEY = '@nutriscan_grocery_v1';

export const HEALTH_GOALS = [
  {
    id: 'blood_sugar',
    title: 'Blood Sugar Stability',
    subtitle: 'Low glycemic, minimal added sugar',
    icon: 'water-outline',
  },
  {
    id: 'weight',
    title: 'Weight Management',
    subtitle: 'Calorie balance & high satiety',
    icon: 'fitness-outline',
  },
  {
    id: 'heart',
    title: 'Heart & Sodium Control',
    subtitle: 'Low sodium, clean fats',
    icon: 'heart-outline',
  },
  {
    id: 'clean',
    title: 'Clean Eating & Whole Foods',
    subtitle: 'Avoid ultra-processed & additives',
    icon: 'leaf-outline',
  },
  {
    id: 'protein',
    title: 'Muscle & High Protein',
    subtitle: 'Protein-dense meals & snacks',
    icon: 'barbell-outline',
  },
];

export const ALLERGEN_OPTIONS = [
  { id: 'peanuts', label: 'Peanuts', keywords: ['peanut', 'groundnut'] },
  { id: 'tree_nuts', label: 'Tree Nuts', keywords: ['almond', 'cashew', 'walnut', 'hazelnut', 'pistachio', 'pecan'] },
  { id: 'dairy', label: 'Dairy / Lactose', keywords: ['milk', 'dairy', 'lactose', 'whey', 'casein', 'butter', 'cheese', 'ghee', 'cream'] },
  { id: 'gluten', label: 'Gluten / Wheat', keywords: ['wheat', 'maida', 'gluten', 'barley', 'rye', 'malt'] },
  { id: 'soy', label: 'Soy', keywords: ['soy', 'soya', 'soybean', 'lecithin'] },
  { id: 'shellfish', label: 'Shellfish', keywords: ['shrimp', 'prawn', 'crab', 'lobster', 'shellfish'] },
  { id: 'eggs', label: 'Eggs', keywords: ['egg', 'albumen'] },
];

export const BLACKLIST_OPTIONS = [
  {
    id: 'no_palm_oil',
    title: 'No Palm Oil',
    subtitle: 'Alerts on palm & palmolein oil',
    keywords: ['palm', 'palmolein'],
  },
  {
    id: 'no_sweeteners',
    title: 'No Artificial Sweeteners',
    subtitle: 'Flags aspartame, sucralose & acesulfame',
    keywords: ['aspartame', 'sucralose', 'acesulfame', 'saccharin'],
  },
  {
    id: 'no_added_sugar',
    title: 'No Added Sugar',
    subtitle: 'Flags cane sugar, corn syrup & dextrose',
    keywords: ['sugar', 'corn syrup', 'dextrose', 'fructose', 'maltose'],
  },
];

export const DEFAULT_PROFILE = {
  goal: 'clean',
  allergens: [],
  blacklist: {
    no_palm_oil: false,
    no_sweeteners: false,
    no_added_sugar: false,
  },
};

export async function loadProfile() {
  try {
    const raw = await AsyncStorage.getItem(PROFILE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    return { ...DEFAULT_PROFILE, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export async function saveProfile(profile) {
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  return profile;
}

/**
 * Compute a personalized 0-100 health score from per-100g nutriments, NOVA, and user goal.
 */
export function computeHealthScore(product, profile = DEFAULT_PROFILE) {
  const n = product?.nutriments_per_100g || {};
  const goal = profile?.goal || 'clean';
  let score = 75;

  const kcal = Number(n['energy-kcal_100g']);
  const sugars = Number(n['sugars_100g']);
  const satFat = Number(n['saturated-fat_100g']);
  const sodium = Number(n['sodium_100g']);
  const fiber = Number(n['fiber_100g']);
  const protein = Number(n['proteins_100g']);

  const sugarWeight = goal === 'blood_sugar' ? 1.1 : 0.7;
  const satFatWeight = goal === 'heart' ? 1.8 : 1.2;
  const sodiumWeight = goal === 'heart' ? 30 : 20;
  const proteinWeight = goal === 'protein' ? 1.4 : 0.8;
  const fiberWeight = goal === 'weight' ? 2.0 : 1.5;

  if (!Number.isNaN(sugars)) score -= Math.min(30, sugars * sugarWeight);
  if (!Number.isNaN(satFat)) score -= Math.min(25, satFat * satFatWeight);
  if (!Number.isNaN(sodium)) score -= Math.min(20, sodium * sodiumWeight);
  if (!Number.isNaN(fiber)) score += Math.min(14, fiber * fiberWeight);
  if (!Number.isNaN(protein)) score += Math.min(15, protein * proteinWeight);
  if (goal === 'weight' && !Number.isNaN(kcal) && kcal > 400) {
    score -= Math.min(12, (kcal - 400) * 0.05);
  }

  const novaPenalty = goal === 'clean' ? 18 : 12;
  if (product?.nova_group === 4) score -= novaPenalty;
  else if (product?.nova_group === 3) score -= 5;
  else if (product?.nova_group === 1) score += 8;

  return Math.max(5, Math.min(99, Math.round(score)));
}

/**
 * Check ingredients_text against the user's selected allergens and blacklist rules.
 */
export function findIngredientAlerts(product, profile = DEFAULT_PROFILE) {
  const text = (product?.ingredients_text || '').toLowerCase();
  if (!text) return [];

  const alerts = [];

  for (const id of profile?.allergens || []) {
    const def = ALLERGEN_OPTIONS.find((a) => a.id === id);
    if (def && def.keywords.some((kw) => text.includes(kw))) {
      alerts.push({ type: 'allergen', label: `Contains ${def.label}` });
    }
  }

  for (const item of BLACKLIST_OPTIONS) {
    if (profile?.blacklist?.[item.id] && item.keywords.some((kw) => text.includes(kw))) {
      alerts.push({ type: 'blacklist', label: `Blacklist match: ${item.title}` });
    }
  }

  return alerts;
}

export async function loadHistory() {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function saveScanToHistory(product) {
  const [history, profile] = await Promise.all([loadHistory(), loadProfile()]);
  const score = computeHealthScore(product, profile);
  const entry = {
    ...product,
    health_score: score,
    scanned_at: new Date().toISOString(),
  };
  const filtered = history.filter((item) => item.barcode !== entry.barcode);
  const updated = [entry, ...filtered].slice(0, 50);
  await AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
  return entry;
}

export async function clearHistory() {
  await AsyncStorage.removeItem(HISTORY_KEY);
}

export async function loadFavorites() {
  try {
    const raw = await AsyncStorage.getItem(FAVORITES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function toggleFavorite(product) {
  const favs = await loadFavorites();
  const exists = favs.some((item) => item.barcode === product.barcode);
  const updated = exists
    ? favs.filter((item) => item.barcode !== product.barcode)
    : [product, ...favs];
  await AsyncStorage.setItem(FAVORITES_KEY, JSON.stringify(updated));
  return !exists;
}

export async function loadAuth() {
  try {
    const raw = await AsyncStorage.getItem(AUTH_KEY);
    return raw ? JSON.parse(raw) : { signedIn: false, name: '', email: '' };
  } catch {
    return { signedIn: false, name: '', email: '' };
  }
}

export async function saveAuth(auth) {
  await AsyncStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  return auth;
}

export async function signOut() {
  await AsyncStorage.setItem(
    AUTH_KEY,
    JSON.stringify({ signedIn: false, name: '', email: '' })
  );
}

export const DEFAULT_SETTINGS = {
  hapticScan: true,
  soundConfirm: false,
  autoScan: true,
  backgroundSync: true,
};

export async function loadSettings() {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings) {
  await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  return settings;
}

export async function loadGroceryList() {
  try {
    const raw = await AsyncStorage.getItem(GROCERY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function addToGroceryList(product) {
  const list = await loadGroceryList();
  if (list.some((item) => item.barcode === product.barcode)) return list;
  const updated = [
    {
      barcode: product.barcode,
      product_name: product.product_name || 'Snack Item',
      brands: product.brands || '',
      health_score: product.health_score ?? null,
      checked: false,
    },
    ...list,
  ];
  await AsyncStorage.setItem(GROCERY_KEY, JSON.stringify(updated));
  return updated;
}

export async function saveGroceryList(list) {
  await AsyncStorage.setItem(GROCERY_KEY, JSON.stringify(list));
  return list;
}


