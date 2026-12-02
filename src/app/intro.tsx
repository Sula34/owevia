import { useCallback, useEffect, useRef } from 'react';
import { router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { BrandIntro } from '@/components/brand/BrandIntro';
import { getPostIntroHref, useSession } from '@/context/session';

export default function IntroScreen() {
  const session = useSession();
  const finishing = useRef(false);

  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  const finish = useCallback(async () => {
    if (finishing.current) return;
    finishing.current = true;
    router.replace(getPostIntroHref(session));
  }, [session]);

  const onReady = useCallback(() => {
    void SplashScreen.hideAsync();
  }, []);

  return <BrandIntro onFinished={() => void finish()} onReady={onReady} />;
}
