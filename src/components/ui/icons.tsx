/**
 * Ícones intrínsecos para a interface da ficha (sem bibliotecas externas).
 * Todos têm stroke='currentColor', aria-hidden, height 16–20px (padrão 16).
 * Icons são pequenos: renderização leve, rodam em móvel sem impacto.
 */

import type { SVGAttributes } from 'react';

export type IconProps = SVGAttributes<SVGElement> & {
  /** Diferença entre tamanho padrão 16 e variantes */
  size?: 'sm' | 'md' | 'lg';
};

// Ícones de estado e feedback
const Check = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <polyline points="2 8.5 6.5 13 14 2.5" />
  </svg>
);

const Cross = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <line x1="4" x2="12" y1="4" y2="12" />
    <line x1="12" x2="4" y1="4" y2="12" />
  </svg>
);

const Alert = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <path d="M8 2v2" />
    <path d="M8 6v2" />
    <path d="M8 10v2" />
    <path d="M2 9h2" />
    <path d="M5 9h2" />
    <path d="M8 9h2" />
    <path d="M11 9h2" />
    <path d="M2 12h12" />
  </svg>
);

const Clock = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <circle cx="8" cy="8" r="6" />
    <polyline points="8 4 8 8 10 10" />
  </svg>
);

const Target = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <circle cx="8" cy="8" r="6" />
    <circle cx="8" cy="8" r="3" />
    <line x1="8" x2="8" y1="2" y2="5" />
    <line x1="5" y1="8" x2="11" y2="8" />
    <line x1="8" y1="11" x2="8" y2="14" />
  </svg>
);

const Plus = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <line x1="4" x2="12" y1="8" y2="8" />
  </svg>
);

const Minus = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <line x1="4" x2="12" y1="8" y2="8" />
  </svg>
);

const ChevronLeft = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <polyline points="12 8 4 4 4 12" />
  </svg>
);

const ChevronRight = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <polyline points="4 8 12 4 12 12" />
  </svg>
);

const ArrowRight = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <line x1="4" x2="12" y1="8" y2="8" />
    <polygon points="12 4 16 8 12 12" />
  </svg>
);

const Trash = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <polyline points="3 6 5 6 21 6" />
    <path d="M9 6v14a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2V6" />
    <line x1="10" x2="10" y1="3" y2="6" />
    <line x1="14" x2="14" y1="3" y2="6" />
  </svg>
);

const Edit = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <path d="M11 4H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-7" />
    <path d="m18.5 2.5-2.5 2.5" />
    <path d="m15.5 5.5 7 7" />
    <path d="m18.5 5.5-2.5 2.5" />
    <path d="m15.5 8.5 7 7" />
  </svg>
);

const Moon = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <path d="M12.5 14a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z" />
  </svg>
);

const Sparkles = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <path d="m11.5 4.5 4 0.5-3.5 2.5-1 4.5-2.5-3.5-4.5-1 3.5-2.5z" />
  </svg>
);

const Flask = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <path d="M5 4h6l1 8H4z" />
    <path d="M5 4V2h6v2" />
    <path d="M3 10h10" />
  </svg>
);

const Wrench = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <circle cx="9" cy="9" r="5" />
    <polyline points="14 2 16 4 14 6" />
    <polyline points="2 13 4 15 6 13" />
    <path d="m6 10-1 1 2 2 1-1" />
    <path d="m14 6-1 1-2-2 1-1" />
  </svg>
);

const Info = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <circle cx="8" cy="8" r="6" />
    <circle cx="8" cy="4" r="1" fill="currentColor" />
    <path d="M8 7v4" />
  </svg>
);

const MapPin = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <path d="M3 9a6 6 0 1 0 12 0 6 6 0 0 0-12 0Z" />
    <path d="M9 9v3" />
  </svg>
);

const User = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <circle cx="8" cy="4" r="3" />
    <path d="M8 7v4" />
    <circle cx="8" cy="6" r="3" />
  </svg>
);

const Download = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <path d="M7 11v-4h2v4" />
    <path d="M7 13 5 11h6l-2 2" />
    <path d="M4 7v-2h8v2" />
  </svg>
);

const Refresh = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <path d="M1 6v4a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2" />
    <path d="M10 2v4a2 2 0 0 0 2 2h1" />
    <path d="M3 10 1 12l2 2" />
    <path d="M1 12h14" />
  </svg>
);

const Image = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <rect x="3" y="3" width="10" height="10" rx="2" />
    <circle cx="8" cy="7" r="1.5" />
    <path d="M4 12h8" />
  </svg>
);

const Layers = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <polyline points="3 13 8 9 13 13" />
    <line x1="3" x2="3" y1="9" y2="7" />
    <line x1="3" x2="3" y1="7" y2="3" />
    <line x1="9" x2="9" y1="11" y2="7" />
    <line x1="9" x2="9" y1="7" y2="3" />
    <line x1="13" x2="13" y1="9" y2="7" />
    <line x1="13" x2="13" y1="7" y2="3" />
  </svg>
);

const Heart = ({ size = 'md', className = '', ...props }: IconProps) => (
  <svg
    width={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    height={size === 'sm' ? 12 : size === 'lg' ? 24 : 16}
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    className={`stroke-current ${className}`}
    {...props}
    aria-hidden="true"
  >
    <path d="m10 13-4-4-4 4" />
    <path d="M6 9V2a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v7" />
  </svg>
);

const Favicon = ({
  type = 'personagem',
  size = 'md',
  className = '',
  ...props
}: IconProps & { type?: 'personagem' | 'medico' | 'arcano' | 'coletar' | 'alquimia' | 'sucata' | 'investigacao' | 'hunger' }) => {
  const icons = {
    personagem: <User size={size} className={className} {...props} />,
    medico: <Flask size={size} className={className} {...props} />,
    arcano: <Sparkles size={size} className={className} {...props} />,
    coletar: <Layers size={size} className={className} {...props} />,
    alquimia: <Flask size={size} className={className} {...props} />,
    sucata: <Wrench size={size} className={className} {...props} />,
    investigacao: <Target size={size} className={className} {...props} />,
    hunger: <Heart size={size} className={className} {...props} />,
  };
  return icons[type] ?? icons.personagem;
};

export default {
  Check,
  Cross,
  Alert,
  Clock,
  Target,
  Plus,
  Minus,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Trash,
  Edit,
  Moon,
  Sparkles,
  Flask,
  Wrench,
  Info,
  MapPin,
  User,
  Download,
  Refresh,
  Image,
  Layers,
  Heart,
  Favicon,
};
