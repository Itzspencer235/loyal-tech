import { useId } from 'react'

type P = { className?: string }
const useUid = () => 'd' + useId().replace(/[^a-zA-Z0-9]/g, '')

function Screen({ id, x, y, w, h, r = 4 }: { id: string; x: number; y: number; w: number; h: number; r?: number }) {
  return (
    <g>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0a1a3f" />
          <stop offset=".55" stopColor="#1544b8" />
          <stop offset="1" stopColor="#38bdf8" />
        </linearGradient>
        <clipPath id={`${id}c`}><rect x={x} y={y} width={w} height={h} rx={r} /></clipPath>
      </defs>
      <rect x={x} y={y} width={w} height={h} rx={r} fill={`url(#${id}s)`} />
      <g clipPath={`url(#${id}c)`} fill="none" strokeLinecap="round">
        <path d={`M${x - 10} ${y + h * 0.72} C${x + w * 0.25} ${y + h * 0.45} ${x + w * 0.55} ${y + h * 0.95} ${x + w + 10} ${y + h * 0.5}`} stroke="#7dd3fc" strokeOpacity=".7" strokeWidth={h * 0.025} />
        <path d={`M${x - 10} ${y + h * 0.8} C${x + w * 0.3} ${y + h * 0.55} ${x + w * 0.6} ${y + h} ${x + w + 10} ${y + h * 0.62}`} stroke="#e0f2fe" strokeOpacity=".35" strokeWidth={h * 0.012} />
        <path d={`M${x - 10} ${y + h * 0.62} C${x + w * 0.2} ${y + h * 0.4} ${x + w * 0.5} ${y + h * 0.85} ${x + w + 10} ${y + h * 0.38}`} stroke="#60a5fa" strokeOpacity=".45" strokeWidth={h * 0.04} />
        <path d={`M${x} ${y} L${x + w * 0.42} ${y} L${x + w * 0.18} ${y + h} L${x} ${y + h} Z`} fill="#ffffff" fillOpacity=".06" stroke="none" />
      </g>
    </g>
  )
}

export function LaptopArt({ className }: P) {
  const id = useUid()
  return (
    <svg viewBox="0 0 400 250" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}b`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e5e9f0" /><stop offset=".6" stopColor="#b8c0cc" /><stop offset="1" stopColor="#7c8796" /></linearGradient>
        <linearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#94a3b8" /><stop offset=".5" stopColor="#f8fafc" /><stop offset="1" stopColor="#94a3b8" /></linearGradient>
        <radialGradient id={`${id}sh`}><stop offset="0" stopColor="#000" stopOpacity=".35" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="200" cy="232" rx="190" ry="14" fill={`url(#${id}sh)`} />
      <rect x="58" y="6" width="284" height="186" rx="12" fill="#0b1120" stroke={`url(#${id}l)`} strokeWidth="2" />
      <circle cx="200" cy="13" r="2" fill="#334155" />
      <Screen id={id} x={68} y={20} w={264} h={162} />
      <path d="M22 194 H378 L394 214 Q396 224 384 224 H16 Q4 224 6 214 Z" fill={`url(#${id}b)`} />
      <path d="M22 194 H378 L382 199 H18 Z" fill="#f8fafc" opacity=".8" />
      <rect x="168" y="194" width="64" height="6" rx="3" fill="#8b95a5" />
    </svg>
  )
}

export function MonitorArt({ className }: P) {
  const id = useUid()
  return (
    <svg viewBox="0 0 400 320" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}n`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#64748b" /><stop offset=".5" stopColor="#e2e8f0" /><stop offset="1" stopColor="#64748b" /></linearGradient>
        <radialGradient id={`${id}sh`}><stop offset="0" stopColor="#000" stopOpacity=".35" /><stop offset="1" stopColor="#000" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="200" cy="304" rx="120" ry="10" fill={`url(#${id}sh)`} />
      <path d="M178 236 H222 L236 292 H164 Z" fill={`url(#${id}n)`} />
      <rect x="112" y="288" width="176" height="12" rx="6" fill={`url(#${id}n)`} />
      <rect x="6" y="6" width="388" height="234" rx="12" fill="#0b1120" />
      <rect x="6" y="6" width="388" height="234" rx="12" fill="none" stroke="#475569" strokeWidth="1.5" />
      <Screen id={id} x={14} y={14} w={372} h={206} r={4} />
      <rect x="6" y="224" width="388" height="16" rx="0" fill="#0b1120" />
      <rect x="190" y="229" width="20" height="4" rx="2" fill="#334155" />
    </svg>
  )
}

export function KeyboardArt({ className }: P) {
  const id = useUid()
  const rows = [15, 14, 13, 12]
  return (
    <svg viewBox="0 0 480 170" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}k`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#273447" /><stop offset="1" stopColor="#0b1120" /></linearGradient>
        <linearGradient id={`${id}c`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3d4d63" /><stop offset="1" stopColor="#222e40" /></linearGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#22d3ee" /><stop offset=".5" stopColor="#3b82f6" /><stop offset="1" stopColor="#a855f7" /></linearGradient>
      </defs>
      <rect x="10" y="150" width="460" height="10" rx="5" fill={`url(#${id}g)`} opacity=".55" />
      <rect x="4" y="8" width="472" height="148" rx="16" fill={`url(#${id}k)`} />
      <rect x="4" y="8" width="472" height="148" rx="16" fill="none" stroke="#475569" strokeOpacity=".6" />
      {rows.map((n, r) => {
        const keyW = (448 - (n - 1) * 5) / n
        return Array.from({ length: n }, (_, i) => (
          <g key={`${r}-${i}`}>
            <rect x={16 + i * (keyW + 5)} y={20 + r * 26} width={keyW} height={21} rx="4" fill={`url(#${id}c)`} />
            <rect x={18 + i * (keyW + 5)} y={21 + r * 26} width={keyW - 4} height={3} rx="1.5" fill="#64748b" opacity=".5" />
          </g>
        ))
      })}
      {[0, 1, 2].map((i) => <rect key={`l${i}`} x={16 + i * 39} y={124} width={34} height={21} rx="4" fill={`url(#${id}c)`} />)}
      <rect x="133" y="124" width="200" height="21" rx="4" fill={`url(#${id}c)`} />
      {[0, 1, 2].map((i) => <rect key={`r${i}`} x={338 + i * 42} y={124} width={37} height={21} rx="4" fill={`url(#${id}c)`} />)}
      <circle cx="456" cy="16" r="2" fill="#22d3ee" />
    </svg>
  )
}

export function MouseArt({ className }: P) {
  const id = useUid()
  return (
    <svg viewBox="0 0 160 240" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}m`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#475569" /><stop offset=".45" stopColor="#1e293b" /><stop offset="1" stopColor="#020617" /></linearGradient>
        <linearGradient id={`${id}h`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".35" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
      </defs>
      <ellipse cx="80" cy="228" rx="60" ry="8" fill="#000" opacity=".25" />
      <path d="M80 8 C124 8 148 46 148 110 C148 186 120 230 80 230 C40 230 12 186 12 110 C12 46 36 8 80 8Z" fill={`url(#${id}m)`} />
      <path d="M80 12 C46 12 24 40 20 96 L78 96 V12Z" fill={`url(#${id}h)`} />
      <path d="M80 10 V98 M18 98 H142" stroke="#020617" strokeWidth="2.5" />
      <rect x="72" y="36" width="16" height="38" rx="8" fill="#0b1120" stroke="#64748b" strokeWidth="1.5" />
      <rect x="77" y="44" width="6" height="22" rx="3" fill="#3b82f6" />
      <path d="M36 200 C56 220 104 220 124 200" stroke="#38bdf8" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".8" />
    </svg>
  )
}

export function TowerArt({ className }: P) {
  const id = useUid()
  return (
    <svg viewBox="0 0 220 360" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}t`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#1e293b" /><stop offset="1" stopColor="#020617" /></linearGradient>
        <radialGradient id={`${id}f`}><stop offset="0" stopColor="#0b1120" /><stop offset=".65" stopColor="#1d4ed8" /><stop offset=".82" stopColor="#22d3ee" /><stop offset="1" stopColor="#0b1120" /></radialGradient>
      </defs>
      <ellipse cx="110" cy="350" rx="100" ry="8" fill="#000" opacity=".3" />
      <rect x="8" y="6" width="204" height="338" rx="14" fill={`url(#${id}t)`} stroke="#334155" />
      <rect x="22" y="22" width="176" height="306" rx="8" fill="#0b1120" stroke="#38bdf8" strokeOpacity=".35" />
      {[70, 165, 260].map((cy) => (
        <g key={cy}>
          <circle cx="110" cy={cy} r="40" fill={`url(#${id}f)`} />
          {[0, 60, 120, 180, 240, 300].map((a) => (
            <path key={a} d={`M110 ${cy} q14 -10 30 -6`} stroke="#93c5fd" strokeOpacity=".55" strokeWidth="6" strokeLinecap="round" fill="none" transform={`rotate(${a} 110 ${cy})`} />
          ))}
          <circle cx="110" cy={cy} r="9" fill="#0f172a" stroke="#60a5fa" />
        </g>
      ))}
      <path d="M22 40 L60 22" stroke="#fff" strokeOpacity=".12" strokeWidth="14" />
    </svg>
  )
}

export function RouterArt({ className }: P) {
  return (
    <svg viewBox="0 0 300 220" className={className} aria-hidden="true">
      <ellipse cx="150" cy="208" rx="130" ry="8" fill="#000" opacity=".25" />
      {[50, 110, 190, 250].map((x, i) => <rect key={x} x={x - 6} y={14 + (i % 2) * 12} width="12" height="130" rx="6" fill="#111827" transform={`rotate(${(i - 1.5) * 6} ${x} 150)`} />)}
      <rect x="16" y="130" width="268" height="72" rx="18" fill="#0f172a" />
      <rect x="16" y="130" width="268" height="20" rx="10" fill="#1e293b" />
      {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={70 + i * 40} cy="176" r="5" fill={i < 3 ? '#38bdf8' : '#22c55e'} />)}
    </svg>
  )
}

export function SsdArt({ className }: P) {
  return (
    <svg viewBox="0 0 260 180" className={className} aria-hidden="true">
      <ellipse cx="130" cy="170" rx="110" ry="7" fill="#000" opacity=".25" />
      <rect x="20" y="12" width="220" height="150" rx="10" fill="#111827" />
      <rect x="20" y="12" width="220" height="150" rx="10" fill="none" stroke="#475569" />
      <rect x="36" y="30" width="188" height="96" rx="6" fill="#1d4ed8" />
      <path d="M36 100 L224 60 V126 H36Z" fill="#2563eb" />
      <text x="50" y="66" fill="#fff" fontFamily="Sora, sans-serif" fontWeight="800" fontSize="26">SSD</text>
      <text x="50" y="92" fill="#bfdbfe" fontFamily="Inter, sans-serif" fontWeight="600" fontSize="13">512 GB · SATA III</text>
      <rect x="36" y="138" width="60" height="10" rx="2" fill="#475569" />
    </svg>
  )
}

export function PhoneArt({ className }: P) {
  const id = useUid()
  return (
    <svg viewBox="0 0 160 300" className={className} aria-hidden="true">
      <ellipse cx="80" cy="292" rx="60" ry="6" fill="#000" opacity=".25" />
      <rect x="10" y="6" width="140" height="280" rx="24" fill="#0b1120" stroke="#64748b" strokeWidth="2" />
      <Screen id={id} x={18} y={14} w={124} h={264} r={18} />
      <rect x="62" y="22" width="36" height="10" rx="5" fill="#020617" />
    </svg>
  )
}

export function TvArt({ className }: P) {
  const id = useUid()
  return (
    <svg viewBox="0 0 400 270" className={className} aria-hidden="true">
      <ellipse cx="200" cy="258" rx="170" ry="8" fill="#000" opacity=".25" />
      <path d="M70 226 L56 252 M330 226 L344 252" stroke="#475569" strokeWidth="8" strokeLinecap="round" />
      <rect x="6" y="6" width="388" height="222" rx="8" fill="#020617" />
      <Screen id={id} x={12} y={12} w={376} h={206} r={3} />
    </svg>
  )
}

export function DeviceFor({ slug, name, className }: { slug?: string | null; name?: string; className?: string }) {
  const n = (name ?? '').toLowerCase()
  if (n.includes('mouse')) return <MouseArt className={className} />
  if (n.includes('keyboard')) return <KeyboardArt className={className} />
  if (n.includes('monitor') || n.includes('screen')) return <MonitorArt className={className} />
  if (n.includes('desktop') || n.includes('tower') || n.includes('gaming pc')) return <TowerArt className={className} />
  if (n.includes('router') || n.includes('modem')) return <RouterArt className={className} />
  if (n.includes('ssd') || n.includes('flash') || n.includes('drive') || n.includes('hdd')) return <SsdArt className={className} />
  switch (slug) {
    case 'desktops': return <MonitorArt className={className} />
    case 'phones': return <PhoneArt className={className} />
    case 'storage': return <SsdArt className={className} />
    case 'networking': return <RouterArt className={className} />
    case 'accessories': return <KeyboardArt className={className} />
    case 'tv-streaming': return <TvArt className={className} />
    default: return <LaptopArt className={className} />
  }
}
