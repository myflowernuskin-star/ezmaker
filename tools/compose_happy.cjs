// AI 햄스터 비트 슬래시 — 신나는 음악 팩 (초등학생용 v2)
// 오리지널 음악 팩의 작곡 스크립트(compose_music.cjs)와 같은 방식: 외부 곡·샘플 없이 코드로 작곡하고 합성한다.
// 바뀐 점: 밝은 장조(I–V–vi–IV), 네 박 킥 + 2·4박 박수, 통통 튀는 옥타브 베이스, 경쾌한 5음 음계 멜로디, 짧은 곡(약 1분).
// 사용법: node tools/compose_happy.cjs <출력 폴더>
const fs = require('fs'), path = require('path');
const OUT = process.argv[2] || __dirname, SR = 44100, TAU = Math.PI * 2;
fs.mkdirSync(OUT, { recursive: true });
let seed = 1; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 * 2 - 1; };
const hz = n => 440 * 2 ** ((n - 69) / 12);
// id, 제목, BPM, 으뜸음(MIDI), 마디 수(카운트인 2 + 연주 + 마무리 2), 역할
const songs = [
  { id: 'ahs_music_happy_lobby_110_v02',   title: '햄스터 놀이터',   bpm: 110, root: 60, bars: 16, role: 'menu' },
  { id: 'ahs_music_happy_sparkle_100_v02', title: '반짝 출발',       bpm: 100, root: 62, bars: 26, role: 'game' },
  { id: 'ahs_music_happy_dance_104_v02',   title: '좌우 댄스',       bpm: 104, root: 60, bars: 26, role: 'game' },
  { id: 'ahs_music_happy_quest_108_v02',   title: '네 방향 모험',    bpm: 108, root: 65, bars: 28, role: 'game' },
  { id: 'ahs_music_happy_bounce_112_v02',  title: '통통 리듬',       bpm: 112, root: 62, bars: 28, role: 'game' },
  { id: 'ahs_music_happy_rush_118_v02',    title: '신나는 질주',     bpm: 118, root: 64, bars: 30, role: 'game' },
  { id: 'ahs_music_happy_champ_122_v02',   title: '햄스터 챔피언',   bpm: 122, root: 60, bars: 32, role: 'game' }
];
const PROG = [0, 7, 9, 5];                                   // I – V – vi – IV
const CHORD = [[0, 4, 7, 12], [0, 4, 7, 11], [0, 3, 7, 10], [0, 4, 7, 9]];
const PENTA = [0, 2, 4, 7, 9, 12, 14, 16];                   // 장조 5음 음계(밝은 느낌)
const RHYTHMS = [[0, 1, 2, 3, 4, 6], [0, 2, 3, 4, 5, 6], [0, 1, 3, 4, 6, 7], [0, 2, 4, 5, 6]];   // 8분음표 위치

function make(s) {
  const beat = 60 / s.bpm, musical = s.bars * 4 * beat, duration = musical + 2, N = Math.ceil(duration * SR);
  const L = new Float32Array(N), R = new Float32Array(N); seed = 4242 + s.bpm * 7 + s.root;
  function voice(time, dur, midi, gain, kind = 'pluck', pan = 0) {
    const start = Math.round(time * SR), n = Math.round(dur * SR), inc = TAU * hz(midi) / SR;
    const gl = Math.sqrt((1 - pan) / 2) * gain, gr = Math.sqrt((1 + pan) / 2) * gain; let ph = 0;
    for (let i = 0; i < n && start + i < N; i++) {
      const t = i / SR, rem = (n - i) / SR; let env, v;
      if (kind === 'pad') { env = Math.min(1, t / .08) * Math.min(1, rem / .2); v = Math.sin(ph) + .3 * Math.sin(ph * 2) + .12 * Math.sin(ph * 3); }
      else if (kind === 'bass') { env = Math.min(1, t / .005) * Math.min(1, rem / .03) * Math.exp(-t * 5); v = Math.sin(ph) + .35 * Math.sin(ph * 2) + .12 * Math.sin(ph * 3); }
      else if (kind === 'bell') { env = Math.min(1, t / .004) * Math.min(1, rem / .05) * Math.exp(-t * 7); v = Math.sin(ph) + .4 * Math.sin(ph * 2) + .1 * Math.sin(ph * 4); }
      else { env = Math.min(1, t / .006) * Math.min(1, rem / .04) * Math.exp(-t * 4.5); v = Math.sin(ph) + .45 * Math.sin(ph * 2) + .22 * Math.sin(ph * 3) + .1 * Math.sin(ph * 5); }
      const a = v * env; L[start + i] += a * gl; R[start + i] += a * gr; ph += inc;
    }
  }
  function drum(time, kind, amp = 1) {
    const dur = kind === 'kick' ? .28 : kind === 'clap' ? .2 : kind === 'open' ? .18 : .05;
    const st = Math.round(time * SR), n = Math.round(dur * SR); let p = 0, last = 0;
    for (let i = 0; i < n && st + i < N; i++) {
      const t = i / SR, noise = rnd(); let v = 0;
      if (kind === 'kick') { p += TAU * (50 + 120 * Math.exp(-t * 38)) / SR; v = Math.sin(p) * Math.exp(-t * 15) * .8 + noise * Math.exp(-t * 260) * .04; }
      else if (kind === 'clap') { const hp = noise - last, burst = (t < .012 || (t > .016 && t < .026) || t > .03) ? 1 : .3; v = hp * burst * Math.exp(-t * 22) * .2; }
      else { const hp = noise - last; v = hp * Math.exp(-t * (kind === 'open' ? 28 : 95)) * .06; }
      const a = v * amp * Math.min(1, t / .001) * Math.min(1, (dur - t) / .01); L[st + i] += a; R[st + i] += a; last = noise;
    }
  }
  const outroStart = s.bars - 2;
  const sectionOf = bar => s.role === 'menu' ? (bar < 8 ? 'groove' : 'chorus')
    : bar < 2 ? 'count_in' : bar >= outroStart ? 'outro' : ((bar - 2) % 16) < 8 ? 'verse' : 'chorus';
  const sections = [];
  for (let bar = 0; bar < s.bars; bar++) {
    const sect = sectionOf(bar), ci = Math.floor(bar / 1) % 4, root = s.root + PROG[ci] - (PROG[ci] > 6 ? 12 : 0), t = bar * 4 * beat;
    if (bar === 0 || sectionOf(bar - 1) !== sect) sections.push({ name: sect, startBar: bar, startTime: t });
    const chorus = sect === 'chorus', power = sect === 'count_in' ? .55 : sect === 'outro' ? .7 : chorus ? 1 : .82;
    // 화음 패드 (짧게 끊어 치는 오프비트 스탭)
    for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) voice(t + (k + .5) * beat, beat * .32, root + 12 + CHORD[ci][j], .028 * power, 'pad', [-.5, 0, .5][j]);
    if (bar === 0 && s.role === 'game') for (let k = 0; k < 4; k++) voice(t + k * beat, .08, k === 0 ? 96 : 91, .16, 'bell');   // 카운트인 클릭 4번
    if (sect === 'count_in') { for (let k = 0; k < 8; k++) if (bar === 1) drum(t + k * .5 * beat, 'hat', .5 + k * .06); continue; }
    for (let k = 0; k < 4; k++) {
      drum(t + k * beat, 'kick', power);                                     // 네 박 킥
      if (k % 2 === 1) drum(t + k * beat, 'clap', power);                    // 2·4박 박수
      drum(t + (k + .5) * beat, 'hat', power * .9);                          // 오프비트 하이햇
      if (chorus) { drum(t + (k + .25) * beat, 'hat', power * .45); drum(t + (k + .75) * beat, 'hat', power * .45); }
      if (k === 3 && bar % 2 === 1) drum(t + (k + .5) * beat, 'open', power * .7);
      voice(t + k * beat, beat * .42, root - 24, .2 * power, 'bass');       // 통통 튀는 옥타브 베이스
      voice(t + (k + .5) * beat, beat * .38, root - 12, .17 * power, 'bass');
    }
    if (bar % 8 === 7 && sect !== 'outro') for (let k = 0; k < 4; k++) drum(t + (3 + k * .25) * beat, 'clap', .55 + k * .12);   // 8마디마다 박수 필인
    // 반짝이는 16분음표 아르페지오 (후렴)
    if (chorus) for (let k = 0; k < 16; k++) voice(t + k * .25 * beat, beat * .2, root + 24 + CHORD[ci][k % 4], .035 * power, 'bell', k % 2 ? .45 : -.45);
    // 멜로디: 장조 5음 음계, 2마디 질문–대답
    if (sect !== 'outro' || bar === outroStart) {
      const rh = RHYTHMS[(bar + (chorus ? 2 : 0)) % 4], answer = bar % 2 === 1;
      rh.forEach((e, idx) => {
        let deg = (idx * (answer ? 2 : 1) + ci + (chorus ? 2 : 0)) % PENTA.length;
        if (answer && idx === rh.length - 1) deg = 0;                        // 대답은 으뜸음으로 마무리
        voice(t + e * .5 * beat, beat * (idx === rh.length - 1 ? .8 : .42), root + 12 + PENTA[deg], .12 * power, 'pluck', -.1);
      });
    }
    if (sect === 'outro' && bar === s.bars - 1) { drum(t, 'kick', 1); drum(t, 'open', .8); for (let j = 0; j < 4; j++) voice(t, beat * 3, root + CHORD[0][j] + 12, .06, 'pad', [-.5, -.2, .2, .5][j]); }
  }
  // 가벼운 스테레오 에코
  const d1 = Math.round(beat * .75 * SR), dryL = L.slice(), dryR = R.slice();
  for (let i = d1; i < N; i++) { L[i] += dryR[i - d1] * .12; R[i] += dryL[i - d1] * .12; }
  let sumL = 0, sumR = 0; for (let i = 0; i < N; i++) { sumL += L[i]; sumR += R[i]; } sumL /= N; sumR /= N;
  let peak = 0; for (let i = 0; i < N; i++) { const time = i / SR, fade = Math.min(1, time / .01, (duration - time) / .8); L[i] = Math.tanh((L[i] - sumL) * 1.4) * fade; R[i] = Math.tanh((R[i] - sumR) * 1.4) * fade; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); }
  const scale = .89 / peak, pcm = Buffer.alloc(N * 4);
  for (let i = 0; i < N; i++) { pcm.writeInt16LE(Math.round(L[i] * scale * 32767), i * 4); pcm.writeInt16LE(Math.round(R[i] * scale * 32767), i * 4 + 2); }
  const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + pcm.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(2, 22);
  h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 4, 28); h.writeUInt16LE(4, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(path.join(OUT, s.id + '.wav'), Buffer.concat([h, pcm]));
  const meta = { id: s.id, title: s.title, role: s.role, bpm: s.bpm, key: 'major', start: s.role === 'game' ? 2 * 4 * beat : null, end: s.role === 'game' ? outroStart * 4 * beat : null, len: musical, durationSeconds: duration, sections };
  fs.writeFileSync(path.join(OUT, s.id + '.json'), JSON.stringify(meta, null, 2));
  return meta;
}
const all = songs.map(make);
fs.writeFileSync(path.join(OUT, 'happy_manifest.json'), JSON.stringify(all, null, 2));
for (const m of all) console.log(`${m.id} · ${m.title} · ${m.bpm}BPM · 길이 ${m.len.toFixed(1)}초 · 블록 ${m.start ? m.start.toFixed(2) + '~' + m.end.toFixed(2) + '초' : '없음'}`);
