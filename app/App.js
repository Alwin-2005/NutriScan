import { useState } from 'react';
import {
  ActivityIndicator,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';

// Use your laptop's Wi-Fi IPv4 address (not localhost, which means the phone itself)
const API_BASE = 'http://192.168.1.8:8000';

export default function App() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [product, setProduct] = useState(null);
  const [error, setError] = useState(null);

  const handleBarcodeScanned = async ({ data }) => {
    if (scanned) return;
    setScanned(true);
    setLoading(true);
    setError(null);
    setProduct(null);

    try {
      const response = await fetch(`${API_BASE}/scan/barcode/${data}`);
      const json = await response.json();

      if (!response.ok) {
        setError(json.detail || `Error ${response.status}`);
      } else {
        setProduct(json);
      }
    } catch (err) {
      setError(`Could not reach backend (${err.message})`);
    } finally {
      setLoading(false);
    }
  };

  const resetScanner = () => {
    setScanned(false);
    setProduct(null);
    setError(null);
  };

  // Still checking camera permission
  if (!permission) {
    return <View style={styles.centered} />;
  }

  // Permission not granted yet
  if (!permission.granted) {
    return (
      <View style={styles.centered}>
        <Text style={styles.message}>
          NutriScan needs camera access to scan snack barcodes.
        </Text>
        <Button title="Allow Camera" onPress={requestPermission} />
        <StatusBar style="auto" />
      </View>
    );
  }

  // Show loading, error, or nutrition result after scanning
  if (scanned) {
    return (
      <ScrollView contentContainerStyle={styles.resultContainer}>
        <Text style={styles.title}>NutriScan</Text>

        {loading && (
          <View style={styles.card}>
            <ActivityIndicator size="large" color="#2e7d32" />
            <Text style={styles.loadingText}>Looking up barcode...</Text>
          </View>
        )}

        {error && (
          <View style={[styles.card, styles.errorCard]}>
            <Text style={styles.errorTitle}>Scan Result</Text>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {product && (
          <View style={styles.card}>
            <Text style={styles.productName}>
              {product.product_name || 'Unknown Product'}
            </Text>
            <Text style={styles.meta}>
              {product.brands || 'Unknown Brand'} · {product.quantity || '—'}
            </Text>

            <View style={styles.badgeRow}>
              <Text style={styles.badge}>
                Nutri-Score:{' '}
                {(product.nutriscore_grade || '—').toUpperCase()}
              </Text>
              <Text style={styles.badge}>
                Nova Group: {product.nova_group ?? '—'}
              </Text>
            </View>

            <Text style={styles.sectionHeader}>Nutrition (per 100 g)</Text>
            {Object.entries(product.nutriments_per_100g || {}).map(
              ([key, val]) => (
                <View key={key} style={styles.nutrientRow}>
                  <Text style={styles.nutrientLabel}>
                    {key.replace('_100g', '').replace(/-/g, ' ')}
                  </Text>
                  <Text style={styles.nutrientValue}>
                    {val !== null && val !== undefined ? val : '—'}
                  </Text>
                </View>
              )
            )}
          </View>
        )}

        <View style={styles.buttonWrap}>
          <Button title="Scan Another" onPress={resetScanner} />
        </View>
        <StatusBar style="auto" />
      </ScrollView>
    );
  }

  // Live camera view
  return (
    <View style={styles.container}>
      <CameraView
        style={styles.camera}
        facing="back"
        barcodeScannerSettings={{
          barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'],
        }}
        onBarcodeScanned={handleBarcodeScanned}
      >
        <View style={styles.overlay}>
          <Text style={styles.overlayText}>
            Point camera at a snack barcode
          </Text>
        </View>
      </CameraView>
      <StatusBar style="light" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  centered: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: '#fff',
  },
  message: { fontSize: 16, textAlign: 'center', marginBottom: 16 },
  camera: { flex: 1, justifyContent: 'flex-end' },
  overlay: {
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingVertical: 18,
    alignItems: 'center',
  },
  overlayText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  resultContainer: {
    flexGrow: 1,
    padding: 20,
    paddingTop: 54,
    backgroundColor: '#f5f7f5',
  },
  title: { fontSize: 24, fontWeight: '700', marginBottom: 16, color: '#1b5e20' },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    elevation: 2,
  },
  errorCard: { borderLeftWidth: 4, borderLeftColor: '#c62828' },
  errorTitle: { fontSize: 16, fontWeight: '700', color: '#c62828', marginBottom: 6 },
  errorText: { fontSize: 15, color: '#333' },
  loadingText: { marginTop: 12, textAlign: 'center', color: '#555' },
  productName: { fontSize: 20, fontWeight: '700', color: '#111' },
  meta: { fontSize: 14, color: '#666', marginTop: 4, marginBottom: 12 },
  badgeRow: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  badge: {
    backgroundColor: '#e8f5e9',
    color: '#1b5e20',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    fontWeight: '600',
    fontSize: 13,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 8,
    color: '#222',
  },
  nutrientRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  nutrientLabel: { fontSize: 14, color: '#444', textTransform: 'capitalize' },
  nutrientValue: { fontSize: 14, fontWeight: '600', color: '#111' },
  buttonWrap: { marginBottom: 30 },
});
