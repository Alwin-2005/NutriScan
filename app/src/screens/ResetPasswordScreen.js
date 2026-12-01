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
import { COLORS, RADII } from '../theme';

export default function ResetPasswordScreen({ route, navigation }) {
  const email = route.params?.email || 'your email';
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const handleReset = () => {
    if (code.trim().length < 4 || password.length < 6 || password !== confirm) {
      Alert.alert(
        'Check fields',
        'Enter the verification code and make sure both passwords match (6+ chars).'
      );
      return;
    }
    Alert.alert('Password Reset', 'Your password has been updated.', [
      { text: 'Sign In', onPress: () => navigation.navigate('SignIn') },
    ]);
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.title}>Enter Verification Code</Text>
      <Text style={styles.subtitle}>
        We sent a 6-digit security code to {email}.
      </Text>

      <View style={styles.card}>
        <Text style={styles.label}>6-DIGIT CODE</Text>
        <TextInput
          style={styles.codeInput}
          keyboardType="number-pad"
          maxLength={6}
          placeholder="• • • • • •"
          placeholderTextColor={COLORS.outline}
          value={code}
          onChangeText={setCode}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.cardHeading}>Create New Password</Text>
        <Text style={styles.label}>NEW PASSWORD</Text>
        <TextInput
          style={styles.input}
          secureTextEntry
          placeholder="••••••••"
          placeholderTextColor={COLORS.outline}
          value={password}
          onChangeText={setPassword}
        />

        <Text style={styles.label}>CONFIRM NEW PASSWORD</Text>
        <TextInput
          style={styles.input}
          secureTextEntry
          placeholder="••••••••"
          placeholderTextColor={COLORS.outline}
          value={confirm}
          onChangeText={setConfirm}
        />
      </View>

      <TouchableOpacity style={styles.primaryBtn} onPress={handleReset}>
        <Text style={styles.primaryText}>Verify & Reset Password →</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.surface },
  content: { padding: 20, paddingBottom: 32 },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.onSurface, textAlign: 'center' },
  subtitle: {
    fontSize: 13,
    color: COLORS.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 18,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
  },
  cardHeading: { fontSize: 16, fontWeight: '700', color: COLORS.onSurface, marginBottom: 12 },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.outline,
    letterSpacing: 0.7,
    marginBottom: 6,
  },
  codeInput: {
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADII.sm,
    paddingVertical: 14,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 8,
    color: COLORS.onSurface,
  },
  input: {
    backgroundColor: COLORS.surfaceLow,
    borderRadius: RADII.sm,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: COLORS.onSurface,
    marginBottom: 12,
  },
  primaryBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: RADII.full,
    alignItems: 'center',
    marginTop: 8,
  },
  primaryText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
