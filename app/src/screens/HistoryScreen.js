import { useCallback, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { clearHistory, loadFavorites, loadHistory } from '../storage';
import { COLORS, RADII } from '../theme';

export default function HistoryScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [tab, setTab] = useState('all'); // 'all' | 'saved'
  const [query, setQuery] = useState('');

  useFocusEffect(
    useCallback(() => {
      loadHistory().then(setItems);
      loadFavorites().then(setFavorites);
    }, [])
  );

  const sourceList = tab === 'all' ? items : favorites;

  const filtered = sourceList.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      (item.product_name || '').toLowerCase().includes(q) ||
      (item.brands || '').toLowerCase().includes(q) ||
      (item.barcode || '').includes(q)
    );
  });

  const handleClear = async () => {
    await clearHistory();
    setItems([]);
  };

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.title}>
          {tab === 'all' ? 'Scan History' : 'Saved Foods'}
        </Text>
        {tab === 'all' && items.length > 0 && (
          <TouchableOpacity onPress={handleClear}>
            <Text style={styles.clearBtn}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Segmented Toggle: All Scans | Saved Foods */}
      <View style={styles.segmentWrap}>
        <TouchableOpacity
          style={[styles.segmentBtn, tab === 'all' && styles.segmentActive]}
          onPress={() => setTab('all')}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'all' && styles.segmentTextActive,
            ]}
          >
            All Scans ({items.length})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.segmentBtn, tab === 'saved' && styles.segmentActive]}
          onPress={() => setTab('saved')}
        >
          <Text
            style={[
              styles.segmentText,
              tab === 'saved' && styles.segmentTextActive,
            ]}
          >
            Saved Foods ({favorites.length})
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchBox}>
        <Ionicons name="search-outline" size={18} color={COLORS.outline} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search product, brand, or barcode..."
          placeholderTextColor={COLORS.outline}
          value={query}
          onChangeText={setQuery}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.barcode + (item.scanned_at || '')}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Ionicons
              name={tab === 'all' ? 'time-outline' : 'heart-outline'}
              size={32}
              color={COLORS.outline}
            />
            <Text style={styles.emptyTitle}>
              {tab === 'all' ? 'No scans found' : 'No saved foods yet'}
            </Text>
            <Text style={styles.emptyDesc}>
              {tab === 'all'
                ? 'Scan a snack barcode to see your history here.'
                : 'Tap the heart icon on any product result to save it here.'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.rowCard}
            onPress={() => navigation.navigate('Result', { product: item })}
          >
            <View style={styles.rowInfo}>
              <Text style={styles.productName} numberOfLines={1}>
                {item.product_name || 'Unknown Product'}
              </Text>
              <Text style={styles.meta} numberOfLines={1}>
                {item.brands || 'Manual Entry'} · {item.barcode}
              </Text>
            </View>
            <View style={styles.scoreBadge}>
              <Text style={styles.scoreValue}>{item.health_score ?? '—'}</Text>
              <Text style={styles.scoreLabel}>/100</Text>
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.surface, paddingTop: 50 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.onSurface },
  clearBtn: { fontSize: 14, fontWeight: '700', color: COLORS.error },
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceLow,
    marginHorizontal: 18,
    marginBottom: 12,
    borderRadius: RADII.full,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADII.full,
    alignItems: 'center',
  },
  segmentActive: { backgroundColor: COLORS.white, elevation: 1 },
  segmentText: { fontSize: 13, fontWeight: '600', color: COLORS.outline },
  segmentTextActive: { color: COLORS.onSurface, fontWeight: '700' },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    marginHorizontal: 18,
    marginBottom: 14,
    paddingHorizontal: 12,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.outlineVariant,
  },
  searchInput: { flex: 1, paddingVertical: 10, fontSize: 14, color: COLORS.onSurface },
  list: { paddingHorizontal: 18, paddingBottom: 24 },
  emptyCard: {
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADII.md,
    padding: 32,
    alignItems: 'center',
    marginTop: 20,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: COLORS.onSurface, marginTop: 10 },
  emptyDesc: { fontSize: 13, color: COLORS.outline, marginTop: 4, textAlign: 'center' },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 14,
    marginBottom: 10,
    elevation: 1,
  },
  rowInfo: { flex: 1, marginRight: 12 },
  productName: { fontSize: 16, fontWeight: '700', color: COLORS.onSurface },
  meta: { fontSize: 12, color: COLORS.outline, marginTop: 3 },
  scoreBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: COLORS.primaryFixed,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.sm,
  },
  scoreValue: { fontSize: 16, fontWeight: '800', color: COLORS.onPrimaryFixed },
  scoreLabel: { fontSize: 11, fontWeight: '600', color: COLORS.onPrimaryFixedVariant },
});
