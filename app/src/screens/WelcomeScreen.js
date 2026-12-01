import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ScoreRing from '../components/ScoreRing';
import { COLORS, RADII } from '../theme';

export default function WelcomeScreen({ navigation }) {
  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <View style={styles.logoBox}>
            <Ionicons name="leaf" size={20} color="#fff" />
          </View>
          <Text style={styles.brand}>NutriScan</Text>
        </View>
        <View style={styles.stepPill}>
          <Text style={styles.stepText}>Step 1 of 4</Text>
        </View>
      </View>

      {/* Preview Card */}
      <View style={styles.previewCard}>
        <View style={styles.previewInner}>
          <ScoreRing score={89} size={74} strokeWidth={7} />
          <View style={{ flex: 1 }}>
            <View style={styles.gradePill}>
              <Text style={styles.gradeText}>A-Grade</Text>
            </View>
            <Text style={styles.previewTitle}>89/100</Text>
            <Text style={styles.previewSub}>Clean & Whole Ingredients</Text>
          </View>
          <Ionicons name="checkmark-circle" size={28} color={COLORS.primary} />
        </View>
      </View>

      <Text style={styles.headline}>Know What You Eat in Seconds</Text>
      <Text style={styles.desc}>
        Scan barcodes or snap Indian dishes for instant nutrition scores,
        additive alerts, and cleaner swaps.
      </Text>

      <View style={styles.pillsCol}>
        <View style={[styles.featurePill, { backgroundColor: COLORS.primaryFixed }]}>
          <Ionicons name="scan-outline" size={18} color={COLORS.onPrimaryFixed} />
          <Text style={[styles.pillText, { color: COLORS.onPrimaryFixed }]}>
            Dual Barcode & Dish AI
          </Text>
        </View>
        <View style={[styles.featurePill, { backgroundColor: COLORS.secondaryFixed }]}>
          <Ionicons name="trending-up-outline" size={18} color={COLORS.onSecondaryFixed} />
          <Text style={[styles.pillText, { color: COLORS.onSecondaryFixed }]}>
            Personalized Health Score
          </Text>
        </View>
        <View style={[styles.featurePill, { backgroundColor: COLORS.tertiaryFixed }]}>
          <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.onTertiaryFixed} />
          <Text style={[styles.pillText, { color: COLORS.onTertiaryFixed }]}>
            Allergen & Additive Alerts
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={styles.ctaBtn}
        onPress={() => navigation.navigate('CreateAccount')}
      >
        <Text style={styles.ctaText}>Get Started →</Text>
      </TouchableOpacity>

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>Already have an account? </Text>
        <TouchableOpacity onPress={() => navigation.navigate('SignIn')}>
          <Text style={styles.footerLink}>Sign In</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.surface },
  content: { padding: 22, paddingTop: 56, paddingBottom: 32 },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logoBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brand: { fontSize: 20, fontWeight: '800', color: COLORS.onSurface },
  stepPill: {
    backgroundColor: COLORS.surfaceLow,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADII.full,
  },
  stepText: { fontSize: 12, fontWeight: '600', color: COLORS.onSurfaceVariant },
  previewCard: {
    backgroundColor: COLORS.surfaceContainer,
    borderRadius: RADII.lg,
    padding: 18,
    marginBottom: 24,
  },
  previewInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 14,
    elevation: 2,
  },
  gradePill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primary,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADII.full,
    marginBottom: 4,
  },
  gradeText: { color: '#fff', fontSize: 10, fontWeight: '700' },
  previewTitle: { fontSize: 18, fontWeight: '800', color: COLORS.onSurface },
  previewSub: { fontSize: 12, color: COLORS.outline },
  headline: { fontSize: 30, fontWeight: '800', color: COLORS.onSurface, lineHeight: 36 },
  desc: {
    fontSize: 15,
    color: COLORS.onSurfaceVariant,
    marginTop: 10,
    marginBottom: 20,
    lineHeight: 22,
  },
  pillsCol: { gap: 10, marginBottom: 26 },
  featurePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.full,
  },
  pillText: { fontSize: 13, fontWeight: '700' },
  ctaBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 16,
    borderRadius: RADII.full,
    alignItems: 'center',
  },
  ctaText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 18,
  },
  footerText: { fontSize: 14, color: COLORS.onSurfaceVariant },
  footerLink: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
});
