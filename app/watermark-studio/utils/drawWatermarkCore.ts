import {
  computeAnchorPosition,
  computeTilePositions,
  seededUnit,
} from '../engine';
import type { LogoWatermarkConfig, TextWatermarkConfig } from '../types';

export type AnyCanvas2DContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface LogoDrawable {
  source: CanvasImageSource;
  width: number;
  height: number;
}

const FONT_STACKS: Record<TextWatermarkConfig['fontFamily'], string> = {
  sans: '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, -apple-system, sans-serif',
  serif: '"Noto Serif TC", "Songti TC", Georgia, "Times New Roman", serif',
  mono: '"JetBrains Mono", "SFMono-Regular", Consolas, "Liberation Mono", monospace',
};

/**
 * 主執行緒 (HTMLCanvasElement) 與背景 Web Worker (OffscreenCanvas) 100% 共用的浮水印繪製核心
 * 支援：文字層、圖片 Logo 層、滿版平鋪、字間連線網狀格、單點定位、強化防去浮水印模式
 */
export function drawWatermarkLayersCore(
  ctx: AnyCanvas2DContext,
  canvasWidth: number,
  canvasHeight: number,
  textCfg: TextWatermarkConfig,
  logoCfg: LogoWatermarkConfig,
  logoDrawable: LogoDrawable | null,
  resolvedText: string
): void {
  const minDim = Math.min(canvasWidth, canvasHeight);
  if (minDim <= 0) return;

  // 1. 繪製文字浮水印層
  if (textCfg.enabled && resolvedText.trim().length > 0) {
    const lines = resolvedText.split('\n').filter((l) => l.length > 0);
    if (lines.length > 0) {
      const fontSize = Math.max(10, Math.round((minDim * textCfg.fontSizePct) / 100));
      const lineHeight = fontSize * 1.28;
      const fontStack = FONT_STACKS[textCfg.fontFamily] || FONT_STACKS.sans;

      ctx.save();
      ctx.font = `${textCfg.fontWeight} ${fontSize}px ${fontStack}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = Math.max(0.05, Math.min(1, textCfg.opacity));
      ctx.fillStyle = textCfg.color;

      let maxLineWidth = 0;
      for (const line of lines) {
        const w = ctx.measureText(line).width;
        if (w > maxLineWidth) maxLineWidth = w;
      }
      const blockHeight = lines.length * lineHeight;

      const drawTextAt = (
        cx: number,
        cy: number,
        angleDeg: number,
        scaleFactor: number = 1,
        alphaFactor: number = 1,
        drawStampBox: boolean = false
      ) => {
        ctx.save();
        ctx.translate(cx, cy);
        if (angleDeg !== 0) {
          ctx.rotate((angleDeg * Math.PI) / 180);
        }
        if (scaleFactor !== 1) {
          ctx.scale(scaleFactor, scaleFactor);
        }
        const baseAlpha = Math.max(0.05, Math.min(1, textCfg.opacity * alphaFactor));
        ctx.globalAlpha = baseAlpha;

        if (drawStampBox) {
          const padX = fontSize * 0.55;
          const padY = fontSize * 0.35;
          const boxW = maxLineWidth + padX * 2;
          const boxH = blockHeight + padY * 2;
          const lineW = Math.max(1.5, fontSize * 0.06);

          ctx.save();
          ctx.strokeStyle = textCfg.color;
          ctx.lineWidth = lineW;
          ctx.strokeRect(-boxW / 2, -boxH / 2, boxW, boxH);
          ctx.globalAlpha = baseAlpha * 0.55;
          ctx.lineWidth = Math.max(1, lineW * 0.6);
          ctx.strokeRect(-boxW / 2 + 4, -boxH / 2 + 4, boxW - 8, boxH - 8);

          ctx.beginPath();
          ctx.rect(-boxW / 2, -boxH / 2, boxW, boxH);
          ctx.clip();
          ctx.globalAlpha = baseAlpha * 0.22;
          const stripeStep = Math.max(8, fontSize * 0.35);
          for (let s = -boxW - boxH; s <= boxW + boxH; s += stripeStep) {
            ctx.beginPath();
            ctx.moveTo(s, -boxH / 2);
            ctx.lineTo(s + boxH, boxH / 2);
            ctx.stroke();
          }
          ctx.restore();
        }

        const startY = -((lines.length - 1) * lineHeight) / 2;
        const useStroke = textCfg.strokeEnabled || textCfg.enhancedMode;

        for (let i = 0; i < lines.length; i++) {
          const ly = startY + i * lineHeight;
          if (useStroke) {
            ctx.lineJoin = 'round';
            ctx.lineWidth = Math.max(2, fontSize * (textCfg.enhancedMode ? 0.14 : 0.12));
            ctx.strokeStyle = textCfg.strokeColor;
            ctx.strokeText(lines[i], 0, ly);
          }
          ctx.fillText(lines[i], 0, ly);
        }
        ctx.restore();
      };

      if (textCfg.layout === 'tile' || textCfg.layout === 'mesh') {
        const gapX = (minDim * textCfg.gapXPct) / 100;
        const gapY = (minDim * textCfg.gapYPct) / 100;
        const stepX = Math.max(48, maxLineWidth + gapX);
        const stepY = Math.max(40, blockHeight + gapY);

        const diag = Math.hypot(canvasWidth, canvasHeight);
        const points = computeTilePositions(diag, diag, stepX, stepY, textCfg.staggered);
        const offsetX = (canvasWidth - diag) / 2;
        const offsetY = (canvasHeight - diag) / 2;

        ctx.save();
        ctx.translate(canvasWidth / 2, canvasHeight / 2);
        if (textCfg.rotation !== 0) {
          ctx.rotate((textCfg.rotation * Math.PI) / 180);
        }
        ctx.translate(-canvasWidth / 2, -canvasHeight / 2);

        // 網狀格模式：字與字之間以細線串聯，文字本體外框自動留白不壓字
        if (textCfg.layout === 'mesh') {
          const meshAlpha = Math.max(0.05, Math.min(1, textCfg.opacity * (textCfg.meshLineOpacity ?? 0.45)));
          const lineW = Math.max(1.2, minDim * 0.0016);
          const padX = Math.max(8, fontSize * 0.45);
          const padY = Math.max(6, fontSize * 0.35);
          const halfW = maxLineWidth / 2 + padX;
          const halfH = blockHeight / 2 + padY;

          ctx.save();
          ctx.strokeStyle = textCfg.color;
          ctx.lineWidth = lineW;
          ctx.lineCap = 'round';
          ctx.globalAlpha = meshAlpha;
          ctx.beginPath();

          for (const pt of points) {
            const px = pt.x + offsetX;
            const py = pt.y + offsetY;

            const horizStart = px + halfW;
            const horizEnd = px + stepX - halfW;
            if (horizEnd > horizStart + 2) {
              ctx.moveTo(horizStart, py);
              ctx.lineTo(horizEnd, py);
            }

            if (textCfg.staggered) {
              const targets = [
                { tx: px - stepX * 0.5, ty: py + stepY },
                { tx: px + stepX * 0.5, ty: py + stepY },
              ];
              for (const { tx, ty } of targets) {
                const dx = tx - px;
                const dy = ty - py;
                const dist = Math.hypot(dx, dy);
                if (dist <= 0) continue;
                const tExit = Math.min(
                  0.46,
                  Math.max(
                    halfW / Math.max(1, Math.abs(dx)) < halfH / Math.max(1, Math.abs(dy))
                      ? halfW / Math.max(1, Math.abs(dx))
                      : halfH / Math.max(1, Math.abs(dy)),
                    0.15
                  )
                );
                if (tExit < 0.46) {
                  ctx.moveTo(px + dx * tExit, py + dy * tExit);
                  ctx.lineTo(tx - dx * tExit, ty - dy * tExit);
                }
              }
            } else {
              const vertStart = py + halfH;
              const vertEnd = py + stepY - halfH;
              if (vertEnd > vertStart + 2) {
                ctx.moveTo(px, vertStart);
                ctx.lineTo(px, vertEnd);
              }
            }
          }
          ctx.stroke();

          if (textCfg.enhancedMode) {
            ctx.globalAlpha = meshAlpha * 0.5;
            ctx.lineWidth = Math.max(0.8, lineW * 0.75);
            ctx.setLineDash([Math.max(5, minDim * 0.01), Math.max(7, minDim * 0.014)]);
            const halfSpan = diag * 0.72;
            const cx = canvasWidth / 2;
            const cy = canvasHeight / 2;
            const diagStep = Math.max(36, minDim * 0.06);
            ctx.beginPath();
            for (let d = -halfSpan * 2; d <= halfSpan * 2; d += diagStep) {
              ctx.moveTo(cx - halfSpan, cy + d);
              ctx.lineTo(cx + halfSpan, cy + d - halfSpan * 2);
            }
            ctx.stroke();
          }
          ctx.restore();
        } else if (textCfg.enhancedMode) {
          const halfSpan = diag * 0.72;
          const cx = canvasWidth / 2;
          const cy = canvasHeight / 2;
          const stripeStep = Math.max(28, minDim * 0.055);
          ctx.save();
          ctx.strokeStyle = textCfg.color;
          ctx.lineWidth = Math.max(1, minDim * 0.0012);
          ctx.globalAlpha = Math.max(0.04, textCfg.opacity * 0.28);
          ctx.setLineDash([Math.max(6, minDim * 0.012), Math.max(6, minDim * 0.012)]);
          ctx.beginPath();
          for (let d = -halfSpan * 2; d <= halfSpan * 2; d += stripeStep) {
            ctx.moveTo(cx - halfSpan, cy + d);
            ctx.lineTo(cx + halfSpan, cy + d + halfSpan * 2);
          }
          ctx.stroke();
          ctx.restore();
        }

        points.forEach((pt, idx) => {
          let px = pt.x + offsetX;
          let py = pt.y + offsetY;
          let jitterAngle = 0;
          let jitterScale = 1;
          let alphaFactor = 1;

          if (textCfg.enhancedMode) {
            px += (seededUnit(idx, 101) - 0.5) * stepX * 0.16;
            py += (seededUnit(idx, 211) - 0.5) * stepY * 0.16;
            jitterAngle = (seededUnit(idx, 307) - 0.5) * 14;
            jitterScale = 0.93 + seededUnit(idx, 401) * 0.15;
            alphaFactor = idx % 2 === 0 ? 1.08 : 0.8;
          }

          drawTextAt(px, py, jitterAngle, jitterScale, alphaFactor, false);
        });
        ctx.restore();
      } else {
        const pos = computeAnchorPosition(
          canvasWidth,
          canvasHeight,
          maxLineWidth,
          blockHeight,
          textCfg.anchor,
          textCfg.offsetXPct,
          textCfg.offsetYPct
        );
        drawTextAt(pos.x, pos.y, textCfg.rotation, 1, 1, textCfg.enhancedMode);
      }

      ctx.restore();
    }
  }

  // 2. 繪製圖片 / Logo 浮水印層
  if (logoCfg.enabled && logoDrawable && logoDrawable.width > 0 && logoDrawable.height > 0) {
    const targetW = Math.max(16, (minDim * logoCfg.scalePct) / 100);
    const aspect = logoDrawable.height / logoDrawable.width;
    const targetH = targetW * aspect;

    ctx.save();
    ctx.globalAlpha = Math.max(0.05, Math.min(1, logoCfg.opacity));
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (logoCfg.layout === 'tile' || logoCfg.layout === 'mesh') {
      const gapX = (minDim * logoCfg.gapXPct) / 100;
      const gapY = (minDim * logoCfg.gapYPct) / 100;
      const stepX = Math.max(48, targetW + gapX);
      const stepY = Math.max(48, targetH + gapY);

      const diag = Math.hypot(canvasWidth, canvasHeight);
      const points = computeTilePositions(diag, diag, stepX, stepY, logoCfg.staggered);
      const offsetX = (canvasWidth - diag) / 2;
      const offsetY = (canvasHeight - diag) / 2;

      ctx.save();
      ctx.translate(canvasWidth / 2, canvasHeight / 2);
      if (logoCfg.rotation !== 0) {
        ctx.rotate((logoCfg.rotation * Math.PI) / 180);
      }
      ctx.translate(-canvasWidth / 2, -canvasHeight / 2);

      for (const pt of points) {
        ctx.drawImage(
          logoDrawable.source,
          pt.x + offsetX - targetW / 2,
          pt.y + offsetY - targetH / 2,
          targetW,
          targetH
        );
      }
      ctx.restore();
    } else {
      const pos = computeAnchorPosition(
        canvasWidth,
        canvasHeight,
        targetW,
        targetH,
        logoCfg.anchor,
        logoCfg.offsetXPct,
        logoCfg.offsetYPct
      );
      ctx.save();
      ctx.translate(pos.x, pos.y);
      if (logoCfg.rotation !== 0) {
        ctx.rotate((logoCfg.rotation * Math.PI) / 180);
      }
      ctx.drawImage(logoDrawable.source, -targetW / 2, -targetH / 2, targetW, targetH);
      ctx.restore();
    }

    ctx.restore();
  }
}
