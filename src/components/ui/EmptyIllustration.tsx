import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { Brand } from '@/constants/theme';

export type EmptyVisual =
  | 'mail'
  | 'search'
  | 'credits'
  | 'activity'
  | 'scan'
  | 'chat'
  | 'shield'
  | 'loading';

type EmptyIllustrationProps = {
  visual: EmptyVisual;
  size?: number;
};

export function EmptyIllustration({ visual, size = 120 }: EmptyIllustrationProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Defs>
        <LinearGradient id="oweviaGrad" x1="0" y1="1" x2="1" y2="0">
          <Stop offset="0" stopColor={Brand.blue} />
          <Stop offset="1" stopColor={Brand.cyan} />
        </LinearGradient>
        <LinearGradient id="oweviaMint" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={Brand.cyan} />
          <Stop offset="1" stopColor={Brand.mint} />
        </LinearGradient>
      </Defs>
      <Circle cx="60" cy="60" r="52" fill={`${Brand.blue}14`} />
      <Circle cx="60" cy="60" r="38" fill={`${Brand.cyan}18`} />
      {visual === 'mail' ? <MailArt /> : null}
      {visual === 'search' ? <SearchArt /> : null}
      {visual === 'credits' ? <CreditsArt /> : null}
      {visual === 'activity' ? <ActivityArt /> : null}
      {visual === 'scan' ? <ScanArt /> : null}
      {visual === 'chat' ? <ChatArt /> : null}
      {visual === 'shield' ? <ShieldArt /> : null}
      {visual === 'loading' ? <LoadingArt /> : null}
    </Svg>
  );
}

function MailArt() {
  return (
    <>
      <Rect x="28" y="36" width="64" height="44" rx="8" fill="url(#oweviaGrad)" opacity={0.92} />
      <Path d="M28 42 L60 64 L92 42" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinejoin="round" />
      <Circle cx="82" cy="42" r="10" fill={Brand.mint} />
      <Path d="M78 42 L81 45 L86 39" fill="none" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </>
  );
}

function SearchArt() {
  return (
    <>
      <Circle cx="54" cy="54" r="22" fill="none" stroke="url(#oweviaGrad)" strokeWidth="6" />
      <Path d="M70 70 L88 88" stroke="url(#oweviaMint)" strokeWidth="6" strokeLinecap="round" />
      <Path d="M44 54 H64 M54 44 V64" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" opacity={0.9} />
    </>
  );
}

function CreditsArt() {
  return (
    <>
      <Rect x="30" y="42" width="60" height="38" rx="8" fill="url(#oweviaGrad)" />
      <Rect x="36" y="48" width="48" height="8" rx="4" fill="#FFFFFF" opacity={0.85} />
      <Path
        d="M48 68 C48 62 72 62 72 68 C72 74 48 74 48 68"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </>
  );
}

function ActivityArt() {
  return (
    <>
      <Path
        d="M34 72 L48 56 L58 66 L72 46 L86 58"
        fill="none"
        stroke="url(#oweviaMint)"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <Circle cx="48" cy="56" r="4" fill={Brand.blue} />
      <Circle cx="72" cy="46" r="4" fill={Brand.cyan} />
    </>
  );
}

function ScanArt() {
  return (
    <>
      <Circle cx="60" cy="60" r="24" fill="none" stroke="url(#oweviaGrad)" strokeWidth="5" strokeDasharray="8 6" />
      <Path d="M60 36 V44 M60 76 V84 M36 60 H44 M76 60 H84" stroke={Brand.cyan} strokeWidth="4" strokeLinecap="round" />
      <Circle cx="60" cy="60" r="8" fill="url(#oweviaMint)" />
    </>
  );
}

function ChatArt() {
  return (
    <>
      <Rect x="28" y="34" width="52" height="34" rx="12" fill="url(#oweviaGrad)" />
      <Rect x="40" y="52" width="52" height="34" rx="12" fill={`${Brand.blueDeep}33`} stroke={Brand.cyan} strokeWidth="2" />
      <Circle cx="46" cy="48" r="3" fill="#FFFFFF" />
      <Circle cx="56" cy="48" r="3" fill="#FFFFFF" />
      <Circle cx="66" cy="48" r="3" fill="#FFFFFF" />
    </>
  );
}

function ShieldArt() {
  return (
    <>
      <Path
        d="M60 30 L84 42 V58 C84 72 72 82 60 86 C48 82 36 72 36 58 V42 Z"
        fill="url(#oweviaGrad)"
      />
      <Path d="M52 58 L58 64 L70 50" fill="none" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function LoadingArt() {
  return (
    <>
      <Circle cx="60" cy="60" r="22" fill="none" stroke="url(#oweviaGrad)" strokeWidth="5" strokeLinecap="round" strokeDasharray="40 24" />
      <Circle cx="60" cy="60" r="8" fill={Brand.cyan} opacity={0.85} />
    </>
  );
}
