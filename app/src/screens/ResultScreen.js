import { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import ScoreRing from '../components/ScoreRing';
import { NUTRIENT_FIELDS } from '../config';
import {
  addToGroceryList,
  computeHealthScore,
  DEFAULT_PROFILE,
  findIngredientAlerts,
  loadFavorites,
  loadProfile,
  toggleFavorite,
} from '../storage';
import { COLORS, RADII } from '../theme';

const NUTRI_GRADES = ['A', 'B', 'C', 'D', 'E'];

function buildHighlights(product) {
  const n = product?.nutriments_per_100g || {};
  const list = [];

  if (n['fiber_100g'] >= 5) {
    list.push({ ok: true, text: `High Dietary Fiber (${n['fiber_100g']}g per 100g)` });
  }
  if (n['proteins_100g'] >= 8) {
    list.push({ ok: true, text: `Good Protein Source (${n['proteins_100g']}g per 100g)` });
  }
  if (n['sugars_100g'] >= 15) {
    list.push({ ok: false, text: `High Sugar (${n['sugars_100g']}g per 100g)` });
  }
  if (n['saturated-fat_100g'] >= 5) {
    list.push({ ok: false, text: `High Saturated Fat (${n['saturated-fat_100g']}g per 100g)` });
  }
  if (n['sodium_100g'] >= 0.4) {
    list.push({ ok: false, text: `Elevated Sodium (${n['sodium_100g']}g per 100g)` });
  }
  if (product?.nova_group === 4) {
    list.push({ ok: false, text: 'NOVA 4 · Ultra-processed food' });
  } else if (product?.nova_group === 1) {
    list.push({ ok: true, text: 'NOVA 1 · Minimally processed' });
  }

  return list;
}

export default function ResultScreen({ route, navigation }) {
  const product = route.params?.product;
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [favorited, setFavorited] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadProfile().then(setProfile);
      if (product?.barcode) {
        loadFavorites().then((favs) =>
          setFavorited(favs.some((f) => f.barcode === product.barcode))
        );
      }
    }, [product?.barcode])
  );

  if (!product) return null;

  const handleToggleFavorite = async () => {
    const next = await toggleFavorite(product);
    setFavorited(next);
  };

  const score = computeHealthScore(product, profile);
  const alerts = findIngredientAlerts(product, profile);
  const grade = (product.nutriscore_grade || '').toUpperCase();
  const highlights = buildHighlights(product);

  const hasMissing = NUTRIENT_FIELDS.some(({ key }) => {
    const val = product.nutriments_per_100g?.[key];
    return val === null || val === undefined;
  });

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Product Header Card */}
      <View style={styles.card}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View style={{ flex: 1, marginRight: 10 }}>
            <Text style={styles.brand}>{(product.brands || 'Manual Entry').toUpperCase()}</Text>
            <Text style={styles.name}>{product.product_name || 'Unknown Product'}</Text>
          </View>
          <TouchableOpacity onPress={handleToggleFavorite} style={{ padding: 4 }}>
            <Ionicons
              name={favorited ? 'heart' : 'heart-outline'}
              size={26}
              color={favorited ? COLORS.error : COLORS.outline}
            />
          </TouchableOpacity>
        </View>
        <View style={styles.metaRow}>
          <View style={styles.metaPill}>
            <Text style={styles.metaPillText}>{product.quantity || 'Per 100 g'}</Text>
          </View>
          <View style={styles.metaPill}>
            <Text style={styles.metaPillText}>
              {product.isManual ? 'Manual Entry' : `Barcode ${product.barcode}`}
            </Text>
          </View>
        </View>
      </View>

      {/* Dish AI Top-3 Predictions */}
      {product.dish_prediction && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Dish AI Predictions</Text>
          {product.dish_prediction.is_uncertain && (
            <View style={styles.uncertainBox}>
              <Text style={styles.uncertainText}>
                ⚠️ Low confidence — please verify the dish below
              </Text>
            </View>
          )}
          {(product.dish_prediction.top_3 || []).map((p, idx) => (
            <View key={p.dish} style={styles.nutrientRow}>
              <Text style={styles.nutrientLabel}>
                {idx + 1}. {p.dish}
              </Text>
              <Text style={styles.nutrientVal}>
                {(p.confidence * 100).toFixed(1)}%
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Allergen & Blacklist Alerts */}
      {alerts.length > 0 && (
        <View style={styles.alertCard}>
          <Text style={styles.alertTitle}>⚠️ Dietary & Allergen Warnings</Text>
          {alerts.map((a, idx) => (
            <Text key={idx} style={styles.alertItem}>
              • {a.label}
            </Text>
          ))}
        </View>
      )}

      {/* Score + Nutri-Score + NOVA */}
      <View style={styles.card}>
        <View style={styles.scoreRow}>
          <ScoreRing score={score} size={96} />
          <View style={styles.scoreInfo}>
            <View style={styles.choicePill}>
              <Text style={styles.choiceText}>
                {score >= 70
                  ? '● Good Nutritional Choice'
                  : score >= 45
                    ? '● Moderate Choice'
                    : '● Limit Consumption'}
              </Text>
            </View>
            <Text style={styles.scoreSub}>
              {hasMissing
                ? 'Some nutrition values are missing—fill them in for a more accurate score.'
                : 'Calculated from per-100g macros and NOVA processing level.'}
            </Text>
          </View>
        </View>

        <View style={styles.badgesGrid}>
          <View style={{ flex: 1 }}>
            <Text style={styles.badgeLabel}>NUTRI-SCORE</Text>
            <View style={styles.gradeStrip}>
              {NUTRI_GRADES.map((g) => (
                <View
                  key={g}
                  style={[styles.gradeDot, grade === g && styles.gradeDotActive]}
                >
                  <Text
                    style={[
                      styles.gradeText,
                      grade === g && styles.gradeTextActive,
                    ]}
                  >
                    {g}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          <View style={{ flex: 1 }}>
            <Text style={styles.badgeLabel}>PROCESSING LEVEL</Text>
            <View style={styles.novaBadge}>
              <Text style={styles.novaText}>
                {product.nova_group ? `NOVA ${product.nova_group}` : 'Unknown'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Highlights */}
      {highlights.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Analysis Highlights</Text>
          {highlights.map((h, i) => (
            <View
              key={i}
              style={[
                styles.highlightRow,
                { backgroundColor: h.ok ? '#e8f5e9' : COLORS.tertiaryFixed },
              ]}
            >
              <Ionicons
                name={h.ok ? 'checkmark-circle' : 'warning'}
                size={18}
                color={h.ok ? COLORS.primary : COLORS.tertiary}
              />
              <Text style={styles.highlightText}>{h.text}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Nutritional Breakdown */}
      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Nutritional Breakdown (per 100 g)</Text>
        {NUTRIENT_FIELDS.map(({ key, label, unit }) => {
          const val = product.nutriments_per_100g?.[key];
          const missing = val === null || val === undefined;
          return (
            <View key={key} style={styles.nutrientRow}>
              <Text style={styles.nutrientLabel}>{label}</Text>
              <Text
                style={[styles.nutrientVal, missing && styles.missingText]}
              >
                {missing ? 'MISSING' : `${val} ${unit}`}
              </Text>
            </View>
          );
        })}
      </View>

      {hasMissing && (
        <TouchableOpacity
          style={styles.primaryBtn}
          onPress={() =>
            navigation.navigate('NotFound', {
              barcode: product.barcode,
              existingProduct: product,
            })
          }
        >
          <Ionicons name="create-outline" size={18} color="#fff" />
          <Text style={styles.primaryBtnText}>Fill Missing Nutrition</Text>
        </TouchableOpacity>
      )}

      <TouchableOpacity
        style={styles.secondaryBtn}
        onPress={async () => {
          await addToGroceryList({ ...product, health_score: score });
          Alert.alert('Added', `${product.product_name || 'Item'} added to Grocery List.`);
        }}
      >
        <Text style={styles.secondaryBtnText}>+ Add to Grocery List</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.secondaryBtn, { marginTop: 10 }]}
        onPress={() => navigation.goBack()}
      >
        <Text style={styles.secondaryBtnText}>Scan Another</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.surface },
  content: { padding: 18, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
  },
  brand: { fontSize: 11, fontWeight: '700', color: COLORS.secondary, letterSpacing: 0.6 },
  name: { fontSize: 22, fontWeight: '800', color: COLORS.onSurface, marginTop: 2 },
  metaRow: { flexDirection: 'row', gap: 8, marginTop: 10, flexWrap: 'wrap' },
  metaPill: {
    backgroundColor: COLORS.surfaceLow,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
  },
  metaPillText: { fontSize: 12, fontWeight: '600', color: COLORS.onSurfaceVariant },
  scoreRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 16 },
  scoreInfo: { flex: 1 },
  choicePill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.secondaryFixed,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
    marginBottom: 6,
  },
  choiceText: { fontSize: 12, fontWeight: '700', color: COLORS.onSecondaryFixed },
  scoreSub: { fontSize: 12, color: COLORS.onSurfaceVariant, lineHeight: 17 },
  badgesGrid: { flexDirection: 'row', gap: 12 },
  badgeLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.outline,
    marginBottom: 6,
  },
  gradeStrip: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADII.full,
    padding: 4,
    justifyContent: 'space-between',
  },
  gradeDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gradeDotActive: { backgroundColor: COLORS.primary },
  gradeText: { fontSize: 11, fontWeight: '700', color: COLORS.outline },
  gradeTextActive: { color: '#fff' },
  novaBadge: {
    backgroundColor: COLORS.tertiaryFixed,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
    alignSelf: 'flex-start',
  },
  novaText: { fontSize: 12, fontWeight: '700', color: COLORS.onTertiaryFixed },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.onSurface,
    marginBottom: 10,
  },
  highlightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: RADII.sm,
    marginBottom: 8,
  },
  highlightText: { fontSize: 13, fontWeight: '600', color: COLORS.onSurface, flex: 1 },
  nutrientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLow,
  },
  nutrientLabel: { fontSize: 14, color: COLORS.onSurfaceVariant },
  nutrientVal: { fontSize: 14, fontWeight: '700', color: COLORS.onSurface },
  missingText: { color: COLORS.error },
  alertCard: {
    backgroundColor: COLORS.errorContainer,
    borderRadius: RADII.md,
    padding: 14,
    marginBottom: 14,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.error,
  },
  alertTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.onErrorContainer,
    marginBottom: 4,
  },
  alertItem: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.onErrorContainer,
    marginTop: 2,
  },
  uncertainBox: {
    backgroundColor: COLORS.tertiaryFixed,
    padding: 8,
    borderRadius: RADII.sm,
    marginBottom: 8,
  },
  uncertainText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.onTertiaryFixed,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: RADII.md,
    marginBottom: 10,
  },
  primaryBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  secondaryBtn: {
    alignItems: 'center',
    paddingVertical: 13,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surfaceContainer,
  },
  secondaryBtnText: { color: COLORS.onSurface, fontSize: 15, fontWeight: '700' },
});
