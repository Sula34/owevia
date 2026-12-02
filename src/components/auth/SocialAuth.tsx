import { useState } from 'react';
import { Alert, Platform, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AppleLogo, GoogleLogo } from '@/components/auth/AuthProviderIcons';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { useSession } from '@/context/session';
import { useTheme } from '@/hooks/use-theme';
import { AuthError, isGoogleConfigured, signInWithApple, signInWithGoogle } from '@/lib/auth';

type SocialAuthProps = {
  divider?: string;
  showDivider?: boolean;
};

function AppleSignInButton() {
  const theme = useTheme();
  const { signIn } = useSession();
  const [busy, setBusy] = useState(false);

  const onApple = async () => {
    try {
      setBusy(true);
      const next = await signInWithApple();
      await signIn(next);
      router.replace('/(app)/(tabs)');
    } catch (error) {
      const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : '';
      if (code !== 'ERR_REQUEST_CANCELED') {
        const message = error instanceof AuthError ? error.message : 'Please try Google or email.';
        Alert.alert('Apple sign-in unavailable', message);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      label="Continue with Apple"
      variant="secondary"
      loading={busy}
      icon={<AppleLogo color={theme.text} />}
      onPress={() => void onApple()}
    />
  );
}

function GoogleSignInButton() {
  const { signIn } = useSession();
  const [busy, setBusy] = useState(false);

  const onGoogle = async () => {
    try {
      setBusy(true);
      const user = await signInWithGoogle();
      await signIn(user);
      router.replace('/(app)/(tabs)');
    } catch (error) {
      const message = error instanceof AuthError ? error.message : 'Unable to continue with Google.';
      if (message.toLowerCase().includes('cancelled')) return;
      Alert.alert('Google sign-in failed', message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Button
      label="Continue with Google"
      variant="secondary"
      loading={busy}
      icon={<GoogleLogo />}
      onPress={() => void onGoogle()}
    />
  );
}

export function SocialAuth({ divider = 'or', showDivider = true }: SocialAuthProps) {
  const theme = useTheme();

  return (
    <View style={styles.wrap}>
      {Platform.OS === 'ios' ? <AppleSignInButton /> : null}

      {isGoogleConfigured() ? (
        <GoogleSignInButton />
      ) : (
        <Button
          label="Continue with Google"
          variant="secondary"
          icon={<GoogleLogo />}
          onPress={() =>
            Alert.alert(
              'Google sign-in needs setup',
              __DEV__
                ? 'Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY, enable Google in Supabase Auth, then restart Expo.'
                : 'This TestFlight build is missing production configuration. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to EAS production environment variables, then create a new iOS build.',
            )
          }
        />
      )}

      {showDivider ? (
        <View style={styles.divider}>
          <View style={[styles.line, { backgroundColor: theme.border }]} />
          <AppText variant="caption" color="textTertiary">
            {divider}
          </AppText>
          <View style={[styles.line, { backgroundColor: theme.border }]} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 12,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
});
