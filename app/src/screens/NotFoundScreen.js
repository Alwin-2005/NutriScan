import { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { NUTRIENT_FIELDS } from '../config';
import { saveScanToHistory } from '../storage';
import { COLORS, RADII } from '../theme';

export default function NotFoundScreen({ route, navigation }) {
  const { barcode = '', reason, existingProduct } = route.params || {};

  const [name, setName] = useState(existingProduct?.product_name || '');
  const [formNutrients, setFormNutrients] = useState(() => {
    const initial = {};
    const existing = existingProduct?.nutriments_per_100g || {};
    for (const { key } of NUTRIENT_FIELDS) {
      const val = existing[key];
      initial[key] = val !== null && val !== undefined ? String(val) : '';
    }
    return initial;
  });

  const handleSave = async () => {
    const parsed = {};
    for (const { key } of NUTRIENT_FIELDS) {
      const raw = (formNutrients[key] || '').trim();
      const num = parseFloat(raw);
      parsed[key] = raw !== '' && !Number.isNaN(num) ? num : null;
    }

    const entry = await saveScanToHistory({
      barcode: existingProduct?.barcode || barcode || `manual-${Date.now()}`,
      product_name: name.trim() || 'Custom Snack',
      brands: existingProduct?.brands || 'Manual Entry',
      quantity: existingProduct?.quantity || 'per 100 g',
      nutriscore_grade: existingProduct?.nutriscore_grade || null,
      nova_group: existingProduct?.nova_group ?? null,
      ingredients_text: existingProduct?.ingredients_text || null,
      nutriments_per_100g: parsed,
      isManual: true,
    });

    navigation.replace('Result', { product: entry });
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {!existingProduct && (
        <View style={styles.alertCard}>
          <Ionicons name="help-circle-outline" size={26} color={COLORS.tertiary} />
          <View style={{ flex: 1 }}>
            <Text style={styles.alertTitle}>Product Not Found</Text>
            <Text style={styles.alertDesc}>
              {barcode ? `Barcode ${barcode} ` : 'This item '}
              {reason ? `(${reason})` : 'is not in Open Food Facts yet.'} Enter the
              nutrition values from the back of the packet below.
            </Text>
          </View>
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Nutrition Details (per 100 g)</Text>

        <Text style={styles.label}>Product Name</Text>
        <TextInput
          style={styles.nameInput}
          placeholder="e.g. Kurkure Masala Munch"
          placeholderTextColor={COLORS.outline}
          value={name}
          onChangeText={setName}
        />

        {NUTRIENT_FIELDS.map(({ key, label, unit }) => (
          <View key={key} style={styles.inputRow}>
            <Text style={styles.label}>
              {label} ({unit})
            </Text>
            <TextInput
              style={styles.numInput}
              keyboardType="numeric"
              placeholder="—"
              placeholderTextColor={COLORS.outline}
              value={formNutrients[key]}
              onChangeText={(text) =>
                setFormNutrients((prev) => ({ ...prev, [key]: text }))
              }
            />
          </View>
        ))}
      </View>

      <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
        <Text style={styles.saveBtnText}>Save & Calculate Score</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.surface },
  content: { padding: 18, paddingBottom: 32 },
  alertCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: COLORS.tertiaryFixed,
    borderRadius: RADII.md,
    padding: 14,
    marginBottom: 14,
    alignItems: 'flex-start',
  },
  alertTitle: { fontSize: 15, fontWeight: '800', color: COLORS.onTertiaryFixed },
  alertDesc: { fontSize: 13, color: COLORS.onTertiaryFixed, marginTop: 3, lineHeight: 18 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.onSurface,
    marginBottom: 12,
  },
  label: { fontSize: 14, color: COLORS.onSurfaceVariant, fontWeight: '500', flex: 1 },
  nameInput: {
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: RADII.sm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 6,
    marginBottom: 14,
    fontSize: 15,
    color: COLORS.onSurface,
  },
  inputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceLow,
  },
  numInput: {
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
    borderRadius: RADII.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    width: 90,
    textAlign: 'right',
    fontSize: 14,
    color: COLORS.onSurface,
  },
  saveBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  saveBtnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
