import { router, Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Spacing } from '@/constants/theme';

export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Not found', headerShown: true }} />
      <Screen>
        <View style={styles.box}>
          <AppText variant="title">This screen doesn’t exist</AppText>
          <AppText variant="body" color="textSecondary">
            The link may be outdated. Head back to OWEVIA to keep going.
          </AppText>
          <Button label="Go home" onPress={() => router.replace('/')} />
        </View>
      </Screen>
    </>
  );
}

const styles = StyleSheet.create({
  box: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.lg,
  },
});
