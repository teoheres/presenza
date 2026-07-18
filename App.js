import { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import { getHealth } from './src/api';

export default function App() {
  const [status, setStatus] = useState('loading');
  const [db, setDb] = useState(false);

  useEffect(() => {
    getHealth()
      .then((data) => {
        setStatus(data.status);
        setDb(data.db);
      })
      .catch(() => setStatus('unreachable'));
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Presenza</Text>

      {status === 'loading' ? (
        <ActivityIndicator />
      ) : (
        <View style={styles.card}>
          <Text style={styles.line}>API: {status}</Text>
          <Text style={styles.line}>
            Database: {db ? 'connected' : 'not connected'}
          </Text>
        </View>
      )}

      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#12101a',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  title: { color: '#fff', fontSize: 28, fontWeight: '500' },
  card: { alignItems: 'center', gap: 6 },
  line: { color: '#cfcbe6', fontSize: 16 },
});
