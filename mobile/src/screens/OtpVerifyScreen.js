import { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { requestOtp, verifyOtp, ApiError } from '../api';
import { colors, spacing } from '../styles/theme';

const ERROR_MESSAGES = {
  wrong_code: 'Cod incorect. Mai încearcă.',
  expired: 'Codul a expirat. Cere unul nou.',
  too_many_attempts: 'Prea multe încercări greșite. Cere un cod nou.',
  no_code: 'Cere un cod nou.',
  rate_limited: 'Ai cerut prea multe coduri. Încearcă din nou mai târziu.',
};

export default function OtpVerifyScreen({ phone, onVerified, onChangeNumber }) {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  async function handleVerify() {
    if (code.length !== 6 || loading) return;
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const data = await verifyOtp(phone, code);
      onVerified({
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        isNewUser: data.is_new_user,
      });
    } catch (err) {
      const msg = err instanceof ApiError ? ERROR_MESSAGES[err.code] || err.message : 'A apărut o eroare neașteptată.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    if (resending) return;
    setResending(true);
    setError(null);
    setNotice(null);
    try {
      await requestOtp(phone);
      setNotice('Am trimis un cod nou.');
    } catch (err) {
      const msg = err instanceof ApiError ? ERROR_MESSAGES[err.code] || err.message : 'A apărut o eroare neașteptată.';
      setError(msg);
    } finally {
      setResending(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Introdu codul</Text>
      <Text style={styles.subtitle}>Ți-am trimis un cod prin SMS la {phone}</Text>

      <TextInput
        style={styles.input}
        value={code}
        onChangeText={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))}
        keyboardType="number-pad"
        placeholder="123456"
        placeholderTextColor={colors.textMuted}
        maxLength={6}
        autoFocus
        editable={!loading}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <Pressable
        style={[styles.button, (code.length !== 6 || loading) && styles.buttonDisabled]}
        onPress={handleVerify}
        disabled={code.length !== 6 || loading}
      >
        {loading ? <ActivityIndicator color={colors.text} /> : <Text style={styles.buttonText}>Confirmă</Text>}
      </Pressable>

      <View style={styles.row}>
        <Pressable onPress={handleResend} disabled={resending}>
          <Text style={styles.link}>{resending ? 'Se trimite...' : 'Retrimite codul'}</Text>
        </Pressable>
        <Pressable onPress={onChangeNumber}>
          <Text style={styles.link}>Schimbă numărul</Text>
        </Pressable>
      </View>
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
  title: { color: colors.text, fontSize: 24, fontWeight: '500' },
  subtitle: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
  input: {
    width: '100%',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
    color: colors.text,
    fontSize: 24,
    letterSpacing: 8,
    textAlign: 'center',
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
  row: { flexDirection: 'row', gap: spacing.lg, marginTop: spacing.sm },
  link: { color: colors.accent, fontSize: 14 },
});
