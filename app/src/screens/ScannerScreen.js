import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { API_BASE } from '../config';
import { OFFLINE_PRODUCTS } from '../offlineProducts';
import { saveScanToHistory } from '../storage';
import { COLORS, RADII } from '../theme';

export default function ScannerScreen({ navigation }) {
  const isFocused = useIsFocused();
  const cameraRef = useRef(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState('barcode'); // 'barcode' | 'dish'
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      setBusy(false);
    }, [])
  );

  const handleBarcodeScanned = async ({ data }) => {
    if (busy || mode !== 'barcode') return;
    setBusy(true);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3500);

    try {
      const response = await fetch(`${API_BASE}/scan/barcode/${data}`, {
        signal: controller.signal,
      });
      clearTimeout(timer);
      const json = await response.json();

      if (!response.ok) {
        navigation.navigate('NotFound', {
          barcode: data,
          reason: json.detail || `Error ${response.status}`,
        });
      } else {
        const saved = await saveScanToHistory(json);
        navigation.navigate('Result', { product: saved });
      }
    } catch (err) {
      clearTimeout(timer);
      const cached = OFFLINE_PRODUCTS[data];
      if (cached) {
        const saved = await saveScanToHistory(cached);
        navigation.navigate('Result', { product: saved });
      } else {
        navigation.navigate('Offline', {
          barcode: data,
          errorMessage: err.message,
        });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCaptureDish = async () => {
    if (busy || !cameraRef.current) return;
    setBusy(true);

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.6,
        base64: true,
      });

      const response = await fetch(`${API_BASE}/scan/dish/base64`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image_base64: photo.base64 }),
      });
      const json = await response.json();

      if (!response.ok) {
        navigation.navigate('NotFound', {
          barcode: '',
          reason: json.detail || `Dish scan error ${response.status}`,
        });
      } else {
        const saved = await saveScanToHistory(json);
        navigation.navigate('Result', { product: saved });
      }
    } catch (err) {
      navigation.navigate('Offline', {
        barcode: '',
        errorMessage: `Dish AI unreachable: ${err.message}`,
      });
    } finally {
      setBusy(false);
    }
  };

  if (!permission) {
    return <View style={styles.centered} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Ionicons name="camera-outline" size={48} color={COLORS.primary} />
        <Text style={styles.permTitle}>Camera Access Needed</Text>
        <Text style={styles.permDesc}>
          NutriScan needs your camera to scan packaged snack barcodes and Indian dishes.
        </Text>
        <TouchableOpacity style={styles.permBtn} onPress={requestPermission}>
          <Text style={styles.permBtnText}>Allow Camera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {isFocused && (
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing="back"
          barcodeScannerSettings={
            mode === 'barcode'
              ? { barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }
              : undefined
          }
          onBarcodeScanned={mode === 'barcode' ? handleBarcodeScanned : undefined}
        >
          {/* Top Mode Toggle */}
          <View style={styles.topOverlay}>
            <View style={styles.toggleBar}>
              <TouchableOpacity
                style={[styles.toggleBtn, mode === 'barcode' && styles.toggleActive]}
                onPress={() => setMode('barcode')}
              >
                <Ionicons name="barcode-outline" size={15} color="#fff" />
                <Text style={styles.toggleText}>BARCODE SCANNER</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.toggleBtn, mode === 'dish' && styles.toggleActive]}
                onPress={() => setMode('dish')}
              >
                <Ionicons name="restaurant-outline" size={15} color="#fff" />
                <Text style={styles.toggleText}>DISH / PLATE AI</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Center Reticle */}
          <View style={styles.reticleWrap}>
            <View style={styles.reticleBox}>
              {busy ? (
                <ActivityIndicator size="large" color={COLORS.primaryFixed} />
              ) : (
                <Text style={styles.reticleHint}>
                  {mode === 'barcode'
                    ? 'Align barcode inside frame'
                    : 'Frame the Indian dish & tap shutter'}
                </Text>
              )}
            </View>
          </View>

          {/* Bottom Controls */}
          <View style={styles.bottomBar}>
            {mode === 'dish' ? (
              <TouchableOpacity
                style={styles.shutterBtn}
                onPress={handleCaptureDish}
                disabled={busy}
              >
                <Ionicons name="camera" size={28} color="#fff" />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.manualChip}
                onPress={() =>
                  navigation.navigate('NotFound', {
                    barcode: '',
                    reason: 'Manual entry mode',
                  })
                }
              >
                <Ionicons name="create-outline" size={18} color={COLORS.primary} />
                <Text style={styles.manualChipText}>Enter Nutrition Manually</Text>
              </TouchableOpacity>
            )}
          </View>
        </CameraView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  camera: { flex: 1, justifyContent: 'space-between' },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 28,
    backgroundColor: COLORS.surface,
  },
  permTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.onSurface,
    marginTop: 14,
  },
  permDesc: {
    fontSize: 14,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  permBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: RADII.full,
  },
  permBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  topOverlay: { paddingTop: 52, alignItems: 'center' },
  toggleBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(19, 27, 46, 0.78)',
    borderRadius: RADII.full,
    padding: 4,
    gap: 4,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADII.full,
  },
  toggleActive: { backgroundColor: COLORS.primary },
  toggleText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  reticleWrap: { alignItems: 'center', justifyContent: 'center' },
  reticleBox: {
    width: 260,
    height: 185,
    borderWidth: 2,
    borderColor: COLORS.primaryFixed,
    borderRadius: RADII.md,
    backgroundColor: 'rgba(0,0,0,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },
  reticleHint: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  bottomBar: {
    backgroundColor: 'rgba(250, 248, 255, 0.94)',
    paddingVertical: 16,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderTopLeftRadius: RADII.lg,
    borderTopRightRadius: RADII.lg,
  },
  shutterBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
  manualChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primaryFixed,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: RADII.full,
  },
  manualChipText: {
    color: COLORS.onPrimaryFixed,
    fontWeight: '700',
    fontSize: 14,
  },
});
