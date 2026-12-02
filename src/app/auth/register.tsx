import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AuthBack } from '@/components/auth/AuthBack';
import { AuthField } from '@/components/auth/AuthField';
import { AuthShell } from '@/components/auth/AuthShell';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { cardShadow, Radii, Spacing } from '@/constants/theme';
import { useSession } from '@/context/session';
import { useResolvedScheme } from '@/hooks/use-resolved-scheme';
import { useTheme } from '@/hooks/use-theme';
import { AuthError, registerWithEmail } from '@/lib/auth';
import { hasFieldErrors, validateRegister, type FieldErrors } from '@/lib/auth-validation';
import { haptic } from '@/lib/haptics';

export default function RegisterScreen() {
  const theme = useTheme();
  const scheme = useResolvedScheme();
  const { signIn } = useSession();
  const [firstName, setFirstName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    const next = validateRegister({ firstName, email, password, confirmPassword });
    setErrors(next);
    setFormError(null);
    if (hasFieldErrors(next)) {
      void haptic('warning');
      return;
    }

    setBusy(true);
    try {
      const user = await registerWithEmail({ firstName, email, password });
      await signIn(user);
      void haptic('success');
      router.replace('/(app)/(tabs)');
    } catch (error) {
      void haptic('warning');
      const message = error instanceof AuthError ? error.message : 'Unable to create your account. Try again.';
      setFormError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <AuthBack title="Create Account" />
      <View style={styles.hero}>
        <AppText variant="title">Join OWEVIA</AppText>
        <AppText variant="body" color="textSecondary">
          Create an account to start finding money you may be entitled to recover.
        </AppText>
      </View>

      <View
        style={[
          styles.panel,
          cardShadow(scheme),
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}>
        <AuthField
          label="First name"
          value={firstName}
          onChangeText={(value) => {
            setFirstName(value);
            setErrors((current) => ({ ...current, firstName: '' }));
          }}
          autoCapitalize="words"
          autoComplete="given-name"
          textContentType="givenName"
          placeholder="Alex"
          error={errors.firstName}
          returnKeyType="next"
        />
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
          autoComplete="new-password"
          textContentType="newPassword"
          secureTextEntry
          placeholder="At least 8 characters"
          error={errors.password}
          returnKeyType="next"
        />
        <AuthField
          label="Confirm password"
          value={confirmPassword}
          onChangeText={(value) => {
            setConfirmPassword(value);
            setErrors((current) => ({ ...current, confirmPassword: '' }));
          }}
          autoComplete="new-password"
          textContentType="newPassword"
          secureTextEntry
          placeholder="Re-enter password"
          error={errors.confirmPassword}
          returnKeyType="go"
          onSubmitEditing={() => void onSubmit()}
        />

        {formError ? (
          <AppText variant="caption" color="danger">
            {formError}
          </AppText>
        ) : null}

        <Button label="Create Account" loading={busy} onPress={() => void onSubmit()} />
      </View>

      <View style={styles.switcher}>
        <AppText variant="body" color="textSecondary" style={styles.center}>
          Already have an account?
        </AppText>
        <Button label="Log In" variant="secondary" onPress={() => router.push('/auth/login')} />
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
  switcher: {
    gap: Spacing.sm,
  },
  center: {
    textAlign: 'center',
  },
});
