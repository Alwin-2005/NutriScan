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
import ScoreRing from '../components/ScoreRing';
import { loadHistory } from '../storage';
import { COLORS, RADII } from '../theme';

export default function HomeScreen({ navigation }) {
  const [history, setHistory] = useState([]);

  useFocusEffect(
    useCallback(() => {
      loadHistory().then(setHistory);
    }, [])
  );

  const avgScore =
    history.length > 0
      ? Math.round(
          history.reduce((sum, item) => sum + (item.health_score || 0), 0) /
            history.length
        )
      : 0;

  const cleanPct =
    history.length > 0
      ? Math.round(
          (history.filter((h) => h.nova_group && h.nova_group <= 2).length /
            history.length) *
            100
        )
      : 0;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Top Bar */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <View style={styles.logoBadge}>
            <Ionicons name="leaf" size={18} color={COLORS.primary} />
          </View>
          <View>
            <Text style={styles.brandSmall}>NutriScan</Text>
            <Text style={styles.brandTitle}>Home</Text>
          </View>
        </View>
        <View style={styles.countPill}>
          <Ionicons name="barcode-outline" size={14} color={COLORS.tertiary} />
          <Text style={styles.countText}>{history.length} Scans</Text>
        </View>
      </View>

      <Text style={styles.greeting}>Welcome back 👋</Text>
      <Text style={styles.subGreeting}>
        Scan packaged snacks or Indian dishes for instant nutrition clarity.
      </Text>

      {/* Nutrition Quality Index Card */}
      <View style={styles.card}>
        <Text style={styles.overline}>AVERAGE SCAN QUALITY</Text>
        <Text style={styles.cardTitle}>Nutrition Quality Index</Text>

        <View style={styles.indexRow}>
          <ScoreRing score={avgScore} size={92} />
          <View style={styles.indexInfo}>
            <Text style={styles.statusLabel}>
              {history.length === 0
                ? 'No scans yet'
                : avgScore >= 70
                  ? '● Optimal Choices'
                  : avgScore >= 45
                    ? '● Moderate Choices'
                    : '● High-Processed Trend'}
            </Text>
            <Text style={styles.indexDesc}>
              {history.length === 0
                ? 'Scan your first snack packet to start tracking your nutrition index.'
                : `Based on ${history.length} scanned item${history.length > 1 ? 's' : ''}. ${cleanPct}% minimally processed (NOVA 1–2).`}
            </Text>
          </View>
        </View>
      </View>

      {/* AI Nutrition Lens Hero Card */}
      <View style={styles.heroCard}>
        <View style={styles.heroBadge}>
          <Text style={styles.heroBadgeText}>AI NUTRITION LENS</Text>
        </View>
        <Text style={styles.heroTitle}>Instant Food Analysis</Text>
        <Text style={styles.heroDesc}>
          Identify hidden sugars, sodium, additives, and NOVA processing levels.
        </Text>

        <View style={styles.modeRow}>
          <View style={styles.modePillActive}>
            <Ionicons name="barcode-outline" size={14} color={COLORS.primary} />
            <Text style={styles.modePillActiveText}>Barcode</Text>
          </View>
          <View style={styles.modePill}>
            <Ionicons name="restaurant-outline" size={14} color="#fff" />
            <Text style={styles.modePillText}>Dish AI Camera</Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.scanCta}
          activeOpacity={0.85}
          onPress={() => navigation.navigate('Scan')}
        >
          <Ionicons name="scan-outline" size={20} color={COLORS.primary} />
          <Text style={styles.scanCtaText}>Tap to Scan</Text>
        </TouchableOpacity>
      </View>

      {/* Recent Scans */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Scans</Text>
        {history.length > 0 && (
          <TouchableOpacity onPress={() => navigation.navigate('History')}>
            <Text style={styles.seeAll}>SEE ALL ›</Text>
          </TouchableOpacity>
        )}
      </View>

      {history.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyText}>
            Your recent scans will appear here automatically.
          </Text>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {history.slice(0, 5).map((item) => (
            <TouchableOpacity
              key={item.barcode + item.scanned_at}
              style={styles.recentCard}
              onPress={() => navigation.navigate('Result', { product: item })}
            >
              <View style={styles.recentTop}>
                <View style={styles.scoreChip}>
                  <Text style={styles.scoreChipText}>
                    {item.health_score}/100
                  </Text>
                </View>
                {item.nova_group ? (
                  <View style={styles.novaChip}>
                    <Text style={styles.novaChipText}>
                      NOVA {item.nova_group}
                    </Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.recentName} numberOfLines={2}>
                {item.product_name || 'Unknown Product'}
              </Text>
              <Text style={styles.recentBrand} numberOfLines={1}>
                {item.brands || 'Manual Entry'}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.surface },
  content: { padding: 18, paddingTop: 50, paddingBottom: 32 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primaryFixed,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandSmall: { fontSize: 11, color: COLORS.outline, fontWeight: '600' },
  brandTitle: { fontSize: 18, color: COLORS.onSurface, fontWeight: '700' },
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.tertiaryFixed,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
  },
  countText: { fontSize: 12, fontWeight: '700', color: COLORS.onTertiaryFixed },
  greeting: { fontSize: 26, fontWeight: '800', color: COLORS.onSurface },
  subGreeting: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    marginTop: 4,
    marginBottom: 18,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  overline: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.outline,
    letterSpacing: 0.8,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.onSurface,
    marginTop: 2,
    marginBottom: 14,
  },
  indexRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  indexInfo: { flex: 1 },
  statusLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 4,
  },
  indexDesc: { fontSize: 13, color: COLORS.onSurfaceVariant, lineHeight: 18 },
  heroCard: {
    backgroundColor: COLORS.primary,
    borderRadius: RADII.md,
    padding: 18,
    marginBottom: 22,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
    marginBottom: 10,
  },
  heroBadgeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  heroTitle: { color: '#fff', fontSize: 22, fontWeight: '800' },
  heroDesc: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 13,
    marginTop: 4,
    marginBottom: 14,
  },
  modeRow: { flexDirection: 'row', gap: 8, marginBottom: 16 },
  modePillActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
  },
  modePillActiveText: { color: COLORS.primary, fontSize: 12, fontWeight: '700' },
  modePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
  },
  modePillText: { color: '#fff', fontSize: 12, fontWeight: '600' },
  scanCta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#fff',
    borderRadius: RADII.sm,
    paddingVertical: 13,
  },
  scanCtaText: { color: COLORS.primary, fontSize: 16, fontWeight: '700' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: COLORS.onSurface },
  seeAll: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  emptyCard: {
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADII.md,
    padding: 20,
    alignItems: 'center',
  },
  emptyText: { fontSize: 13, color: COLORS.outline },
  recentCard: {
    width: 175,
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 14,
    marginRight: 12,
    elevation: 2,
  },
  recentTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  scoreChip: {
    backgroundColor: COLORS.primaryFixed,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.full,
  },
  scoreChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.onPrimaryFixed,
  },
  novaChip: {
    backgroundColor: COLORS.surfaceLow,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.full,
  },
  novaChipText: { fontSize: 11, fontWeight: '600', color: COLORS.onSurface },
  recentName: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface },
  recentBrand: { fontSize: 12, color: COLORS.outline, marginTop: 4 },
});
