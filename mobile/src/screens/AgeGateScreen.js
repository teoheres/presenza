import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { submitAgeGate, ApiError } from '../api';
import { colors, spacing } from '../styles/theme';

function pad(n) {
  return n.toString().padStart(2, '0');
}

export default function AgeGateScreen({ accessToken, onSuccess, onBlocked }) {
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const monthRef = useRef(null);
  const yearRef = useRef(null);

  const isValid = day.length > 0 && month.length > 0 && year.length === 4;

  async function handleSubmit() {
    if (!isValid || loading) return;
    const birthDate = `${year}-${pad(Number(month))}-${pad(Number(day))}`;
    setLoading(true);
    setError(null);
    try {
      await submitAgeGate(accessToken, birthDate);
      onSuccess();
    } catch (err) {
      if (err instanceof ApiError && err.code === 'underage') {
        onBlocked('Trebuie să ai cel puțin 18 ani pentru a folosi Presenza.');
        return;
      }
      if (err instanceof ApiError && err.code === 'unauthorized') {
        onBlocked('Sesiunea a expirat. Te rugăm să te autentifici din nou.');
        return;
      }
      const msg =
        err instanceof ApiError && err.code === 'invalid_birth_date'
          ? 'Introdu o dată de naștere validă.'
          : err instanceof ApiError
            ? err.message
            : 'A apărut o eroare neașteptată.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Confirmă-ți vârsta</Text>
      <Text style={styles.subtitle}>Presenza este disponibilă doar pentru persoane de 18+ ani</Text>

      <View style={styles.dateRow}>
        <TextInput
          style={[styles.input, styles.dateInputSmall]}
          value={day}
          onChangeText={(v) => {
            const digits = v.replace(/\D/g, '').slice(0, 2);
            setDay(digits);
            if (digits.length === 2) monthRef.current?.focus();
          }}
          keyboardType="number-pad"
          placeholder="ZZ"
          placeholderTextColor={colors.textMuted}
          maxLength={2}
          editable={!loading}
        />
        <TextInput
          ref={monthRef}
          style={[styles.input, styles.dateInputSmall]}
          value={month}
          onChangeText={(v) => {
            const digits = v.replace(/\D/g, '').slice(0, 2);
            setMonth(digits);
            if (digits.length === 2) yearRef.current?.focus();
          }}
          keyboardType="number-pad"
          placeholder="LL"
          placeholderTextColor={colors.textMuted}
          maxLength={2}
          editable={!loading}
        />
        <TextInput
          ref={yearRef}
          style={[styles.input, styles.dateInputLarge]}
          value={year}
          onChangeText={(v) => setYear(v.replace(/\D/g, '').slice(0, 4))}
          keyboardType="number-pad"
          placeholder="AAAA"
          placeholderTextColor={colors.textMuted}
          maxLength={4}
          editable={!loading}
        />
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <Pressable
        style={[styles.button, (!isValid || loading) && styles.buttonDisabled]}
        onPress={handleSubmit}
        disabled={!isValid || loading}
      >
        {loading ? <ActivityIndicator color={colors.text} /> : <Text style={styles.buttonText}>Continuă</Text>}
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
  title: { color: colors.text, fontSize: 24, fontWeight: '500' },
  subtitle: { color: colors.textMuted, fontSize: 14, textAlign: 'center' },
  dateRow: { flexDirection: 'row', gap: spacing.sm, width: '100%' },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm + 4,
    color: colors.text,
    fontSize: 18,
    textAlign: 'center',
    backgroundColor: colors.card,
  },
  dateInputSmall: { flex: 1 },
  dateInputLarge: { flex: 1.6 },
  error: { color: colors.danger, fontSize: 14, textAlign: 'center' },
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
