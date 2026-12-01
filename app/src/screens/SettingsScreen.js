import { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  clearHistory,
  DEFAULT_SETTINGS,
  loadHistory,
  loadSettings,
  saveSettings,
} from '../storage';
import { COLORS, RADII } from '../theme';

export default function SettingsScreen() {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  useEffect(() => {
    loadSettings().then(setSettings);
  }, []);

  const toggle = async (key) => {
    const next = { ...settings, [key]: !settings[key] };
    setSettings(next);
    await saveSettings(next);
  };

  const handleExport = async () => {
    const history = await loadHistory();
    Alert.alert(
      'Export Ready',
      `Your local scan log contains ${history.length} item(s).`
    );
  };

  const handleClear = () => {
    Alert.alert('Clear Scan History?', 'This removes all locally saved scans.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          await clearHistory();
          Alert.alert('Cleared', 'Local scan history removed.');
        },
      },
    ]);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.privacyBanner}>
        <Text style={styles.bannerTitle}>Your Health Data Stays Yours</Text>
        <Text style={styles.bannerSub}>
          Dietary rules, allergen alerts, and scan history are stored locally on
          your device.
        </Text>
      </View>

      <Text style={styles.groupLabel}>CAMERA & SCANNER</Text>
      <View style={styles.card}>
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Haptic Feedback on Scan</Text>
            <Text style={styles.rowSub}>Vibrate when a barcode is detected</Text>
          </View>
          <Switch
            value={settings.hapticScan}
            onValueChange={() => toggle('hapticScan')}
            trackColor={{ false: COLORS.surfaceHigh, true: COLORS.primary }}
            thumbColor="#fff"
          />
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Sound Confirmation</Text>
            <Text style={styles.rowSub}>Play chime upon health score calculation</Text>
          </View>
          <Switch
            value={settings.soundConfirm}
            onValueChange={() => toggle('soundConfirm')}
            trackColor={{ false: COLORS.surfaceHigh, true: COLORS.primary }}
            thumbColor="#fff"
          />
        </View>

        <View style={[styles.row, { borderBottomWidth: 0 }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.rowTitle}>Automatic Barcode Detection</Text>
            <Text style={styles.rowSub}>Scan continuously without shutter tap</Text>
          </View>
          <Switch
            value={settings.autoScan}
            onValueChange={() => toggle('autoScan')}
            trackColor={{ false: COLORS.surfaceHigh, true: COLORS.primary }}
            thumbColor="#fff"
          />
        </View>
      </View>

      <Text style={styles.groupLabel}>DATA & PRIVACY</Text>
      <TouchableOpacity style={styles.actionRow} onPress={handleExport}>
        <Text style={styles.actionText}>Export Scan History Summary</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.actionRow, styles.dangerRow]}
        onPress={handleClear}
      >
        <Text style={styles.dangerText}>Clear All Local Scan History</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.surface },
  content: { padding: 18, paddingBottom: 32 },
  privacyBanner: {
    backgroundColor: '#e8f8f0',
    borderRadius: RADII.md,
    padding: 16,
    marginBottom: 18,
  },
  bannerTitle: { fontSize: 17, fontWeight: '800', color: COLORS.onSurface },
  bannerSub: { fontSize: 13, color: COLORS.onSurfaceVariant, marginTop: 4, lineHeight: 19 },
  groupLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.outline,
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    paddingHorizontal: 14,
    marginBottom: 18,
    elevation: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLow,
  },
  rowTitle: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface },
  rowSub: { fontSize: 12, color: COLORS.outline, marginTop: 2 },
  actionRow: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 15,
    marginBottom: 10,
    elevation: 1,
  },
  actionText: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface },
  dangerRow: { backgroundColor: COLORS.errorContainer },
  dangerText: { fontSize: 15, fontWeight: '700', color: COLORS.onErrorContainer },
});
