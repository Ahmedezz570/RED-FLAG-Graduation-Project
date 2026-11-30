import Svg, { Path } from 'react-native-svg';
import { colors } from '../../styles/tokens';
import type { IconName, IconProps } from '../../types/types';

const PATHS: Record<IconName, string> = {
  home: 'M3 9.5L12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  scan: 'M4 8V5a1 1 0 0 1 1-1h3 M16 4h3a1 1 0 0 1 1 1v3 M20 16v3a1 1 0 0 1-1 1h-3 M8 20H5a1 1 0 0 1-1-1v-3 M4 12h16',
  user: 'M12 4a4 4 0 1 0 0 8a4 4 0 1 0 0-8z M4 21c0-4 3.6-7 8-7s8 3 8 7',
  info: 'M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18z M12 11v6 M12 7.5v.01',
  'chevron-down': 'M6 9l6 6 6-6',
  shield: 'M12 22S4 18 4 11V6l8-4 8 4v5c0 7-8 11-8 11z',
  message: 'M20 4H4a1 1 0 0 0-1 1v15l5-4h12a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1z M7 9h10 M7 12h6',
  link: 'M10 13a4 4 0 0 0 6 .5l4-4a4 4 0 0 0-5.7-5.7L12 6 M14 11a4 4 0 0 0-6-.5l-4 4a4 4 0 0 0 5.7 5.7l2.3-2.2',
  alert: 'M10.3 4.4 2.4 18.2A1.8 1.8 0 0 0 4 21h16a1.8 1.8 0 0 0 1.6-2.8L13.7 4.4a2 2 0 0 0-3.4 0z M12 9v4 M12 16.8v.2',
  check: 'M5 12l4 4L19 6',
  edit: 'M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
};

export const Icon = ({ name, size = 24, color = colors.text }: IconProps) => (
  <Svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <Path d={PATHS[name]} />
  </Svg>
);
