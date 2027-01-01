export type BattlePosterData = {
  isEn: boolean;
  victory: boolean;
  playerName: string;
  modeLabel: string;
  difficultyLabel: string;
  weaponName: string;
  outfitName: string;
  timeSec: number;
  kills: number;
  wave: number;
  goldEarned: number;
  bestCombo: number;
  perfectDodges: number;
  damageBreakdown?: Array<{ label: string; damage: number; color: string }>;
  stageCode?: string;
  dailyTitle?: string;
};

function fmtClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function downloadBattlePoster(data: BattlePosterData): void {
  const W = 960;
  const H = 560;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Deep Brawl comic gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#0B1224');
  bg.addColorStop(0.55, '#172554');
  bg.addColorStop(1, '#0F172A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Comic diagonal speed stripes
  ctx.save();
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = data.victory ? '#FACC15' : '#F43F5E';
  for (let i = -H; i < W + H; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 22, 0);
    ctx.lineTo(i - 140, H);
    ctx.lineTo(i - 162, H);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Outer comic ink border
  roundRectPath(ctx, 18, 18, W - 36, H - 36, 22);
  ctx.lineWidth = 6;
  ctx.strokeStyle = data.victory ? '#FACC15' : '#FB7185';
  ctx.stroke();

  // Top Header Ribbon
  roundRectPath(ctx, 36, 36, W - 72, 92, 16);
  const hdr = ctx.createLinearGradient(36, 36, W - 36, 128);
  hdr.addColorStop(0, data.victory ? '#15803D' : '#9F1239');
  hdr.addColorStop(1, data.victory ? '#1E3A8A' : '#1E293B');
  ctx.fillStyle = hdr;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#090D18';
  ctx.stroke();

  // Game Title & Result Stamp
  ctx.fillStyle = '#FACC15';
  ctx.font = '900 18px "Segoe UI", "Microsoft YaHei", sans-serif';
  ctx.fillText(
    data.isEn ? 'ZOMBIE SURVIVOR 3D · BATTLE REPORT' : '《丧尸围城 · 幸存者 3D》 战绩海报',
    58,
    68,
  );

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 32px "Segoe UI", "Microsoft YaHei", sans-serif';
  ctx.fillText(
    data.victory
      ? data.isEn
        ? 'MISSION CLEARED!'
        : '作战大捷 · 突出重围！'
      : data.isEn
        ? 'LAST STAND DEBRIEF'
        : '血战到底 · 战地简报',
    58,
    110,
  );

  // Mode / Difficulty pill on right side of header
  const badgeText = `${data.modeLabel} · ${data.difficultyLabel}${data.stageCode ? ` · ${data.stageCode}` : ''}`;
  ctx.font = '900 16px "Segoe UI", "Microsoft YaHei", sans-serif';
  const bw = Math.min(360, ctx.measureText(badgeText).width + 36);
  roundRectPath(ctx, W - 56 - bw, 58, bw, 46, 12);
  ctx.fillStyle = '#090D18';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#FACC15';
  ctx.stroke();
  ctx.fillStyle = '#FEF08A';
  ctx.textAlign = 'center';
  ctx.fillText(badgeText, W - 56 - bw / 2, 87);
  ctx.textAlign = 'left';

  // Survivor Loadout Strip
  roundRectPath(ctx, 36, 146, W - 72, 54, 12);
  ctx.fillStyle = 'rgba(9, 13, 24, 0.72)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.stroke();

  ctx.fillStyle = '#38BDF8';
  ctx.font = '900 19px "Segoe UI", "Microsoft YaHei", sans-serif';
  ctx.fillText(`🎖 ${data.playerName || (data.isEn ? 'Survivor' : '特遣幸存者')}`, 56, 180);

  ctx.fillStyle = '#E2E8F0';
  ctx.font = '800 17px "Segoe UI", "Microsoft YaHei", sans-serif';
  const loadoutStr = `${data.isEn ? 'Outfit' : '涂装'}: ${data.outfitName}   |   ${data.isEn ? 'Weapon' : '主武'}: ${data.weaponName}${data.dailyTitle ? `   |   📅 ${data.dailyTitle}` : ''}`;
  ctx.fillText(loadoutStr, 290, 180);

  // 6 Core Stat Cards (2 rows x 3 cols on left 540px)
  const stats = [
    { label: data.isEn ? 'TIME' : '存活时长', val: fmtClock(data.timeSec), col: '#38BDF8' },
    { label: data.isEn ? 'KILLS' : '击杀总数', val: `${data.kills}`, col: '#FB7185' },
    { label: data.isEn ? 'WAVE' : '推进波次', val: `W${data.wave}`, col: '#C084FC' },
    { label: data.isEn ? 'GOLD' : '战利金币', val: `+${data.goldEarned}G`, col: '#FACC15' },
    { label: data.isEn ? 'MAX COMBO' : '最高连杀', val: `${data.bestCombo}x`, col: '#FB923C' },
    { label: data.isEn ? 'DODGES' : '完美闪避', val: `${data.perfectDodges}`, col: '#4ADE80' },
  ];

  stats.forEach((st, idx) => {
    const col = idx % 3;
    const row = Math.floor(idx / 3);
    const x = 36 + col * 182;
    const y = 218 + row * 124;
    roundRectPath(ctx, x, y, 168, 108, 14);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#090D18';
    ctx.stroke();

    // Top accent bar
    roundRectPath(ctx, x + 12, y + 10, 44, 6, 3);
    ctx.fillStyle = st.col;
    ctx.fill();

    ctx.fillStyle = '#94A3B8';
    ctx.font = '800 14px "Segoe UI", "Microsoft YaHei", sans-serif';
    ctx.fillText(st.label, x + 14, y + 40);

    ctx.fillStyle = st.col;
    ctx.font = '900 32px "Consolas", "Segoe UI", sans-serif';
    ctx.fillText(st.val, x + 14, y + 86);
  });

  // Right Column: Damage Breakdown Panel
  const rx = 590;
  const ry = 218;
  const rw = W - 36 - rx;
  const rh = 232;
  roundRectPath(ctx, rx, ry, rw, rh, 14);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#090D18';
  ctx.stroke();

  ctx.fillStyle = '#FACC15';
  ctx.font = '900 17px "Segoe UI", "Microsoft YaHei", sans-serif';
  ctx.fillText(data.isEn ? '🔥 DAMAGE BREAKDOWN' : '🔥 核心伤害构成', rx + 18, ry + 32);

  const items = (data.damageBreakdown ?? []).slice(0, 5);
  const totalDmg = items.reduce((s, x) => s + Math.max(0, x.damage), 0);
  if (items.length === 0 || totalDmg <= 0) {
    ctx.fillStyle = '#64748B';
    ctx.font = '700 15px "Segoe UI", "Microsoft YaHei", sans-serif';
    ctx.fillText(data.isEn ? 'No damage telemetry recorded.' : '本局暂无伤害细分记录', rx + 18, ry + 84);
  } else {
    items.forEach((it, i) => {
      const by = ry + 54 + i * 34;
      const pct = Math.max(2, Math.round((it.damage / totalDmg) * 100));
      ctx.fillStyle = '#E2E8F0';
      ctx.font = '800 14px "Segoe UI", "Microsoft YaHei", sans-serif';
      ctx.fillText(it.label.slice(0, 14), rx + 18, by + 13);

      ctx.fillStyle = '#CBD5E1';
      ctx.textAlign = 'right';
      const dmgTxt = it.damage >= 1000 ? `${(it.damage / 1000).toFixed(1)}k (${pct}%)` : `${Math.round(it.damage)} (${pct}%)`;
      ctx.fillText(dmgTxt, rx + rw - 18, by + 13);
      ctx.textAlign = 'left';

      // Progress bar
      roundRectPath(ctx, rx + 18, by + 19, rw - 36, 9, 4);
      ctx.fillStyle = 'rgba(2, 6, 23, 0.9)';
      ctx.fill();
      roundRectPath(ctx, rx + 18, by + 19, Math.max(8, ((rw - 36) * pct) / 100), 9, 4);
      ctx.fillStyle = it.color || '#38BDF8';
      ctx.fill();
    });
  }

  // Footer Stamp
  const nowStr = new Date().toISOString().slice(0, 16).replace('T', ' ');
  ctx.fillStyle = '#64748B';
  ctx.font = '700 14px "Consolas", "Segoe UI", sans-serif';
  ctx.fillText(`ANTON ARCADE · ZOMBIE SURVIVOR 3D · ${nowStr}`, 36, H - 46);

  ctx.fillStyle = '#94A3B8';
  ctx.textAlign = 'right';
  ctx.fillText(data.isEn ? 'Share your run!' : '保存分享你的末日高光时刻！', W - 36, H - 46);
  ctx.textAlign = 'left';

  const url = canvas.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url;
  a.download = `zombie-survivor-${Date.now().toString(36)}.png`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
