// Khuôn mặt robot: hai mắt to trên nền tối, biểu cảm bằng hình dạng mắt.
export const EXPRESSIONS = {
  neutral:      { label: 'Bình thường',   sx: 1,    sy: 1,    dx: 0,  dy: 0 },
  happy:        { label: 'Vui',           sx: 1.08, sy: 1,    dx: 0,  dy: -2, cover: 'happy' },
  sad:          { label: 'Buồn',          sx: 1,    sy: .85,  dx: 0,  dy: 6,  cover: 'sad' },
  surprised:    { label: 'Ngạc nhiên',    sx: 1.42, sy: 1.04, dx: 0,  dy: -2 },
  sleepy:       { label: 'Buồn ngủ',      sx: 1.08, sy: .14,  dx: 0,  dy: 10, zzz: true },
  listening:    { label: 'Đang nghe',     sx: 1.18, sy: 1.18, dx: 0,  dy: -2, ring: true },
  thinking:     { label: 'Đang suy nghĩ', sx: .92,  sy: .92,  dx: -5, dy: -9, dots: true },
  speaking:     { label: 'Đang nói',      sx: 1.05, sy: 1,    dx: 0,  dy: 0 },
  disconnected: { label: 'Mất kết nối',   sx: 1,    sy: .12,  dx: 0,  dy: 6,  off: true },
}


const EYES = [{ cx: 66, side: -1 }, { cx: 134, side: 1 }]

export default function RobotFace({ expression = 'neutral', size = 160, blink = true, className = '', label, eyeColor, rounded }) {
  const e = EXPRESSIONS[expression] || EXPRESSIONS.neutral
  const anim = expression === 'speaking' ? 'speaking' : expression === 'thinking' ? 'thinking' : expression === 'listening' ? 'listening' : ''
  const doBlink = blink && ['neutral', 'happy', 'listening', 'sad'].includes(expression)
  const eye = eyeColor || 'var(--eye)'
  return (
    <div
      className={`face ${doBlink ? 'blink' : ''} ${anim} ${className}`}
      style={{ width: size, height: size * 0.72, borderRadius: rounded ?? Math.max(12, size * 0.16) }}
      role="img"
      aria-label={label || `Khuôn mặt robot: ${e.label}`}
    >
      <svg viewBox="0 0 200 144" aria-hidden="true">
        {e.ring && <rect className="ring" x="3" y="3" width="194" height="138" rx="30" fill="none" stroke="#FF7A59" strokeOpacity=".75" strokeWidth="5" />}
        <g className="eyes-all" style={{ transformBox: 'view-box' }}>
          {EYES.map((p, i) => (
            <g key={i} transform={`translate(${p.cx} 72)`}>
              <g className="eye-g">
                <g style={{
                  transform: `translate(${e.dx}px, ${e.dy}px) scale(${e.sx}, ${e.sy})`,
                  transition: 'transform .32s cubic-bezier(.3,.7,.3,1.25), opacity .3s',
                  opacity: e.off ? .45 : 1,
                }}>
                  <rect className="eye-shape" x="-17" y="-26" width="34" height="52" rx="17" fill={eye} />
                  {!e.off && <circle cx={6} cy={-12} r="4.5" fill="#fff" opacity=".55" />}
                </g>
              </g>
              {/* che phần dưới mắt -> mắt cười ^ ^ */}
              <ellipse cx="0" cy="34" rx="30" ry="22" fill="var(--face)"
                style={{ transition: 'opacity .25s, transform .3s', opacity: e.cover === 'happy' ? 1 : 0, transform: e.cover === 'happy' ? 'translateY(0)' : 'translateY(14px)' }} />
              {/* che góc trên ngoài -> mắt buồn */}
              <path d={p.side < 0 ? 'M-30 -40 L30 -40 L-30 4 Z' : 'M30 -40 L-30 -40 L30 4 Z'} fill="var(--face)"
                style={{ transition: 'opacity .25s', opacity: e.cover === 'sad' ? 1 : 0 }} />
            </g>
          ))}
        </g>
        {e.cover === 'happy' && (
          <g fill="#FF7A59" opacity=".6">
            <ellipse cx="50" cy="104" rx="13" ry="6" />
            <ellipse cx="150" cy="104" rx="13" ry="6" />
          </g>
        )}
        {expression === 'speaking' && <rect className="mouth" x="86" y="108" width="28" height="10" rx="5" fill={eye} />}
        {e.dots && (
          <g fill="#8FA7B3">
            <circle className="think-dot" cx="150" cy="26" r="4" />
            <circle className="think-dot" cx="163" cy="20" r="4" />
            <circle className="think-dot" cx="176" cy="14" r="4" />
          </g>
        )}
        {e.zzz && (
          <text className="zzz" x="152" y="40" fill="#8FA7B3" fontFamily="var(--font)" fontWeight="700" fontSize="20">z</text>
        )}
        {e.off && (
          <g transform="translate(160 18)" stroke="#FF8A7E" strokeWidth="2.4" fill="none" strokeLinecap="round">
            <path d="M0 8a16 16 0 0 1 22 0M5 13a9 9 0 0 1 12 0" opacity=".9" />
            <circle cx="11" cy="18" r="1.4" fill="#FF8A7E" />
            <path d="M-2 0 24 24" />
          </g>
        )}
      </svg>
    </div>
  )
}
