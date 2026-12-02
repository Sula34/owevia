import { Colors } from '@/constants/theme';
import { useResolvedScheme } from '@/hooks/use-resolved-scheme';

export function useTheme() {
  return Colors[useResolvedScheme()];
}
