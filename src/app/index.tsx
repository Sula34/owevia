import { ActivityIndicator, View } from 'react-native';
import { Redirect } from 'expo-router';

import { getLandingHref, useSession } from '@/context/session';
import { useTheme } from '@/hooks/use-theme';

export default function Index() {
  const session = useSession();
  const theme = useTheme();

  if (!session.ready) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.splash }}>
        <ActivityIndicator color={theme.primary} />
      </View>
    );
  }

  return <Redirect href={getLandingHref(session)} />;
}
