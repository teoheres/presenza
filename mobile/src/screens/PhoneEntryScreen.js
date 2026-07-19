import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { requestOtp, ApiError } from '../api';
import { colors, spacing } from '../styles/theme';

const PHONE_RE = /^\+[1-9]\d{7,14}$/;

const ERROR_MESSAGES = {
  invalid_phone: 'Introdu un număr valid, în format internațional (ex: +40712345678).',
  rate_limited: 'Ai cerut prea multe coduri. Încearcă din nou mai târziu.',
};

export default function PhoneEntryScreen({ onCodeSent, notice }) {
  const [phone, setPhone] = useState('+40');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const isValid = PHONE_RE.test(phone.trim());

  async function handleSubmit() {
    if (!isValid || loading) return;
    setLoading(true);
    setError(null);
    try {
      await requestOtp(phone.trim());
      onCodeSent(phone.trim());
    } catch (err) {
      const msg = err instanceof ApiError ? ERROR_MESSAGES[err.code] || err.message : 'A apărut o eroare neașteptată.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Presenza</Text>
      <Text style={styles.subtitle}>Introdu numărul tău de telefon</Text>

      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <TextInput
        style={styles.input}
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        placeholder="+40712345678"
        placeholderTextColor={colors.textMuted}
        autoFocus
        editable={!loading}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable
        style={[styles.button, (!isValid || loading) && styles.buttonDisabled]}
        onPress={handleSubmit}
        disabled={!isValid || loading}
      >
        {loading ? <ActivityIndicator color={colors.text} /> : <Text style={styles.buttonText}>Trimite codul</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  title: { color: colors.text, fontSize: 28, fontWeight: '500' },
  subtitle: { color: colors.textMuted, fontSize: 16 },
  input: {
    width: '100%',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    color: colors.text,
    fontSize: 18,
    backgroundColor: colors.card,
  },
  error: { color: colors.danger, fontSize: 14, textAlign: 'center' },
  notice: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
  button: {
    width: '100%',
    backgroundColor: colors.accent,
    borderRadius: 10,
    paddingVertical: spacing.sm + 4,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.5 },
  buttonText: { color: colors.text, fontSize: 16, fontWeight: '600' },
});
