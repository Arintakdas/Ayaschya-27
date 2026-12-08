import { ImageResponse } from 'next/og';

export const runtime = 'edge';
export const alt = 'Ayaschya 27 — GCETTS Annual Techfest under Texavision 2k27';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#040c09',
          color: '#dff5e8',
          padding: '64px',
          border: '6px solid #39ff88',
        }}
      >
        <div style={{ fontSize: 22, color: '#39ff88', letterSpacing: 4 }}>
          GCETTS SERAMPORE // TEXAVISION 2K27 // AVENGERS: DOOMSDAY
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontSize: 88, fontWeight: 800 }}>
            AYASCHYA <span style={{ color: '#39ff88' }}>27</span>
          </div>
          <div style={{ fontSize: 30, color: '#b8d4c4' }}>
            19 Technical &amp; Arena Challenges &bull; Post-Quantum Secured Portals
          </div>
        </div>
        <div style={{ fontSize: 20, color: '#8fb3a2' }}>
          12 William Carey Road, Serampore, Hooghly, West Bengal 712201
        </div>
      </div>
    ),
    { ...size }
  );
}
