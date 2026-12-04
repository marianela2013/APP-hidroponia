import Svg, { Circle, Path } from 'react-native-svg';

type P = { size?: number; color?: string };
const base = (size: number) => ({ width: size, height: size, viewBox: '0 0 24 24', fill: 'none' as const });
const stroke = (color: string) => ({ stroke: color, strokeWidth: 1.9, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const });

// Logo Hidropónico: gota de agua con una hoja dentro
export function Logo({ size = 36, color = '#3DBE7A' }: P) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Path d="M24 4C24 4 9 20.5 9 30a15 15 0 0 0 30 0C39 20.5 24 4 24 4Z" fill={color} />
      <Path d="M17 33c0-7 5-12 14-13-1 9-6 14-13 14" fill="#FFFFFF" opacity={0.95} />
      <Path d="M18 34c3-4 6-7 10-10" stroke={color} strokeWidth={1.8} strokeLinecap="round" />
    </Svg>
  );
}

export function IconThermo({ size = 22, color = '#000' }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M14 14.8V5a2 2 0 1 0-4 0v9.8a4 4 0 1 0 4 0Z" {...stroke(color)} />
      <Path d="M12 9v7" {...stroke(color)} />
    </Svg>
  );
}

export function IconHumidity({ size = 22, color = '#000' }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M12 3s-6 6.6-6 11a6 6 0 0 0 12 0c0-4.4-6-11-6-11Z" {...stroke(color)} />
      <Path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" {...stroke(color)} />
    </Svg>
  );
}

export function IconWaterTemp({ size = 22, color = '#000' }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M10 13.8V5a2 2 0 1 1 4 0v8.8a4 4 0 1 1-4 0Z" {...stroke(color)} />
      <Path d="M3 20c1.5 0 1.5-1 3-1s1.5 1 3 1 1.5-1 3-1 1.5 1 3 1 1.5-1 3-1 1.5 1 3 1" {...stroke(color)} />
    </Svg>
  );
}

export function IconPH({ size = 22, color = '#000' }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" {...stroke(color)} />
      <Path d="M7.5 15h9" {...stroke(color)} />
    </Svg>
  );
}

export function IconEC({ size = 22, color = '#000' }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M13 2 5 13h6l-1 9 8-11h-6l1-9Z" {...stroke(color)} />
    </Svg>
  );
}

export function IconPower({ size = 22, color = '#000' }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M12 3v9" {...stroke(color)} />
      <Path d="M6.3 7.3a8 8 0 1 0 11.4 0" {...stroke(color)} />
    </Svg>
  );
}

export function IconHome({ size = 22, color = '#000' }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1v-9.5Z" {...stroke(color)} />
    </Svg>
  );
}

export function IconChart({ size = 22, color = '#000' }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M3 3v18h18" {...stroke(color)} />
      <Path d="m7 15 4-5 3 3 5-7" {...stroke(color)} />
    </Svg>
  );
}

export function IconBell({ size = 22, color = '#000' }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9Z" {...stroke(color)} />
      <Path d="M10.3 21a1.9 1.9 0 0 0 3.4 0" {...stroke(color)} />
    </Svg>
  );
}

export function IconSettings({ size = 22, color = '#000' }: P) {
  return (
    <Svg {...base(size)}>
      <Circle cx={12} cy={12} r={3} {...stroke(color)} />
      <Path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" {...stroke(color)} />
    </Svg>
  );
}

export function IconWifi({ size = 16, color = '#000' }: P) {
  return (
    <Svg {...base(size)}>
      <Path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0" {...stroke(color)} />
      <Circle cx={12} cy={19.5} r={1} fill={color} />
    </Svg>
  );
}
