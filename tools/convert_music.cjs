// 게임용 음악 변환: 44.1kHz 스테레오 16비트 WAV → 22.05kHz 모노 16비트 WAV (크기 약 1/4)
// 사용법: node tools/convert_music.cjs <원본 WAV 폴더> <출력 폴더>
const fs = require('fs'), path = require('path');
const [src, dst] = process.argv.slice(2);
if (!src || !dst) { console.log('사용법: node convert_music.cjs <원본 폴더> <출력 폴더>'); process.exit(1); }
fs.mkdirSync(dst, { recursive: true });
for (const f of fs.readdirSync(src).filter(n => /^ahs_music_.*\.wav$/i.test(n))) {
  const b = fs.readFileSync(path.join(src, f));
  if (b.toString('ascii', 0, 4) !== 'RIFF' || b.toString('ascii', 8, 12) !== 'WAVE') { console.log('건너뜀(WAV 아님):', f); continue; }
  // 청크 찾기
  let p = 12, fmt = null, data = null;
  while (p + 8 <= b.length) {
    const id = b.toString('ascii', p, p + 4), size = b.readUInt32LE(p + 4);
    if (id === 'fmt ') fmt = { ch: b.readUInt16LE(p + 10), sr: b.readUInt32LE(p + 12), bits: b.readUInt16LE(p + 22) };
    if (id === 'data') { data = { off: p + 8, size }; break; }
    p += 8 + size + (size & 1);
  }
  if (!fmt || !data || fmt.bits !== 16) { console.log('건너뜀(16비트 PCM 아님):', f); continue; }
  const frames = Math.floor(data.size / (2 * fmt.ch)), step = fmt.sr === 44100 || fmt.sr === 48000 ? 2 : 1;
  const outN = Math.floor(frames / step), out = Buffer.alloc(44 + outN * 2);
  for (let i = 0; i < outN; i++) {
    let sum = 0;
    for (let k = 0; k < step; k++) for (let c = 0; c < fmt.ch; c++) sum += b.readInt16LE(data.off + ((i * step + k) * fmt.ch + c) * 2);
    out.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(sum / (step * fmt.ch)))), 44 + i * 2);
  }
  const sr = fmt.sr / step;
  out.write('RIFF', 0); out.writeUInt32LE(36 + outN * 2, 4); out.write('WAVEfmt ', 8); out.writeUInt32LE(16, 16); out.writeUInt16LE(1, 20); out.writeUInt16LE(1, 22);
  out.writeUInt32LE(sr, 24); out.writeUInt32LE(sr * 2, 28); out.writeUInt16LE(2, 32); out.writeUInt16LE(16, 34); out.write('data', 36); out.writeUInt32LE(outN * 2, 40);
  fs.writeFileSync(path.join(dst, f), out);
  console.log(`${f}: ${(b.length / 1048576).toFixed(1)}MB → ${(out.length / 1048576).toFixed(1)}MB (${sr}Hz 모노)`);
}
