import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';

import { AuthBack } from '@/components/auth/AuthBack';
import { AuthField } from '@/components/auth/AuthField';
import { AuthShell } from '@/components/auth/AuthShell';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { cardShadow, Radii, Spacing } from '@/constants/theme';
import { useResolvedScheme } from '@/hooks/use-resolved-scheme';
import { useTheme } from '@/hooks/use-theme';
import { AuthError, requestPasswordReset } from '@/lib/auth';
import { hasFieldErrors, validateForgot, type FieldErrors } from '@/lib/auth-validation';
import { haptic } from '@/lib/haptics';

export default function ForgotPasswordScreen() {
  const theme = useTheme();
  const scheme = useResolvedScheme();
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const onSubmit = async () => {
    const next = validateForgot({ email });
    setErrors(next);
    setFormError(null);
    if (hasFieldErrors(next)) {
      void haptic('warning');
      return;
    }

    setBusy(true);
    try {
      await requestPasswordReset(email);
      setSent(true);
      void haptic('success');
    } catch (error) {
      void haptic('warning');
      const message = error instanceof AuthError ? error.message : 'Unable to send a reset email. Try again.';
      setFormError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthShell>
      <AuthBack title="Forgot password" />
      <View style={styles.hero}>
        <AppText variant="title">Reset your password</AppText>
        <AppText variant="body" color="textSecondary">
          Enter the email on your account. If it matches, we&apos;ll send reset instructions.
        </AppText>
      </View>

      <View
        style={[
          styles.panel,
          cardShadow(scheme),
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}>
        {sent ? (
          <>
            <AppText variant="body">
              If an account exists for {email.trim().toLowerCase()}, you&apos;ll receive reset instructions shortly.
            </AppText>
            <Button label="Back to Log In" onPress={() => router.replace('/auth/login')} />
          </>
        ) : (
          <>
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
              returnKeyType="go"
              onSubmitEditing={() => void onSubmit()}
            />
            {formError ? (
              <AppText variant="caption" color="danger">
                {formError}
              </AppText>
            ) : null}
            <Button label="Send reset email" loading={busy} onPress={() => void onSubmit()} />
          </>
        )}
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
});
