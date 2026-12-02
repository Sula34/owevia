import { useColorScheme } from '@/hooks/use-color-scheme';

import type { ColorSchemeName } from '@/constants/theme';

export function useResolvedScheme(): ColorSchemeName {
  const scheme = useColorScheme();
  return scheme === 'dark' ? 'dark' : 'light';
}
