import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AuthBack } from '@/components/auth/AuthBack';
import { AuthField } from '@/components/auth/AuthField';
import { AuthShell } from '@/components/auth/AuthShell';
import { SocialAuth } from '@/components/auth/SocialAuth';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { cardShadow, Radii, Spacing } from '@/constants/theme';
import { useSession } from '@/context/session';
import { useResolvedScheme } from '@/hooks/use-resolved-scheme';
import { useTheme } from '@/hooks/use-theme';
import { AuthError, signInWithEmail } from '@/lib/auth';
import { hasFieldErrors, validateLogin, type FieldErrors } from '@/lib/auth-validation';
import { haptic } from '@/lib/haptics';

export default function LoginScreen() {
  const theme = useTheme();
  const scheme = useResolvedScheme();
  const { signIn } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    const next = validateLogin({ email, password });
    setErrors(next);
    setFormError(null);
    if (hasFieldErrors(next)) {
      void haptic('warning');
      return;
    }

    setBusy(true);
    try {
      const user = await signInWithEmail({ email, password });
      await signIn(user);
      void haptic('success');
      router.replace('/(app)/(tabs)');
    } catch (error) {
      void haptic('warning');
      const message = error instanceof AuthError ? error.message : 'Unable to log in. Try again.';
      setFormError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <AuthBack title="Log In" />
      <View style={styles.hero}>
        <AppText variant="title">Welcome back</AppText>
        <AppText variant="body" color="textSecondary">
          Sign in to review recoveries, expiring credits, and requests that need attention.
        </AppText>
      </View>

      <View
        style={[
          styles.panel,
          cardShadow(scheme),
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}>
        <AuthField
          label="Email"
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setErrors((current) => ({ ...current, email: '' }));
          }}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
          textContentType="emailAddress"
          placeholder="you@email.com"
          error={errors.email}
          returnKeyType="next"
        />
        <AuthField
          label="Password"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            setErrors((current) => ({ ...current, password: '' }));
          }}
          autoComplete="password"
          textContentType="password"
          secureTextEntry
          placeholder="Password"
          error={errors.password}
          returnKeyType="go"
          onSubmitEditing={() => void onSubmit()}
        />

        {formError ? (
          <AppText variant="caption" color="danger">
            {formError}
          </AppText>
        ) : null}

        <Button label="Log In" loading={busy} onPress={() => void onSubmit()} />

        <SocialAuth showDivider={false} />

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/auth/forgot')}
          hitSlop={8}
          style={styles.forgot}>
          <AppText variant="bodyStrong" style={{ color: theme.primary }}>
            Forgot password?
          </AppText>
        </Pressable>
      </View>

      <View style={styles.switcher}>
        <AppText variant="body" color="textSecondary" style={styles.center}>
          Don&apos;t have an account?
        </AppText>
        <Button label="Create Account" variant="secondary" onPress={() => router.push('/auth/register')} />
      </View>
    </AuthShell>
  );
}

const styles = StyleSheet.create({
  hero: {
    gap: Spacing.sm,
  },
  panel: {
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    gap: Spacing.md,
  },
  forgot: {
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
  },
  switcher: {
    gap: Spacing.sm,
  },
  center: {
    textAlign: 'center',
  },
});
