
// ==========================================
// 🎵 Sound Engine (v70.2 Full Uncompressed)
// ==========================================
const Sound = (function() {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const masterGain = ctx.createGain();
  masterGain.gain.value = 0.3; 
  masterGain.connect(ctx.destination);

  let isMuted = true;
  let isPlaying = false;
  let timerID = null;
  let nextTime = 0;
  let tick = 0;
  let currentBgmType = null;

  function playEPiano(freq, t, dur) {
    if (isMuted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const pan = ctx.createStereoPanner();
    
    osc.type = 'sine';
    osc.frequency.value = freq;
    
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 4;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.1;
    lfo.connect(lfoGain);
    lfoGain.connect(gain.gain);
    lfo.start(t);

    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.6, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.01, t + dur * 1.5);
    
    pan.pan.value = Math.sin(t) * 0.3;

    osc.connect(gain);
    gain.connect(pan);
    pan.connect(masterGain);
    
    osc.start(t);
    osc.stop(t + dur * 2);
  }

  function playGuitar(freq, t, dur) {
    if (isMuted) return;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(freq * 4, t);
    filter.frequency.exponentialRampToValueAtTime(freq, t + 0.1);

    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);
    
    osc.start(t);
    osc.stop(t + dur);
  }

  function playLead(freq, t, dur) {
    if (isMuted) return;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc1.type = 'sawtooth';
    osc2.type = 'square';
    
    osc1.frequency.value = freq;
    osc2.frequency.value = freq * 1.003;
    
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + dur * 0.9);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(masterGain);
    
    osc1.start(t);
    osc1.stop(t + dur);
    osc2.start(t);
    osc2.stop(t + dur);
  }

  function playBass(freq, t, dur) {
    if (isMuted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    osc.type = 'square';
    osc.frequency.value = freq;
    
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + dur);

    osc.connect(gain);
    gain.connect(masterGain);
    
    osc.start(t);
    osc.stop(t + dur);
  }

  function playDrum(type, t) {
    if (isMuted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    
    if (type === 'K') {
      osc.frequency.setValueAtTime(150, t);
      osc.frequency.exponentialRampToValueAtTime(0.01, t + 0.5);
      gain.gain.setValueAtTime(1, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.5);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(t);
      osc.stop(t + 0.5);
    } else if (type === 'S') {
      const buf = ctx.createBuffer(1, ctx.sampleRate * 0.1, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      
      gain.gain.setValueAtTime(0.5, t);
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
      
      src.connect(gain);
      gain.connect(masterGain);
      src.start(t);
    }
  }

  // Note Data
  const F = { 
    A2:110.0, C3:130.8, D3:146.8, E3:164.8, F3:174.6, G3:196.0, 
    A3:220.0, B3:246.9, C4:261.6, D4:293.7, E4:329.6, F4:349.2, G4:392.0, GS4:415.3, 
    A4:440.0, B4:493.9, C5:523.3, D5:587.3, E5:659.3, F5:698.5, G5:784.0, A5:880.0, x:0 
  };
  
  const Daily = {
    tempo: 110, len: 64,
    mel: [F.A4,F.x, F.G4,F.x, F.F4,F.x, F.G4,F.x, F.E4,F.x, F.x,F.x, F.D4,F.E4, F.F4,F.G4, F.A4,F.x, F.C5,F.x, F.B4,F.x, F.G4,F.x, F.A4,F.x, F.x,F.x, F.x,F.x, F.x,F.x, F.F4,F.x, F.A4,F.x, F.G4,F.x, F.C5,F.x, F.B4,F.x, F.G4,F.x, F.E4,F.x, F.C4,F.x, F.D4,F.x, F.x,F.x, F.E4,F.x, F.x,F.x, F.C4,F.x, F.x,F.x, F.x,F.x, F.x,F.x, F.x,F.x],
    arp: [F.F3,F.A3,F.C4,F.A3, F.G3,F.B3,F.D4,F.B3, F.E3,F.G3,F.B3,F.G3, F.A3,F.C4,F.E4,F.C4, F.F3,F.A3,F.C4,F.A3, F.G3,F.B3,F.D4,F.B3, F.A3,F.C4,F.E4,F.C4, F.A3,F.C4,F.E4,F.C4, F.F3,F.A3,F.C4,F.A3, F.G3,F.B3,F.D4,F.B3, F.E3,F.G3,F.B3,F.G3, F.A3,F.C4,F.E4,F.C4, F.D3,F.F3,F.A3,F.F3, F.G3,F.B3,F.D4,F.B3, F.C3,F.E3,F.G3,F.E3, F.C3,F.E3,F.G3,F.E3],
    bass: [F.F3,0,0,0, F.G3,0,0,0, F.E3,0,0,0, F.A3,0,0,0, F.F3,0,0,0, F.G3,0,0,0, F.A3,0,0,0, 0,0,0,0, F.F3,0,0,0, F.G3,0,0,0, F.E3,0,0,0, F.A3,0,0,0, F.D3,0,0,0, F.G3,0,0,0, F.C3,0,0,0, 0,0,0,0],
    drm: ['K',0,0,0, 'K',0,0,0, 'K',0,0,0, 'K',0,0,0, 'K',0,0,0, 'K',0,0,0, 'K',0,0,0, 'K',0,0,0, 'K',0,0,0, 'K',0,0,0, 'K',0,0,0, 'K',0,0,0, 'K',0,0,0, 'K',0,0,0, 'K',0,0,0, 'K',0,0,0]
  };
  const Match = {
    tempo: 150, len: 64,
    mel: [F.A4,F.x, F.A4,F.B4, F.C5,F.x, F.A4,F.x, F.E5,F.x, F.D5,F.x, F.C5,F.B4, F.A4,F.G4, F.F4,F.x, F.F4,F.G4, F.A4,F.x, F.F4,F.x, F.C5,F.x, F.B4,F.x, F.A4,F.G4, F.F4,F.E4, F.D4,F.x, F.F4,F.x, F.A4,F.x, F.D5,F.x, F.B4,F.x, F.G4,F.x, F.D4,F.x, F.B3,F.x, F.E4,F.x, F.GS4,F.x, F.B4,F.x, F.E5,F.x, F.A4,F.x, F.x,F.x, F.x,F.x, F.x,F.x],
    bass: [F.A3,F.A2, F.A3,F.A2, F.A3,F.A2, F.A3,F.A2, F.A3,F.A2, F.A3,F.A2, F.A3,F.A2, F.A3,F.A2, F.F3,F.F2, F.F3,F.F2, F.F3,F.F2, F.F3,F.F2, F.F3,F.F2, F.F3,F.F2, F.F3,F.F2, F.F3,F.F2, F.G3,F.G2, F.G3,F.G2, F.G3,F.G2, F.G3,F.G2, F.G3,F.G2, F.G3,F.G2, F.G3,F.G2, F.G3,F.G2, F.E3,F.E2, F.E3,F.E2, F.E3,F.E2, F.E3,F.E2, F.E3,F.E2, F.A3,F.A2, F.A3,F.A2, F.A3,F.x, F.A3,F.x],
    drm: ['K',0,'S',0, 'K',0,'S',0, 'K',0,'S',0, 'K',0,'S',0, 'K',0,'S',0, 'K',0,'S',0, 'K',0,'S',0, 'K',0,'S',0, 'K',0,'S',0, 'K',0,'S',0, 'K',0,'S',0, 'K',0,'S',0, 'K',0,'S',0, 'K','K','S','S', 'K',0,'S',0],
    arp: []
  };
  const Finals = {
    tempo: 178, len: 64,
    mel: [F.A4,F.x, F.A4,F.B4, F.C5,F.x, F.A4,F.x, F.E5,F.x, F.F5,F.E5, F.D5,F.C5, F.B4,F.G4, F.A4,F.x, F.A4,F.B4, F.C5,F.x, F.E5,F.x, F.F5,F.x, F.E5,F.D5, F.C5,F.B4, F.A4,F.G4, F.F4,F.x, F.A4,F.x, F.D5,F.x, F.A4,F.x, F.G4,F.x, F.B4,F.x, F.D5,F.x, F.G4,F.x, F.E4,F.x, F.GS4,F.x, F.B4,F.x, F.E5,F.x, F.A5,F.x, F.x,F.x, F.A5,F.x, F.x,F.x],
    bass: [F.A2,F.A2, F.A2,F.A2, F.A2,F.A2, F.A2,F.A2, F.G2,F.G2, F.G2,F.G2, F.G2,F.G2, F.G2,F.G2, F.F2,F.F2, F.F2,F.F2, F.F2,F.F2, F.F2,F.F2, F.E2,F.E2, F.E2,F.E2, F.E2,F.E2, F.E2,F.E2, F.D2,F.D2, F.D2,F.D2, F.D2,F.D2, F.D2,F.D2, F.G2,F.G2, F.G2,F.G2, F.G2,F.G2, F.G2,F.G2, F.E2,F.E2, F.E2,F.E2, F.E2,F.E2, F.E2,F.E2, F.A2,F.A2, F.A2,F.A2, F.A2,F.x, F.A2,F.x],
    arp: [F.A3,F.C4, F.E4,F.A4, F.A3,F.C4, F.E4,F.A4, F.A3,F.C4, F.E4,F.A4, F.A3,F.C4, F.E4,F.A4, F.F3,F.A3, F.C4,F.F4, F.F3,F.A3, F.C4,F.F4, F.F3,F.A3, F.C4,F.F4, F.F3,F.A3, F.C4,F.F4, F.D3,F.F3, F.A3,F.D4, F.D3,F.F3, F.A3,F.D4, F.G3,F.B3, F.D4,F.G4, F.G3,F.B3, F.D4,F.G4, F.E3,F.GS3, F.B3,F.E4, F.E3,F.GS3, F.B3,F.E4, F.A3,F.C4, F.E4,F.A4, F.A3,F.C4, F.E4,F.A4],
    drm: ['K',0,'S',0, 'K',0,'S',0, 'K','K','S',0, 'K',0,'S','S', 'K',0,'S',0, 'K',0,'S',0, 'K','K','S',0, 'K',0,'S','S', 'K',0,'S',0, 'K',0,'S',0, 'K','K','S',0, 'K',0,'S','S', 'K',0,'S',0, 'K',0,'S',0, 'K','K','S',0, 'K',0,'S',0]
  };

  function scheduler() {
    let song = Daily;
    if(currentBgmType === 'match') song = Match;
    if(currentBgmType === 'finals') song = Finals; 
    
    const noteLen = 60 / song.tempo / 4; 
    const lookahead = 0.1;
    
    while (nextTime < ctx.currentTime + lookahead) {
      const i = tick % song.len;
      
      if (song.mel && song.mel[i]) {
        if (currentBgmType === 'daily') playEPiano(song.mel[i], nextTime, noteLen * 2);
        else playLead(song.mel[i], nextTime, noteLen * 1.5);
      }
      if (song.bass && song.bass[i]) playBass(song.bass[i], nextTime, noteLen);
      if (song.arp && song.arp[i]) playGuitar(song.arp[i], nextTime, noteLen);
      if (song.drm && song.drm[i]) playDrum(song.drm[i], nextTime);
      
      nextTime += noteLen;
      tick++;
    }
    
    if (isPlaying) timerID = requestAnimationFrame(scheduler);
  }

  function playSE(type) {
    if (isMuted) return;
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(masterGain);
    
    if (type === 'whistle') {
      osc.type = 'triangle'; 
      osc.frequency.setValueAtTime(2000, t); 
      osc.frequency.linearRampToValueAtTime(1500, t + 0.1);
      gain.gain.setValueAtTime(0.5, t); 
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.8);
      osc.start(t); 
      osc.stop(t + 0.8);
    } else if (type === 'spike') {
      osc.type = 'sawtooth'; 
      osc.frequency.setValueAtTime(300, t); 
      osc.frequency.exponentialRampToValueAtTime(10, t + 0.2);
      gain.gain.setValueAtTime(0.8, t); 
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
      osc.start(t); 
      osc.stop(t + 0.2);
    } else if (type === 'recv') {
      osc.type = 'sine'; 
      osc.frequency.setValueAtTime(150, t); 
      osc.frequency.linearRampToValueAtTime(100, t + 0.1);
      gain.gain.setValueAtTime(0.8, t); 
      gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
      osc.start(t); 
      osc.stop(t + 0.15);
    }
  }

  return {
    init: function() { 
      if (ctx.state === 'suspended') ctx.resume(); 
      isMuted = false; 
      this.updateBtn(); 
    },
    toggleMute: function() { 
      isMuted = !isMuted; 
      if (!isMuted && ctx.state === 'suspended') ctx.resume(); 
      this.updateBtn(); 
    },
    updateBtn: function() { 
      const b = document.getElementById('btn-sound');
      if (b) {
        b.innerText = isMuted ? "🔇" : "🔊";
        b.classList.toggle('on', !isMuted);
      }
    },
    playBGM: function(t) {
      if (ctx.state === 'suspended') ctx.resume();
      if (isPlaying && currentBgmType === t) return;
      this.stopBGM();
      currentBgmType = t;
      isPlaying = true;
      tick = 0;
      nextTime = ctx.currentTime + 0.1;
      scheduler();
    },
    stopBGM: function() {
      isPlaying = false;
      if (timerID) cancelAnimationFrame(timerID);
    },
    playSE: playSE
  };
})();

// ==========================================
// 定数・データ定義
// ==========================================

let __teamSortMode = 'grade'; // grade | total | height
let __teamFilterMode = 'all'; // all | starters | libero

function __updateTeamToolLabels() {
  const s = document.getElementById('btn-team-sort');
  if (s) {
    const label = (__teamSortMode === 'grade') ? '学年' : (__teamSortMode === 'total') ? '総合' : '身長';
    s.textContent = `並び: ${label}`;
  }
  const f = document.getElementById('btn-team-filter');
  if (f) {
    const label = (__teamFilterMode === 'all') ? '全員' : (__teamFilterMode === 'starters') ? 'スタメン' : 'リベロ';
    f.textContent = `表示: ${label}`;
  }
}

function CycleTeamSort() {
  __teamSortMode = (__teamSortMode === 'grade') ? 'total' : (__teamSortMode === 'total') ? 'height' : 'grade';
  __updateTeamToolLabels();
  UpdateUISoon();
}

function CycleTeamFilter() {
  __teamFilterMode = (__teamFilterMode === 'all') ? 'starters' : (__teamFilterMode === 'starters') ? 'libero' : 'all';
  __updateTeamToolLabels();
  UpdateUISoon();
}

const POS = ['OH', 'MB', 'S', 'L'];
const STATS = [
  {id:'pow', n:'パワー'}, {id:'jmp', n:'バネ'}, {id:'spd', n:'瞬発'}, 
  {id:'tec', n:'技巧'}, {id:'iq', n:'思考'}, {id:'srv', n:'サーブ'}, 
  {id:'rec', n:'守備'}, {id:'tos', n:'トス'}
];
const MENU = [
  {id:'spike', n:'スパイク', s:['pow','jmp','tec']}, {id:'def', n:'レシーブ', s:['rec','spd','iq']}, 
  {id:'serve', n:'サーブ', s:['srv','pow','tec']}, {id:'toss', n:'トス', s:['tos','iq','tec']}, 
  {id:'study', n:'座学', s:['iq','tos']}, {id:'block', n:'ブロック', s:['jmp','pow','iq']}, 
  {id:'tact', n:'戦術', s:['iq','rec']}, {id:'muscle', n:'筋力', s:['pow']}, 
  {id:'condi', n:'調整', s:['pow','jmp','spd','srv','rec','tos','tec','iq']}, {id:'pos', n:'適正', s:[]}
];

const SKILLS = [
  {id:'muscle',n:'脳筋',t:'p', cat:'atk', desc:'パワー+10'},
  {id:'blockout',n:'ブロックアウト〇',t:'p', cat:'atk', desc:'敵のブロック評価を0.9倍にして計算'},
  {id:'feint',n:'フェイント〇',t:'p', cat:'atk', desc:'技巧+8、決定率さらに+8%'},
  {id:'rebound',n:'リバウンド〇',t:'p', cat:'atk', desc:'ブロックされた時、40%の確率で拾い直す'},
  {id:'trust',n:'圧倒的信頼',t:'p', cat:'atk', desc:'チームが負けている時、全能力+10'},
  {id:'straight',n:'ストレート打ち',t:'p', cat:'atk', desc:'技巧+5、パワー+5'},
  {id:'inner',n:'インナー打ち',t:'p', cat:'atk', desc:'技巧+10'},
  {id:'backswing',n:'大きなバックスイング',t:'p', cat:'atk', desc:'バネ+10'},
  {id:'wrist',n:'手首打ち',t:'p', cat:'atk', desc:'技巧+10、バネ+10、パワー-5'},
  {id:'turn',n:'ターン打ち',t:'p', cat:'atk', desc:'技巧+8、バネ+5'},
  {id:'circular',n:'サーキュラー',t:'p', cat:'atk', desc:'パワー+10、敵ブロック評価-10'},
  {id:'yakult',n:'ヤクルトジャンパー',t:'n', cat:'atk', desc:'バネ-20'},
  {id:'fukashi',n:'フカし癖',t:'n', cat:'atk', desc:'パワー+5だが、ミス率+10%'},
  {id:'under',n:'下に打ちすぎ',t:'n', cat:'atk', desc:'スパイクミス率+5%'},

  {id:'commit',n:'コミットブロック',t:'p', cat:'blk', desc:'思考+10'},
  {id:'step',n:'大きな一歩',t:'p', cat:'blk', desc:'瞬発+10'},
  {id:'lead',n:'リードブロック',t:'p', cat:'blk', desc:'瞬発+10'},
  {id:'laststand',n:'最後の踏ん張り',t:'p', cat:'blk', desc:'バネ・パワー・思考・瞬発がすべて+5'},
  {id:'onetouch',n:'ワンタッチ〇',t:'p', cat:'blk', desc:'ブロック接触時、敵スパイク威力を50%に減衰'},
  {id:'mathoa',n:'ウオール・マソア',t:'p', cat:'blk', desc:'敵スパイク威力を計算前に0.9倍にする(威圧)'},
  {id:'handbad',n:'手の出し方×',t:'n', cat:'blk', desc:'バネ・パワー・思考・瞬発がすべて-5'},
  {id:'blkskip',n:'ブロックさぼり癖',t:'n', cat:'blk', desc:'10%の確率でブロックに参加しない'},

  {id:'srvrec',n:'サーブレシーブ〇',t:'p', cat:'rec', desc:'守備+10'},
  {id:'dig',n:'ディグ〇',t:'p', cat:'rec', desc:'守備+5、瞬発+5、思考+5'},
  {id:'overcut',n:'なんか上がるオーバーカット',t:'p', cat:'rec', desc:'守備+10。失敗時、5%で強制成功'},
  {id:'readspk',n:'スパイクコース読み〇',t:'p', cat:'rec', desc:'守備+10'},
  {id:'firststep',n:'素早い一歩目',t:'p', cat:'rec', desc:'瞬発+5'},
  {id:'flying',n:'フライングレシーブ',t:'p', cat:'rec', desc:'守備+3、瞬発+3'},
  {id:'pancake',n:'パンケーキ',t:'p', cat:'rec', desc:'レシーブ失敗時、5%で強制成功(神プレー)'},
  {id:'reflex',n:'光の反射速度',t:'p', cat:'rec', desc:'瞬発+10'},
  {id:'libero',n:'小さくて大きな存在',t:'p', cat:'rec', desc:'リベロ時のみ、守備・瞬発・思考+5'},
  {id:'swingarm',n:'腕ふりレシーブ',t:'n', cat:'rec', desc:'守備・瞬発・思考-5'},
  {id:'immobile',n:'動かない脚',t:'n', cat:'rec', desc:'瞬発-10'},
  {id:'recskip',n:'レシーブさぼり癖',t:'n', cat:'rec', desc:'5%の確率でレシーブ反応しない'},

  {id:'soft',n:'ふんわりタッチ',t:'p', cat:'tos', desc:'トス+8、トスミス率-5%'},
  {id:'onehand',n:'ワンハンドトス',t:'p', cat:'tos', desc:'5%の確率で敵ブロック力を-5する'},
  {id:'brain',n:'チームの脳',t:'p', cat:'tos', desc:'トス+10'},
  {id:'cover',n:'上にあげればカバーする',t:'p', cat:'rec', desc:'セッター時、敵スパイク威力-5(カバー)'},
  {id:'dump',n:'ツー〇',t:'p', cat:'atk', desc:'ツーアタック時、パワー+7、技巧+7'},
  {id:'backtoss',n:'バックトス〇',t:'p', cat:'tos', desc:'バックアタックへのトス成功率UP'},
  {id:'dribble',n:'ドリブル癖',t:'n', cat:'tos', desc:'トスミス率+5%'},
  {id:'monotone',n:'単調すぎるトス',t:'n', cat:'tos', desc:'トス-10'},
  {id:'longbad',n:'長めのトス×',t:'n', cat:'tos', desc:'オープントス時、トス-8'},

  {id:'spksrv',n:'スパイクサーブ',t:'p', cat:'srv', desc:'サーブ・パワー・技巧+10。エース率+2%、ミス率+10%'},
  {id:'jmpfloat',n:'ジャンプフローターサーブ',t:'p', cat:'srv', desc:'サーブ・パワー・技巧+5'},
  {id:'float',n:'フローターサーブ',t:'p', cat:'srv', desc:'サーブ+5'},
  {id:'nospin',n:'無回転サーブ',t:'p', cat:'srv', desc:'パワー+5'},
  {id:'netmid',n:'ネット中腹サーブ',t:'n', cat:'srv', desc:'エース率-5%、ミス率+10%'},
  {id:'pressbad',n:'プレッシャー×',t:'n', cat:'srv', desc:'サーブ・パワー・技巧-10'},
  {id:'justin',n:'極端な入れサー',t:'n', cat:'srv', desc:'威力0。ミス率0%(絶対に入る)'}
];

const S_NAMES = ["佐藤","鈴木","高橋","田中","伊藤","渡辺","山本","中村","小林","加藤","吉田","山田","山口","松本","井上","木村","林","清水","山崎","池田","阿部","橋本","山下","森","石川","中島","前田","藤田","小川","後藤","村上","近藤","石井","斉藤","坂本","遠藤","青木","藤井","西村","福田"];
const F_NAMES = ["蓮","大翔","悠真","陽翔","湊","一樹","拓海","翔太","健太","翼","陸","奏太","朝陽","英寿","翔平","大和","樹","陽太","颯太","悠人","陸斗","結翔","春馬","優","勇気","誠","龍二","祐介","健司","雅人","智也","和也","達也","隼人","直人","大輝","光","輝","修平","涼太"];
const LOGS = {
  atk: ["スパイク炸裂！","ブロックの上から叩いた！","コースギリギリ！","豪快な一撃！","技ありフェイント！"], 
  quick: ["鮮やかな速攻！","相手を置き去りにした！","Cクイック！","コンビネーション抜群！"], 
  blk: ["ドシャット！","止めた！","壁となった！","ワンタッチ！"],
  ace: ["サービスエース！","ノータッチ！","相手を崩した！"], 
  miss: ["痛恨のミス...","アウト...","ネットにかかった..."], 
  nice_toss: ["絶妙なトス！","セッターの完璧な組み立て！","トスワークでブロックを振った！"], 
  blk_2: ["2枚ブロックで止めた！","MBが追いついた！","壁が高い！"], 
  blk_late_h: ["遅れたが高さでカバー！","長い腕が残った！","脅威のリーチ！"], 
  blk_late: ["ブロックが割れた...","MBが間に合わない...","1枚ブロック..."],
  rec_nice: ["ナイスレシーブ！","よく上げた！","スーパーディグ！"], 
  rec_fail: ["強烈なスパイク...","レシーブ弾かれた...","反応できない..."], 
  rebound: ["ブロックに当てて拾った！","リバウンド成功！","ナイスフォロー！"], 
  toss_miss: ["トスが乱れた...","ドリブル...","コンビが合わない..."], 
  rec_pop: ["レシーブが大きすぎた...","お見合い...","弾いてしまった..."], 
  pancake: ["パンケーキで拾った！","執念のレシーブ！"], 
  mathoa: ["ウオール・マソア発動！","壁が立ちはだかる！"]
};
const COND = [{n:'😫', v:0.8}, {n:'😞', v:0.9}, {n:'😐', v:1.0}, {n:'🙂', v:1.05}, {n:'😁', v:1.1}, {n:'🤡', v:0}];

function Pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function GetCondVal(p) { return p.cond === 5 ? (Math.random() < 0.5 ? 1.5 : 0.5) : COND[p.cond].v; }
function HasSkill(p, id) { return p.skills && p.skills.includes(id); }

let __uiRaf = 0;
function UpdateUISoon() {
  if (__uiRaf) return;
  __uiRaf = requestAnimationFrame(() => {
    __uiRaf = 0;
    UpdateUI();
  });
}

let __isBusy = false;
function SetBusy(isBusy, label) {
  __isBusy = isBusy;
  const btn = document.getElementById('btn-act');
  if (!btn) return;
  btn.disabled = isBusy;
  btn.style.opacity = isBusy ? 0.6 : 1;
  if (isBusy && label) btn.innerText = label;
}

let G = { 
  team: [], starters: [null,null,null,null,null,null], libero: null, 
  date: { m:4, d:1, y:1 }, lv: 1, 
  match: { active: false, my:0, opp:0, pow:0, name:"", round:0, isNat:false, flow:0, to:2, auto:false, isMyServe:false }, 
  pracMonth: 0,
  scouted: [], 
  scoutDone: false,
  joinTarget: 8,
  camp: { active:false, rem:0, y:0 },
  unlockedSkills: [] // v70.1 Restored Note System
};
let tempOrder = [];

// Enemy Generator
const E_PRE = ["北","南","東","西","中央","帝","王","龍","桜","白","黒","青","赤","光","闇","星","海","山","川","空","風","雷","火","水","土","金","木"];
const E_SUF = ["工業","商業","実業","学園","学院","高校","大附属","北","南","東","西","第一","第二","第三"];
const E_TYPE = [
  {n:"バランス", atk:1.1, def:1.1}, 
  {n:"攻撃特化", atk:1.5, def:0.8}, 
  {n:"鉄壁", atk:0.9, def:1.6}, 
  {n:"技巧派", atk:1.3, def:1.3}, 
  {n:"王者", atk:1.4, def:1.4} 
];

function GenerateEnemy(round, isNat) {
  const name = E_PRE[Math.floor(Math.random()*E_PRE.length)] + E_SUF[Math.floor(Math.random()*E_SUF.length)];
  const type = E_TYPE[Math.floor(Math.random()*E_TYPE.length)];
  
  // Year 1 Penalty
  const yearPenalty = (G.date.y === 1) ? 1.1 : 1.0;

  let diffMult = 1.0;
  if(!isNat) {
    if(round <= 2) diffMult = 1.0; 
    else if(round <= 4) diffMult = 1.3; 
    else diffMult = 1.6; 
  } else {
    if(round <= 4) diffMult = 1.8; 
    else diffMult = 2.0; 
  }
  
  const myTotal = G.starters.reduce((a,b)=>a+(Object.values(b.stats).reduce((x,y)=>x+y,0)/8),0)/6;
  const basePow = myTotal * diffMult * yearPenalty;
  
  const fluctuation = Math.random() < 0.2 ? basePow * 0.2 : (Math.random()*10 - 5);
  const pow = Math.floor(basePow + fluctuation);
  
  return { name: name, type: type, pow: pow };
}

window.onload = function() {
  window.onerror = function(msg) {
    const p = document.getElementById("m-cmd");
    if(p) { 
      p.innerHTML = `<div style="color:red; grid-column:span 2;">ERR: ${msg}</div>`; 
      document.getElementById("btn-force").style.display = "block"; 
    }
  };

  const teamList = document.getElementById('list-team');
  if (teamList) {
    teamList.addEventListener('click', (e) => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      const act = el.getAttribute('data-action');
      if (act === 'menu') {
        const pid = el.getAttribute('data-pid');
        const mid = el.getAttribute('data-mid');
        if (pid && mid) SetM(pid, mid);
      } else if (act === 'pos') {
        const pid = el.getAttribute('data-pid');
        const po = el.getAttribute('data-po');
        if (pid && po) SetP(pid, po);
      } else if (act === 'detail') {
        const pid = el.getAttribute('data-pid');
        if (pid) ShowDetail(pid);
      }
    });
  }

  const btnTeamSort = document.getElementById('btn-team-sort');
  if (btnTeamSort) {
    btnTeamSort.addEventListener('click', () => {
      CycleTeamSort();
    });
  }
  const btnTeamFilter = document.getElementById('btn-team-filter');
  if (btnTeamFilter) {
    btnTeamFilter.addEventListener('click', () => {
      CycleTeamFilter();
    });
  }

  const scoutCandList = document.getElementById('list-scout-cand');
  if (scoutCandList) {
    scoutCandList.addEventListener('click', (e) => {
      const el = e.target.closest('[data-action="scout"]');
      if (!el) return;
      const pid = el.getAttribute('data-pid');
      if (pid) DoScout(pid);
    });
  }

  const matchCourt = document.getElementById('m-court');
  if (matchCourt) {
    matchCourt.addEventListener('click', (e) => {
      const el = e.target.closest('[data-pid]');
      if (!el) return;
      const pid = el.getAttribute('data-pid');
      if (pid) ShowDetail(pid);
    });
  }
  try {
    const save = localStorage.getItem("EIKAN_V71_1_REFINED");
    if (save) {
      const d = JSON.parse(save); 
      d.team.forEach(p => {
        if (typeof p.hNow === 'undefined') { 
          let hBase = 180 + (Math.random() - 0.5) * 20; hBase = Math.max(160, Math.min(200, hBase)); 
          p.hInit = Math.floor(hBase*10)/10; p.hNow = p.hInit; p.gType = 1; p.gMax = 5; p.gCur = 0; 
        }
        if (!Array.isArray(p.skills)) p.skills = [];
        if (typeof p.cond === 'undefined') p.cond = 2;
        if (!p.hist) p.hist = { score:0, atk:0 };
      });
      G = {...G, ...d};
      if(!G.scouted) G.scouted = []; 
      if(typeof G.scoutDone === 'undefined') G.scoutDone = false; 
      if(typeof G.match.isMyServe === 'undefined') G.match.isMyServe = false;
      if(!G.unlockedSkills) G.unlockedSkills = []; // v70.1 Restore
      if(typeof G.joinTarget === 'undefined') G.joinTarget = 8;
      if(!G.camp) G.camp = { active:false, rem:0, y:0 };
      
      if(d.sIds) G.starters = d.sIds.map(id => G.team.find(p=>String(p.id)===String(id))||null);
      if(d.lId) G.libero = G.team.find(p=>String(p.id)===String(d.lId))||null;
      G.match.active = false; ChangeView('v-main'); UpdateUISoon(); Sound.init(); Sound.playBGM('daily');
    } else { InitGame(); }
  } catch(e) { InitGame(); }
};

function HardReset() { 
  if(confirm("全データを削除して初期化しますか？")) { 
    localStorage.removeItem("EIKAN_V71_1_REFINED"); 
    location.reload(); 
  } 
}

// v70.2: Reload Update Check
function CheckUpdate() {
  if(confirm("最新のデータを読み込みますか？\n(ページをリロードします)")) {
    const url = new URL(location.href);
    url.searchParams.set('v', String(Date.now()));
    location.replace(url.toString());
  }
}

function ShowConfig() { document.getElementById('ui-config').style.display = 'flex'; }
function CloseConfig() { document.getElementById('ui-config').style.display = 'none'; }

function ShowSkillNote() {
  document.getElementById('ui-skill-note').style.display = 'flex';
  SwitchSkillTab('atk', document.querySelector('.tab-btn'));
}
function CloseSkillNote() { document.getElementById('ui-skill-note').style.display = 'none'; }

function SwitchSkillTab(cat, btn) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  if(btn) btn.classList.add('active');
  
  const list = document.getElementById('skill-list');
  list.innerHTML = "";
  
  const skills = SKILLS.filter(s => s.cat === cat);
  skills.forEach(s => {
    const isUnlocked = G.unlockedSkills.includes(s.id);
    const div = document.createElement('div');
    div.className = `sk-item ${isUnlocked ? 'unlocked' : ''}`;
    div.innerHTML = `
      <div class="sk-head">
        <span class="sk-n-txt" style="color:${s.t==='p'?'var(--c-oh)':'var(--lose)'}">${s.n}</span>
        ${isUnlocked ? '<span class="badge li">解明済</span>' : ''}
      </div>
      <div class="sk-desc">${isUnlocked ? s.desc : '？？？（試合に勝利して効果を解明せよ）'}</div>
    `;
    list.appendChild(div);
  });
}

function InitGame() { 
  G.team = []; G.date = { m:4, d:1, y:1 }; G.lv = 1; G.pracMonth = 0; G.scouted = []; G.scoutDone = false;
  G.unlockedSkills = []; // v70.1 Restore
  G.joinTarget = 4 + Math.floor(Math.random()*3); // 4-6人（弱小校の新入生）
  G.camp = { active:false, rem:0, y:0 };
  for(let i=0; i<3; i++) G.team.push(MakePlayer(2, { initialSenior:true })); 
  for(let i=0; i<3; i++) G.team.push(MakePlayer(3, { initialSenior:true })); 
  G.team.forEach(p => { p.menu = 'spike'; });
  ChangeView('v-prologue'); 
  RenderScout(); 
}

function StartGame() { 
  Sound.init(); 
  ChangeView('v-scout'); 
  Sound.playBGM('daily'); 
}

function ChangeView(id) { 
  document.querySelectorAll('.view').forEach(e => e.classList.remove('active')); 
  document.getElementById(id).classList.add('active'); 
  if(id!=='v-prologue') document.getElementById('v-prologue').classList.remove('active'); 
}

function GetRank(v) { 
  if(v>=100) return 'SS'; if(v>=90) return 'S'; if(v>=80) return 'A'; 
  if(v>=70) return 'B'; if(v>=60) return 'C'; if(v>=50) return 'D'; 
  if(v>=40) return 'E'; if(v>=20) return 'F'; return 'G'; 
}

function MakePlayer(grade, opt) {
  opt = opt || {};
  const lvBonus = Math.min(15, Math.floor(G.lv / 5));
  const isInitialSenior = !!opt.initialSenior;
  const isGenius = isInitialSenior ? false : (Math.random() < 0.05);
  const bonus = isInitialSenior ? 0 : (isGenius ? 40 : (Math.random() < 0.05 ? 20 : 0));
  let persName = ""; let persMod = 1.0;
  if (isGenius) { persName = "★怪物"; persMod = 1.52; } 
  else if (bonus === 20) { persName = "才能の塊"; persMod = 1.52; } 
  else {
      const pList = [{n:"熱血",m:1.18},{n:"冷静",m:1.18},{n:"普通",m:1.06},{n:"陰気",m:0.92}];
      const picked = pList[Math.floor(Math.random()*4)];
      persName = picked.n; persMod = picked.m;
  }
  const stats = {};
  const base = isInitialSenior ? (10 + (grade-1)*3 + Math.floor(lvBonus*0.3)) : (isGenius ? 50 : (15 + (grade-1)*5 + lvBonus)); 
  const randW = isInitialSenior ? 8 : 12;
  STATS.forEach(s => { stats[s.id] = Math.min(100, Math.max(10, Math.floor(base + Math.random()*randW + bonus))); });
  const pos = POS[Math.floor(Math.random()*4)]; 
  const apt = {OH:0, MB:0, S:0, L:0}; apt[pos] = 100;
  let hBase = 180 + (Math.random() + Math.random() + Math.random() - 1.5) * 20; hBase = Math.max(160, Math.min(200, hBase));
  if(isGenius) hBase += 10; 
  const hInit = Math.floor(hBase * 10) / 10; const hNow = hInit;
  const skills = []; SKILLS.forEach(sk => { if(Math.random() < (isGenius?0.2:(isInitialSenior?0.02:0.05))) skills.push(sk.id); });
  const gType = 1; let gMax = 5; if(Math.random()<0.02) {gMax=10;}
  return { id: "p"+Date.now()+Math.random(), name: S_NAMES[Math.floor(Math.random()*S_NAMES.length)] + " " + F_NAMES[Math.floor(Math.random()*F_NAMES.length)], grade: grade, pos: pos, stats: stats, apt: apt, pers: {n: persName, m: persMod}, menu: null, hist: { score:0, atk:0 }, hInit: hInit, hNow: hNow, gType: gType, gMax: gMax, gCur: 0, cond: 2, skills: skills };
}

function RenderScout() { 
  const el = document.getElementById('list-scout'); el.innerHTML = ""; document.getElementById('cnt-mem').innerText = G.team.length; 
  const jt = document.getElementById('join-target');
  if (jt) jt.innerText = String(G.joinTarget || 8);
  window.tmpScouts = []; 
  if(G.scouted && G.scouted.length > 0) { G.scouted.forEach(p => { p.grade = 1; window.tmpScouts.push(p); }); G.scouted = []; }
  const needed = Math.max(0, (G.joinTarget || 8) - window.tmpScouts.length);
  for(let i=0; i<needed; i++) window.tmpScouts.push(MakePlayer(1));
  window.tmpScouts.forEach(p => RenderCard(p, el, true)); 
}
function CommitEnlist() { window.tmpScouts.forEach(p => p.menu = 'spike'); G.team = G.team.concat(window.tmpScouts); window.tmpScouts = null; AutoOrder(); ChangeView('v-main'); UpdateUISoon(); SaveSoon(); }

function AutoOrder() { 
  const list = [...G.team].sort((a,b) => Object.values(b.stats).reduce((s,v)=>s+v,0) - Object.values(a.stats).reduce((s,v)=>s+v,0)); 
  let l = list.find(p=>p.pos==='L') || null; 
  G.libero = l; 
  const others = list.filter(p => p.pos !== 'L'); 
  let s = others.find(p=>p.pos==='S') || others[0]; 
  const atks = others.filter(p=>p.id!==s.id); 
  G.starters = [atks[0]||null, atks[1]||null, atks[2]||null, s||null, atks[3]||null, atks[4]||null]; 
}

const __teamCardCache = new Map();

function __getTeamCardKey(p) {
  const isS = G.starters.some(s => s && s.id === p.id);
  const isL = G.libero && G.libero.id === p.id;
  const total = Math.floor(Object.values(p.stats).reduce((a,b)=>a+b,0));
  const score = p.hist && p.hist.score ? p.hist.score : 0;
  const atkCnt = p.hist && p.hist.atk ? p.hist.atk : 0;
  const hNowVal = (p.hNow || 170);
  const statsKey = STATS.map(s => Math.floor(p.stats[s.id])).join(',');
  const aptKey = POS.map(po => Math.floor(p.apt[po] || 0)).join(',');
  const skillsKey = (p.skills || []).join(',');
  return [
    p.id,
    p.name,
    p.grade,
    p.pos,
    p.menu,
    p.cond,
    isS ? 1 : 0,
    isL ? 1 : 0,
    total,
    score,
    atkCnt,
    Math.floor(hNowVal * 10),
    statsKey,
    aptKey,
    skillsKey
  ].join('|');
}

function __renderCardInto(div, p, simple=false) {
  div.className = 'card';
  if (!simple) div.classList.add('has-actions');
  div.setAttribute('data-pos', p.pos);
  const isS = G.starters.some(s => s && s.id === p.id); const isL = G.libero && G.libero.id === p.id;
  const badge = isS ? `<span class="badge st">スタメン</span>` : (isL ? `<span class="badge li">L</span>` : "");
  const total = Math.floor(Object.values(p.stats).reduce((a,b)=>a+b,0));
  const m = MENU.find(x=>x.id===p.menu);
  const hNowVal = (p.hNow || 170); const hInitVal = (p.hInit || 170); const grown = (hNowVal - hInitVal).toFixed(1);
  const score = p.hist && p.hist.score ? p.hist.score : 0; const atkCnt = p.hist && p.hist.atk ? p.hist.atk : 0; const rate = atkCnt > 0 ? Math.floor((score / atkCnt) * 100) : 0;

  const S = p.stats;
  const SUM = {
    spk: (S.pow + S.jmp + S.tec) / 3,
    blk: (S.jmp + S.pow + S.iq) / 3,
    rec: (S.rec + S.spd + S.iq) / 3,
    tos: (S.tos + S.iq + S.tec) / 3,
    srv: (S.srv + S.pow + S.tec) / 3,
    iq: S.iq
  };

  let html = `
    <div class="c-head"><div class="c-name">${p.name} <span style="font-size:0.8em; font-weight:normal;">(${p.pos})</span> ${COND[p.cond].n}</div><div class="c-ovr">★${total}</div></div>
    <div class="c-meta"><span>${p.grade}年</span><span>${p.pers.n}</span><span><span class="num">${hNowVal.toFixed(1)}</span>cm <small style="color:#aaa;">(+<span class="num">${grown}</span>)</small></span><span class="c-perf"><span class="perf-l">決定</span><span class="num">${score}</span><span class="perf-sep">/</span><span class="num">${atkCnt}</span><span class="perf-sep">|</span><span class="num">${rate}</span><span class="perf-suf">%</span></span>${badge}</div>
    <div class="c-sum">
      <div class="sum-item"><span class="sum-l">スパイク</span><span class="sum-bar"><span class="sum-fill" style="width:${Math.max(6, Math.min(100, Math.floor(SUM.spk)))}%"></span></span></div>
      <div class="sum-item"><span class="sum-l">ブロック</span><span class="sum-bar"><span class="sum-fill" style="width:${Math.max(6, Math.min(100, Math.floor(SUM.blk)))}%"></span></span></div>
      <div class="sum-item"><span class="sum-l">守備</span><span class="sum-bar"><span class="sum-fill" style="width:${Math.max(6, Math.min(100, Math.floor(SUM.rec)))}%"></span></span></div>
      <div class="sum-item"><span class="sum-l">トス</span><span class="sum-bar"><span class="sum-fill" style="width:${Math.max(6, Math.min(100, Math.floor(SUM.tos)))}%"></span></span></div>
      <div class="sum-item"><span class="sum-l">サーブ</span><span class="sum-bar"><span class="sum-fill" style="width:${Math.max(6, Math.min(100, Math.floor(SUM.srv)))}%"></span></span></div>
      <div class="sum-item"><span class="sum-l">思考</span><span class="sum-bar"><span class="sum-fill" style="width:${Math.max(6, Math.min(100, Math.floor(SUM.iq)))}%"></span></span></div>
    </div>
    <div class="stats">${STATS.map(s => { const v = Math.floor(p.stats[s.id]); let arr = ""; if(!simple && m && m.s.includes(s.id)) { if(m.s.length===1) arr = ` <span class="up-3">↑↑↑</span>`; else if(m.s.length<=3) arr = ` <span class="up-2">↑↑</span>`; else arr = ` <span class="up-1">↑</span>`; } return `<div class="s-row"><span>${s.n}${arr}</span><span><span class="rnk r-${GetRank(v)}">${GetRank(v)}</span><span class="num">${v}</span></span></div>`; }).join('')}</div>
    <div class="c-apt">${POS.map(po => `<span class="apt-item">${po}:<span class="apt-val ${p.apt[po]>=80?'high':''}">${Math.floor(p.apt[po])}%</span></span>`).join('')}</div>
    <div class="c-skills">${(p.skills||[]).map(sid => { const sk = SKILLS.find(k=>k.id===sid); return sk ? `<span class="sk-tag sk-${sk.t}">${sk.n}</span>` : ''; }).join('')}</div>
  `;
  if(!simple) { 
    html += `<div class="c-actions">
        <div class="c-btm">${MENU.map(mn => `<div data-action="menu" data-pid="${p.id}" data-mid="${mn.id}" class="c-menu-btn ${p.menu===mn.id?'active':''}">${mn.n}</div>`).join('')}</div>
        <div class="c-btm" style="grid-template-columns:repeat(4,1fr);">${POS.map(po => `<div data-action="pos" data-pid="${p.id}" data-po="${po}" class="c-pos-btn ${p.pos===po?'active':''}">${po}</div>`).join('')}</div>
      </div>`; 
  }
  div.innerHTML = html;
}

function RenderCard(p, parent, simple=false) {
  const div = document.createElement('div');
  __renderCardInto(div, p, simple);
  parent.appendChild(div);
}
function SetM(id, m) { G.team.find(p=>p.id===id).menu = m; UpdateUISoon(); SaveSoon(); }
function SetP(id, po) { G.team.find(p=>p.id===id).pos = po; UpdateUISoon(); SaveSoon(); }

function RenderScoutCard(p, parent) {
  const div = document.createElement('div'); div.className = 'card'; div.setAttribute('data-pos', p.pos); div.id = `sc-${p.id}`;
  let html = `
    <div class="c-head"><div class="c-name">${p.name} <span style="font-size:0.8em; font-weight:normal;">(${p.pos})</span></div><div class="c-ovr">評価: ${GetRank(Object.values(p.stats).reduce((a,b)=>a+b,0)/8 + (Math.random()*10-5))}</div></div>
    <div class="c-meta"><span>中学3年生</span><span>${p.pers.n}</span><span>${(p.hInit + (Math.random()*2-1)).toFixed(1)}cm?</span></div>
    <div class="stats">${STATS.map(s => { const fuzz = p.stats[s.id] + (Math.random() * 10 - 5); return `<div class="s-row"><span>${s.n}</span><span class="rnk r-${GetRank(fuzz)}">${GetRank(fuzz)}</span></div>`; }).join('')}</div>
    <div class="c-apt">${POS.map(po => `<span class="apt-item">${po}:<span class="apt-val ${p.apt[po]>=80?'high':''}">${p.apt[po]>=80?'A':'C'}</span></span>`).join('')}</div>
    <div class="c-skills">${(p.skills||[]).map(sid => { const sk = SKILLS.find(k=>k.id===sid); return sk ? `<span class="sk-tag sk-${sk.t}">${sk.n}</span>` : ''; }).join('')}</div>
    <button class="btn btn-m" data-action="scout" data-pid="${p.id}">この選手をスカウトする</button>
  `;
  div.innerHTML = html; parent.appendChild(div);
}

function UpdateUI() { 
  document.getElementById('txt-d').innerText = `${G.date.y}年 ${G.date.m}月 ${G.date.d}日`; 
  document.getElementById('txt-msg').innerText = `評判Lv:${G.lv} - ` + (G.match.next ? `次戦:${G.match.next.m}/${G.match.next.d}` : "練習期間"); 
  document.getElementById('txt-m').innerText = G.date.m + '月'; 
  const cal = document.getElementById('cal-days'); cal.innerHTML = ""; 
  for(let i=1; i<=30; i++) { 
    const d = document.createElement('div'); d.className = "day" + (i===G.date.d ? " today" : "") + (G.match.next && G.match.next.m===G.date.m && G.match.next.d===i ? " match" : ""); 
    let mk = ""; if(G.date.m===5&&i===10) mk="IH"; if(G.date.m===10&&i===13) mk="春"; if(G.date.m===1&&i===10) mk="新"; 
    d.innerHTML = i + (mk?`<div class="mark">${mk}</div>`:""); cal.appendChild(d); 
  } 
  const btn = document.getElementById('btn-act'); 
  if(G.match.played) { btn.innerText = "試合終了 (翌日へ)"; btn.className = "btn btn-m"; } 
  else if(IsMatchDay()) { btn.innerText = "試合会場へ移動 (開始)"; btn.className = "btn btn-r"; } 
  else { const days = GetDaysToNext(); btn.innerText = (days>0 && days<=3) ? `決戦まであと${days}日 (調整)` : "3日間 指導を進める"; btn.className = (days>0 && days<=3) ? "btn btn-m" : "btn btn-g"; } 
  const list = document.getElementById('list-team');
  const isMobileList = window.matchMedia && window.matchMedia('(max-width: 860px)').matches;
  const nodes = [];

  __updateTeamToolLabels();

  let teamView = [...G.team];
  if (__teamFilterMode === 'starters') {
    teamView = teamView.filter(p => G.starters.some(s => s && s.id === p.id));
  } else if (__teamFilterMode === 'libero') {
    teamView = teamView.filter(p => G.libero && p.id === G.libero.id);
  }

  if (__teamSortMode === 'grade') {
    teamView.sort((a,b)=>b.grade - a.grade);
  } else if (__teamSortMode === 'height') {
    teamView.sort((a,b)=>(b.hNow||170) - (a.hNow||170));
  } else {
    teamView.sort((a,b)=>{
      const at = Object.values(a.stats).reduce((x,y)=>x+y,0);
      const bt = Object.values(b.stats).reduce((x,y)=>x+y,0);
      return bt - at;
    });
  }

  teamView.forEach(p => {
    let div = __teamCardCache.get(p.id);
    if(!div) {
      div = document.createElement('div');
      __teamCardCache.set(p.id, div);
    }
    const key = isMobileList ? `row|${p.id}|${p.name}|${p.grade}|${p.pos}|${p.cond}|${(p.hist&&p.hist.score)||0}|${Math.floor((p.hNow||170)*10)}` : __getTeamCardKey(p);
    if(div.__k !== key) {
      if (isMobileList) {
        div.className = 'team-row';
        div.setAttribute('data-pos', p.pos);
        div.setAttribute('data-action', 'detail');
        div.setAttribute('data-pid', p.id);
        const isS = G.starters.some(s => s && s.id === p.id);
        const isL = G.libero && G.libero.id === p.id;
        const badge = isS ? `<span class="tr-badge st">S</span>` : (isL ? `<span class="tr-badge li">L</span>` : "");
        div.innerHTML = `
          <div class="tr-main">
            <div class="tr-name"><span class="tr-name-txt">${p.name}</span><span class="tr-pos">${p.pos}</span></div>
            <div class="tr-meta">${p.grade}年 ${COND[p.cond].n} ${badge}</div>
          </div>
          <div class="tr-right">${(p.hNow||170).toFixed(1)}cm</div>
        `;
      } else {
        __renderCardInto(div, p, false);
        div.removeAttribute('data-pos');
        div.removeAttribute('data-action');
        div.removeAttribute('data-pid');
      }
      div.__k = key;
    }
    nodes.push(div);
  });
  list.replaceChildren(...nodes);
}
// v71.1: New Growth Curve Logic
function GetGrowthMod(currentVal) { 
  if (currentVal < 40) return 1.2; 
  if (currentVal < 60) return 1.0; 
  if (currentVal < 70) return 0.8; 
  if (currentVal < 80) return 0.6; 
  if (currentVal < 90) return 0.4; 
  if (currentVal < 95) return 0.2; 
  return 0.1; 
}
function GetEv(m, d) { if(m===5 && d===10) return "IH予選"; if(m===10 && d===13) return "春高予選"; if(m===1 && d===10) return "新人戦"; return null; }
function IsMatchDay() { if(G.match.played) return false; const ev = GetEv(G.date.m, G.date.d); if(ev) return !(ev==="新人戦" && G.match.winSpr); const n = G.match.next; return (n && n.m===G.date.m && n.d===G.date.d); }
function GetDaysToNext() { const n = G.match.next; if(n && n.m===G.date.m) return n.d - G.date.d; if(G.date.m===5 && G.date.d<10) return 10 - G.date.d; if(G.date.m===10 && G.date.d<13) return 13 - G.date.d; if(G.date.m===1 && G.date.d<10 && !G.match.winSpr) return 10 - G.date.d; return 99; }

function __NextDayImpl() {
  let gainMul = 1.0;
  let evMsg = null;

  // Summer Camp: 6 days (2 steps) in August, avoiding match schedule if it conflicts
  if(!G.camp) G.camp = { active:false, rem:0, y:0 };
  if(!G.camp.active && G.date.m === 8 && G.date.d === 1 && G.camp.y !== G.date.y) {
    if(!(G.match.next && G.match.next.m === 8 && G.match.next.d <= 6)) {
      G.camp.active = true;
      G.camp.rem = 2;
      G.camp.y = G.date.y;
      evMsg = '【夏合宿】6日間の強化合宿が始まった！(練習効率2倍)';
    }
  }
  if(G.camp.active) gainMul *= 2.0;

  if (Math.random() < 0.12) {
    const roll = Math.random();
    if (roll < 0.35) {
      gainMul *= 1.25;
      evMsg = '【イベント】ミニ合宿！全員の練習効率が上がった！';
    } else if (roll < 0.62) {
      const p = G.team[Math.floor(Math.random() * G.team.length)];
      if (p) {
        p.cond = Math.max(0, p.cond - 1);
        evMsg = `【イベント】アクシデント… ${p.name.split(' ')[0]}の調子が少し落ちた。`;
      }
    } else if (roll < 0.82) {
      const locked = SKILLS.filter(s => !G.unlockedSkills.includes(s.id));
      if (locked.length > 0) {
        const newSk = Pick(locked);
        G.unlockedSkills.push(newSk.id);
        evMsg = `【イベント】研究が進んだ！『${newSk.n}』の効果が判明した。`;
      }
    } else {
      const cand = G.team.filter(p => p && p.grade >= 1);
      const p = cand.length ? cand[Math.floor(Math.random() * cand.length)] : null;
      if (p) {
        const canLearn = SKILLS.filter(k => k.t === 'p' && !(p.skills || []).includes(k.id));
        if (canLearn.length > 0) {
          const sk = Pick(canLearn);
          if (!p.skills) p.skills = [];
          p.skills.push(sk.id);
          evMsg = `【イベント】ひらめき！${p.name.split(' ')[0]}が「${sk.n}」を体得した！`;
        }
      }
    }
  }

  G.team.forEach(p => {
    if(Math.random() < 0.3) { if(Math.random() < 0.5 && p.cond < 4) p.cond++; else if(p.cond > 0) p.cond--; }
    if(Math.random() < 0.01) p.cond = 5; 
    const m = MENU.find(x=>x.id===p.menu)||MENU[0]; const efficiency = 0.6 + (G.lv * 0.008); let baseGain = 0.45; if(m.s.length===1) baseGain=1.0; if(m.s.length===2) baseGain=0.6; if(m.s.length>=7) baseGain=0.15;
    STATS.forEach(s => { let g = 0.05; if(m.s.includes(s.id)) g = baseGain; g *= gainMul * p.pers.m * efficiency * GetGrowthMod(p.stats[s.id]); p.stats[s.id] = Math.min(100, p.stats[s.id]+g); });
    p.apt[p.pos] = Math.min(100, p.apt[p.pos]+(p.menu==='pos'?12:0.3));
    if(p.gCur < p.gMax && Math.random()<0.4) { let grow = Math.random()*0.2; if(p.gCur+grow>p.gMax) grow=p.gMax-p.gCur; p.gCur+=grow; if(!p.hNow) p.hNow=170; p.hNow+=grow; }
  });

  if(G.camp && G.camp.active) {
    const gained = [];
    G.team.forEach(p => {
      if(Math.random() < 0.01) {
        const cand = SKILLS.filter(k => !(p.skills||[]).includes(k.id));
        if(cand.length > 0) {
          const sk = Pick(cand);
          if(!p.skills) p.skills = [];
          p.skills.push(sk.id);
          gained.push(`${p.name.split(' ')[0]}が「${sk.n}」を習得！`);
        }
      }
    });
    if(gained.length > 0) {
      alert('【夏合宿】\n' + gained.join('\n'));
    }
    G.camp.rem--;
    if(G.camp.rem <= 0) {
      G.camp.active = false;
      alert('【夏合宿】合宿が終了した！');
    }
  }
  let add = 3;
  if(!(G.camp && G.camp.active)) {
    const days = GetDaysToNext();
    if(days>0 && days<=3) add = days;
  }
  G.date.d += add; G.match.played = false; if(G.date.d > 30) { G.date.d=1; G.date.m++; }
  if(G.date.m > 12) { G.date.m=1; G.date.y++; G.match.winSpr = false; G.match.next = null; G.pracMonth=0; G.scoutDone=false; G.team.forEach(p=>p.grade++); G.team = G.team.filter(p=>p.grade<=3); for(let i=0;i<6;i++) if(G.starters[i]&&G.starters[i].grade>3) G.starters[i]=null; if(G.libero&&G.libero.grade>3) G.libero=null; }
  if(G.date.m===4 && G.date.d===1) { ChangeView('v-scout'); RenderScout(); } else { UpdateUISoon(); }
  SaveSoon();
  if (evMsg) alert(evMsg);
}

function NextDay() {
  if (__isBusy) return;
  if(IsMatchDay()) { const ev = GetEv(G.date.m, G.date.d); if(ev) StartMatch(ev, 1, false); else if(G.match.next) StartMatch(G.match.next.name, G.match.next.round, G.match.next.isNat); return; }
  if(G.date.m === 11 && G.date.d === 1 && !G.scoutDone) { StartScoutEvent(); return; }

  SetBusy(true, '処理中...');
  requestAnimationFrame(() => {
    try { __NextDayImpl(); }
    finally { SetBusy(false); }
  });
}

function StartScoutEvent() {
  G.scoutDone = true; window.scoutCandidates = []; 
  let candNum = 4; if(G.lv >= 30) candNum = 6; if(G.lv >= 60) candNum = 8;
  for(let i=0; i<candNum; i++) window.scoutCandidates.push(MakePlayer(1));
  let slot = 1; if(G.lv>=20) slot=2; if(G.lv>=50) slot=3; if(G.lv>=80) slot=4; window.scoutSlot = slot;
  ChangeView('v-scout-select'); DrawScoutList();
}
function DrawScoutList() { document.getElementById('sc-lv').innerText = G.lv; document.getElementById('sc-slot').innerText = window.scoutSlot; const el = document.getElementById('list-scout-cand'); el.innerHTML = ""; window.scoutCandidates.forEach(p => RenderScoutCard(p, el)); }
function DoScout(id) {
  if(window.scoutSlot <= 0) return alert("スカウト枠がありません！"); const p = window.scoutCandidates.find(x => x.id === id); if(!p) return;
  if(confirm(`評価: ${GetRank(Object.values(p.stats).reduce((a,b)=>a+b,0)/8)}\n${p.name} (${p.pos})\nこの選手をスカウトしますか？(必ず成功します)`)) {
    G.scouted.push(p); window.scoutSlot--; window.scoutCandidates = window.scoutCandidates.filter(x => x.id !== id); DrawScoutList(); alert("スカウト成功！来年4月に入部します。");
  }
}
function FinishScout() { if(window.scoutSlot > 0) { if(!confirm(`まだ${window.scoutSlot}人スカウトできますが、終了しますか？`)) return; } window.scoutCandidates = null; ChangeView('v-main'); UpdateUISoon(); SaveSoon(); }

function PracticeM() { if(G.match.played) return alert("試合終了済みです"); if(G.pracMonth === G.date.m) return alert("練習試合は月1回までです"); if(confirm("練習試合を行いますか？")) { G.pracMonth = G.date.m; StartMatch("練習試合", 1, false); } }

// v69.0: Briefing
function StartMatch(name, round, isNat) {
  if(!G.starters.every(s=>s)) { AutoOrder(); if(!G.starters.every(s=>s)) return alert("スタメン不足です。"); }
  
  let enemyData = null;
  if (name === "練習試合") {
      enemyData = { name: "近所の高校", type: {n:"練習相手", atk:0.8, def:0.8}, pow: Math.floor(20 + G.lv * 0.5) };
  } else {
      enemyData = GenerateEnemy(round, isNat);
  }
  
  G.match.active = true; G.match.name = name; G.match.round = round; G.match.isNat = isNat; 
  G.match.pow = enemyData.pow; G.match.enemyType = enemyData.type;
  G.match.my=0; G.match.opp=0; G.match.court=[...G.starters]; G.match.mbBench=null; 
  G.match.isMyServe = Math.random() < 0.5; G.match.flow = 0; G.match.to = 2; G.match.auto = false;
  
  document.getElementById('ui-match-brief').style.display = 'flex';
  document.getElementById('brief-info').innerText = `${name} ${isNat?'全国':''} ${round}回戦`;
  document.getElementById('brief-power').innerText = `相手: ${enemyData.name} (戦力:${enemyData.pow})`;
}

function RealStartMatch() {
  document.getElementById('ui-match-brief').style.display = 'none';
  document.getElementById('ui-match').style.display = 'block'; 
  UpdateTOBtn();
  const mInfo = document.getElementById('m-info');
  mInfo.innerHTML = `${G.match.name} ${G.match.isNat?'全国':''} ${G.match.round}回戦<br><span style="color:var(--lose); font-size:1.2em;">総合力:${G.match.pow}</span>`;
  document.getElementById('m-log').innerHTML = ""; document.getElementById('m-end').style.display='none'; document.getElementById('btn-next-rd').style.display='none'; document.getElementById('btn-force').style.display='none';
  
  Sound.playSE('whistle'); 
  let bgmType = 'match'; if (G.match.round === 5) { bgmType = 'finals'; Log("🔥 決勝戦！相手は格上だ！", "var(--accent)", true); }
  Sound.playBGM(bgmType);
  
  CheckLibero(); DrawMatch(); 
  if(G.match.isMyServe) { Log("味方のサーブです。", "cyan"); NextCmd(); } else { Log("相手のサーブです。", "var(--lose)"); AutoAction(); }
}

function CheckLibero() { 
  if(!G.libero) return; 
  const c = G.match.court; 
  [0, 1, 2].forEach(i => { if(c[i].id === G.libero.id && G.match.mbBench) { c[i] = G.match.mbBench; G.match.mbBench = null; } });
  [4, 5].forEach(i => { if(c[i].pos === 'MB' && c[i].id !== G.libero.id) { G.match.mbBench = c[i]; c[i] = G.libero; } });
}
function Rotate() { 
  if(G.match.mbBench) { const c = G.match.court; const idx = c.findIndex(p => p.id === G.libero.id); if(idx !== -1) { c[idx] = G.match.mbBench; G.match.mbBench = null; } }
  const c = G.match.court; c.unshift(c.pop()); CheckLibero(); 
}

function DrawMatch() { 
  document.getElementById('s-my').innerText = G.match.my; document.getElementById('s-opp').innerText = G.match.opp; 
  const el = document.getElementById('m-court'); el.innerHTML = ""; 
  [0,1,2].forEach(i=>{ const p=G.match.court[i]; el.innerHTML+=`<div class="pos" data-pid="${p.id}">${p.name.split(' ')[0]}<br>${p.pos}</div>`; }); 
  [5,4,3].forEach(i=>{ const p=G.match.court[i]; el.innerHTML+=`<div class="pos back" data-pid="${p.id}">${p.name.split(' ')[0]}<br>${p.pos}${i===3?' (S)':''}</div>`; }); 
  const courtEl = document.getElementById('m-court'); courtEl.classList.remove('good-flow', 'bad-flow');
  if(G.match.flow >= 2) courtEl.classList.add('good-flow'); if(G.match.flow <= -2) courtEl.classList.add('bad-flow');
}
function ShowDetail(pid) { 
  const p = G.team.find(x => x.id === pid); if(!p) return; 
  const box = document.getElementById('detail-card'); 
  box.innerHTML = ""; 
  const isMobile = window.matchMedia && window.matchMedia('(max-width: 860px)').matches;
  RenderCard(p, box, !isMobile);
  document.getElementById('ui-detail').style.display = 'flex'; 
}
function CloseDetail() { document.getElementById('ui-detail').style.display = 'none'; }

function ShowPracticePlan() {
  const modal = document.getElementById('ui-practice-plan');
  if (!modal) return;
  __ppSelected = new Set(G.team.map(p => p.id));
  __renderPracticePlan();
  modal.style.display = 'flex';
}

function ClosePracticePlan() {
  const modal = document.getElementById('ui-practice-plan');
  if (!modal) return;
  modal.style.display = 'none';
}

let __ppSelected = new Set();
let __ppTab = 'train'; // train | pos

function PPSwitchTab(tab) {
  __ppTab = (tab === 'pos') ? 'pos' : 'train';
  __renderPracticePlan();
}

function PPSelect(mode) {
  if (mode === 'none') {
    __ppSelected = new Set();
  } else if (mode === 'all') {
    __ppSelected = new Set(G.team.map(p => p.id));
  } else if (mode === 'starters') {
    __ppSelected = new Set(G.starters.filter(Boolean).map(p => p.id));
  } else if (mode === 'libero') {
    __ppSelected = new Set(G.libero ? [G.libero.id] : []);
  }
  __renderPracticePlan();
}

function __renderPracticePlan() {
  const listEl = document.getElementById('pp-list');
  const menusEl = document.getElementById('pp-menus');
  const posEl = document.getElementById('pp-pos');
  const statusEl = document.getElementById('pp-status');
  if (!listEl || !menusEl || !posEl) return;

  const tabTrainBtn = document.getElementById('pp-tab-train');
  const tabPosBtn = document.getElementById('pp-tab-pos');
  if (tabTrainBtn) tabTrainBtn.classList.toggle('active', __ppTab === 'train');
  if (tabPosBtn) tabPosBtn.classList.toggle('active', __ppTab === 'pos');
  menusEl.style.display = (__ppTab === 'train') ? '' : 'none';
  posEl.style.display = (__ppTab === 'pos') ? '' : 'none';

  if (statusEl) {
    statusEl.innerHTML = `選択中: <b>${__ppSelected.size}</b> / ${G.team.length}　(タップでON/OFF)`;
  }

  listEl.innerHTML = '';
  const sorted = [...G.team].sort((a,b)=>b.grade - a.grade);
  sorted.forEach(p => {
    const row = document.createElement('div');
    row.className = 'pp-row' + (__ppSelected.has(p.id) ? ' on' : '');
    let sx = 0;
    let sy = 0;
    let moved = false;
    row.addEventListener('pointerdown', (e) => {
      moved = false;
      sx = e.clientX;
      sy = e.clientY;
    }, { passive: true });
    row.addEventListener('pointermove', (e) => {
      if (moved) return;
      const dx = Math.abs(e.clientX - sx);
      const dy = Math.abs(e.clientY - sy);
      if (dx > 8 || dy > 8) moved = true;
    }, { passive: true });
    row.addEventListener('pointerup', (e) => {
      if (moved) return;
      if (e.target && e.target.closest && e.target.closest('.pp-name-btn')) return;
      if (__ppSelected.has(p.id)) __ppSelected.delete(p.id); else __ppSelected.add(p.id);
      __renderPracticePlan();
    });

    const chip = (p.menu ? (MENU.find(m=>m.id===p.menu)?.n || p.menu) : '未設定');
    row.innerHTML = `<div class="pp-check" aria-hidden="true"></div><button class="pp-name-btn" type="button" data-pid="${p.id}">${p.name} <span style="color:var(--accent); font-weight:900;">${p.pos}</span></button><div class="pp-chip">${chip}</div>`;
    const nameBtn = row.querySelector('.pp-name-btn');
    if (nameBtn) {
      nameBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        ShowDetail(p.id);
      });
    }
    listEl.appendChild(row);
  });

  menusEl.innerHTML = '';
  if (__ppTab === 'train') {
    MENU.filter(m => m.id !== 'pos').forEach(m => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pp-menu-btn';
      btn.innerHTML = `<b>${m.n}</b><span>${m.s && m.s.length ? `伸びやすい: ${m.s.map(id => (STATS.find(s=>s.id===id)?.n||id)).join(' / ')}` : '伸びやすい: -'}</span>`;
      btn.addEventListener('click', () => {
        __applyPracticePlan(m.id);
      });
      menusEl.appendChild(btn);
    });
  }

  posEl.innerHTML = '';
  if (__ppTab === 'pos') {
    const posBtn = document.createElement('button');
    posBtn.type = 'button';
    posBtn.className = 'pp-pos-btn';
    posBtn.innerHTML = `<b>適正練習</b><span>選択選手の練習を「適正」に設定</span>`;
    posBtn.addEventListener('click', () => {
      __applyPracticePlan('pos');
    });
    posEl.appendChild(posBtn);

    const bar = document.createElement('div');
    bar.className = 'pp-pos-bar';
    bar.innerHTML = `<div class="pp-pos-hint">ポジ変更（選択中に一括適用）</div>`;

    const btns = document.createElement('div');
    btns.className = 'pp-pos-btns';

    ['OH','MB','S','L'].forEach(po => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pp-pos-chip';
      b.textContent = po;
      b.addEventListener('click', () => {
        __applyBatchPos(po);
      });
      btns.appendChild(b);
    });

    bar.appendChild(btns);
    posEl.appendChild(bar);
  }
}

function __applyBatchPos(po) {
  const ids = [...__ppSelected];
  if (ids.length === 0) {
    alert('対象選手を選んでください');
    return;
  }
  ids.forEach(pid => {
    const p = G.team.find(x => x.id === pid);
    if (p) p.pos = po;
  });
  UpdateUISoon();
  SaveSoon();
  __renderPracticePlan();
}

function __applyPracticePlan(menuId) {
  const ids = [...__ppSelected];
  if (ids.length === 0) {
    alert('対象選手を選んでください');
    return;
  }
  ids.forEach(pid => {
    const p = G.team.find(x => x.id === pid);
    if (p) p.menu = menuId;
  });
  UpdateUISoon();
  SaveSoon();
  __renderPracticePlan();
}
function ShowHelp() { 
  document.getElementById('ui-help').style.display = 'flex'; 
  SwitchHelpTab('basic', document.querySelector('#ui-help .tab-btn'));
}
function CloseHelp() { document.getElementById('ui-help').style.display = 'none'; }

function TimeOut() {
  if(!G.match.active) return; if(G.match.to <= 0) return alert("タイムアウトはもう使えません"); if(G.match.flow >= 0) return alert("今は相手の流れではありません");
  G.match.to--; G.match.flow = 0; Effect('flash'); Sound.playSE('whistle'); Log("タイムアウトを取りました。相手の流れを断ち切った！", "white"); UpdateTOBtn(); DrawMatch();
}
function ToggleAuto() {
  G.match.auto = !G.match.auto;
  const btn = document.getElementById('btn-auto');
  if(G.match.auto) { btn.classList.add('active'); btn.innerText = "■ 停止"; 
    if(G.match.isMyServe) NextCmd(); else AutoAction(); 
  } else { btn.classList.remove('active'); btn.innerText = "▶ おまかせ"; }
}
function UpdateTOBtn() {
  const btn = document.getElementById('btn-to'); btn.innerText = `✋ タイムアウト (残${G.match.to})`;
  btn.style.opacity = (G.match.to > 0 && G.match.flow < 0) ? 1 : 0.5; btn.disabled = !(G.match.to > 0 && G.match.flow < 0);
  const aBtn = document.getElementById('btn-auto'); if(G.match.auto) { aBtn.classList.add('active'); aBtn.innerText = "■ 停止"; } else { aBtn.classList.remove('active'); aBtn.innerText = "▶ おまかせ"; }
}
function Effect(type) {
  if(type==='shake') { document.body.classList.add('shake'); setTimeout(()=>document.body.classList.remove('shake'), 500); }
  if(type==='flash') { const el = document.getElementById('flash-layer'); el.classList.add('flash-fx'); setTimeout(()=>el.classList.remove('flash-fx'), 300); }
}

function NextCmd() {
  const box = document.getElementById('m-cmd'); box.innerHTML = ""; document.getElementById('m-state').innerText = "Command Phase";
  if(G.match.auto) {
    box.innerHTML = `<div style="grid-column:span 2; text-align:center; color:#f1c40f;">Auto Playing...</div>`;
    setTimeout(() => {
      if(!G.match.active) return;
      if(G.match.isMyServe) {
        const c = G.match.court; const candidates = []; [0,1,2].forEach(i => { if(c[i]) candidates.push(c[i].id); });
        const ba = c[5]; if(ba && ba.pos==='OH') candidates.push(ba.id);
        const sId = candidates[Math.floor(Math.random() * candidates.length)];
        Action(sId, 50); 
      } else { AutoAction(); }
    }, 600);
    return; 
  }
  const c = G.match.court; let s = [c[3],c[4],c[5],c[0],c[1],c[2]].find(p=>p && p.pos==='S') || c[1];
  const flowBonus = Math.max(0, G.match.flow * 0.1); 
  [0,1,2].forEach(i => {
    const p = c[i]; if(!p) return;
    let type='spike', lbl='攻撃'; if(p.pos==='MB') {type='quick'; lbl='クイック';} else if(p.id===s.id) {if(Math.random()>0.3) return; type='quick'; lbl='ツー';} else if(i===1) {type='quick'; lbl='時間差';} else if(i===2) {type='spike'; lbl='ライト';} else {type='spike'; lbl='レフト';}
    const apt = (p.apt[p.pos]||0)/100; const condMod = GetCondVal(p); const rate = (0.6 + (0.4 * apt)) * condMod; const hBonus = ((p.hNow||170) - 170) * 0.5;
    let sTos = s.stats.tos * GetCondVal(s); if(HasSkill(s,'brain')) sTos += 10; if(HasSkill(s,'monotone')) sTos -= 10; if(HasSkill(s,'longbad') && (type==='spike')) sTos -= 8;
    let pow = p.stats.pow, tec = p.stats.tec, jmp = p.stats.jmp, spd = p.stats.spd;
    if(HasSkill(p,'muscle')) pow+=10; if(HasSkill(p,'straight')) { tec+=5; pow+=5; } if(HasSkill(p,'inner')) tec+=10; 
    if(HasSkill(p,'backswing')) jmp+=10; if(HasSkill(p,'wrist')) { pow-=5; tec+=10; jmp+=10; } if(HasSkill(p,'turn')) { jmp+=5; tec+=8; } 
    if(HasSkill(p,'circular')) pow+=10; if(HasSkill(p,'yakult')) jmp-=20; if(HasSkill(p,'fukashi')) pow+=5; 
    if(HasSkill(p,'trust') && G.match.my < G.match.opp) { pow+=10; tec+=10; jmp+=10; spd+=10; }
    if(HasSkill(p,'dump') && lbl==='ツー') { pow+=7; tec+=7; } if(HasSkill(p,'feint')) tec+=8;
    const basePower = ((pow+tec+jmp+spd)/4)*condMod * (1.0 + flowBonus); 
    let enemyDef = G.match.pow * 0.9;
    if(G.match.enemyType && G.match.enemyType.def) enemyDef *= G.match.enemyType.def;
    if(HasSkill(p,'blockout')) enemyDef *= 0.9; if(HasSkill(p,'circular')) enemyDef -= 10;
    let est = Math.floor(Math.min(99, Math.max(5, (20 + (basePower*1.2+hBonus)*(sTos/100)*0.8 - (enemyDef * 0.5)) * rate)));
    if(HasSkill(p,'feint')) est += 8; if(G.match.last===p.id) est-=15;
    const btn = document.createElement('button'); btn.className = "cmd"; 
    btn.innerHTML = `<b>${lbl}: ${p.name.split(' ')[0]}</b><span>確率${est}%</span>`; 
    btn.onclick = () => Action(p.id, est); box.appendChild(btn);
  });
  const ba = c[5];
  if(ba && ba.pos==='OH' && ba.id!==s.id) {
    let est = 30 * GetCondVal(ba);
    if(HasSkill(ba,'backtoss') && (ba.pos==='OP'||c[2].id===s.id)) est+=10; if(G.match.last===ba.id) est-=15;
    const btn = document.createElement('button'); btn.className = "cmd"; 
    btn.innerHTML = `<b>バック: ${ba.name.split(' ')[0]}</b><span>確率${Math.floor(est)}%</span>`; 
    btn.onclick = () => Action(ba.id, Math.max(5, Math.floor(est))); box.appendChild(btn);
  }
}
function ForceNext() { AutoAction(); }

function Action(id, est) {
  document.getElementById('m-cmd').innerHTML = ""; document.getElementById('m-state').innerText = "Rally..."; G.match.last = id;
  const srv = G.match.court[3]; 
  
  if(G.match.isMyServe) {
      let srvS = srv.stats.srv, srvP = srv.stats.pow, srvT = srv.stats.tec;
      if(HasSkill(srv,'spksrv')) { srvS+=10; srvP+=10; srvT+=10; } if(HasSkill(srv,'jmpfloat')) { srvS+=5; srvP+=5; srvT+=5; } if(HasSkill(srv,'float')) srvS+=5; 
      if(HasSkill(srv,'nospin')) srvP+=5; if(HasSkill(srv,'pressbad')) { srvS-=10; srvP-=10; srvT-=10; } if(HasSkill(srv,'justin')) srvP=0;
      let srvChance = ((srvS*0.7+srvP*0.15+srvT*0.15)*GetCondVal(srv)/100*0.05);
      if(HasSkill(srv,'spksrv')) srvChance += 0.02; if(HasSkill(srv,'netmid')) srvChance -= 0.05;
      let srvMiss = 0.05; if(HasSkill(srv,'spksrv')) srvMiss += 0.10; if(HasSkill(srv,'netmid')) srvMiss += 0.10; if(HasSkill(srv,'justin')) srvMiss = 0;
      if(Math.random() < srvMiss) { Log(`${srv.name}: ${Pick(LOGS.miss)} (サーブミス)`, "var(--lose)"); Score(false,true); return; }
      if(Math.random() < srvChance) { 
        Log(`${srv.name}: ${Pick(LOGS.ace)}`, "gold", true); 
        Sound.playSE('whistle'); 
        Effect('shake'); // Ace: Keep shake
        srv.hist.score++; Score(true,true); return; 
      }
  }
  
  const s = [G.match.court[3],G.match.court[4],G.match.court[5],G.match.court[0],G.match.court[1],G.match.court[2]].find(p=>p.pos==='S') || G.match.court[1];
  if(s) {
    let sMiss = 0.15 - ((s.stats.tec+s.stats.tos)*GetCondVal(s)/2000);
    if(HasSkill(s,'soft')) { s.stats.tos+=8; sMiss -= 0.05; } if(HasSkill(s,'dribble')) sMiss += 0.05;
    if(Math.random() < Math.max(0.01, sMiss)) { Log(`${s.name.split(' ')[0]}: ${Pick(LOGS.toss_miss)}`, "var(--lose)"); Score(false,true); return; }
  }
  const p = G.match.court.find(x=>x.id===id);
  if(p) {
    let missRate = 0.20-((p.stats.tec+p.stats.iq)*GetCondVal(p)*0.0008)-(p.pers.n==='冷静'?0.01:0);
    if(HasSkill(p,'fukashi')) missRate += 0.1; if(HasSkill(p,'under')) missRate += 0.05;
    if(Math.random() < Math.max(0.02, missRate)) { Log(`${p.name}: ${Pick(LOGS.miss)}`, "var(--lose)"); Score(false,true); return; }
  }
  if(Math.random()*100 < est) {
    if(s && HasSkill(s,'onehand') && Math.random()<0.05) G.match.pow -= 5;
    const type = p && p.pos==='MB' ? 'quick' : 'atk';
    Log(`${p?p.name:"味方"}: ${Pick(LOGS[type])}`, "var(--main)", true); 
    Sound.playSE('spike'); 
    // Effect('shake'); // v69.1: Remove shake on spike
    if(p){ p.hist.score++; p.hist.atk++; } Score(true,true);
  } else {
    let rebC = p ? ((p.stats.tec+p.stats.iq)*GetCondVal(p))/200 : 0.3; if(p && HasSkill(p,'rebound')) rebC += 0.1;
    if(Math.random() < rebC) { Log(Pick(LOGS.rebound), "var(--ok)"); Sound.playSE('recv'); setTimeout(NextCmd,800); return; }
    Log(`相手: ${Pick(LOGS.blk)}`, "var(--lose)"); if(p) p.hist.atk++; Score(false,true);
  }
}

function AutoAction() {
  document.getElementById('m-cmd').innerHTML = "";
  const zone = Math.floor(Math.random() * 3);
  const flowBonus = Math.max(0, G.match.flow * -0.1); 
  
  let typeMod = G.match.enemyType && G.match.enemyType.atk ? G.match.enemyType.atk : 1.0;
  let enP = G.match.pow * typeMod * (0.9 + Math.random()*0.3) * (1.0 + flowBonus);
  
  if(!G.match.isMyServe) {
      let aceRate = 0.1;
      if(typeMod > 1.1) aceRate = 0.15; 
      if(Math.random() < aceRate) { Log("相手のサービスエース...", "var(--lose)"); Score(false, false); return; }
      if(Math.random() < 0.1) { Log("相手のサーブミス！", "var(--ok)"); Score(true, false); return; }
  }

  const blk = G.match.court[zone]; const mb = G.match.court[1]; 
  const bM = GetCondVal(blk); const mbM = GetCondVal(mb);
  let bJ=blk.stats.jmp, bP=blk.stats.pow, bI=blk.stats.iq, bSp=blk.stats.spd;
  if(HasSkill(blk,'commit')) bI+=10; if(HasSkill(blk,'step')) bSp+=10; if(HasSkill(blk,'lead')) bSp+=10; 
  if(HasSkill(blk,'laststand')) { bJ+=5;bP+=5;bI+=5;bSp+=5; } if(HasSkill(blk,'handbad')) { bJ-=5;bP-=5;bI-=5;bSp-=5; }
  if(HasSkill(blk,'mathoa')) enP *= 0.9;
  let mbJ=mb.stats.jmp, mbP=mb.stats.pow, mbI=mb.stats.iq, mbSp=mb.stats.spd; if(HasSkill(mb,'step')) mbSp+=10;
  let blkS = 0; let is2 = false;
  if(zone !== 1) {
    if(HasSkill(mb,'blkskip') && Math.random()<0.1) { } 
    else if(Math.random() < ((mbSp+mbI)*mbM)/200) { is2 = true; blkS = (bJ*bM + bP*bM + bI*bM) + (mbJ*mbM + mbP*mbM + mbI*mbM); blkS /= 1.5; } 
    else {
      if((mb.hNow||170)+(mbJ*mbM) > 220+(Math.random()*20)) { blkS = (bJ*bM + bP*bM + bI*bM) + ((mbJ+mbP)*mbM*0.7); blkS /= 1.5; Log(Pick(LOGS.blk_late_h), "var(--sub)"); } 
      else { Log(Pick(LOGS.blk_late), "var(--sub)"); blkS = (bJ*bM + bP*bM + bI*bM); }
    }
  } else { blkS = (mbJ*mbM + mbP*mbM + mbI*mbM); }
  
  blkS += ((blk.hNow||170) - 175) * 1.0; 
  if(Math.random() < 0.1) blkS *= 0.9;
  if(blkS > enP * 2.5) { 
    Log(HasSkill(blk,'mathoa')?LOGS.mathoa[0]:(is2?Pick(LOGS.blk_2):Pick(LOGS.blk)), "var(--ok)", true); 
    Effect('shake'); // Block: Keep shake
    Score(true,false); return; 
  } 
  
  if(HasSkill(blk,'onetouch') || HasSkill(mb,'onetouch')) { if(blkS > enP*0.8) enP*=0.5; } 
  else if(blkS > enP) enP *= 0.65; 
  else enP -= (blkS * 0.1); 
  
  if(enP<5) enP=5;
  let pool=[]; [3,4,5].forEach(i=>{pool.push(i); if(G.match.court[i].pos==='L'){pool.push(i);pool.push(i);pool.push(i);}});
  const rec = G.match.court[pool[Math.floor(Math.random()*pool.length)]];
  const rM = GetCondVal(rec);
  let rR=rec.stats.rec, rS=rec.stats.spd, rI=rec.stats.iq;
  if(HasSkill(rec,'dig')) { rR+=5; rS+=5; rI+=5; } if(HasSkill(rec,'readspk')) rR+=10; if(HasSkill(rec,'firststep')) rS+=5; 
  if(HasSkill(rec,'flying')) { rS+=3;rR+=3; } if(HasSkill(rec,'reflex')) rS+=10; if(HasSkill(rec,'libero') && rec.pos==='L') { rR+=5;rS+=5;rI+=5; } 
  if(HasSkill(rec,'swingarm')) { rR-=5;rS-=5;rI-=5; } if(HasSkill(rec,'immobile')) rS-=10; if(HasSkill(rec,'overcut')) rR+=10;
  const recS = (rR+rS+rI)*rM;
  if(HasSkill(rec,'recskip') && Math.random()<0.05) { Log(`${rec.name.split(' ')[0]}: さぼった...`, "var(--lose)"); Score(false,false); return; }
  const s = [G.match.court[3],G.match.court[4],G.match.court[5],G.match.court[0],G.match.court[1],G.match.court[2]].find(p=>p.pos==='S') || G.match.court[1];
  if(HasSkill(s,'cover')) enP -= 5;
  if(Math.random() < Math.max(0.1, Math.min(0.95, 0.4+(recS-enP)*0.01))) {
    Log(`${rec.name.split(' ')[0]}: ${Pick(LOGS.rec_nice)}`, "var(--ok)"); Sound.playSE('recv'); Score(true,false);
  } else {
    if(HasSkill(rec,'pancake') && Math.random()<0.05) { Log(`${rec.name.split(' ')[0]}: ${LOGS.pancake[0]}`, "var(--ok)", true); Score(true,false); return; }
    if(HasSkill(rec,'overcut') && Math.random()<0.05) { Log(`${rec.name.split(' ')[0]}: 謎オーバーカット！`, "var(--ok)"); Score(true,false); return; }
    Log(`${rec.name.split(' ')[0]}: ${rec.stats.rec<30?Pick(LOGS.rec_pop):Pick(LOGS.rec_fail)}`, "var(--lose)"); Score(false,false);
  }
}

let __saveTimer = null;
function Save() {
  const d = {
    team: G.team,
    date: G.date,
    lv: G.lv,
    joinTarget: G.joinTarget,
    camp: G.camp,
    next: G.match.next,
    winSpr: G.match.winSpr,
    played: G.match.played,
    sIds: G.starters.map(p => p ? p.id : null),
    lId: G.libero ? G.libero.id : null,
    pracMonth: G.pracMonth,
    scouted: G.scouted,
    scoutDone: G.scoutDone,
    isMyServe: G.match.isMyServe,
    unlockedSkills: G.unlockedSkills
  };
  localStorage.setItem("EIKAN_V71_1_REFINED", JSON.stringify(d));
}

function SaveSoon() {
  if (__saveTimer) return;
  __saveTimer = setTimeout(() => {
    __saveTimer = null;
    Save();
  }, 250);
}

function Log(msg, color, big=false) { 
  const div = document.createElement('div'); div.className = 'l-row' + (big?' log-big':''); 
  div.style.color = color; div.innerText = msg; 
  const el = document.getElementById('m-log'); el.insertBefore(div, el.firstChild); 
}

// v69.1 Tuned: Exp Boost & Fix
function FinishMatch() { 
  const win = G.match.my > G.match.opp; Log(`試合終了 ${G.match.my}-${G.match.opp}`, win?"gold":"#ccc", true); G.match.played = true; 
  const myP = G.starters.reduce((a,b)=>a+(Object.values(b.stats).reduce((x,y)=>x+y,0)/8),0)/6; 
  if(win) { 
      if(G.lv<100) G.lv++; 
      // Unlock Logic (v70.0)
      const locked = SKILLS.filter(s => !G.unlockedSkills.includes(s.id));
      if (locked.length > 0) {
          const newSk = Pick(locked);
          G.unlockedSkills.push(newSk.id);
          Log(`【研究】『${newSk.n}』の効果が判明しました！`, "cyan");
      }
  } else { 
      if(G.match.pow<myP-10) {G.lv=Math.max(1,G.lv-3); Log("格下に敗北...","var(--lose)");} else if(G.match.pow<=myP+10) {G.lv=Math.max(1,G.lv-1);} 
  } 
  
  let sB = 1.0; 
  if(G.match.name!=="練習試合") sB = G.match.isNat ? 1.8 : 1.2; 
  
  const eB = G.match.pow / 50; 
  G.team.forEach(p => { 
    if(G.starters.some(s=>s.id===p.id) && Math.random() < 0.1) { 
      let perf = 0; if(p.pos==='OH'||p.pos==='MB') perf = p.hist.score*10 - (p.hist.atk - p.hist.score)*2; else if(p.pos==='S') perf = G.match.my - (HasSkill(p,'dribble')?20:0); else if(p.pos==='L') perf = (25 - G.match.opp)*2; 
      const isBad = !win && perf < 10; const isGood = win || perf > 30; 
      if(isGood) { 
        const neg = (p.skills||[]).find(sid => SKILLS.find(k=>k.id===sid).t === 'n'); 
        if(neg) { p.skills = p.skills.filter(s => s !== neg); Log(`${p.name}が弱点を克服！`, "cyan"); } 
        else { const cand = SKILLS.filter(k=>k.t==='p' && !(p.skills||[]).includes(k.id)); if(cand.length>0) { const newSk = Pick(cand); if(!p.skills) p.skills=[]; p.skills.push(newSk.id); Log(`${p.name}が「${newSk.n}」に覚醒！`, "cyan"); } } 
      } else if(isBad) { 
        const cand = SKILLS.filter(k=>k.t==='n' && !(p.skills||[]).includes(k.id)); if(cand.length>0 && Math.random()<0.3) { const newSk = Pick(cand); if(!p.skills) p.skills=[]; p.skills.push(newSk.id); Log(`${p.name}が「${newSk.n}」になってしまった...`, "magenta"); } 
      } 
    } 
    const isSt = G.starters.some(s=>s&&s.id===p.id); const m = MENU.find(x=>x.id===p.menu)||MENU[0]; 
    let bG = 2.0; let tM = 0.45; if(m.s.length===1) tM=1.0; if(m.s.length===2) tM=0.6; if(m.s.length>=7) tM=0.15; 
    const part = isSt ? 1.0 : 0.25; 
    STATS.forEach(s => { let g = 0.05; if(m.s.includes(s.id)) g = bG*tM*sB*eB*part; g *= GetGrowthMod(p.stats[s.id]); p.stats[s.id] = Math.min(100, p.stats[s.id]+g); }); 
  }); 
  Log("部員たちが経験値を獲得しました。", "var(--text)");
  Sound.playSE('whistle');
  document.getElementById('m-end').style.display='block'; 
  if(win) { 
    if(G.match.name!=="練習試合" && G.match.round<5) { 
      let nm=G.date.m, nd=G.date.d+7; if(nd>30){nm++; nd-=30;} if(nm>12)nm=1; 
      G.match.next = {m:nm, d:nd, name:G.match.name, round:G.match.round+1, isNat:G.match.isNat}; document.getElementById('btn-next-rd').style.display='block'; 
    } else { 
      if(G.match.name!=="練習試合") { 
        if(!G.match.isNat && (G.match.name.includes("IH")||G.match.name.includes("春"))) { let nm=G.date.m+1; if(nm>12)nm=1; let nd=10; G.match.next = {m:nm, d:nd, name:G.match.name.replace("予選",""), round:1, isNat:true}; document.getElementById('btn-next-rd').style.display='block'; Log("🏆 予選突破！全国大会へ！","gold",true); } 
        else { Log("🏆 全国制覇！","gold",true); if(G.match.name.includes("春")) G.match.winSpr=true; G.match.next=null; } 
      } else G.match.next=null; 
    } 
  } else { Log("敗退...","#aaa"); G.match.next=null; } 
  SaveSoon(); 
}
function EndMatchUI() { document.getElementById('ui-match').style.display='none'; UpdateUISoon(); Sound.playBGM('daily'); }

function ShowOrder() { 
  tempOrder = [...G.starters]; 
  const list = document.getElementById('ord-court'); list.innerHTML = ""; const mapIdx = [0, 1, 2, 5, 4, 3]; 
  for(let i=0; i<6; i++) { 
    const idx = mapIdx[i]; const isBack = i >= 3; const div = document.createElement('div'); div.className = "pos-edit" + (isBack ? " back" : ""); 
    let posLbl = ""; if(idx===0) posLbl="前左(4)"; else if(idx===1) posLbl="前中(3)"; else if(idx===2) posLbl="前右(2)"; else if(idx===5) posLbl="後左(5)"; else if(idx===4) posLbl="後中(6)"; else if(idx===3) posLbl="後右(1)SRV"; 
    div.innerHTML = `<label>${posLbl}</label>`; 
    const sel = document.createElement('select'); 
    sel.innerHTML = `<option value="">---</option>` + G.team.filter(p=>p.pos!=='L').map(p=>{
      const tot = Math.floor(Object.values(p.stats).reduce((a,b)=>a+b,0));
      const condI = COND[p.cond].n;
      const selStr = (tempOrder[idx] && String(tempOrder[idx].id)===String(p.id)) ? 'selected' : '';
      return `<option value="${p.id}" ${selStr}>${p.name} (${p.pos}) ${condI} ★${tot}</option>`;
    }).join(''); 
    sel.onchange = function() { 
      const nid = this.value; 
      if(nid) { 
        const dup = tempOrder.findIndex((p, x) => x!==idx && p && String(p.id)===String(nid)); 
        if(dup !== -1) { 
          const old = tempOrder[idx]; 
          tempOrder[idx] = G.team.find(p=>String(p.id)===String(nid)); 
          tempOrder[dup] = old; 
          ShowOrder(); 
          return; 
        }
        tempOrder[idx] = G.team.find(p=>String(p.id)===String(nid)); 
      } else { 
        tempOrder[idx] = null; 
      }
    }; div.appendChild(sel); list.appendChild(div); 
  } 
  const lsel = document.getElementById('sel-lib'); 
  lsel.innerHTML = `<option value="">なし</option>` + G.team.filter(p=>p.pos==='L').map(p => {
      const tot = Math.floor(Object.values(p.stats).reduce((a,b)=>a+b,0));
      return `<option value="${p.id}" ${(G.libero && String(G.libero.id)===String(p.id)) ? 'selected' : ''}>${p.name} ${COND[p.cond].n} ★${tot}</option>`;
  }).join(''); 
  document.getElementById('ui-order').style.display='flex'; 
}

function CommitOrder() { 
  G.starters = [...tempOrder]; 
  const lid = document.getElementById('sel-lib').value; 
  G.libero = lid ? G.team.find(p=>String(p.id)===String(lid)) : null; 
  document.getElementById('ui-order').style.display='none'; 
  UpdateUI(); 
  SaveSoon(); 
}
function CloseOrder() { CommitOrder(); }

// v71.1: Refined Help Tabs
function SwitchHelpTab(cat, btn) {
  document.querySelectorAll('#ui-help .tab-btn').forEach(b => b.classList.remove('active'));
  if(btn) btn.classList.add('active');
  const content = document.getElementById('help-content');
  let html = "";
  
  if (cat === 'basic') {
    html = `
      <div style="margin-bottom:10px;">
        <h4>🏆 ゲームの目的</h4>
        <p>あなたは高校バレー部の監督です。日々の練習で選手を育て、インターハイと春高バレーでの全国制覇を目指しましょう。</p>
      </div>
      <div style="margin-bottom:10px;">
        <h4>📅 カレンダーと大会</h4>
        <p>
           <b>4月</b>: 入学式 (新入生は最大8人。弱小校では少なめの年もあります)<br>
           <b>5月</b>: IH予選 → 勝ち抜けば<b>全国</b><br>
           <b>8月</b>: 夏合宿 (6日間/練習効率2倍/合宿中は選手がスキルを習得することがあります)<br>
           <b>10月</b>: 春高予選 → 勝ち抜けば<b>全国(1月)</b><br>
           <b>11月</b>: スカウト活動 (最大4人まで勧誘)<br>
           <b>1月</b>: 春高全国 / 新人戦(全国未出場の場合)
        </p>
      </div>
      <div style="margin-bottom:10px;">
        <h4>⭐ 評判Lv</h4>
        <p>試合に勝つと上がります。Lvが高いほど練習効率が上がり、スカウト活動が有利になります。</p>
      </div>
    `;
  } else if (cat === 'pos') {
    html = `
      <h4>📍 ポジションと適正</h4>
      <p>選手には「適正ポジション」があり、適正が低いと能力が激減します。</p>
      <table class="help-tbl">
        <tr><th>Pos</th><th>役割</th><th>重要能力</th></tr>
        <tr><td><b>OH</b><br>アウトサイド</td><td>攻撃の要。<br>レフト/ライト</td><td><b>パワー・技巧</b><br>ジャンプ</td></tr>
        <tr><td><b>MB</b><br>ミドル</td><td>守備の壁。<br>速攻・ブロック</td><td><b>バネ・パワー</b><br>思考</td></tr>
        <tr><td><b>S</b><br>セッター</td><td>司令塔。<br>攻撃を操る</td><td><b>思考・トス</b><br>技巧</td></tr>
        <tr><td><b>L</b><br>リベロ</td><td>守備専門。<br>後衛のみ</td><td><b>守備・瞬発</b><br>思考</td></tr>
      </table>
    `;
  } else if (cat === 'train') {
    html = `
      <h4>💪 練習と成長</h4>
      <p>3日ごとに指示を出します。「スパイク」や「守備」、「調整」など、選手のタイプに合わせて選びましょう。</p>
      <ul>
        <li><b>成長曲線</b>: 能力が高くなるにつれ、徐々に伸びにくくなります。特に90以上は非常に厳しい道のりです。</li>
        <li><b>コンディション</b>: 調子が良い(😁)と試合で能力1.1倍、悪い(😫)と0.8倍になります。「調整」で回復可能です。</li>
      </ul>
      <h4>🔍 スカウト</h4>
      <p>11月に来年の新入生を勧誘します。強豪になるほど多くの候補から選べます。</p>
    `;
  } else if (cat === 'match') {
    html = `
      <h4>🏐 試合のルール</h4>
      <p>25点マッチのバレーボールです。</p>
      <dl>
        <dt>サイドアウト制 (ローテーション)</dt>
        <dd>「相手のサーブ権」の時に得点すると、ローテーション(時計回り)が発生し、サーブ権を得ます。</dd>
        <dt>リベロ交代</dt>
        <dd>後衛に回ったMB(ミドルブロッカー)と自動的に交代します。</dd>
        <dt>流れ (Flow)</dt>
        <dd>連続得点すると「流れ」に乗り、能力がブーストされます。逆に相手の流れの時は<b>「タイムアウト」</b>を使って断ち切りましょう。</dd>
      </dl>
    `;
  }
  
  content.innerHTML = html;
}

function Score(isMy, isAtk) {
  if(isMy) { 
    G.match.my++; G.match.flow = Math.max(0, G.match.flow) + 1; Effect('flash'); 
    if (!G.match.isMyServe) { Rotate(); G.match.isMyServe = true; }
  } else { 
    G.match.opp++; G.match.flow = Math.min(0, G.match.flow) - 1; G.match.isMyServe = false; 
  }
  UpdateTOBtn(); DrawMatch();
  document.getElementById('s-my').innerText = G.match.my; document.getElementById('s-opp').innerText = G.match.opp;
  if(G.match.my>=25 && G.match.my-G.match.opp>=2) { FinishMatch(); return; }
  if(G.match.opp>=25 && G.match.opp-G.match.my>=2) { FinishMatch(); return; }
  if (G.match.isMyServe) { if (isMy) { setTimeout(NextCmd, 800); } else { setTimeout(AutoAction, 800); } } else { setTimeout(AutoAction, 800); }
}

