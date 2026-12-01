import { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  ALLERGEN_OPTIONS,
  BLACKLIST_OPTIONS,
  loadProfile,
  saveProfile,
} from '../storage';
import { COLORS, RADII } from '../theme';

export default function AllergiesScreen({ navigation }) {
  const [allergens, setAllergens] = useState([]);
  const [blacklist, setBlacklist] = useState({});

  useEffect(() => {
    loadProfile().then((p) => {
      setAllergens(p.allergens || []);
      setBlacklist(p.blacklist || {});
    });
  }, []);

  const toggleAllergen = (id) => {
    setAllergens((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleBlacklist = (id) => {
    setBlacklist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSave = async () => {
    const current = await loadProfile();
    await saveProfile({ ...current, allergens, blacklist });
    navigation.goBack();
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Allergies & Ingredient Rules</Text>
      <Text style={styles.subtitle}>
        NutriScan will automatically flag matching ingredients in red on scan results.
      </Text>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Strict Allergens</Text>
        <Text style={styles.flaggedBadge}>{allergens.length} FLAGGED</Text>
      </View>

      <View style={styles.chipGrid}>
        {ALLERGEN_OPTIONS.map((item) => {
          const active = allergens.includes(item.id);
          return (
            <TouchableOpacity
              key={item.id}
              style={[styles.chip, active && styles.chipActive]}
              onPress={() => toggleAllergen(item.id)}
            >
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {active ? `✕ ${item.label}` : `+ ${item.label}`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.sectionTitle, { marginTop: 22, marginBottom: 10 }]}>
        Ingredient Blacklist
      </Text>

      {BLACKLIST_OPTIONS.map((item) => (
        <View key={item.id} style={styles.toggleCard}>
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text style={styles.toggleTitle}>{item.title}</Text>
            <Text style={styles.toggleSub}>{item.subtitle}</Text>
          </View>
          <Switch
            value={!!blacklist[item.id]}
            onValueChange={() => toggleBlacklist(item.id)}
            trackColor={{ false: COLORS.surfaceHigh, true: COLORS.primary }}
            thumbColor="#fff"
          />
        </View>
      ))}

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>Save Preferences</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.surface },
  content: { padding: 18, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.onSurface },
  subtitle: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    marginTop: 6,
    marginBottom: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', color: COLORS.onSurface },
  flaggedBadge: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.onErrorContainer,
    backgroundColor: COLORS.errorContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
  },
  chipGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.full,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  chipActive: {
    backgroundColor: COLORS.errorContainer,
    borderColor: COLORS.error,
  },
  chipText: { fontSize: 13, fontWeight: '600', color: COLORS.onSurface },
  chipTextActive: { color: COLORS.onErrorContainer, fontWeight: '700' },
  toggleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 14,
    marginBottom: 10,
    elevation: 1,
  },
  toggleTitle: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface },
  toggleSub: { fontSize: 12, color: COLORS.outline, marginTop: 2 },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: RADII.full,
    alignItems: 'center',
    marginTop: 18,
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
