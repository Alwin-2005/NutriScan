import { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { loadProfile, saveAuth, saveProfile } from '../storage';
import { COLORS, RADII } from '../theme';

const FOCUS_OPTIONS = [
  { id: 'clean', title: 'Clean Eating & Whole Foods', sub: 'Flags ultra-processing & additives' },
  { id: 'blood_sugar', title: 'Low Sugar & Blood Sugar Stability', sub: 'Prioritizes low glycemic & minimal sugar' },
  { id: 'protein', title: 'Muscle & High Protein', sub: 'Rewards protein-dense snacks & dishes' },
];

export default function CreateAccountScreen({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [focus, setFocus] = useState('clean');
  const [showPw, setShowPw] = useState(false);

  const handleCreate = async () => {
    if (!name.trim() || !email.trim() || password.length < 6) {
      Alert.alert(
        'Check details',
        'Please enter your name, email, and a password (6+ characters).'
      );
      return;
    }
    const profile = await loadProfile();
    await saveProfile({ ...profile, goal: focus });
    await saveAuth({ signedIn: true, name: name.trim(), email: email.trim() });
    navigation.navigate('Permissions');
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Create Your Account</Text>
      <Text style={styles.subtitle}>
        Start scanning snacks, tracking additives, and personalizing allergen radars.
      </Text>

      <Text style={styles.label}>FULL NAME</Text>
      <TextInput
        style={styles.input}
        placeholder="Jane Doe"
        placeholderTextColor={COLORS.outline}
        value={name}
        onChangeText={setName}
      />

      <Text style={styles.label}>EMAIL ADDRESS</Text>
      <TextInput
        style={styles.input}
        placeholder="jane@domain.com"
        placeholderTextColor={COLORS.outline}
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />

      <Text style={styles.label}>PASSWORD (6+ CHARS)</Text>
      <View style={styles.pwRow}>
        <TextInput
          style={styles.pwInput}
          placeholder="••••••••••"
          placeholderTextColor={COLORS.outline}
          secureTextEntry={!showPw}
          value={password}
          onChangeText={setPassword}
        />
        <TouchableOpacity onPress={() => setShowPw((v) => !v)}>
          <Ionicons
            name={showPw ? 'eye-off-outline' : 'eye-outline'}
            size={20}
            color={COLORS.outline}
          />
        </TouchableOpacity>
      </View>

      <Text style={[styles.label, { marginTop: 8 }]}>PRIMARY DIETARY FOCUS</Text>
      {FOCUS_OPTIONS.map((opt) => {
        const active = focus === opt.id;
        return (
          <TouchableOpacity
            key={opt.id}
            style={[styles.focusCard, active && styles.focusCardActive]}
            onPress={() => setFocus(opt.id)}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.focusTitle}>{opt.title}</Text>
              <Text style={styles.focusSub}>{opt.sub}</Text>
            </View>
            <Ionicons
              name={active ? 'radio-button-on' : 'radio-button-off'}
              size={22}
              color={active ? COLORS.primary : COLORS.outline}
            />
          </TouchableOpacity>
        );
      })}

      <TouchableOpacity style={styles.primaryBtn} onPress={handleCreate}>
        <Text style={styles.primaryText}>Create Free Account →</Text>
      </TouchableOpacity>

      <View style={styles.footerRow}>
        <Text style={styles.footerText}>Already have an account? </Text>
        <TouchableOpacity onPress={() => navigation.navigate('SignIn')}>
          <Text style={styles.footerLink}>Log In ›</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.surface },
  content: { padding: 20, paddingBottom: 32 },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.onSurface },
  subtitle: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    marginTop: 4,
    marginBottom: 18,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.outline,
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  input: {
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADII.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.onSurface,
    marginBottom: 14,
  },
  pwRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADII.sm,
    paddingHorizontal: 14,
    marginBottom: 14,
  },
  pwInput: { flex: 1, paddingVertical: 12, fontSize: 15, color: COLORS.onSurface },
  focusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1.5,
    borderColor: 'transparent',
    elevation: 1,
  },
  focusCardActive: { borderColor: COLORS.primary, backgroundColor: '#f2fbf6' },
  focusTitle: { fontSize: 14, fontWeight: '700', color: COLORS.onSurface },
  focusSub: { fontSize: 12, color: COLORS.outline, marginTop: 2 },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: RADII.full,
    alignItems: 'center',
    marginTop: 12,
  },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 16 },
  footerText: { fontSize: 14, color: COLORS.onSurfaceVariant },
  footerLink: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
});
