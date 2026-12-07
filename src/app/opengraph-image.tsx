import { ImageResponse } from 'next/og';

export const alt = 'Damilola Oduronbi: I build products.';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

/** Social card: the hero line on the default dark theme with the coral accent. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '0 96px',
          background: '#171717',
          color: '#f2f1ed',
          fontFamily: 'Georgia, serif',
        }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            fontSize: 28,
            letterSpacing: 4,
            textTransform: 'uppercase',
            color: '#b8b7b2',
          }}>
          <div
            style={{
              width: 48,
              height: 2,
              background: '#ff7847',
              marginRight: 20,
            }}
          />
          Damilola Oduronbi
        </div>
        <div style={{ marginTop: 32, fontSize: 104, lineHeight: 1 }}>
          I build products.
        </div>
        <div
          style={{
            marginTop: 20,
            fontSize: 56,
            lineHeight: 1.1,
            fontStyle: 'italic',
            color: '#d4d3cf',
          }}>
          And, more importantly, better ways to build them.
        </div>
      </div>
    ),
    size
  );
}
