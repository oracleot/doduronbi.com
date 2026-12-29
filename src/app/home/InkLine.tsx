import s from "./ink-line.module.css";

// A continuous pen stroke links the sections without competing with their type.
export function InkLine({kind}:{kind:"hero"|"practice"|"method"}){
  const shapes={
    hero:{viewBox:"0 0 236 50",d:"M4 31 C22 34 39 30 53 22 S81 3 90 8 C109 18 72 47 68 29 C65 14 104 9 119 18 S137 38 153 31 C170 25 176 9 192 12 S215 34 232 19",echo:"M196 34 L210 27"},
    practice:{viewBox:"0 0 306 128",d:"M5 94 C45 99 94 78 111 43 C126 11 89 4 83 35 C77 68 133 91 170 65 C201 43 180 14 161 27 C147 39 166 77 206 79 C236 81 257 66 279 92 L294 114 M275 110 L295 115 L297 94",echo:"M18 106 C41 110 61 103 75 97 M244 44 L252 38"},
    method:{viewBox:"0 0 278 62",d:"M3 39 C28 35 42 12 66 15 C87 17 72 49 57 43 C41 36 76 1 106 13 S147 54 174 43 C199 33 184 7 168 17 C155 29 196 52 223 42 S256 17 274 20",echo:"M218 55 C233 52 246 45 255 38"}
  }[kind];
  return <svg className={s.inkLine+" "+(kind==="hero"?s.inkHero:kind==="practice"?s.inkPractice:s.inkMethod)} viewBox={shapes.viewBox} fill="none" aria-hidden="true" focusable="false">
    <path className={s.inkStroke} pathLength={1} d={shapes.d} stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
    <path d={shapes.echo} stroke="currentColor" strokeWidth={1} strokeLinecap="round" opacity={.52} vectorEffect="non-scaling-stroke"/>
  </svg>;
}
