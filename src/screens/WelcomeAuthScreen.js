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
import { BotanicalWatermark } from '../components/BotanicalWatermark';

const SERIF = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  default: 'Georgia, Times New Roman, serif',
});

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

  // Full-bleed MOYA-inspired Deep Forest Olive Splash Screen
  if (mode === 'welcome') {
    const splashBg = isDark ? '#161913' : '#3B4431';
    const splashInk = '#EFE9DF';
    const splashSub = 'rgba(239, 233, 223, 0.72)';

    return (
      <View style={[styles.splashContainer, { backgroundColor: splashBg }]}>
        <Pressable
          onPress={() => setPreference(isDark ? 'light' : 'dark')}
          style={[styles.themeBtn, { borderColor: 'rgba(239, 233, 223, 0.25)' }]}
          accessibilityLabel="Toggle theme"
        >
          <Ionicons
            name={isDark ? 'sunny-outline' : 'moon-outline'}
            size={18}
            color={splashInk}
          />
        </Pressable>

        {/* Subtle Botanical Watermark on right */}
        <BotanicalWatermark
          color="#EFE9DF"
          opacity={0.12}
          size={210}
          style={styles.splashLeaf}
        />

        {/* Centered Editorial Serif Brand Mark */}
        <View style={styles.splashCenter}>
          <Text style={[styles.splashWordmark, { color: splashInk, fontFamily: SERIF }]}>
            EXPIRA
          </Text>
          <Text style={[styles.splashSubmark, { color: splashSub }]}>
            PANTRY &amp; FRESHNESS
          </Text>
          <View style={[styles.thinRule, { backgroundColor: 'rgba(239, 233, 223, 0.28)' }]} />
        </View>

        {/* Bottom Editorial Copy & Actions */}
        <View style={styles.splashBottom}>
          <Text style={[styles.splashMotto, { color: splashSub }]}>
            MINDFUL PANTRY.{'\n'}ZERO WASTE MOMENTS.
          </Text>

          <Pressable
            onPress={() => continueAsGuest('My Pantry')}
            style={({ pressed }) => [
              styles.splashPrimaryBtn,
              { backgroundColor: '#EFE9DF' },
              pressed && { opacity: 0.9 },
            ]}
          >
            <Text style={[styles.splashPrimaryText, { color: '#23261E' }]}>
              ENTER PANTRY (OFFLINE)
            </Text>
            <Ionicons name="arrow-forward" size={16} color="#23261E" />
          </Pressable>

          <Pressable
            onPress={() => {
              setAuthError('');
              setMode('login');
            }}
            style={({ pressed }) => [
              styles.splashOutlineBtn,
              { borderColor: 'rgba(239, 233, 223, 0.42)' },
              pressed && { opacity: 0.8 },
            ]}
          >
            <Ionicons name="cloud-outline" size={16} color={splashInk} />
            <Text style={[styles.splashOutlineText, { color: splashInk }]}>
              SIGN IN TO SYNC
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={[styles.authContainer, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <BotanicalWatermark
        color={colors.primary}
        opacity={0.1}
        size={150}
        style={styles.authLeaf}
      />

      <ScrollView
        contentContainerStyle={styles.authContent}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          onPress={() => {
            setAuthError('');
            setMode('welcome');
          }}
          style={[styles.backBtn, { borderColor: colors.border, backgroundColor: colors.surface }]}
        >
          <Ionicons name="arrow-back" size={18} color={colors.text} />
        </Pressable>

        <Text style={[styles.authWordmark, { color: colors.text, fontFamily: SERIF }]}>
          EXPIRA
        </Text>
        <Text style={[styles.authTitle, { color: colors.text, fontFamily: SERIF }]}>
          {mode === 'login' ? 'Welcome back.' : 'Create your pantry account.'}
        </Text>
        <Text style={[styles.authDesc, { color: colors.textSecondary }]}>
          {isCloudAvailable
            ? 'Sync your shelves, expiry alerts, and waste reports across all devices.'
            : 'Supabase keys are not in .env yet — you can continue offline anytime.'}
        </Text>

        {mode === 'signup' && (
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                color: colors.text,
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
              },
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
            {
              color: colors.text,
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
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
            {
              color: colors.text,
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
            },
          ]}
        />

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
            <Text style={[styles.errorText, { color: colors.statusExpired }]}>
              {authError}
            </Text>
          </View>
        )}

        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
        >
          <Text style={[styles.primaryBtnText, { color: colors.textOnPrimary }]}>
            {submitting
              ? 'PLEASE WAIT...'
              : mode === 'login'
              ? 'SIGN IN'
              : 'CREATE ACCOUNT'}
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
            Continue offline without an account
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  splashContainer: {
    flex: 1,
    paddingHorizontal: 26,
    paddingTop: 22,
    paddingBottom: 34,
    justifyContent: 'space-between',
    overflow: 'hidden',
  },
  themeBtn: {
    alignSelf: 'flex-end',
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  splashLeaf: {
    position: 'absolute',
    right: -28,
    bottom: 130,
  },
  splashCenter: {
    alignItems: 'center',
    marginTop: -24,
  },
  splashWordmark: {
    fontSize: 40,
    fontWeight: '400',
    letterSpacing: 9,
  },
  splashSubmark: {
    fontSize: 10.5,
    fontWeight: '600',
    letterSpacing: 3.6,
    marginTop: 10,
  },
  thinRule: {
    width: 44,
    height: 1,
    marginTop: 18,
  },
  splashBottom: {
    gap: 12,
  },
  splashMotto: {
    fontSize: 11,
    letterSpacing: 2,
    lineHeight: 18,
    marginBottom: 8,
  },
  splashPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 15,
    borderRadius: 10,
  },
  splashPrimaryText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.6,
  },
  splashOutlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  splashOutlineText: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 1.6,
  },
  authContainer: {
    flex: 1,
  },
  authLeaf: {
    position: 'absolute',
    right: -18,
    top: 28,
  },
  authContent: {
    padding: 24,
    paddingTop: 20,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  authWordmark: {
    fontSize: 16,
    letterSpacing: 4,
    marginBottom: 14,
  },
  authTitle: {
    fontSize: 26,
    marginBottom: 8,
  },
  authDesc: {
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 22,
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 14,
    marginBottom: 12,
  },
  primaryBtn: {
    paddingVertical: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 12,
  },
  primaryBtnText: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1.6,
  },
  errorBox: {
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 12,
  },
  errorText: {
    fontSize: 13,
  },
  switchLink: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  switchLinkText: {
    fontSize: 13,
    fontWeight: '600',
  },
  offlineLink: {
    fontSize: 12,
  },
});
