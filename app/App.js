import { useState } from 'react';
import {
  ActivityIndicator,
  Button,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { StatusBar } from 'expo-status-bar';

// Use your laptop's Wi-Fi IPv4 address (not localhost, which means the phone itself)
const API_BASE = 'http://192.168.1.8:8000';

const NUTRIENT_FIELDS = [
  { key: 'energy-kcal_100g', label: 'Energy (kcal)', unit: 'kcal' },
  { key: 'proteins_100g', label: 'Proteins (g)', unit: 'g' },
  { key: 'carbohydrates_100g', label: 'Carbohydrates (g)', unit: 'g' },
  { key: 'sugars_100g', label: 'Sugars (g)', unit: 'g' },
  { key: 'fat_100g', label: 'Fat (g)', unit: 'g' },
  { key: 'saturated-fat_100g', label: 'Saturated Fat (g)', unit: 'g' },
  { key: 'fiber_100g', label: 'Fiber (g)', unit: 'g' },
  { key: 'sodium_100g', label: 'Sodium (g)', unit: 'g' },
];

export default function App() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [lastBarcode, setLastBarcode] = useState('');
  const [loading, setLoading] = useState(false);
  const [product, setProduct] = useState(null);
  const [error, setError] = useState(null);

  // Manual-entry fallback state
  const [manualMode, setManualMode] = useState(false);
  const [formName, setFormName] = useState('');
  const [formNutrients, setFormNutrients] = useState({});

  const handleBarcodeScanned = async ({ data }) => {
    if (scanned) return;
    setScanned(true);
    setLastBarcode(data);
    setLoading(true);
    setError(null);
    setProduct(null);
    setManualMode(false);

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

  const openManualEntry = () => {
    setFormName(product?.product_name || '');
    const initial = {};
    const existing = product?.nutriments_per_100g || {};
    for (const { key } of NUTRIENT_FIELDS) {
      const val = existing[key];
      initial[key] = val !== null && val !== undefined ? String(val) : '';
    }
    setFormNutrients(initial);
    setManualMode(true);
  };

  const saveManualEntry = () => {
    const parsedNutrients = {};
    for (const { key } of NUTRIENT_FIELDS) {
      const raw = (formNutrients[key] || '').trim();
      const num = parseFloat(raw);
      parsedNutrients[key] = raw !== '' && !Number.isNaN(num) ? num : null;
    }

    setProduct({
      barcode: product?.barcode || lastBarcode,
      product_name: formName.trim() || 'Custom Snack',
      brands: product?.brands || 'Manual Entry',
      quantity: product?.quantity || 'per 100 g',
      nutriscore_grade: product?.nutriscore_grade || null,
      nova_group: product?.nova_group ?? null,
      ingredients_text: product?.ingredients_text || null,
      nutriments_per_100g: parsedNutrients,
      isManual: true,
    });
    setError(null);
    setManualMode(false);
  };

  const resetScanner = () => {
    setScanned(false);
    setLastBarcode('');
    setProduct(null);
    setError(null);
    setManualMode(false);
  };

  const hasMissingNutrients =
    product &&
    NUTRIENT_FIELDS.some(
      ({ key }) =>
        product.nutriments_per_100g?.[key] === null ||
        product.nutriments_per_100g?.[key] === undefined
    );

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

  // Manual nutrition entry form (when product not found or nutrition is incomplete)
  if (scanned && manualMode) {
    return (
      <ScrollView contentContainerStyle={styles.resultContainer}>
        <Text style={styles.title}>Manual Nutrition Entry</Text>
        <Text style={styles.subTitle}>
          Barcode: {lastBarcode || '—'} · Enter values per 100 g from the packet
        </Text>

        <View style={styles.card}>
          <Text style={styles.inputLabel}>Product Name</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g. Kurkure Masala Munch"
            value={formName}
            onChangeText={setFormName}
          />

          {NUTRIENT_FIELDS.map(({ key, label }) => (
            <View key={key} style={styles.inputRow}>
              <Text style={styles.inputLabel}>{label}</Text>
              <TextInput
                style={styles.smallInput}
                keyboardType="numeric"
                placeholder="—"
                value={formNutrients[key] || ''}
                onChangeText={(text) =>
                  setFormNutrients((prev) => ({ ...prev, [key]: text }))
                }
              />
            </View>
          ))}
        </View>

        <View style={styles.buttonWrap}>
          <Button title="Save Nutrition" color="#2e7d32" onPress={saveManualEntry} />
        </View>
        <View style={styles.buttonWrap}>
          <Button title="Cancel" color="#757575" onPress={() => setManualMode(false)} />
        </View>
        <StatusBar style="auto" />
      </ScrollView>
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
            <Text style={styles.hintText}>
              You can enter the nutrition values from the back of the packet below.
            </Text>
          </View>
        )}

        {product && (
          <View style={styles.card}>
            <Text style={styles.productName}>
              {product.product_name || 'Unknown Product'}
            </Text>
            <Text style={styles.meta}>
              {product.brands || 'Unknown Brand'} · {product.quantity || '—'}
              {product.isManual ? ' · Edited manually' : ''}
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
            {NUTRIENT_FIELDS.map(({ key, label, unit }) => {
              const val = product.nutriments_per_100g?.[key];
              const missing = val === null || val === undefined;
              return (
                <View key={key} style={styles.nutrientRow}>
                  <Text style={styles.nutrientLabel}>{label}</Text>
                  <Text
                    style={[
                      styles.nutrientValue,
                      missing && styles.missingValue,
                    ]}
                  >
                    {missing ? 'MISSING' : `${val} ${unit}`}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        {!loading && (error || hasMissingNutrients) && (
          <View style={styles.buttonWrap}>
            <Button
              title={
                error ? 'Enter Nutrition Manually' : 'Fill Missing Nutrition'
              }
              color="#2e7d32"
              onPress={openManualEntry}
            />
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
  title: { fontSize: 24, fontWeight: '700', marginBottom: 6, color: '#1b5e20' },
  subTitle: { fontSize: 13, color: '#555', marginBottom: 14 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  errorCard: { borderLeftWidth: 4, borderLeftColor: '#c62828' },
  errorTitle: { fontSize: 16, fontWeight: '700', color: '#c62828', marginBottom: 6 },
  errorText: { fontSize: 15, color: '#333' },
  hintText: { fontSize: 13, color: '#666', marginTop: 8 },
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
  nutrientLabel: { fontSize: 14, color: '#444' },
  nutrientValue: { fontSize: 14, fontWeight: '600', color: '#111' },
  missingValue: { color: '#c62828', fontWeight: '700' },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  inputLabel: { fontSize: 14, color: '#333', fontWeight: '500', flex: 1 },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 6,
    marginBottom: 12,
    fontSize: 15,
  },
  smallInput: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    width: 90,
    textAlign: 'right',
    fontSize: 14,
  },
  buttonWrap: { marginBottom: 12 },
});
