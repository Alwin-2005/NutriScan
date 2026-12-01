import { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HEALTH_GOALS, loadProfile, saveProfile } from '../storage';
import { COLORS, RADII } from '../theme';

export default function HealthGoalsScreen({ navigation }) {
  const [selected, setSelected] = useState('clean');

  useEffect(() => {
    loadProfile().then((p) => setSelected(p.goal || 'clean'));
  }, []);

  const handleSave = async () => {
    const current = await loadProfile();
    await saveProfile({ ...current, goal: selected });
    navigation.goBack();
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>What's your primary health goal?</Text>
      <Text style={styles.subtitle}>
        NutriScan adjusts your 0–100 score weights based on this goal.
      </Text>

      {HEALTH_GOALS.map((goal) => {
        const active = selected === goal.id;
        return (
          <TouchableOpacity
            key={goal.id}
            style={[styles.goalCard, active && styles.goalCardActive]}
            onPress={() => setSelected(goal.id)}
          >
            <View style={[styles.iconWrap, active && styles.iconWrapActive]}>
              <Ionicons
                name={goal.icon}
                size={22}
                color={active ? '#fff' : COLORS.onSurfaceVariant}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.goalTitle}>{goal.title}</Text>
              <Text style={styles.goalSub}>{goal.subtitle}</Text>
            </View>
            {active && (
              <Ionicons name="checkmark-circle" size={24} color={COLORS.primary} />
            )}
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>Save Health Goal</Text>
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
  goalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    elevation: 1,
  },
  goalCardActive: {
    backgroundColor: '#e8f8f0',
    borderColor: COLORS.primary,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.surfaceLow,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconWrapActive: { backgroundColor: COLORS.primary },
  goalTitle: { fontSize: 16, fontWeight: '700', color: COLORS.onSurface },
  goalSub: { fontSize: 13, color: COLORS.onSurfaceVariant, marginTop: 2 },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: RADII.full,
    alignItems: 'center',
    marginTop: 10,
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
