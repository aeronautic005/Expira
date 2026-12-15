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
import { SERIF_FONT, typeScale } from '../theme/typography';
import { useAuth } from '../context/AuthContext';
import { ExpiraEmblem } from '../components/SplashScreen';

/**
 * Dedicated MOYA-inspired Auth Screen (Sign In / Sign Up / Continue Offline)
 * shown automatically after the Brand Splash Screen for new or signed-out users.
 */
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

  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const webInputReset = Platform.OS === 'web' ? { outlineStyle: 'none' } : null;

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
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Top Utility Row */}
        <View style={styles.topRow}>
          <View style={{ width: 36 }} />
          <View style={styles.brandCenter}>
            <ExpiraEmblem color={colors.primary} size={54} />
            <Text style={[styles.wordmark, { color: colors.text, fontFamily: SERIF_FONT }]}>
              EXPIRA
            </Text>
            <Text style={[styles.submark, { color: colors.textSecondary }]}>
              PANTRY &amp; FRESHNESS
            </Text>
          </View>
          <Pressable
            onPress={() => setPreference(isDark ? 'light' : 'dark')}
            style={[
              styles.themeBtn,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            accessibilityLabel="Toggle theme"
          >
            <Ionicons
              name={isDark ? 'sunny-outline' : 'moon-outline'}
              size={17}
              color={colors.text}
            />
          </Pressable>
        </View>

        {/* Editorial Welcome Copy */}
        <View style={styles.headingBlock}>
          <Text style={[typeScale.screenTitle, { color: colors.text }]}>
            {mode === 'login' ? 'Welcome back.' : 'Create your pantry.'}
          </Text>
          <Text style={[typeScale.body, { color: colors.textSecondary, marginTop: 4 }]}>
            {mode === 'login'
              ? 'Sign in to sync your shelves and alerts across devices.'
              : 'Set up an account to back up your inventory and track savings.'}
          </Text>
        </View>

        {/* Sign In / Sign Up Segmented Switcher */}
        <View
          style={[
            styles.modeSwitch,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          {[
            { key: 'login', label: 'Sign In' },
            { key: 'signup', label: 'Sign Up' },
          ].map((tab) => {
            const active = mode === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => {
                  setAuthError('');
                  setMode(tab.key);
                }}
                style={[
                  styles.modeTab,
                  active && { backgroundColor: colors.primary },
                ]}
              >
                <Text
                  style={[
                    styles.modeTabText,
                    { color: active ? colors.textOnPrimary : colors.textSecondary },
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Grouped Credentials Card */}
        <View
          style={[
            styles.formCard,
            { backgroundColor: colors.surfaceElevated, borderColor: colors.border },
          ]}
        >
          {mode === 'signup' && (
            <>
              <View style={styles.inputRow}>
                <Ionicons name="person-outline" size={16} color={colors.textMuted} />
                <TextInput
                  value={name}
                  onChangeText={setName}
                  placeholder="Your name or pantry title"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, { color: colors.text }, webInputReset]}
                />
              </View>
              <View style={[styles.hairline, { backgroundColor: colors.border }]} />
            </>
          )}

          <View style={styles.inputRow}>
            <Ionicons name="mail-outline" size={16} color={colors.textMuted} />
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Email address"
              placeholderTextColor={colors.textMuted}
              keyboardType="email-address"
              autoCapitalize="none"
              style={[styles.input, { color: colors.text }, webInputReset]}
            />
          </View>

          <View style={[styles.hairline, { backgroundColor: colors.border }]} />

          <View style={styles.inputRow}>
            <Ionicons name="lock-closed-outline" size={16} color={colors.textMuted} />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              placeholderTextColor={colors.textMuted}
              secureTextEntry={!showPassword}
              style={[styles.input, { color: colors.text }, webInputReset]}
            />
            <Pressable
              onPress={() => setShowPassword((prev) => !prev)}
              hitSlop={8}
              accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            >
              <Ionicons
                name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                size={18}
                color={colors.textSecondary}
              />
            </Pressable>
          </View>
        </View>

        {Boolean(authError) && (
          <View
            style={[
              styles.errorBox,
              {
                backgroundColor: colors.statusExpiredBg,
                borderColor: colors.statusExpiredBorder,
              },
            ]}
          >
            <Ionicons name="alert-circle-outline" size={16} color={colors.statusExpired} />
            <Text style={[typeScale.meta, { color: colors.statusExpired, flex: 1 }]}>
              {authError}
            </Text>
          </View>
        )}

        {/* Primary Auth CTA */}
        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={({ pressed }) => [
            styles.primaryBtn,
            { backgroundColor: colors.primary },
            pressed && { opacity: 0.9 },
          ]}
        >
          <Text style={[typeScale.pillLabel, { color: colors.textOnPrimary }]}>
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </Text>
        </Pressable>

        {/* Subtle OR Hairline Divider */}
        <View style={styles.orRow}>
          <View style={[styles.orRule, { backgroundColor: colors.borderStrong }]} />
          <Text style={[typeScale.eyebrow, { color: colors.textMuted }]}>Or</Text>
          <View style={[styles.orRule, { backgroundColor: colors.borderStrong }]} />
        </View>

        {/* Zero-Friction Offline Guest Option */}
        <Pressable
          onPress={() => continueAsGuest(name || 'My Pantry')}
          style={({ pressed }) => [
            styles.offlineBtn,
            { backgroundColor: colors.surface, borderColor: colors.borderStrong },
            pressed && { opacity: 0.85 },
          ]}
        >
          <Ionicons name="phone-portrait-outline" size={16} color={colors.text} />
          <Text style={[styles.offlineBtnText, { color: colors.text }]}>
            Continue Offline (Guest Mode)
          </Text>
        </Pressable>

        <Text style={[styles.footnote, { color: colors.textMuted }]}>
          {isCloudAvailable
            ? 'Supabase Cloud Sync is ready — sign in anytime to sync across devices.'
            : 'Works 100% offline right away. Connect Supabase in .env whenever you want cloud sync.'}
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 36,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 26,
  },
  brandCenter: {
    alignItems: 'center',
  },
  wordmark: {
    fontSize: 22,
    letterSpacing: 5,
    paddingLeft: 5,
    textAlign: 'center',
    marginTop: 8,
  },
  submark: {
    fontSize: 8.5,
    fontWeight: '600',
    letterSpacing: 2.2,
    paddingLeft: 2.2,
    textAlign: 'center',
    marginTop: 3,
  },
  themeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headingBlock: {
    marginBottom: 20,
  },
  modeSwitch: {
    flexDirection: 'row',
    borderRadius: 12,
    borderWidth: 1,
    padding: 3,
    marginBottom: 16,
  },
  modeTab: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 9,
    alignItems: 'center',
  },
  modeTabText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  formCard: {
    borderRadius: 14,
    borderWidth: 1,
    overflow: 'hidden',
    marginBottom: 14,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  input: {
    flex: 1,
    fontSize: 14,
    padding: 0,
  },
  hairline: {
    height: 1,
    marginLeft: 40,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: 11,
    borderWidth: 1,
    marginBottom: 14,
  },
  primaryBtn: {
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
  },
  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 18,
  },
  orRule: {
    flex: 1,
    height: 1,
    opacity: 0.7,
  },
  offlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  offlineBtnText: {
    fontSize: 13,
    fontWeight: '600',
  },
  footnote: {
    fontSize: 11,
    lineHeight: 16,
    textAlign: 'center',
    marginTop: 16,
    paddingHorizontal: 8,
  },
});
