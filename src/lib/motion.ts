import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';
import * as Device from 'expo-device';

const LOW_MEMORY_BYTES = 3 * 1024 * 1024 * 1024;

function detectLowPowerDevice() {
  if (Platform.OS === 'web') return false;
  if (Device.totalMemory != null && Device.totalMemory > 0 && Device.totalMemory < LOW_MEMORY_BYTES) {
    return true;
  }
  if (Device.isDevice === false) {
    return false;
  }
  const year = Device.deviceYearClass;
  return year != null && year < 2019;
}

export function useMotionProfile() {
  const [systemReduceMotion, setSystemReduceMotion] = useState(false);
  const [simplify] = useState(detectLowPowerDevice);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled().then((value) => {
      if (mounted) setSystemReduceMotion(value);
    });
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduceMotion);
    return () => {
      mounted = false;
      sub.remove();
    };
  }, []);

  const reduce = systemReduceMotion;

  return {
    reducedMotion: reduce,
    simplify: reduce || simplify,
    introDurationMs: reduce ? 1600 : 2800,
  };
}
