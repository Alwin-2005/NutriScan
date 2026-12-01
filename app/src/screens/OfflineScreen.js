import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII } from '../theme';

export default function OfflineScreen({ route, navigation }) {
  const { barcode = '', errorMessage = '' } = route.params || {};

  return (
    <View style={styles.screen}>
      <View style={styles.card}>
        <View style={styles.iconCircle}>
          <Ionicons name="cloud-offline-outline" size={38} color={COLORS.primary} />
        </View>

        <Text style={styles.title}>Backend Unreachable</Text>
        <Text style={styles.desc}>
          Your phone couldn't reach the NutriScan FastAPI server. Make sure:
        </Text>

        <View style={styles.tipsBox}>
          <Text style={styles.tip}>• Laptop & phone are on the same Wi-Fi</Text>
          <Text style={styles.tip}>• Uvicorn is running with --host 0.0.0.0</Text>
          <Text style={styles.tip}>• API_BASE in src/config.js matches your IP</Text>
        </View>

        {errorMessage ? (
          <Text style={styles.errDetail}>{errorMessage}</Text>
        ) : null}
      </View>

      <TouchableOpacity
        style={styles.primaryBtn}
        onPress={() => navigation.goBack()}
      >
        <Ionicons name="refresh" size={18} color="#fff" />
        <Text style={styles.primaryText}>Retry Scan</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.secondaryBtn}
        onPress={() =>
          navigation.replace('NotFound', {
            barcode,
            reason: 'Offline manual entry',
          })
        }
      >
        <Text style={styles.secondaryText}>Enter Nutrition Manually</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.surface,
    padding: 20,
    justifyContent: 'center',
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 22,
    alignItems: 'center',
    marginBottom: 18,
    elevation: 2,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.surfaceLow,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.onSurface },
  desc: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 14,
  },
  tipsBox: {
    alignSelf: 'stretch',
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADII.sm,
    padding: 12,
    gap: 5,
  },
  tip: { fontSize: 12, color: COLORS.onSurface, fontWeight: '500' },
  errDetail: { fontSize: 11, color: COLORS.error, marginTop: 10 },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: RADII.full,
    marginBottom: 10,
  },
  primaryText: { color: '#fff', fontSize: 15, fontWeight: '700' },
  secondaryBtn: {
    alignItems: 'center',
    paddingVertical: 14,
    borderRadius: RADII.full,
    backgroundColor: COLORS.surfaceContainer,
  },
  secondaryText: { color: COLORS.onSurface, fontSize: 15, fontWeight: '700' },
});
