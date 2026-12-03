# Indian Dish Nutrition Table — Source Notes & Limitations

## Overview
`indian_dishes.csv` provides standardized per-100g and per-serving nutrition estimates for all **24 Khana dish classes** used by NutriScan's dish classifier.

## Primary Reference Sources
1. **IFCT 2017 (Indian Food Composition Tables, NIN/ICMR)** — Base raw ingredient compositions (cereals, pulses, vegetables, dairy, oils).
2. **INDB (Indian Nutrient Databank)** — Standard home-style and restaurant recipe nutrient aggregations per 100 g.
3. **USDA FoodData Central** — Supplementary reference for restaurant-style dishes (`garlic naan`, `paneer masala`, `biryani`).

## Important Assumptions & Limitations
- **Recipe variance:** Restaurant and street-food preparations (especially `biryani`, `paneer masala`, `pav bhaji`, `aloo paratha`) vary widely in added **ghee/butter/oil** and **salt/sodium**. Values represent typical standard servings.
- **Serving sizes:** `ServingSize` reflects common Indian single-portion servings (e.g., `1` aloo paratha = `120 g`, `2` idlis = `80 g`, `1` bowl curry = `180 g`).
- **Separation of concerns:** The image classifier (`food_classifier.onnx`) predicts only the dish class and confidence; nutrition lookup happens strictly in this table.
