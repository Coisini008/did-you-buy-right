/**
 * 在 Canvas 上繪製鏡像攝影機畫面（或模擬模式背景）與發光骨架指示點
 */
export function drawCameraAndPose(ctx, width, height, videoEl, poseData) {
  ctx.clearRect(0, 0, width, height);

  if (poseData?.isMouseSim) {
    // 模擬模式：溫暖米白菜市場漸層背景
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#FFF8EB');
    grad.addColorStop(1, '#FDECD2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // 淡色網格輔助線
    ctx.strokeStyle = 'rgba(232, 111, 44, 0.08)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.stroke();
  } else if (videoEl && videoEl.readyState >= 2) {
    // 水平翻轉（鏡像模式）並以等比例填滿 (cover) 繪製攝影機畫面，支援直向手機與橫向桌機
    const vw = videoEl.videoWidth || 1280;
    const vh = videoEl.videoHeight || 720;
    const scale = Math.max(width / vw, height / vh);
    const drawW = vw * scale;
    const drawH = vh * scale;
    const offsetX = (width - drawW) / 2;
    const offsetY = (height - drawH) / 2;

    ctx.save();
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(videoEl, offsetX, offsetY, drawW, drawH);
    ctx.restore();

    // 輕微柔化遮罩，讓前景字卡更清楚
    ctx.fillStyle = 'rgba(255, 253, 247, 0.14)';
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = '#2C1E16';
    ctx.fillRect(0, 0, width, height);
  }

  if (!poseData || !poseData.detected) return;

  const drawGlowPoint = (pt, color, glowColor, label) => {
    if (!pt) return;
    const px = pt.x * width;
    const py = pt.y * height;

    ctx.save();
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 24;

    // 外圈光暈
    ctx.beginPath();
    ctx.arc(px, py, 22, 0, Math.PI * 2);
    ctx.fillStyle = glowColor;
    ctx.globalAlpha = 0.35;
    ctx.fill();

    // 實心圓點
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(px, py, 14, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#FFFDF7';
    ctx.stroke();

    // 標籤
    if (label) {
      ctx.shadowBlur = 0;
      ctx.font = 'bold 16px "Noto Sans TC", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#2C1E16';
      ctx.fillRect(px - 34, py + 22, 68, 24);
      ctx.fillStyle = '#FFFDF7';
      ctx.fillText(label, px, py + 39);
    }
    ctx.restore();
  };

  drawGlowPoint(poseData.nose, '#F59E0B', 'rgba(245, 158, 11, 0.85)', '身體中心');
  drawGlowPoint(poseData.leftWrist, '#E86F2C', 'rgba(232, 111, 44, 0.9)', '左手');
  drawGlowPoint(poseData.rightWrist, '#2E7D32', 'rgba(46, 125, 50, 0.9)', '右手');
}
