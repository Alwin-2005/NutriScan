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
import {
  ALLERGEN_OPTIONS,
  BLACKLIST_OPTIONS,
  DEFAULT_PROFILE,
  HEALTH_GOALS,
  loadAuth,
  loadHistory,
  loadProfile,
  signOut,
} from '../storage';
import { COLORS, RADII } from '../theme';

export default function ProfileScreen({ navigation }) {
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [history, setHistory] = useState([]);
  const [auth, setAuth] = useState({ signedIn: false, name: '', email: '' });

  useFocusEffect(
    useCallback(() => {
      loadProfile().then(setProfile);
      loadHistory().then(setHistory);
      loadAuth().then(setAuth);
    }, [])
  );

  const activeGoal =
    HEALTH_GOALS.find((g) => g.id === profile.goal) || HEALTH_GOALS[3];

  const activeAllergens = ALLERGEN_OPTIONS.filter((a) =>
    (profile.allergens || []).includes(a.id)
  );

  const activeBlacklist = BLACKLIST_OPTIONS.filter(
    (b) => profile.blacklist?.[b.id]
  );

  const cleanCount = history.filter(
    (h) => h.nova_group && h.nova_group <= 2
  ).length;
  const cleanPct =
    history.length > 0 ? Math.round((cleanCount / history.length) * 100) : 0;

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={26} color={COLORS.primary} />
        </View>
        <View>
          <Text style={styles.brandSmall}>
            {auth.signedIn && auth.email ? auth.email : 'NutriScan'}
          </Text>
          <Text style={styles.title}>
            {auth.signedIn && auth.name ? auth.name : 'Health Profile'}
          </Text>
        </View>
      </View>

      {/* Health Profile Summary */}
      <View style={styles.card}>
        <View style={styles.cardTop}>
          <Text style={styles.sectionTitle}>Health Profile Summary</Text>
          <TouchableOpacity onPress={() => navigation.navigate('HealthGoals')}>
            <Text style={styles.link}>Customize ›</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.goalBanner}>
          <View style={styles.goalIcon}>
            <Ionicons name={activeGoal.icon} size={20} color="#fff" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.overline}>PRIMARY TARGET</Text>
            <Text style={styles.goalTitle}>{activeGoal.title}</Text>
            <Text style={styles.goalSub}>{activeGoal.subtitle}</Text>
          </View>
        </View>

        <View style={styles.allergenHeader}>
          <Text style={styles.overline}>ACTIVE STRICT ALLERGENS</Text>
          <Text style={styles.activeCount}>
            {activeAllergens.length} ACTIVE
          </Text>
        </View>

        {activeAllergens.length === 0 ? (
          <Text style={styles.noneText}>No allergens selected yet.</Text>
        ) : (
          <View style={styles.chipRow}>
            {activeAllergens.map((a) => (
              <View key={a.id} style={styles.allergenChip}>
                <Text style={styles.allergenText}>✕ {a.label}</Text>
              </View>
            ))}
          </View>
        )}

        <Text style={[styles.overline, { marginTop: 14 }]}>
          INGREDIENT BLACKLIST
        </Text>
        <Text style={styles.blacklistSummary}>
          {activeBlacklist.length === 0
            ? 'No ingredient blacklist rules enabled.'
            : activeBlacklist.map((b) => b.title).join(' · ')}
        </Text>
      </View>

      {/* Real Scan Pulse */}
      <View style={styles.statsRow}>
        <View style={styles.statBox}>
          <Text style={styles.statNum}>{history.length}</Text>
          <Text style={styles.statLabel}>TOTAL SCANS</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statNum, { color: COLORS.primary }]}>
            {cleanPct}%
          </Text>
          <Text style={styles.statLabel}>CLEAN RATE</Text>
        </View>
        <View style={styles.statBox}>
          <Text style={[styles.statNum, { color: COLORS.tertiary }]}>
            {activeAllergens.length + activeBlacklist.length}
          </Text>
          <Text style={styles.statLabel}>RULES ACTIVE</Text>
        </View>
      </View>

      {/* Preferences & Tools */}
      <Text style={styles.groupTitle}>Preferences</Text>

      <TouchableOpacity
        style={styles.menuRow}
        onPress={() => navigation.navigate('HealthGoals')}
      >
        <View style={styles.menuIcon}>
          <Ionicons name="flag-outline" size={20} color={COLORS.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.menuTitle}>Primary Health Goal</Text>
          <Text style={styles.menuSub}>{activeGoal.title}</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={COLORS.outline} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.menuRow}
        onPress={() => navigation.navigate('Allergies')}
      >
        <View style={styles.menuIcon}>
          <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.menuTitle}>Allergies & Ingredient Blacklist</Text>
          <Text style={styles.menuSub}>
            Manage allergen alerts, palm oil, sweeteners & sugar rules
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={COLORS.outline} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.menuRow}
        onPress={() => navigation.navigate('GroceryList')}
      >
        <View style={styles.menuIcon}>
          <Ionicons name="cart-outline" size={20} color={COLORS.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.menuTitle}>Smart Grocery List</Text>
          <Text style={styles.menuSub}>View & check off saved clean snacks</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={COLORS.outline} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.menuRow}
        onPress={() => navigation.navigate('Settings')}
      >
        <View style={styles.menuIcon}>
          <Ionicons name="settings-outline" size={20} color={COLORS.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.menuTitle}>App Settings & Privacy</Text>
          <Text style={styles.menuSub}>Scanner haptics, cache & local data</Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={COLORS.outline} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.signOutBtn}
        onPress={async () => {
          await signOut();
          navigation.reset({ index: 0, routes: [{ name: 'Welcome' }] });
        }}
      >
        <Ionicons name="log-out-outline" size={18} color={COLORS.error} />
        <Text style={styles.signOutText}>
          {auth.signedIn ? 'Sign Out of NutriScan' : 'Open Welcome / Sign In'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.surface },
  content: { padding: 18, paddingTop: 50, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 18 },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.primaryFixed,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandSmall: { fontSize: 11, fontWeight: '600', color: COLORS.outline },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.onSurface },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.onSurface },
  link: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  goalBanner: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADII.md,
    padding: 12,
    marginBottom: 14,
    alignItems: 'center',
  },
  goalIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  overline: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.outline,
    letterSpacing: 0.7,
  },
  goalTitle: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface, marginTop: 2 },
  goalSub: { fontSize: 12, color: COLORS.onSurfaceVariant, marginTop: 2 },
  allergenHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  activeCount: { fontSize: 11, fontWeight: '800', color: COLORS.error },
  noneText: { fontSize: 13, color: COLORS.outline },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  allergenChip: {
    backgroundColor: COLORS.errorContainer,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.full,
  },
  allergenText: { fontSize: 12, fontWeight: '700', color: COLORS.onErrorContainer },
  blacklistSummary: {
    fontSize: 13,
    color: COLORS.onSurface,
    fontWeight: '600',
    marginTop: 4,
  },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  statBox: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 14,
    alignItems: 'center',
    elevation: 1,
  },
  statNum: { fontSize: 22, fontWeight: '800', color: COLORS.onSurface },
  statLabel: { fontSize: 10, fontWeight: '700', color: COLORS.outline, marginTop: 4 },
  groupTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.onSurface,
    marginBottom: 10,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 14,
    marginBottom: 10,
    elevation: 1,
  },
  menuIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: COLORS.surfaceLow,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuTitle: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface },
  menuSub: { fontSize: 12, color: COLORS.outline, marginTop: 2 },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 14,
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.errorContainer,
  },
  signOutText: { fontSize: 14, fontWeight: '700', color: COLORS.error },
});
