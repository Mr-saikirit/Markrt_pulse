import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { colors } from '../theme';

export default function RegisterScreen({ navigation }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();

  const handleRegister = async () => {
    if (!form.name || !form.email || !form.password) { setError('Fill all fields'); return; }
    setLoading(true);
    setError('');
    try {
      const res = await authAPI.register(form);
      await login(res.data.access_token, res.data.user);
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={['#0f172a', '#1e293b']} style={{ flex: 1 }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24 }}>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>Join Ramdas Traders AI</Text>

          <View style={styles.form}>
            {error ? <View style={styles.errorBox}><Text style={{ color: colors.sell, fontSize: 13 }}>{error}</Text></View> : null}

            {['name', 'email', 'password'].map(field => (
              <View key={field} style={{ marginBottom: 16 }}>
                <Text style={styles.label}>{field.charAt(0).toUpperCase() + field.slice(1)}</Text>
                <TextInput
                  style={styles.input}
                  value={form[field]}
                  onChangeText={v => setForm({ ...form, [field]: v })}
                  placeholder={field === 'name' ? 'Full Name' : field === 'email' ? 'email@example.com' : 'Password'}
                  placeholderTextColor={colors.textSecondary}
                  secureTextEntry={field === 'password'}
                  keyboardType={field === 'email' ? 'email-address' : 'default'}
                  autoCapitalize={field === 'email' || field === 'password' ? 'none' : 'words'}
                />
              </View>
            ))}

            <View style={{ backgroundColor: 'rgba(245,158,11,0.1)', borderRadius: 8, padding: 10, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(245,158,11,0.2)' }}>
              <Text style={{ color: colors.hold, fontSize: 12 }}>⚠️ First user automatically becomes Admin</Text>
            </View>

            <TouchableOpacity style={styles.btn} onPress={handleRegister} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Create Account</Text>}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Text style={{ textAlign: 'center', color: colors.textSecondary, fontSize: 13 }}>
                Already have an account? <Text style={{ color: colors.accent }}>Sign In</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 28, fontWeight: 'bold', color: '#f1f5f9', marginBottom: 4, textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#94a3b8', marginBottom: 32, textAlign: 'center' },
  form: { backgroundColor: '#1e293b', borderRadius: 16, padding: 24, borderWidth: 1, borderColor: '#334155' },
  errorBox: { backgroundColor: 'rgba(239,68,68,0.1)', borderRadius: 8, padding: 12, marginBottom: 16, borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)' },
  label: { fontSize: 13, color: '#94a3b8', marginBottom: 6 },
  input: { backgroundColor: '#0f172a', borderWidth: 1, borderColor: '#334155', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, color: '#f1f5f9', fontSize: 15 },
  btn: { backgroundColor: '#3b82f6', borderRadius: 10, paddingVertical: 14, alignItems: 'center', marginBottom: 16 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
});
