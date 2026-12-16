import { Citizen, DEFAULT_JOB_TITLE } from '../types/mdt';
import { getCitizenFullName } from './mdtHelpers';

export interface IdCardPhotoAdjust {
  zoom: number; // 0.85 to 2.2
  offsetX: number; // -100 to 100 (percent-like normalized shift)
  offsetY: number; // -100 to 100
}

export const DEFAULT_ID_PHOTO_ADJUST: IdCardPhotoAdjust = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
};

export interface IdCardRenderOptions {
  citizen: Citizen;
  cityName: string;
  cityLogoUrl?: string;
  photoAdjust?: IdCardPhotoAdjust;
}

export interface GeneratedIdCardResult {
  dataUrl: string;
  blob: Blob;
  filename: string;
  width: number;
  height: number;
}

const PRESET_COLOR_MAP: Record<string, [string, string]> = {
  'preset:sapphire': ['#0EA5E9', '#1D4ED8'],
  'preset:emerald': ['#10B981', '#0F766E'],
  'preset:amber': ['#F59E0B', '#C2410C'],
  'preset:rose': ['#F43F5E', '#BE185D'],
  'preset:violet': ['#8B5CF6', '#6D28D9'],
  'preset:slate': ['#475569', '#0F172A'],
};

export function formatIdIssueDate(iso?: string): string {
  const fallback = new Date();
  const parsed = iso ? new Date(iso) : fallback;
  const target = Number.isNaN(parsed.getTime()) ? fallback : parsed;
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${year}/${month}/${day}`;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function loadCanvasSafeImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const clean = src.trim();
    if (!clean || clean.startsWith('preset:')) {
      resolve(null);
      return;
    }

    const img = new Image();
    let settled = false;
    const done = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };

    const timer = window.setTimeout(() => done(null), 5000);
    // Remote URLs require anonymous CORS so canvas.toBlob() doesn't taint
    if (!clean.startsWith('data:') && !clean.startsWith('blob:')) {
      img.crossOrigin = 'anonymous';
    }
    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        done(img);
      } else {
        done(null);
      }
    };
    img.onerror = () => done(null);
    img.src = clean;
  });
}

function drawDefaultCityCrest(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number
) {
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  const s = size / 64;
  ctx.scale(s, s);

  // Outer shield
  ctx.beginPath();
  ctx.moveTo(32, 4.5);
  ctx.lineTo(55, 12.5);
  ctx.lineTo(55, 30);
  ctx.bezierCurveTo(55, 44.6, 44.8, 55.6, 32, 59.8);
  ctx.bezierCurveTo(19.2, 55.6, 9, 44.6, 9, 30);
  ctx.lineTo(9, 12.5);
  ctx.closePath();
  ctx.fillStyle = '#0F172A';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#D97706';
  ctx.stroke();

  // Inner shield frame
  ctx.beginPath();
  ctx.moveTo(32, 9.5);
  ctx.lineTo(50, 15.8);
  ctx.lineTo(50, 29.8);
  ctx.bezierCurveTo(50, 41.2, 42.1, 50.2, 32, 54);
  ctx.bezierCurveTo(21.9, 50.2, 14, 41.2, 14, 29.8);
  ctx.lineTo(14, 15.8);
  ctx.closePath();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.35)';
  ctx.stroke();

  // Center ring
  ctx.beginPath();
  ctx.arc(32, 31, 12.5, 0, Math.PI * 2);
  ctx.fillStyle = '#1E293B';
  ctx.fill();
  ctx.lineWidth = 1.3;
  ctx.strokeStyle = '#F59E0B';
  ctx.stroke();

  // Sovereign top star
  const starPoints = [
    [32, 12.2],
    [33.8, 15.8],
    [37.8, 16.4],
    [34.9, 19.2],
    [35.6, 23.2],
    [32, 21.3],
    [28.4, 23.2],
    [29.1, 19.2],
    [26.2, 16.4],
    [30.2, 15.8],
  ];
  ctx.beginPath();
  starPoints.forEach(([px, py], idx) => {
    if (idx === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.fillStyle = '#F59E0B';
  ctx.fill();

  // Scales pillar inside ring
  ctx.strokeStyle = '#FDE68A';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(27.5, 30.2);
  ctx.lineTo(36.5, 30.2);
  ctx.moveTo(32, 26.2);
  ctx.lineTo(32, 37.2);
  ctx.moveTo(29.2, 37.2);
  ctx.lineTo(34.8, 37.2);
  ctx.stroke();

  // Tri-ministry unity bars
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#3B82F6';
  ctx.beginPath();
  ctx.moveTo(21, 48.2);
  ctx.lineTo(27, 48.2);
  ctx.stroke();

  ctx.strokeStyle = '#F59E0B';
  ctx.beginPath();
  ctx.moveTo(29, 49.4);
  ctx.lineTo(35, 49.4);
  ctx.stroke();

  ctx.strokeStyle = '#10B981';
  ctx.beginPath();
  ctx.moveTo(37, 48.2);
  ctx.lineTo(43, 48.2);
  ctx.stroke();

  ctx.restore();
}

function drawSubtleCitySkyline(
  ctx: CanvasRenderingContext2D,
  width: number,
  footerTopY: number
) {
  ctx.save();

  // Soft horizon atmospheric glow above skyline
  const horizonGlow = ctx.createLinearGradient(0, 210, 0, footerTopY);
  horizonGlow.addColorStop(0, 'rgba(15, 23, 42, 0)');
  horizonGlow.addColorStop(0.65, 'rgba(56, 189, 248, 0.035)');
  horizonGlow.addColorStop(1, 'rgba(148, 163, 184, 0.065)');
  ctx.fillStyle = horizonGlow;
  ctx.fillRect(0, 210, width, footerTopY - 210);

  // Layer 1: Distant gentle urban skyline silhouettes (very low opacity)
  const backBuildings: Array<{ x: number; w: number; h: number; spire?: boolean; slant?: number }> = [
    { x: 18, w: 62, h: 165 },
    { x: 86, w: 48, h: 215, slant: 14 },
    { x: 140, w: 72, h: 145 },
    { x: 222, w: 54, h: 245, spire: true },
    { x: 286, w: 66, h: 175 },
    { x: 360, w: 52, h: 130 },
    { x: 422, w: 74, h: 205 },
    { x: 504, w: 46, h: 255, spire: true },
    { x: 558, w: 68, h: 165 },
    { x: 634, w: 56, h: 195, slant: -12 },
    { x: 698, w: 80, h: 235 },
    { x: 786, w: 52, h: 150 },
    { x: 846, w: 66, h: 270, spire: true },
    { x: 920, w: 58, h: 185 },
    { x: 986, w: 74, h: 220 },
    { x: 1068, w: 54, h: 160 },
    { x: 1130, w: 68, h: 238, slant: 16 },
    { x: 1206, w: 62, h: 175 },
  ];

  const backGrad = ctx.createLinearGradient(0, 320, 0, footerTopY);
  backGrad.addColorStop(0, 'rgba(148, 163, 184, 0.085)');
  backGrad.addColorStop(1, 'rgba(148, 163, 184, 0.02)');
  ctx.fillStyle = backGrad;

  backBuildings.forEach((b) => {
    const topY = footerTopY - b.h;
    ctx.beginPath();
    if (b.slant) {
      ctx.moveTo(b.x, footerTopY);
      ctx.lineTo(b.x, topY + (b.slant > 0 ? b.slant : 0));
      ctx.lineTo(b.x + b.w, topY + (b.slant < 0 ? -b.slant : 0));
      ctx.lineTo(b.x + b.w, footerTopY);
    } else {
      ctx.rect(b.x, topY, b.w, b.h);
    }
    ctx.closePath();
    ctx.fill();

    if (b.spire) {
      const cx = b.x + b.w / 2;
      ctx.fillRect(cx - 8, topY - 12, 16, 12);
      ctx.fillRect(cx - 1.5, topY - 38, 3, 26);
    }
  });

  // Layer 2: Closer subtle charcoal towers + delicate hairline rim
  const frontBuildings: Array<{ x: number; w: number; h: number }> = [
    { x: 0, w: 74, h: 108 },
    { x: 78, w: 58, h: 142 },
    { x: 146, w: 86, h: 92 },
    { x: 242, w: 64, h: 132 },
    { x: 320, w: 82, h: 100 },
    { x: 414, w: 54, h: 148 },
    { x: 478, w: 78, h: 112 },
    { x: 568, w: 66, h: 126 },
    { x: 644, w: 92, h: 156 },
    { x: 746, w: 60, h: 104 },
    { x: 816, w: 72, h: 138 },
    { x: 898, w: 84, h: 118 },
    { x: 992, w: 62, h: 152 },
    { x: 1064, w: 76, h: 108 },
    { x: 1148, w: 68, h: 136 },
    { x: 1224, w: 56, h: 96 },
  ];

  frontBuildings.forEach((b, idx) => {
    const topY = footerTopY - b.h;
    ctx.fillStyle = 'rgba(8, 13, 24, 0.56)';
    ctx.fillRect(b.x, topY, b.w, b.h);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(b.x, footerTopY);
    ctx.lineTo(b.x, topY);
    ctx.lineTo(b.x + b.w, topY);
    ctx.lineTo(b.x + b.w, footerTopY);
    ctx.stroke();

    // Sparse, very faint architectural window specks
    ctx.fillStyle = 'rgba(226, 232, 240, 0.045)';
    for (let wy = topY + 14; wy < footerTopY - 18; wy += 16) {
      for (let wx = b.x + 10; wx < b.x + b.w - 12; wx += 14) {
        if ((wx + wy + idx * 13) % 5 === 0) {
          ctx.fillRect(wx, wy, 5, 6);
        }
      }
    }
  });

  // Gentle protective readability scrim over the right data area so text remains crisp
  const textScrim = ctx.createLinearGradient(390, 180, width, 180);
  textScrim.addColorStop(0, 'rgba(11, 18, 32, 0)');
  textScrim.addColorStop(0.18, 'rgba(11, 18, 32, 0.42)');
  textScrim.addColorStop(1, 'rgba(11, 18, 32, 0.52)');
  ctx.fillStyle = textScrim;
  ctx.fillRect(390, 168, width - 390, footerTopY - 168);

  ctx.restore();
}

function drawDefaultPortraitSilhouette(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  fullName: string
) {
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#162033');
  grad.addColorStop(1, '#0D1526');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  const cx = x + w / 2;
  const cy = y + h * 0.37;

  // Head
  ctx.beginPath();
  ctx.arc(cx, cy, w * 0.19, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.48)';
  ctx.fill();

  // Shoulders
  ctx.beginPath();
  ctx.arc(cx, y + h * 0.94, w * 0.37, Math.PI, 0, false);
  ctx.closePath();
  ctx.fillStyle = 'rgba(148, 163, 184, 0.48)';
  ctx.fill();

  // Subtle initial monogram at bottom
  const initial = fullName.trim().charAt(0);
  if (initial) {
    ctx.save();
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '700 22px "Cairo", "IBM Plex Sans Arabic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initial, cx, y + h - 26);
    ctx.restore();
  }
}

function drawSmartChip(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  ctx.save();
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#D4B05A');
  grad.addColorStop(0.5, '#F3DF9E');
  grad.addColorStop(1, '#A98332');
  drawRoundedRectPath(ctx, x, y, w, h, 10);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(253, 230, 138, 0.65)';
  ctx.stroke();

  ctx.strokeStyle = 'rgba(101, 71, 14, 0.65)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x + w * 0.34, y);
  ctx.lineTo(x + w * 0.34, y + h);
  ctx.moveTo(x + w * 0.66, y);
  ctx.lineTo(x + w * 0.66, y + h);
  ctx.moveTo(x, y + h * 0.36);
  ctx.lineTo(x + w * 0.34, y + h * 0.36);
  ctx.moveTo(x + w * 0.66, y + h * 0.36);
  ctx.lineTo(x + w, y + h * 0.36);
  ctx.moveTo(x, y + h * 0.66);
  ctx.lineTo(x + w * 0.34, y + h * 0.66);
  ctx.moveTo(x + w * 0.66, y + h * 0.66);
  ctx.lineTo(x + w, y + h * 0.66);
  ctx.stroke();
  ctx.restore();
}

function drawDeterministicBarcode(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  seedStr: string
) {
  ctx.save();
  const clean = (seedStr || '000000').replace(/[^0-9A-Za-z]/g, '') || '100000';
  const totalBars = 38;
  const step = width / totalBars;

  ctx.fillStyle = 'rgba(226, 232, 240, 0.88)';
  for (let i = 0; i < totalBars; i++) {
    const ch = clean.charCodeAt(i % clean.length);
    const weight = ((ch + i * 7) % 3) + 1;
    if ((i + ch) % 5 === 0) continue;
    const barW = Math.max(1.5, Math.min(step * 0.78, weight * 1.65));
    const barH = i % 7 === 0 ? height : height * 0.84;
    ctx.fillRect(x + i * step, y + (height - barH) / 2, barW, barH);
  }
  ctx.restore();
}

export async function renderNationalIdCardCanvas({
  citizen,
  cityName,
  cityLogoUrl,
  photoAdjust = DEFAULT_ID_PHOTO_ADJUST,
}: IdCardRenderOptions): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed with system Arabic font fallback
    }
  }

  const W = 1280;
  const H = 800;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('تعذر تهيئة لوحة الرسم لإنشاء بطاقة الهوية.');
  }

  const cleanCityName = cityName.trim() || 'المدينة المعتمدة';
  const fullName = getCitizenFullName(citizen);
  const avatarSrc = (citizen.avatarUrl ?? '').trim();
  const logoSrc = (cityLogoUrl ?? '').trim();

  const [avatarImg, logoImg] = await Promise.all([
    loadCanvasSafeImage(avatarSrc),
    loadCanvasSafeImage(logoSrc),
  ]);

  // 1. Luxurious Dark Navy / Charcoal Card Base with Rounded Outer Clip
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  drawRoundedRectPath(ctx, 4, 4, W - 8, H - 8, 42);
  ctx.clip();

  const bgGrad = ctx.createLinearGradient(0, 0, W, H);
  bgGrad.addColorStop(0, '#0A101D');
  bgGrad.addColorStop(0.5, '#0F172A');
  bgGrad.addColorStop(1, '#11192C');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Subtle ambient radial highlights for depth
  const topGlow = ctx.createRadialGradient(W / 2, 92, 16, W / 2, 92, 460);
  topGlow.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
  topGlow.addColorStop(0.55, 'rgba(217, 119, 6, 0.035)');
  topGlow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(0, 0, W, H);

  // Subtle architectural grid lines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
  ctx.lineWidth = 1;
  for (let gx = 48; gx < W; gx += 72) {
    ctx.beginPath();
    ctx.moveTo(gx, 168);
    ctx.lineTo(gx, 616);
    ctx.stroke();
  }
  for (let gy = 216; gy < 616; gy += 72) {
    ctx.beginPath();
    ctx.moveTo(36, gy);
    ctx.lineTo(W - 36, gy);
    ctx.stroke();
  }

  // Subtle low-opacity city skyline backdrop inside the card body
  const footerTopY = 616;
  drawSubtleCitySkyline(ctx, W, footerTopY);

  // Subtle top sovereign metallic accent bar
  const accentGrad = ctx.createLinearGradient(0, 0, W, 0);
  accentGrad.addColorStop(0, '#1E293B');
  accentGrad.addColorStop(0.32, '#92400E');
  accentGrad.addColorStop(0.5, '#F59E0B');
  accentGrad.addColorStop(0.68, '#92400E');
  accentGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = accentGrad;
  ctx.fillRect(0, 0, W, 10);

  // 2. Top Header Bar: [Right: الهوية الوطنية] — [Center: شعار المدينة الرسمي] — [Left: اسم المدينة]
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textBaseline = 'middle';

  // Top-Right Title
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 38px "Cairo", "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('الهوية الوطنية', W - 64, 78, 420);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '500 18px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('بطاقة الأحوال المدنية الرسمية', W - 64, 122, 420);

  // Top-Left City Name (replaces "RIZEN")
  ctx.textAlign = 'left';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 32px "Cairo", "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(cleanCityName, 64, 78, 430);

  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 17px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('السجل المدني الموحد', 64, 120, 430);
  ctx.restore();

  // Top-Center Official City / Bot Emblem
  const logoCenterX = W / 2;
  const logoCenterY = 92;
  const logoBoxSize = 94;
  if (logoImg) {
    ctx.save();
    drawRoundedRectPath(
      ctx,
      logoCenterX - logoBoxSize / 2,
      logoCenterY - logoBoxSize / 2,
      logoBoxSize,
      logoBoxSize,
      20
    );
    ctx.fillStyle = '#131C2E';
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.38)';
    ctx.stroke();
    ctx.clip();

    const pad = 8;
    const avail = logoBoxSize - pad * 2;
    const scale = Math.min(avail / logoImg.naturalWidth, avail / logoImg.naturalHeight);
    const dw = logoImg.naturalWidth * scale;
    const dh = logoImg.naturalHeight * scale;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(logoImg, logoCenterX - dw / 2, logoCenterY - dh / 2, dw, dh);
    ctx.restore();
  } else {
    drawDefaultCityCrest(ctx, logoCenterX, logoCenterY, 90);
  }

  // Header Bottom Divider
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(56, 166);
  ctx.lineTo(W - 56, 166);
  ctx.stroke();

  // Subtle gold center accent on divider
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 58, 166);
  ctx.lineTo(W / 2 + 58, 166);
  ctx.stroke();

  // 3. Left Portrait Frame (Citizen Personal Photo with Centering & Zoom Support)
  const photoX = 64;
  const photoY = 202;
  const photoW = 296;
  const photoH = 368;
  const photoR = 26;

  ctx.save();
  drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, photoR);
  ctx.fillStyle = '#131C2E';
  ctx.fill();
  ctx.clip();

  const zoom = Math.max(0.75, Math.min(2.4, photoAdjust.zoom || 1));
  const normOffsetX = Math.max(-100, Math.min(100, photoAdjust.offsetX || 0));
  const normOffsetY = Math.max(-100, Math.min(100, photoAdjust.offsetY || 0));

  if (avatarImg) {
    const coverScale = Math.max(photoW / avatarImg.naturalWidth, photoH / avatarImg.naturalHeight);
    const finalScale = coverScale * zoom;
    const drawW = avatarImg.naturalWidth * finalScale;
    const drawH = avatarImg.naturalHeight * finalScale;
    const shiftX = (normOffsetX / 100) * (photoW * 0.42);
    const shiftY = (normOffsetY / 100) * (photoH * 0.42);
    const dx = photoX + photoW / 2 + shiftX - drawW / 2;
    const dy = photoY + photoH / 2 + shiftY - drawH / 2;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(avatarImg, dx, dy, drawW, drawH);
  } else if (avatarSrc && PRESET_COLOR_MAP[avatarSrc]) {
    const [c1, c2] = PRESET_COLOR_MAP[avatarSrc];
    const pGrad = ctx.createLinearGradient(photoX, photoY, photoX + photoW, photoY + photoH);
    pGrad.addColorStop(0, c1);
    pGrad.addColorStop(1, c2);
    ctx.fillStyle = pGrad;
    ctx.fillRect(photoX, photoY, photoW, photoH);

    const initials = fullName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] ?? '')
      .join(' ')
      .toUpperCase();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 84px "Cairo", "IBM Plex Sans Arabic", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(initials || 'ID', photoX + photoW / 2, photoY + photoH / 2);
  } else {
    drawDefaultPortraitSilhouette(ctx, photoX, photoY, photoW, photoH, fullName);
  }
  ctx.restore();

  // Crisp frame stroke around photo
  ctx.save();
  drawRoundedRectPath(ctx, photoX, photoY, photoW, photoH, photoR);
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
  ctx.stroke();
  ctx.restore();

  // 4. Right Structured Citizen Data Grid (Real Firestore fields, high-contrast white & light slate)
  const dataRightX = W - 64;
  const dataLeftLimit = photoX + photoW + 52;
  const dataWidth = dataRightX - dataLeftLimit;

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';

  // Full Name (Primary Row)
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 19px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('الاسم الكامل', dataRightX, 204, dataWidth);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 40px "Cairo", "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText(fullName, dataRightX, 234, dataWidth);

  // Divider under name
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(dataLeftLimit, 304);
  ctx.lineTo(dataRightX, 304);
  ctx.stroke();

  // Build valid detail fields gracefully
  const fields: { label: string; value: string; isMono?: boolean }[] = [];
  fields.push({
    label: 'الوظيفة',
    value: citizen.jobTitle?.trim() || DEFAULT_JOB_TITLE,
  });
  fields.push({
    label: 'الولاية / المدينة',
    value: citizen.province?.trim() || cleanCityName,
  });
  if (typeof citizen.age === 'number' && Number.isFinite(citizen.age) && citizen.age > 0) {
    fields.push({
      label: 'العمر',
      value: `${citizen.age} سنة`,
    });
  }
  fields.push({
    label: 'تاريخ الإصدار',
    value: formatIdIssueDate(citizen.createdAt),
    isMono: true,
  });

  const colGap = 36;
  const colW = (dataWidth - colGap) / 2;
  const col1RightX = dataRightX;
  const col2RightX = dataRightX - colW - colGap;
  const row1Y = 328;
  const row2Y = 456;

  fields.forEach((field, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const cellX = col === 0 ? col1RightX : col2RightX;
    const cellY = row === 0 ? row1Y : row2Y;

    ctx.direction = 'rtl';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 18px "IBM Plex Sans Arabic", sans-serif';
    ctx.fillText(field.label, cellX, cellY, colW);

    ctx.fillStyle = '#F8FAFC';
    if (field.isMono) {
      ctx.font = '600 28px "IBM Plex Mono", monospace';
    } else {
      ctx.font = '700 28px "Cairo", "IBM Plex Sans Arabic", sans-serif';
    }
    ctx.fillText(field.value, cellX, cellY + 32, colW);
  });

  if (fields.length > 2) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(dataLeftLimit, 430);
    ctx.lineTo(dataRightX, 430);
    ctx.stroke();
  }
  ctx.restore();

  // 5. Bottom Footer Strip: [Right: City Emblem + Smart Chip + National ID] — [Left: Barcode + ID Code]
  ctx.fillStyle = '#070B14';
  ctx.fillRect(0, footerTopY, W, H - footerTopY);

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.24)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, footerTopY);
  ctx.lineTo(W, footerTopY);
  ctx.stroke();

  // Small City Seal next to National ID on the Bottom-Right
  const footerSealX = W - 96;
  const footerSealY = 702;
  if (logoImg) {
    ctx.save();
    drawRoundedRectPath(ctx, footerSealX - 28, footerSealY - 28, 56, 56, 12);
    ctx.fillStyle = '#111827';
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
    ctx.stroke();
    ctx.clip();
    const scale = Math.min(44 / logoImg.naturalWidth, 44 / logoImg.naturalHeight);
    const dw = logoImg.naturalWidth * scale;
    const dh = logoImg.naturalHeight * scale;
    ctx.drawImage(logoImg, footerSealX - dw / 2, footerSealY - dh / 2, dw, dh);
    ctx.restore();
  } else {
    drawDefaultCityCrest(ctx, footerSealX, footerSealY, 56);
  }

  // Smart Chip next to seal
  drawSmartChip(ctx, W - 208, 676, 68, 52);

  // National ID Label + Value right beside Seal/Chip
  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 17px "IBM Plex Sans Arabic", sans-serif';
  ctx.fillText('الرقم الوطني / رقم الهوية', W - 236, 654, 420);

  ctx.direction = 'ltr';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 42px "IBM Plex Mono", monospace';
  ctx.fillText(citizen.nationalId || '000000', W - 236, 684, 420);
  ctx.restore();

  // Deterministic Barcode & ID Serial on Bottom-Left
  drawDeterministicBarcode(ctx, 64, 650, 250, 48, citizen.nationalId || citizen.id);
  ctx.save();
  ctx.direction = 'ltr';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#94A3B8';
  ctx.font = '600 15px "IBM Plex Mono", monospace';
  ctx.fillText(`ID-${citizen.nationalId || '000000'}`, 64, 708, 250);
  ctx.restore();

  ctx.restore(); // End outer card clip

  // Outer Card Clean Metallic Border
  ctx.save();
  drawRoundedRectPath(ctx, 4, 4, W - 8, H - 8, 42);
  ctx.lineWidth = 3;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
  ctx.stroke();

  // Subtle Inner Frame
  drawRoundedRectPath(ctx, 16, 16, W - 32, H - 32, 34);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.16)';
  ctx.stroke();
  ctx.restore();

  return canvas;
}

export async function generateNationalIdCardPng(
  options: IdCardRenderOptions
): Promise<GeneratedIdCardResult> {
  const canvas = await renderNationalIdCardCanvas(options);
  const dataUrl = canvas.toDataURL('image/png', 1.0);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error('تعذر تصدير ملف PNG من بطاقة الهوية.'));
      },
      'image/png',
      1.0
    );
  });

  const cleanId = (options.citizen.nationalId || 'card').replace(/[^a-zA-Z0-9_-]/g, '');
  return {
    dataUrl,
    blob,
    filename: `national-id-${cleanId}.png`,
    width: canvas.width,
    height: canvas.height,
  };
}
