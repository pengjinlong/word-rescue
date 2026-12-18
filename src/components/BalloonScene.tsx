import type { RoundStatus } from '../core/engine';

interface BalloonSceneProps {
  mistakes: number;
  maxLives: number;
  status: RoundStatus;
  boostPulse: number;
}

/**
 * 山谷热气球救援插画场景：
 * - 剩余机会决定海拔高度（6 层高度对应 6 次机会）
 * - 拼对时火焰短暂增强，全部答对热气球升空
 * - 用尽机会热气球侧翻坠毁在山谷并燃起火焰、浓烟与火星
 */
export function BalloonScene({ mistakes, maxLives, status, boostPulse }: BalloonSceneProps) {
  const ratio = Math.min(1, Math.max(0, mistakes / maxLives));
  const isLost = status === 'lost';
  const balloonY = status === 'won' ? 24 : isLost ? 210 : 42 + ratio * 120;
  const balloonX = status === 'won' ? 174 : isLost ? 156 : 160 + (mistakes % 2 === 0 ? -5 : 5);
  const tilt = status === 'won' ? -4 : isLost ? 58 : mistakes % 2 === 0 ? -2.5 : 2.5;
  const altitudeMeters = status === 'won' ? 1200 : Math.max(0, (maxLives - mistakes) * 180);

  return (
    <div className={`scene-shell is-${status}`}>
      <svg
        className="scene-svg"
        viewBox="0 0 320 260"
        role="img"
        aria-label={
          isLost
            ? '热气球已坠毁并起火燃烧'
            : `热气球当前海拔 ${altitudeMeters} 米，剩余 ${maxLives - mistakes} 次机会`
        }
      >
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isLost ? '#94A3B8' : '#CFE6FA'} />
            <stop offset="55%" stopColor={isLost ? '#CBD5E1' : '#EAF4FC'} />
            <stop offset="100%" stopColor={isLost ? '#EAD8CE' : '#F8FBFD'} />
          </linearGradient>
          <linearGradient id="balloonGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={isLost ? '#C8553D' : '#F27A54'} />
            <stop offset="55%" stopColor={isLost ? '#9E3826' : '#E05A3F'} />
            <stop offset="100%" stopColor={isLost ? '#5C221A' : '#C4442C'} />
          </linearGradient>
          <linearGradient id="stripeGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isLost ? '#D4B483' : '#FFE1A8'} />
            <stop offset="100%" stopColor={isLost ? '#A37B4E' : '#F4B860'} />
          </linearGradient>
          <linearGradient id="farMount" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isLost ? '#7D8FA3' : '#8AA8C7'} />
            <stop offset="100%" stopColor={isLost ? '#A7B5C2' : '#B8CEE0'} />
          </linearGradient>
          <linearGradient id="nearMount" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={isLost ? '#475569' : '#3B6384'} />
            <stop offset="100%" stopColor={isLost ? '#2E3A47' : '#26455F'} />
          </linearGradient>
          <radialGradient id="fireGlow" cx="50%" cy="55%" r="50%">
            <stop offset="0%" stopColor="#FF9F1C" stopOpacity="0.58" />
            <stop offset="55%" stopColor="#E63946" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#E63946" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* 天空背景 */}
        <rect x="0" y="0" width="320" height="260" rx="18" fill="url(#skyGrad)" />

        {/* 太阳与微光 */}
        <circle
          cx="266"
          cy="46"
          r="26"
          fill={isLost ? '#CBD5E1' : '#FFE8B6'}
          opacity={isLost ? '0.45' : '0.7'}
        />
        <circle cx="266" cy="46" r="16" fill={isLost ? '#E2E8F0' : '#FFD166'} />

        {/* 云层 */}
        <g fill="#FFFFFF" opacity={isLost ? '0.52' : '0.88'}>
          <path d="M36 74c0-7 6-13 14-13 2-8 10-14 19-14 10 0 18 7 19 16 6 1 11 5 11 11 0 6-5 11-12 11H48c-7 0-12-5-12-11Z" />
          <path d="M214 114c0-5 4-9 10-9 2-6 7-10 14-10 7 0 13 5 14 11 4 1 8 4 8 8s-4 8-9 8h-28c-5 0-9-4-9-8Z" />
        </g>

        {/* 海拔标尺刻度（右侧 6 档） */}
        <g opacity="0.55">
          {Array.from({ length: maxLives }, (_, idx) => {
            const y = 52 + idx * 24;
            const active = idx >= mistakes && !isLost;
            return (
              <line
                key={idx}
                x1="296"
                y1={y}
                x2={active ? '308' : '302'}
                y2={y}
                stroke={active ? '#2A9D8F' : isLost ? '#C2412D' : '#94A3B8'}
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            );
          })}
        </g>

        {/* 远山 */}
        <path
          d="M0 198 L62 140 L122 182 L192 128 L262 178 L320 148 L320 260 L0 260 Z"
          fill="url(#farMount)"
        />

        {/* 近山与山谷 */}
        <path
          d="M0 218 L76 168 L152 216 L236 162 L320 208 L320 260 L0 260 Z"
          fill="url(#nearMount)"
        />

        {/* 山谷地面 */}
        <path
          d="M0 232 Q160 212 320 234 L320 260 L0 260 Z"
          fill={isLost ? '#2C4C46' : '#2A6F68'}
        />

        {/* 坠毁时的焦黑撞击坑与地面火光 */}
        {isLost && (
          <g>
            <ellipse cx="164" cy="232" rx="68" ry="26" fill="url(#fireGlow)" />
            <ellipse cx="164" cy="236" rx="44" ry="8" fill="#1E293B" opacity="0.55" />
            <ellipse cx="160" cy="236" rx="28" ry="5" fill="#0F172A" opacity="0.6" />
          </g>
        )}

        {/* 坠毁升腾浓烟（在残骸后方上升） */}
        {isLost && (
          <g className="crash-smoke-layer" aria-hidden="true">
            <circle className="crash-smoke s1" cx="152" cy="184" r="14" fill="#334155" />
            <circle className="crash-smoke s2" cx="168" cy="176" r="17" fill="#475569" />
            <circle className="crash-smoke s3" cx="144" cy="166" r="12" fill="#334155" />
            <circle className="crash-smoke s4" cx="176" cy="158" r="15" fill="#64748B" />
          </g>
        )}

        {/* 热气球主体（坠毁时侧倒在地面并呈现破损感） */}
        <g
          className="balloon-group"
          style={{
            transform: `translate(${balloonX}px, ${balloonY}px) rotate(${tilt}deg)`,
          }}
        >
          {/* 吊篮绳索：正常时笔直，坠毁时松垮 */}
          {isLost ? (
            <>
              <path
                d="M-8 36 Q-14 44 -4 52"
                fill="none"
                stroke="#334155"
                strokeWidth="1.6"
              />
              <path
                d="M8 36 Q16 42 10 50"
                fill="none"
                stroke="#334155"
                strokeWidth="1.6"
              />
            </>
          ) : (
            <>
              <line x1="-8" y1="36" x2="-6" y2="50" stroke="#475569" strokeWidth="1.6" />
              <line x1="8" y1="36" x2="6" y2="50" stroke="#475569" strokeWidth="1.6" />
            </>
          )}

          {/* 正常喷火火焰（命中或升空时亮起） */}
          {!isLost && (status === 'won' || boostPulse > 0) && (
            <path
              key={boostPulse}
              className="balloon-flame"
              d="M0 44 C-5 39 -4 34 0 30 C4 34 5 39 0 44 Z"
              fill="#FFB703"
            />
          )}

          {/* 气球球囊 */}
          <path
            d={
              isLost
                ? 'M0 -28 C22 -26 31 -9 24 12 C20 24 13 31 10 36 L-10 36 C-15 30 -25 22 -26 8 C-28 -11 -18 -27 0 -28 Z'
                : 'M0 -32 C24 -32 34 -12 28 10 C24 23 14 31 10 36 L-10 36 C-14 31 -24 23 -28 10 C-34 -12 -24 -32 0 -32 Z'
            }
            fill="url(#balloonGrad)"
          />

          {/* 气球装饰竖条纹 */}
          <path
            d="M0 -28 C10 -28 15 -10 12 10 C10 22 6 31 4 36 L-4 36 C-6 31 -10 22 -12 10 C-15 -10 -10 -28 0 -28 Z"
            fill="url(#stripeGrad)"
          />
          <path
            d="M-24 10 Q0 16 24 10"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2"
            opacity={isLost ? '0.28' : '0.55'}
          />

          {/* 坠毁时的球囊焦痕破口 */}
          {isLost && (
            <g>
              <path
                d="M-14 -4 L-5 2 L-11 9 L-1 13 L-9 20 L-18 11 Z"
                fill="#1E293B"
                opacity="0.72"
              />
              <path
                d="M6 -10 L13 -4 L9 3 L16 8"
                fill="none"
                stroke="#1E293B"
                strokeWidth="2.2"
                strokeLinecap="round"
                opacity="0.65"
              />
            </g>
          )}

          {/* 气球底口环 */}
          <rect x="-11" y="34" width="22" height="4" rx="2" fill="#1D3557" />

          {/* 吊篮（坠毁时歪斜脱落感） */}
          <g transform={isLost ? 'translate(5, 2) rotate(18)' : undefined}>
            <rect x="-10" y="50" width="20" height="14" rx="3.5" fill="#9A6B41" />
            <rect x="-11" y="48" width="22" height="3.5" rx="1.5" fill="#6F4929" />
          </g>
        </g>

        {/* 坠毁前景熊熊烈火与飞溅火星 */}
        {isLost && (
          <g className="crash-fire-layer" aria-hidden="true">
            {/* 左侧副火舌 */}
            <path
              className="crash-flame f-side"
              d="M142 234 C131 223 133 206 144 196 C142 206 150 207 151 218 C154 211 157 216 155 234 Z"
              fill="#E63946"
            />
            {/* 中央主火舌 */}
            <path
              className="crash-flame f-main"
              d="M164 236 C146 224 148 198 164 182 C163 196 175 198 178 214 C182 204 186 218 179 236 Z"
              fill="#F77F00"
            />
            {/* 右侧副火舌 */}
            <path
              className="crash-flame f-side-r"
              d="M182 235 C175 224 178 211 187 202 C187 210 194 212 193 224 C196 228 192 235 182 235 Z"
              fill="#E63946"
            />
            {/* 内层亮黄火芯 */}
            <path
              className="crash-flame f-core"
              d="M164 235 C155 227 157 211 165 201 C167 210 173 213 173 224 C174 229 170 235 164 235 Z"
              fill="#FFD166"
            />
            <path
              className="crash-flame f-core-sm"
              d="M146 234 C141 228 142 219 147 213 C149 219 152 222 151 234 Z"
              fill="#FFE599"
            />

            {/* 向上飞溅的火星 */}
            <circle className="crash-ember e1" cx="148" cy="196" r="2.2" fill="#FFB703" />
            <circle className="crash-ember e2" cx="168" cy="186" r="2.6" fill="#FF7B00" />
            <circle className="crash-ember e3" cx="184" cy="198" r="2" fill="#FFD166" />
            <circle className="crash-ember e4" cx="158" cy="178" r="1.8" fill="#FB8500" />
          </g>
        )}
      </svg>

      <div className={`scene-altitude${isLost ? ' is-crashed' : ''}`}>
        <span>{isLost ? '热气球已坠毁' : '热气球海拔'}</span>
        <strong>{altitudeMeters} m</strong>
      </div>
    </div>
  );
}
