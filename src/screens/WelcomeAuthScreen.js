import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeContext';
import { useAuth } from '../context/AuthContext';

export function WelcomeAuthScreen() {
  const { colors, isDark, setPreference } = useTheme();
  const {
    authError,
    setAuthError,
    isCloudAvailable,
    continueAsGuest,
    signInWithEmail,
    signUpWithEmail,
  } = useAuth();

  const [mode, setMode] = useState('welcome'); // 'welcome' | 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      if (mode === 'login') {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(name, email, password);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.primary }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Top Dusty-Blue Hero Header (inspired by reference onboarding) */}
      <View style={styles.hero}>
        <Pressable
          onPress={() => setPreference(isDark ? 'light' : 'dark')}
          style={[styles.themeBtn, { backgroundColor: 'rgba(255,255,255,0.16)' }]}
          accessibilityLabel="Toggle theme"
        >
          <Ionicons
            name={isDark ? 'sunny-outline' : 'moon-outline'}
            size={18}
            color={colors.textOnPrimary}
          />
        </Pressable>

        <View style={styles.brandBadge}>
          <Ionicons name="leaf" size={32} color={colors.primary} />
        </View>
        <Text style={[styles.brandTitle, { color: colors.textOnPrimary }]}>Expira</Text>
        <Text style={[styles.brandTagline, { color: colors.textOnPrimary }]}>
          Keep your pantry fresh, waste less every week.
        </Text>
      </View>

      {/* Cozy Cream Rounded Bottom Sheet */}
      <ScrollView
        style={[styles.sheet, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.sheetContent}
        keyboardShouldPersistTaps="handled"
      >
        {mode === 'welcome' ? (
          <>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>
              Let's get your shelves organized
            </Text>
            <Text style={[styles.sheetDesc, { color: colors.textSecondary }]}>
              Track expiry dates by storage zone, get timely reminders, and sync across your devices.
            </Text>

            <Pressable
              onPress={() => continueAsGuest(name || 'My Pantry')}
              style={({ pressed }) => [
                styles.primaryBtn,
                { backgroundColor: colors.primary },
                pressed && { opacity: 0.9 },
              ]}
            >
              <Text style={[styles.primaryBtnText, { color: colors.textOnPrimary }]}>
                Let's Get Started (Offline)
              </Text>
              <Ionicons name="arrow-forward" size={18} color={colors.textOnPrimary} />
            </Pressable>

            <Pressable
              onPress={() => {
                setAuthError('');
                setMode('login');
              }}
              style={({ pressed }) => [
                styles.secondaryBtn,
                { backgroundColor: colors.surfaceAccent, borderColor: colors.border },
                pressed && { opacity: 0.85 },
              ]}
            >
              <Ionicons name="cloud-outline" size={18} color={colors.primary} />
              <Text style={[styles.secondaryBtnText, { color: colors.primary }]}>
                Sign In / Sync Account
              </Text>
            </Pressable>

            <View style={[styles.infoPill, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Ionicons
                name={isCloudAvailable ? 'checkmark-circle-outline' : 'information-circle-outline'}
                size={16}
                color={colors.primary}
              />
              <Text style={[styles.infoText, { color: colors.textSecondary }]}>
                {isCloudAvailable
                  ? 'Supabase Cloud Sync is connected and ready.'
                  : 'Works offline immediately. Add Supabase keys to .env anytime to sync across devices.'}
              </Text>
            </View>
          </>
        ) : (
          <>
            <View style={styles.authHeader}>
              <Pressable
                onPress={() => {
                  setAuthError('');
                  setMode('welcome');
                }}
                style={[styles.backCircle, { backgroundColor: colors.surface, borderColor: colors.border }]}
              >
                <Ionicons name="arrow-back" size={18} color={colors.text} />
              </Pressable>
              <Text style={[styles.sheetTitle, { color: colors.text, marginBottom: 0 }]}>
                {mode === 'login' ? 'Welcome back' : 'Create account'}
              </Text>
            </View>

            {mode === 'signup' && (
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  { color: colors.text, backgroundColor: colors.surfaceElevated, borderColor: colors.border },
                ]}
              />
            )}

            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Email address"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            />

            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              placeholderTextColor={colors.textMuted}
              secureTextEntry
              style={[
                styles.input,
                { color: colors.text, backgroundColor: colors.surfaceElevated, borderColor: colors.border },
              ]}
            />

            {Boolean(authError) && (
              <View
                style={[
                  styles.errorBox,
                  { backgroundColor: colors.statusExpiredBg, borderColor: colors.statusExpiredBorder },
                ]}
              >
                <Text style={[styles.errorText, { color: colors.statusExpired }]}>{authError}</Text>
              </View>
            )}

            <Pressable
              onPress={handleSubmit}
              disabled={submitting}
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
            >
              <Text style={[styles.primaryBtnText, { color: colors.textOnPrimary }]}>
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setAuthError('');
                setMode(mode === 'login' ? 'signup' : 'login');
              }}
              style={styles.switchLink}
            >
              <Text style={[styles.switchLinkText, { color: colors.primary }]}>
                {mode === 'login'
                  ? "Don't have an account? Sign Up"
                  : 'Already have an account? Sign In'}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => continueAsGuest(name || 'My Pantry')}
              style={styles.switchLink}
            >
              <Text style={[styles.offlineLink, { color: colors.textSecondary }]}>
                Or continue offline without an account
              </Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  hero: {
    paddingTop: 42,
    paddingBottom: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  themeBtn: {
    position: 'absolute',
    top: 16,
    right: 18,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FCFBF2',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 12,
  },
  brandTitle: {
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  brandTagline: {
    fontSize: 14,
    opacity: 0.9,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 260,
  },
  sheet: {
    flex: 1,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
  },
  sheetContent: {
    padding: 24,
    paddingBottom: 40,
  },
  sheetTitle: {
    fontSize: 21,
    fontWeight: '700',
    marginBottom: 8,
  },
  sheetDesc: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 22,
  },
  authHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 18,
  },
  backCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    marginBottom: 12,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 16,
    marginBottom: 12,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 18,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  infoPill: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
  },
  errorBox: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '500',
  },
  switchLink: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  switchLinkText: {
    fontSize: 14,
    fontWeight: '600',
  },
  offlineLink: {
    fontSize: 13,
  },
});
