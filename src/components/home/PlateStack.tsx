import Image from 'next/image';
import type { CSSProperties } from 'react';

/**
 * An exploded stack of five machined plates, one per stage, top to bottom.
 *
 * The plates are cut from a plate photograph (an earlier design study,
 * assembly.jpg, 1000×1000) by scripts/cut-plates.cjs: each is a
 * neutral steel layer with an alpha mask, at the photo's own resolution.
 * The active plate is tinted at runtime: an overlay in the accent colour,
 * masked by the same image, blends with `mix-blend-mode: color`, so the
 * photo's shading, knurling and highlights stay and the hue follows the
 * palette. It also slides out a little. Decorative and unlabelled: the
 * stage list beside it carries the content.
 *
 * Crispness: the stack is shown at no more than half the source width
 * (230 CSS px for 576 source px, about 2.5×; 186 px on phones, about 3×),
 * so it stays sharp on retina screens.
 */

/** Plate rectangles in the source photo, from the cut script. */
const SOURCE = [
  { x: 203, y: 9, w: 571, h: 218 },
  { x: 208, y: 225, w: 555, h: 174 },
  { x: 219, y: 397, w: 517, h: 197 },
  { x: 214, y: 587, w: 543, h: 184 },
  { x: 205, y: 767, w: 551, h: 214 },
];
/** The crop of the photo the stack occupies. */
const BOX = { x: 200, y: 6, w: 577, h: 978 };
const pct = (v: number, of: number) => `${((v / of) * 100).toFixed(3)}%`;

export function PlateStack({
  active,
  reduce,
}: {
  active: number;
  reduce: boolean;
}) {
  const ease = reduce ? 'none' : undefined;
  return (
    <div
      aria-hidden='true'
      className='flex justify-center lg:justify-end lg:pr-6'>
      <div
        className='relative w-[min(186px,100%)] sm:w-[min(230px,100%)]'
        style={{ aspectRatio: `${BOX.w} / ${BOX.h}` }}>
        {SOURCE.map((r, i) => {
          const on = i === active;
          const src = `/images/home-stack/plate-${i + 1}.webp`;
          const place: CSSProperties = {
            left: pct(r.x - BOX.x, BOX.w),
            top: pct(r.y - BOX.y, BOX.h),
            width: pct(r.w, BOX.w),
            height: pct(r.h, BOX.h),
            zIndex: SOURCE.length - i, // upper plates sit over lower ones
          };
          return (
            <div
              key={i}
              className='stage-plate absolute isolate'
              style={{
                ...place,
                transform: on ? 'translate(-5%, -2%)' : 'none',
                transition: ease ?? 'transform 700ms cubic-bezier(.2,.7,.2,1)',
              }}>
              <Image
                src={src}
                alt=''
                width={r.w}
                height={r.h}
                unoptimized
                priority={false}
                className='block h-full w-full select-none'
                draggable={false}
              />
              {/* accent tint: keeps the photo's light and shade, takes the hue */}
              <div
                className='absolute inset-0'
                style={{
                  background: 'hsl(var(--signal))',
                  mixBlendMode: 'color',
                  WebkitMaskImage: `url("${src}")`,
                  maskImage: `url("${src}")`,
                  WebkitMaskSize: '100% 100%',
                  maskSize: '100% 100%',
                  opacity: on ? 1 : 0,
                  transition: ease ?? 'opacity 600ms ease',
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
