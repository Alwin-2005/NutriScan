import { useCallback, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { NUTRIENT_FIELDS } from '../config';
import {
  computeHealthScore,
  DEFAULT_PROFILE,
  loadHistory,
  loadProfile,
} from '../storage';
import { COLORS, RADII } from '../theme';

export default function CompareScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [idxA, setIdxA] = useState(0);
  const [idxB, setIdxB] = useState(1);

  useFocusEffect(
    useCallback(() => {
      loadHistory().then((list) => {
        setItems(list);
        if (list.length >= 2) {
          setIdxA((prev) => (prev < list.length ? prev : 0));
          setIdxB((prev) => (prev < list.length ? prev : 1));
        }
      });
      loadProfile().then(setProfile);
    }, [])
  );

  if (items.length < 2) {
    return (
      <View style={styles.emptyWrap}>
        <Ionicons name="git-compare-outline" size={48} color={COLORS.primary} />
        <Text style={styles.emptyTitle}>Need at least 2 scans to compare</Text>
        <Text style={styles.emptyDesc}>
          Scan (or manually enter) two snacks and compare their nutrition, sugar,
          and NOVA processing side by side.
        </Text>
        <TouchableOpacity
          style={styles.ctaBtn}
          onPress={() => navigation.navigate('Scan')}
        >
          <Text style={styles.ctaText}>Go to Scanner</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const itemA = items[idxA];
  const itemB = items[idxB];
  const scoreA = computeHealthScore(itemA, profile);
  const scoreB = computeHealthScore(itemB, profile);
  const aWins = scoreA >= scoreB;

  const cycleIndex = (current, other) => {
    let next = (current + 1) % items.length;
    if (next === other && items.length > 2) {
      next = (next + 1) % items.length;
    }
    return next;
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.overline}>SIDE-BY-SIDE COMPARISON</Text>
      <Text style={styles.title}>Compare Snacks</Text>

      {/* Two Summary Cards */}
      <View style={styles.cardsRow}>
        {[
          { item: itemA, score: scoreA, wins: aWins, idx: idxA, isA: true },
          { item: itemB, score: scoreB, wins: !aWins, idx: idxB, isA: false },
        ].map(({ item, score, wins, isA }) => (
          <View
            key={isA ? 'A' : 'B'}
            style={[styles.compareCard, wins && styles.winnerCard]}
          >
            <View style={styles.cardTop}>
              <Text style={[styles.tag, wins && styles.winnerTag]}>
                {wins ? '✓ BETTER FIT' : 'OPTION'}
              </Text>
              <TouchableOpacity
                onPress={() =>
                  isA
                    ? setIdxA(cycleIndex(idxA, idxB))
                    : setIdxB(cycleIndex(idxB, idxA))
                }
              >
                <Text style={styles.swapLink}>Swap ↻</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.itemName} numberOfLines={2}>
              {item.product_name || 'Unknown'}
            </Text>
            <Text style={styles.itemBrand} numberOfLines={1}>
              {item.brands || 'Manual Entry'}
            </Text>

            <View style={styles.scoreLine}>
              <Text
                style={[
                  styles.bigScore,
                  { color: score >= 70 ? COLORS.primary : score >= 45 ? COLORS.secondary : COLORS.error },
                ]}
              >
                {score}
              </Text>
              <Text style={styles.outOf}>/100</Text>
            </View>

            <Text style={styles.novaLine}>
              {item.nova_group ? `NOVA ${item.nova_group}` : 'NOVA —'}
            </Text>
          </View>
        ))}
      </View>

      {/* Nutrient Comparison Table */}
      <View style={styles.tableCard}>
        <Text style={styles.sectionTitle}>Per 100 g Breakdown</Text>
        {NUTRIENT_FIELDS.map(({ key, label, unit }) => {
          const vA = itemA.nutriments_per_100g?.[key];
          const vB = itemB.nutriments_per_100g?.[key];
          return (
            <View key={key} style={styles.tableRow}>
              <Text style={styles.valCell}>
                {vA !== null && vA !== undefined ? `${vA} ${unit}` : '—'}
              </Text>
              <Text style={styles.labelCell}>{label}</Text>
              <Text style={styles.valCell}>
                {vB !== null && vB !== undefined ? `${vB} ${unit}` : '—'}
              </Text>
            </View>
          );
        })}
      </View>

      {/* Summary Insight */}
      <View style={styles.insightCard}>
        <Ionicons name="bulb-outline" size={20} color={COLORS.primary} />
        <Text style={styles.insightText}>
          <Text style={{ fontWeight: '800' }}>
            {aWins ? itemA.product_name : itemB.product_name}
          </Text>{' '}
          scores{' '}
          <Text style={{ fontWeight: '800' }}>{Math.abs(scoreA - scoreB)} pts</Text>{' '}
          higher for your current health goal.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.surface },
  content: { padding: 18, paddingTop: 50, paddingBottom: 32 },
  emptyWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
    backgroundColor: COLORS.surface,
  },
  emptyTitle: { fontSize: 19, fontWeight: '800', color: COLORS.onSurface, marginTop: 14 },
  emptyDesc: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
    lineHeight: 19,
  },
  ctaBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: RADII.full,
  },
  ctaText: { color: '#fff', fontWeight: '700', fontSize: 14 },
  overline: { fontSize: 11, fontWeight: '700', color: COLORS.primary, letterSpacing: 0.7 },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.onSurface, marginBottom: 14 },
  cardsRow: { flexDirection: 'row', gap: 10, marginBottom: 14 },
  compareCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    elevation: 2,
  },
  winnerCard: { borderColor: COLORS.primary, backgroundColor: '#f3fcf7' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  tag: { fontSize: 10, fontWeight: '800', color: COLORS.outline },
  winnerTag: { color: COLORS.primary },
  swapLink: { fontSize: 11, fontWeight: '700', color: COLORS.secondary },
  itemName: { fontSize: 14, fontWeight: '700', color: COLORS.onSurface, minHeight: 36 },
  itemBrand: { fontSize: 11, color: COLORS.outline, marginTop: 2 },
  scoreLine: { flexDirection: 'row', alignItems: 'baseline', marginTop: 10 },
  bigScore: { fontSize: 28, fontWeight: '800' },
  outOf: { fontSize: 12, color: COLORS.outline, marginLeft: 2 },
  novaLine: { fontSize: 11, fontWeight: '700', color: COLORS.tertiary, marginTop: 4 },
  tableCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface, marginBottom: 10 },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLow,
  },
  valCell: { width: 82, fontSize: 13, fontWeight: '700', color: COLORS.onSurface, textAlign: 'center' },
  labelCell: { flex: 1, fontSize: 12, color: COLORS.outline, textAlign: 'center' },
  insightCard: {
    flexDirection: 'row',
    gap: 10,
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADII.md,
    padding: 14,
    alignItems: 'center',
  },
  insightText: { flex: 1, fontSize: 13, color: COLORS.onSurface, lineHeight: 18 },
});
