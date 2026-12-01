import { useCallback, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { loadGroceryList, saveGroceryList } from '../storage';
import { COLORS, RADII } from '../theme';

export default function GroceryListScreen() {
  const [items, setItems] = useState([]);

  useFocusEffect(
    useCallback(() => {
      loadGroceryList().then(setItems);
    }, [])
  );

  const toggleCheck = async (barcode) => {
    const next = items.map((it) =>
      it.barcode === barcode ? { ...it, checked: !it.checked } : it
    );
    setItems(next);
    await saveGroceryList(next);
  };

  const removeItem = async (barcode) => {
    const next = items.filter((it) => it.barcode !== barcode);
    setItems(next);
    await saveGroceryList(next);
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.barcode}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Ionicons name="cart-outline" size={38} color={COLORS.outline} />
            <Text style={styles.emptyTitle}>Grocery list is empty</Text>
            <Text style={styles.emptyDesc}>
              Tap "+ Add to Grocery List" on any scanned product to build your
              clean shopping list.
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.row}>
            <TouchableOpacity
              style={styles.checkWrap}
              onPress={() => toggleCheck(item.barcode)}
            >
              <Ionicons
                name={item.checked ? 'checkbox' : 'square-outline'}
                size={24}
                color={item.checked ? COLORS.primary : COLORS.outline}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={[styles.name, item.checked && styles.checkedName]}
                  numberOfLines={1}
                >
                  {item.product_name}
                </Text>
                <Text style={styles.meta}>
                  {item.brands || 'Snack'}
                  {item.health_score ? ` · Score ${item.health_score}/100` : ''}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => removeItem(item.barcode)}>
              <Ionicons name="trash-outline" size={20} color={COLORS.error} />
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.surface },
  list: { padding: 18, paddingBottom: 32 },
  emptyCard: {
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADII.md,
    padding: 32,
    alignItems: 'center',
    marginTop: 24,
  },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: COLORS.onSurface, marginTop: 10 },
  emptyDesc: {
    fontSize: 13,
    color: COLORS.outline,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 14,
    marginBottom: 10,
    elevation: 1,
  },
  checkWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  name: { fontSize: 15, fontWeight: '700', color: COLORS.onSurface },
  checkedName: { textDecorationLine: 'line-through', color: COLORS.outline },
  meta: { fontSize: 12, color: COLORS.outline, marginTop: 2 },
});
