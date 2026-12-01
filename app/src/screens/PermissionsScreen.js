import { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII } from '../theme';

export default function PermissionsScreen({ navigation }) {
  const [permission, requestPermission] = useCameraPermissions();
  const [insights, setInsights] = useState(true);
  const [alerts, setAlerts] = useState(false);

  const cameraGranted = !!permission?.granted;

  const handleFinish = () => {
    navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.pill}>
        <Text style={styles.pillText}>FINAL STEP</Text>
      </View>

      <Text style={styles.title}>Enable smart scanning & alerts</Text>
      <Text style={styles.subtitle}>
        Grant access so NutriScan can scan barcodes and keep your nutrition goals on track.
      </Text>

      <View style={styles.rowCard}>
        <View style={[styles.iconBox, { backgroundColor: COLORS.primaryFixed }]}>
          <Ionicons name="camera-outline" size={22} color={COLORS.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.rowTitle}>Camera Access (Required)</Text>
          <Text style={styles.rowSub}>
            For instant barcode scanning and Dish AI
          </Text>
        </View>
        <Switch
          value={cameraGranted}
          onValueChange={() => {
            if (!cameraGranted) requestPermission();
          }}
          trackColor={{ false: COLORS.surfaceHigh, true: COLORS.primary }}
          thumbColor="#fff"
        />
      </View>

      <View style={styles.rowCard}>
        <View style={[styles.iconBox, { backgroundColor: COLORS.secondaryFixed }]}>
          <Ionicons name="heart-outline" size={22} color={COLORS.secondary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.rowTitle}>Nutrition Insights</Text>
          <Text style={styles.rowSub}>Track daily macros & clean food rate</Text>
        </View>
        <Switch
          value={insights}
          onValueChange={setInsights}
          trackColor={{ false: COLORS.surfaceHigh, true: COLORS.primary }}
          thumbColor="#fff"
        />
      </View>

      <View style={styles.rowCard}>
        <View style={[styles.iconBox, { backgroundColor: COLORS.tertiaryFixed }]}>
          <Ionicons name="notifications-outline" size={22} color={COLORS.tertiary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.rowTitle}>Smart Sodium & Sugar Alerts</Text>
          <Text style={styles.rowSub}>Optional healthier swap reminders</Text>
        </View>
        <Switch
          value={alerts}
          onValueChange={setAlerts}
          trackColor={{ false: COLORS.surfaceHigh, true: COLORS.primary }}
          thumbColor="#fff"
        />
      </View>

      <TouchableOpacity style={styles.primaryBtn} onPress={handleFinish}>
        <Text style={styles.primaryText}>Complete Setup & Start Scanning →</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.laterBtn} onPress={handleFinish}>
        <Text style={styles.laterText}>Maybe Later</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.surface },
  content: { padding: 20, paddingBottom: 32 },
  pill: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primaryFixed,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: RADII.full,
    marginBottom: 12,
  },
  pillText: { fontSize: 11, fontWeight: '800', color: COLORS.onPrimaryFixed },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.onSurface },
  subtitle: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    marginTop: 6,
    marginBottom: 20,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 14,
    marginBottom: 12,
    elevation: 1,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowTitle: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface },
  rowSub: { fontSize: 12, color: COLORS.outline, marginTop: 2 },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: RADII.full,
    alignItems: 'center',
    marginTop: 18,
  },
  primaryText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  laterBtn: { alignItems: 'center', marginTop: 14 },
  laterText: { fontSize: 14, color: COLORS.outline, fontWeight: '600' },
});
