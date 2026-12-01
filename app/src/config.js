// Use your laptop's Wi-Fi IPv4 address (not localhost, which means the phone itself)
export const API_BASE = 'http://192.168.1.8:8000';

export const NUTRIENT_FIELDS = [
  { key: 'energy-kcal_100g', label: 'Energy', unit: 'kcal' },
  { key: 'proteins_100g', label: 'Protein', unit: 'g' },
  { key: 'carbohydrates_100g', label: 'Carbohydrates', unit: 'g' },
  { key: 'sugars_100g', label: 'Total Sugars', unit: 'g' },
  { key: 'fat_100g', label: 'Total Fat', unit: 'g' },
  { key: 'saturated-fat_100g', label: 'Saturated Fat', unit: 'g' },
  { key: 'fiber_100g', label: 'Dietary Fiber', unit: 'g' },
  { key: 'sodium_100g', label: 'Sodium', unit: 'g' },
];
