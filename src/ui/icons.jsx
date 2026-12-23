const base = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const icon = (children, extra) => (p) => <svg {...base} {...extra} {...p}>{children}</svg>;

export const SoundOn = icon(<><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11" /></>);
export const SoundOff = icon(<><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" /><path d="m16 9.5 5 5m0-5-5 5" /></>);
export const Pause = icon(<path d="M8 5v14M16 5v14" strokeWidth="4" />);
export const Left = icon(<path d="M15 5 8 12l7 7" strokeWidth="3.4" />);
export const Right = icon(<path d="m9 5 7 7-7 7" strokeWidth="3.4" />);
export const Button = icon(<><circle cx="12" cy="12" r="9" fill="#f3bf3b" /><path d="M9.5 9.5h.01M14.5 9.5h.01M9.5 14.5h.01M14.5 14.5h.01" strokeWidth="2.8" /></>);

const item = { width: 64, height: 64, viewBox: '0 0 64 64', stroke: '#2b2119', strokeWidth: 3 };
const big = (children) => (p) => icon(children, item)(p);
export const ItemIcon = {
  turbo: big(<><ellipse cx="32" cy="32" rx="24" ry="13" transform="rotate(-24 32 32)" stroke="#2b2119" strokeWidth="11" /><ellipse cx="32" cy="32" rx="24" ry="13" transform="rotate(-24 32 32)" stroke="#d8402f" strokeWidth="6" /></>),
  tape: big(<><circle cx="29" cy="30" r="20" fill="#e8c884" /><circle cx="29" cy="30" r="10" fill="#f3e7cc" /><path d="M29 50h27l-4-5 4-5H46" fill="#e8c884" /></>),
  plane: big(<><path d="M6 30 58 8 40 56 28 38z" fill="#f8efdb" /><path d="M58 8 28 38l-2 15 8-9" fill="#d8402f" /></>),
  bubble: big(<>{[[20, 20], [44, 20], [32, 33], [20, 46], [44, 46]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r="9" fill="#cfe8f3" /><path d={`M${x - 4} ${y - 2}a5 5 0 0 1 4-3`} stroke="#fff" /></g>)}</>),
};
export const Unknown = big(<text x="32" y="48" textAnchor="middle" fontSize="46" fontWeight="900" stroke="none" fill="#2b2119" fontFamily="Londrina Solid">?</text>);
