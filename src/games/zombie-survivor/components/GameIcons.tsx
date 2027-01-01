import type {
  BlackMarketItemId,
  ChipStatId,
  CoopPinId,
  RunSkillId,
  WeaponId,
} from '../data/config';

type IconProps = {
  size?: number;
  color?: string;
};

const INK = '#090D18';

/** Unified Brawl-Stars style vector SVG badges for all 10 primary weapons. */
export function WeaponSvgIcon({ id, size = 24, color = '#FACC15' }: IconProps & { id: WeaponId }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" style={{ flexShrink: 0, display: 'block' }}>
      {id === 'rifle' ? (
        <g stroke={INK} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M3 16h21l4-2v4l-4-2H14l-3 5H7l2-5H3v-2z" fill={color} />
          <rect x="11" y="10" width="6" height="4" rx="1" fill="#38BDF8" />
          <path d="M16 18l1.5 6h3.5l-1.5-6" fill="#CBD5E1" />
        </g>
      ) : id === 'shotgun' ? (
        <g stroke={INK} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
          <rect x="5" y="11" width="22" height="5" rx="1.5" fill="#94A3B8" />
          <rect x="10" y="15" width="11" height="4" rx="1" fill={color} />
          <path d="M3 16l6-2v5l-4 4-2-2z" fill="#D97706" />
        </g>
      ) : id === 'dual_smg' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
          <path d="M4 9h14v4H11l-2 5H6l1-5H4z" fill={color} />
          <path d="M14 17h14v4h-7l-2 5h-3l1-5h-3z" fill="#38BDF8" />
        </g>
      ) : id === 'minigun' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <rect x="3" y="12" width="10" height="9" rx="2" fill={color} />
          <rect x="13" y="11" width="15" height="3" rx="1" fill="#CBD5E1" />
          <rect x="13" y="15" width="15" height="3" rx="1" fill="#94A3B8" />
          <rect x="13" y="19" width="15" height="3" rx="1" fill="#CBD5E1" />
          <circle cx="8" cy="16.5" r="2.2" fill="#FEF08A" />
        </g>
      ) : id === 'flamethrower' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <rect x="4" y="13" width="15" height="6" rx="2" fill="#EA580C" />
          <rect x="7" y="19" width="7" height="6" rx="2" fill="#FACC15" />
          <path d="M21 15c3-4 7-3 7 1 0 3-3 5-6 4 2-1 2-3-1-5z" fill="#FEF08A" />
        </g>
      ) : id === 'railgun' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M3 13h24l2 3-2 3H3z" fill="#0284C7" />
          <path d="M8 16h19" stroke="#E0F2FE" strokeWidth="2.6" />
          <rect x="6" y="10" width="8" height="3" rx="1" fill={color} />
        </g>
      ) : id === 'plasma' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <rect x="4" y="12" width="16" height="8" rx="3" fill="#7C3AED" />
          <circle cx="24" cy="16" r="5" fill="#E879F9" />
          <circle cx="24" cy="16" r="2.2" fill="#FFFFFF" stroke="none" />
        </g>
      ) : id === 'arc_chainsaw' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M18 4L8 17h7l-2 11 11-14h-7l1-10z" fill="#38BDF8" />
          <circle cx="16" cy="16" r="3" fill="#FEF08A" />
        </g>
      ) : id === 'swarm_missile' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M6 22l12-12 7-3-3 7-12 12-4-4z" fill="#FB923C" />
          <path d="M6 22l-2 6 6-2" fill="#FEF08A" />
          <circle cx="17" cy="15" r="2" fill="#FFFFFF" />
        </g>
      ) : (
        /* singularity */
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <circle cx="16" cy="16" r="10" fill="#7C3AED" />
          <ellipse cx="16" cy="16" rx="13" ry="4.5" transform="rotate(-24 16 16)" stroke="#FACC15" strokeWidth="2.4" fill="none" />
          <circle cx="16" cy="16" r="4.5" fill="#090D18" />
        </g>
      )}
    </svg>
  );
}

/** Unified Brawl-Stars style vector SVG badges for all 16 Run Skills + 7 Super-Weapon Evolutions. */
export function SkillSvgIcon({ id, size = 24, color = '#FACC15' }: IconProps & { id: RunSkillId }) {
  const isEvo = id.startsWith('evo_');
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" fill="none" style={{ flexShrink: 0, display: 'block' }}>
      {isEvo ? (
        <polygon
          points="16,2 20,10 29,11 22,18 24,28 16,23 8,28 10,18 3,11 12,10"
          fill={color}
          stroke={INK}
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      ) : null}

      {id === 'multishot' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M6 22L22 6l4 4-16 16z" fill={color} />
          <path d="M10 26L26 10l2 2-16 16z" fill="#FEF08A" />
          <circle cx="24" cy="8" r="2.2" fill="#FFFFFF" />
        </g>
      ) : id === 'rapidfire' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M5 12h14l-3-5 11 9-11 9 3-5H5z" fill={color} />
        </g>
      ) : id === 'pierce' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M4 26L26 4" stroke="#E0F2FE" strokeWidth="4" strokeLinecap="round" />
          <path d="M15 5h12v12l-4-4-14 14-4-4 14-14z" fill={color} />
        </g>
      ) : id === 'damage' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M16 3l3.5 7 7.5 1-5.5 5.5 1.5 7.5L16 20l-7 4 1.5-7.5L5 11l7.5-1z" fill={color} />
          <circle cx="16" cy="15" r="3" fill="#FEF08A" />
        </g>
      ) : id === 'crit' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <circle cx="16" cy="16" r="10" fill={color} />
          <circle cx="16" cy="16" r="5" fill="#FEF08A" />
          <path d="M16 2v6M16 24v6M2 16h6M24 16h6" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ) : id === 'drone' || id === 'evo_drone' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <ellipse cx="16" cy="16" rx="9" ry="5" fill={isEvo ? '#FEF08A' : color} />
          <circle cx="16" cy="16" r="3" fill="#38BDF8" />
          <path d="M5 10h6M21 10h6" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ) : id === 'sawblade' || id === 'evo_sawblade' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path
            d="M16 3l3 5 6-2-2 6 5 3-5 3 2 6-6-2-3 5-3-5-6 2 2-6-5-3 5-3-2-6 6 2z"
            fill={isEvo ? '#FB7185' : color}
          />
          <circle cx="16" cy="16" r="3.5" fill="#FFFFFF" />
        </g>
      ) : id === 'molotov' || id === 'evo_molotov' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M16 4c4 5 8 8 8 14a8 8 0 11-16 0c0-6 4-9 8-14z" fill={isEvo ? '#FEF08A' : color} />
          <path d="M16 12c2 3 4 4.5 4 7.5a4 4 0 11-8 0c0-3 2-4.5 4-7.5z" fill="#EF4444" />
        </g>
      ) : id === 'tesla' || id === 'evo_tesla' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M18 3L7 17h8l-2 12 12-15h-8l1-11z" fill={isEvo ? '#FEF08A' : color} />
        </g>
      ) : id === 'turret' || id === 'evo_turret' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <rect x="8" y="10" width="13" height="10" rx="2" fill={isEvo ? '#FEF08A' : color} />
          <rect x="20" y="12" width="8" height="2.5" rx="1" fill="#E0F2FE" />
          <rect x="20" y="16" width="8" height="2.5" rx="1" fill="#E0F2FE" />
          <path d="M10 20l-4 8h16l-4-8z" fill="#64748B" />
        </g>
      ) : id === 'cryo' || id === 'evo_cryo' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
          <polygon points="16,4 25,10 25,22 16,28 7,22 7,10" fill={isEvo ? '#E0F2FE' : color} />
          <path d="M16 7v18M8.5 11.5l15 9M23.5 11.5l-15 9" stroke="#FFFFFF" strokeWidth="2" />
        </g>
      ) : id === 'orbital' || id === 'evo_orbital' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <rect x="11" y="3" width="10" height="23" rx="2" fill={isEvo ? '#FEF08A' : color} />
          <ellipse cx="16" cy="25" rx="11" ry="3.5" fill="#E0F2FE" />
        </g>
      ) : id === 'shield' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M16 3l11 4v9c0 7-4.5 11-11 13C9.5 27 5 23 5 16V7l11-4z" fill={color} />
          <path d="M16 8v15" stroke="#FFFFFF" strokeWidth="2.2" />
        </g>
      ) : id === 'boots' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M9 6h8v10l8 3v6H7V6z" fill={color} />
          <path d="M4 12h4M3 17h4" stroke="#FEF08A" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      ) : id === 'magnet' ? (
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path d="M7 7h5v10a4 4 0 008 0V7h5v10a9 9 0 01-18 0V7z" fill={color} />
          <rect x="7" y="7" width="5" height="4" fill="#EF4444" />
          <rect x="20" y="7" width="5" height="4" fill="#38BDF8" />
        </g>
      ) : (
        /* vitality */
        <g stroke={INK} strokeWidth="2.1" strokeLinejoin="round">
          <path
            d="M16 27S5 20.5 5 12.5A6.5 6.5 0 0116 8a6.5 6.5 0 0111 4.5C27 20.5 16 27 16 27z"
            fill={color}
          />
          <path d="M16 12v8M12 16h8" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

/** Unified vector SVG badges for all 6 Tactical Chip stats. */
export function ChipStatSvgIcon({ stat, size = 20, color = '#38BDF8' }: IconProps & { stat: ChipStatId }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" style={{ flexShrink: 0, display: 'block' }}>
      <rect x="5" y="5" width="18" height="18" rx="4" fill={color} stroke={INK} strokeWidth="2.2" />
      <path d="M10 2v3M18 2v3M10 23v3M18 23v3M2 10h3M2 18h3M23 10h3M23 18h3" stroke={INK} strokeWidth="2" strokeLinecap="round" />
      {stat === 'damage' ? (
        <path d="M14 8l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="#FFFFFF" />
      ) : stat === 'crit' ? (
        <circle cx="14" cy="14" r="4" fill="#FEF08A" stroke={INK} strokeWidth="1.6" />
      ) : stat === 'ult' ? (
        <path d="M15 7l-5 8h4l-1 6 5-8h-4z" fill="#FEF08A" />
      ) : stat === 'gadget' ? (
        <circle cx="14" cy="14" r="4.5" stroke="#FFFFFF" strokeWidth="2.2" />
      ) : stat === 'hp' ? (
        <path d="M14 9v10M9 14h10" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
      ) : (
        <path d="M14 8c2.5 3.5 4.5 5.5 4.5 8a4.5 4.5 0 11-9 0c0-2.5 2-4.5 4.5-8z" fill="#FCA5A5" />
      )}
    </svg>
  );
}

/** Unified vector SVG badges for all 5 Field Black Market items. */
export function BlackMarketSvgIcon({ id, size = 22, color = '#4ADE80' }: IconProps & { id: BlackMarketItemId }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" fill="none" style={{ flexShrink: 0, display: 'block' }}>
      {id === 'heal' ? (
        <g stroke={INK} strokeWidth="2">
          <rect x="4" y="6" width="20" height="16" rx="3" fill="#FFFFFF" />
          <path d="M14 9v10M9 14h10" stroke="#EF4444" strokeWidth="3.2" strokeLinecap="round" />
        </g>
      ) : id === 'full_ult' ? (
        <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
          <rect x="7" y="5" width="14" height="19" rx="3" fill={color} />
          <path d="M15 8l-4 7h3l-1 5 4-7h-3z" fill="#FEF08A" />
        </g>
      ) : id === 'turret_drop' ? (
        <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
          <rect x="7" y="8" width="12" height="9" rx="2" fill={color} />
          <rect x="19" y="10" width="6" height="4" rx="1" fill="#E0F2FE" />
          <path d="M9 17l-3 7h14l-3-7z" fill="#64748B" />
        </g>
      ) : id === 'shield_surge' ? (
        <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
          <path d="M14 3l9 3.5V14c0 6-3.8 9.5-9 11-5.2-1.5-9-5-9-11V6.5L14 3z" fill={color} />
        </g>
      ) : (
        <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
          <path d="M7 21L20 8l3 3-13 13-5 2z" fill={color} />
          <path d="M17 5l6 6" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

/** Unified vector SVG icons for Co-op Tactical Pins. */
export function CoopPinSvgIcon({ id, size = 18 }: { id: CoopPinId; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0, display: 'block' }}>
      {id === 'sos' ? (
        <g stroke={INK} strokeWidth="2">
          <circle cx="12" cy="12" r="9" fill="#EF4444" />
          <path d="M12 7v6M12 16.5v.5" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" />
        </g>
      ) : id === 'supply' ? (
        <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
          <rect x="4" y="8" width="16" height="12" rx="2" fill="#22C55E" />
          <path d="M4 13h16M12 8v12" stroke="#FEF08A" strokeWidth="2" />
        </g>
      ) : id === 'portal' ? (
        <g stroke={INK} strokeWidth="2">
          <circle cx="12" cy="12" r="9" fill="#A855F7" />
          <circle cx="12" cy="12" r="4" fill="#38BDF8" />
        </g>
      ) : (
        <g stroke={INK} strokeWidth="2" strokeLinejoin="round">
          <path d="M7 11v9H4v-9h3zm2 0l3-7c1.5 0 2.5 1 2.2 2.8L13.5 10H19a2 2 0 012 2.4l-1.2 6A2 2 0 0117.8 20H9v-9z" fill="#FACC15" />
        </g>
      )}
    </svg>
  );
}
