import React, { useEffect, useRef, useState } from 'react';
import { drawCameraAndPose } from '../utils/canvasDraw';
import { playTone, speak } from '../utils/audio';
import { formatTargetsText } from '../utils/gameData';

const CHECKOUT_HOLD_MS = 1500;

export function MarketStallStage({
  difficulty,
  tasks,
  elapsedSec,
  videoRef,
  poseDataRef,
  cameraStatus,
  cameraErrorMsg,
  mouseSim,
  onEnableMouseSim,
  onUpdateMouseSim,
  onRecordTouch,
  paused = false,
  onAllComplete,
}) {
  const stageAreaRef = useRef(null);
  const canvasRef = useRef(null);
  const [stallIdx, setStallIdx] = useState(0);
  const [phase, setPhase] = useState('intro'); // 'intro' | 'playing' | 'stall_clear'
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState('neutral');
  const [checkoutProgress, setCheckoutProgress] = useState(0);
  const [basketAnimKey, setBasketAnimKey] = useState(0);
  const [easyCountDisplay, setEasyCountDisplay] = useState(0);
  const [hugStepHint, setHugStepHint] = useState('open'); // 'open' | 'close'

  const currentStall = tasks[stallIdx];
  const isMemoryMode = difficulty === 'medium' || difficulty === 'hard';

  // Mutable simulation state for 60fps loop
  const simRef = useRef({
    stallIdx: 0,
    phase: 'intro',
    counts: {}, // { itemId: number }
    // Stall 1 (水果攤)
    fruits: [],
    nextFruitSide: 'left',
    fruitRespawnAt: 0,
    // Stall 2 (青菜攤)
    hugState: 'need_open', // 'need_open' | 'opened'
    hugCooldownUntil: 0,
    // Stall 3 (雜貨魚肉攤)
    basketX: 0.5,
    fallingItems: [],
    lastSpawnAt: 0,
    // Checkout
    checkoutHoldMs: 0,
    locked: false,
    lastTime: performance.now(),
    paused: false,
  });

  useEffect(() => {
    simRef.current.paused = paused;
  }, [paused]);

  // 切換攤位時重置狀態並語音播報任務
  useEffect(() => {
    const stall = tasks[stallIdx];
    if (!stall) return;

    const st = simRef.current;
    st.stallIdx = stallIdx;
    st.phase = 'intro';
    st.counts = {};
    st.fruits = [];
    st.nextFruitSide = 'left';
    st.fruitRespawnAt = 0;
    st.hugState = 'need_open';
    st.hugCooldownUntil = 0;
    st.basketX = 0.5;
    st.fallingItems = [];
    st.lastSpawnAt = 0;
    st.checkoutHoldMs = 0;
    st.locked = false;

    setPhase('intro');
    setCheckoutProgress(0);
    setEasyCountDisplay(0);
    setHugStepHint('open');
    setFeedback('');

    const taskSpeech = formatTargetsText(stall.targets);
    speak(`${stall.stallName}。今天的任務是買：${taskSpeech}。${stall.actionGuide}`);

    const timer = setTimeout(() => {
      st.phase = 'playing';
      st.lastTime = performance.now();
      setPhase('playing');
    }, 2200);

    return () => clearTimeout(timer);
  }, [stallIdx, tasks]);

  useEffect(() => {
    const area = stageAreaRef.current;
    const canvas = canvasRef.current;
    if (!area || !canvas) return;

    const syncSize = () => {
      const rect = area.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        canvas.width = Math.round(rect.width);
        canvas.height = Math.round(rect.height);
      }
    };

    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(area);
    return () => ro.disconnect();
  }, []);

  // 60fps 遊戲主迴圈
  useEffect(() => {
    let rafId = null;

    const spawnFruit = (stall, side, idxOffset = 0) => {
      const targetPool = stall.targets;
      let item;
      if (difficulty === 'hard' && targetPool.length >= 2) {
        item = targetPool[idxOffset % targetPool.length];
      } else {
        item = targetPool[0];
      }
      const x =
        side === 'left'
          ? 0.14 + Math.random() * 0.14
          : 0.72 + Math.random() * 0.14;
      const y = 0.24 + Math.random() * 0.14; // 肩膀與眉毛之間保護肩關節
      return {
        id: `${Date.now()}_${Math.random()}`,
        item,
        x,
        y,
        side,
        radius: 0.085,
      };
    };

    const spawnFallingItem = (stall) => {
      const targetPool = stall.targets;
      const item = targetPool[Math.floor(Math.random() * targetPool.length)];
      return {
        id: `${Date.now()}_${Math.random()}`,
        item,
        x: 0.15 + Math.random() * 0.7,
        y: 0.1,
        speed: 0.17 + Math.random() * 0.05,
      };
    };

    const triggerEasyCollect = (stall, itemId) => {
      const st = simRef.current;
      const target = stall.targets[0];
      const newCount = st.counts[itemId] || 0;
      setEasyCountDisplay(newCount);

      if (newCount >= target.count) {
        st.locked = true;
        st.phase = 'stall_clear';
        setPhase('stall_clear');
        playTone('success');
        setFeedbackType('success');
        setFeedback('🎉 買對了！準備前往下一攤！');
        speak('買對了！去下一攤！');

        setTimeout(() => {
          if (st.stallIdx + 1 < tasks.length) {
            setStallIdx((prev) => prev + 1);
          } else {
            onAllComplete();
          }
        }, 1800);
      } else {
        speak(`${newCount} 個`);
      }
    };

    const triggerCheckout = (stall) => {
      const st = simRef.current;
      if (st.locked) return;
      st.locked = true;
      st.checkoutHoldMs = 0;
      setCheckoutProgress(0);

      const allCorrect = stall.targets.every(
        (t) => (st.counts[t.id] || 0) === t.count
      );

      if (allCorrect) {
        st.phase = 'stall_clear';
        setPhase('stall_clear');
        playTone('success');
        setFeedbackType('success');
        setFeedback('🎉 數量剛剛好！老闆說你買對了！');
        speak('太棒了！數量剛剛好，買對了！');

        setTimeout(() => {
          if (st.stallIdx + 1 < tasks.length) {
            setStallIdx((prev) => prev + 1);
          } else {
            onAllComplete();
          }
        }, 1900);
      } else {
        playTone('error');
        setFeedbackType('retry');

        let msg = '';
        if (stall.targets.length === 1) {
          const t = stall.targets[0];
          const got = st.counts[t.id] || 0;
          msg = `現在籃子裡有 ${got} 個，任務要買 ${t.count} 個喔，我們重新數一次！`;
        } else {
          const [t1, t2] = stall.targets;
          const g1 = st.counts[t1.id] || 0;
          const g2 = st.counts[t2.id] || 0;
          msg = `現在籃子裡有${t1.name} ${g1} 個、${t2.name} ${g2} 個，任務要買${t1.name} ${t1.count} 個、${t2.name} ${t2.count} 個喔，我們重新數一次！`;
        }

        setFeedback(`🧺 ${msg}`);
        speak(msg);

        // 清空該攤籃子重試
        st.counts = {};
        st.fruits = [];
        st.fallingItems = [];
        setTimeout(() => {
          st.locked = false;
          setFeedback('');
          setFeedbackType('neutral');
        }, 3200);
      }
    };

    const drawGameObjects = (ctx, w, h, stall, st) => {
      if (st.phase !== 'playing') return;
      const uiScale = Math.min(1, Math.max(0.6, Math.min(w, h) / 620));

      // 第一攤：水果攤（簡單版放大水果圖示，方便長輩辨識與觸碰）
      if (stall.stallId === 'fruit') {
        const isEasy = difficulty === 'easy';
        st.fruits.forEach((f) => {
          const fx = f.x * w;
          const fy = f.y * h;
          const r = Math.round((isEasy ? 78 : 54) * uiScale);
          ctx.save();
          ctx.beginPath();
          ctx.arc(fx, fy, r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 253, 247, 0.94)';
          ctx.fill();
          ctx.lineWidth = Math.max(4, (isEasy ? 6 : 5) * uiScale);
          ctx.strokeStyle = '#E86F2C';
          ctx.stroke();

          ctx.font = `${Math.round((isEasy ? 94 : 62) * uiScale)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(f.item.emoji, fx, fy + 4);
          ctx.restore();
        });
      }

      // 第二攤：青菜攤
      if (stall.stallId === 'veggie') {
        const target = stall.targets[0];
        const cx = w * 0.5;
        const cy = h * 0.52;
        const r = Math.round(86 * uiScale);

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fillStyle =
          st.hugState === 'opened'
            ? 'rgba(46, 125, 50, 0.22)'
            : 'rgba(255, 253, 247, 0.9)';
        ctx.fill();
        ctx.lineWidth = Math.max(4, 6 * uiScale);
        ctx.strokeStyle = st.hugState === 'opened' ? '#2E7D32' : '#E86F2C';
        ctx.stroke();

        ctx.font = `${Math.round(88 * uiScale)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(target.emoji, cx, cy - 6 * uiScale);

        ctx.font = `bold ${Math.round(24 * uiScale)}px "Noto Sans TC", sans-serif`;
        ctx.fillStyle = '#2C1E16';
        ctx.fillText(
          st.hugState === 'opened' ? '合攏雙手抱進籃！' : '雙手先向外張開',
          cx,
          cy + 62 * uiScale
        );
        ctx.restore();
      }

      // 第三攤：雜貨魚肉攤
      if (stall.stallId === 'grocery') {
        // 掉落食材
        st.fallingItems.forEach((fi) => {
          const ix = fi.x * w;
          const iy = fi.y * h;
          const r = Math.round(42 * uiScale);
          ctx.save();
          ctx.beginPath();
          ctx.arc(ix, iy, r, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 253, 247, 0.92)';
          ctx.fill();
          ctx.lineWidth = Math.max(3, 4 * uiScale);
          ctx.strokeStyle = '#E86F2C';
          ctx.stroke();

          ctx.font = `${Math.round(50 * uiScale)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(fi.item.emoji, ix, iy + 2);
          ctx.restore();
        });

        // 底部菜籃
        const bx = st.basketX * w;
        const by = h * 0.84;
        const bw = Math.round(176 * uiScale);
        const bh = Math.round(80 * uiScale);
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(bx - bw / 2, by - bh / 2, bw, bh, Math.round(22 * uiScale));
        ctx.fillStyle = '#E86F2C';
        ctx.fill();
        ctx.lineWidth = Math.max(3, 5 * uiScale);
        ctx.strokeStyle = '#FFFDF7';
        ctx.stroke();

        ctx.font = `${Math.round(48 * uiScale)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🧺', bx - 36 * uiScale, by + 2);

        ctx.font = `bold ${Math.round(26 * uiScale)}px "Noto Sans TC", sans-serif`;
        ctx.fillStyle = '#FFFDF7';
        ctx.fillText('接菜籃', bx + 28 * uiScale, by + 2);
        ctx.restore();
      }
    };

    const loop = (now) => {
      const st = simRef.current;
      const dtMs = Math.min(100, now - st.lastTime);
      const dt = dtMs / 1000;
      st.lastTime = now;

      const stall = tasks[st.stallIdx];
      const canvas = canvasRef.current;
      const pose = poseDataRef.current;

      if (canvas) {
        const ctx = canvas.getContext('2d');
        drawCameraAndPose(ctx, canvas.width, canvas.height, videoRef.current, pose);
        if (stall) {
          drawGameObjects(ctx, canvas.width, canvas.height, stall, st);
        }
      }

      if (!st.paused && stall && st.phase === 'playing' && !st.locked && pose?.detected) {
        // 1. 檢查中等版 / 困難版「舉雙手結帳」
        if (isMemoryMode) {
          const leftShoulderY = pose.leftShoulder?.y ?? 0.45;
          const rightShoulderY = pose.rightShoulder?.y ?? 0.45;
          const leftRaised = pose.leftWrist && pose.leftWrist.y < leftShoulderY - 0.03;
          const rightRaised = pose.rightWrist && pose.rightWrist.y < rightShoulderY - 0.03;
          const mouseCheckout = pose.isMouseSim && pose.mousePos?.y < 0.22;

          if ((leftRaised && rightRaised) || mouseCheckout) {
            st.checkoutHoldMs = Math.min(CHECKOUT_HOLD_MS, st.checkoutHoldMs + dtMs);
          } else {
            st.checkoutHoldMs = Math.max(0, st.checkoutHoldMs - dtMs * 2);
          }

          setCheckoutProgress(Math.round((st.checkoutHoldMs / CHECKOUT_HOLD_MS) * 100));

          if (st.checkoutHoldMs >= CHECKOUT_HOLD_MS) {
            triggerCheckout(stall);
          }
        }

        // 2. 第一攤：水果攤（左右輪流伸手摘果）
        if (stall.stallId === 'fruit') {
          if (st.fruits.length === 0 && now >= st.fruitRespawnAt) {
            if (difficulty === 'hard') {
              st.fruits = [
                spawnFruit(stall, 'left', 0),
                spawnFruit(stall, 'right', 1),
              ];
            } else {
              st.fruits = [spawnFruit(stall, st.nextFruitSide)];
              st.nextFruitSide = st.nextFruitSide === 'left' ? 'right' : 'left';
            }
          }

          const hitFruit = (pt, hand) => {
            if (!pt) return false;
            for (let i = 0; i < st.fruits.length; i++) {
              const f = st.fruits[i];
              const dist = Math.hypot(pt.x - f.x, pt.y - f.y);
              if (dist < (difficulty === 'easy' ? 0.14 : 0.11)) {
                st.fruits.splice(i, 1);
                st.counts[f.item.id] = (st.counts[f.item.id] || 0) + 1;
                playTone('collect');
                setBasketAnimKey((k) => k + 1);

                const recordedHand = pose.isMouseSim ? (f.x < 0.5 ? 'left' : 'right') : hand;
                onRecordTouch(recordedHand);

                if (difficulty === 'easy') {
                  triggerEasyCollect(stall, f.item.id);
                }

                if (st.fruits.length === 0) {
                  st.fruitRespawnAt = now + 450;
                }
                return true;
              }
            }
            return false;
          };

          if (!hitFruit(pose.leftWrist, 'left')) {
            hitFruit(pose.rightWrist, 'right');
          }
        }

        // 3. 第二攤：青菜攤（胸前雙手開合抱菜）
        if (stall.stallId === 'veggie' && now >= st.hugCooldownUntil) {
          const target = stall.targets[0];
          let isOpenedNow = false;
          let isClosedNow = false;

          if (pose.isMouseSim) {
            const mx = pose.mousePos?.x ?? 0.5;
            isOpenedNow = mx < 0.28 || mx > 0.72;
            isClosedNow = mx >= 0.36 && mx <= 0.64;
          } else if (pose.leftWrist && pose.rightWrist) {
            const wristDist = Math.abs(pose.leftWrist.x - pose.rightWrist.x);
            const shoulderWidth =
              pose.leftShoulder && pose.rightShoulder
                ? Math.max(0.14, Math.abs(pose.leftShoulder.x - pose.rightShoulder.x))
                : 0.24;

            isOpenedNow = wristDist > shoulderWidth * 1.1;
            isClosedNow = wristDist < shoulderWidth * 0.6;
          }

          if (st.hugState === 'need_open' && isOpenedNow) {
            st.hugState = 'opened';
            setHugStepHint('close');
          } else if (st.hugState === 'opened' && isClosedNow) {
            st.hugState = 'need_open';
            st.hugCooldownUntil = now + 450;
            setHugStepHint('open');

            st.counts[target.id] = (st.counts[target.id] || 0) + 1;
            playTone('collect');
            setBasketAnimKey((k) => k + 1);
            onRecordTouch('left');
            onRecordTouch('right');

            if (difficulty === 'easy') {
              triggerEasyCollect(stall, target.id);
            }
          }
        }

        // 4. 第三攤：雜貨／魚肉攤（坐姿身體左右微傾接食材）
        if (stall.stallId === 'grocery') {
          const centerRef = pose.nose?.x ?? 0.5;
          // 放大微傾靈敏度，讓坐姿小幅擺動即可移動菜籃
          const targetBasketX = pose.isMouseSim
            ? centerRef
            : Math.max(0.1, Math.min(0.9, 0.5 + (centerRef - 0.5) * 1.85));
          st.basketX += (targetBasketX - st.basketX) * 0.22;

          if (now - st.lastSpawnAt > 1550) {
            st.fallingItems.push(spawnFallingItem(stall));
            st.lastSpawnAt = now;
          }

          for (let i = st.fallingItems.length - 1; i >= 0; i--) {
            const fi = st.fallingItems[i];
            fi.y += fi.speed * dt;

            // 接住判定
            if (fi.y >= 0.74 && fi.y <= 0.89 && Math.abs(fi.x - st.basketX) < 0.13) {
              st.fallingItems.splice(i, 1);
              st.counts[fi.item.id] = (st.counts[fi.item.id] || 0) + 1;
              playTone('collect');
              setBasketAnimKey((k) => k + 1);
              onRecordTouch(fi.x < 0.5 ? 'left' : 'right');

              if (difficulty === 'easy') {
                triggerEasyCollect(stall, fi.item.id);
              }
              continue;
            }

            if (fi.y > 1.05) {
              st.fallingItems.splice(i, 1);
            }
          }
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [difficulty, isMemoryMode, tasks, videoRef, poseDataRef, onRecordTouch, onAllComplete]);

  const handlePointerInput = (e) => {
    if (!mouseSim) return;
    const target = stageAreaRef.current || e.currentTarget;
    const rect = target.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    onUpdateMouseSim(x, y);
  };

  const formatTime = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div
      className="stage-wrapper"
      onPointerMove={handlePointerInput}
      onPointerDown={handlePointerInput}
    >
      {/* 頂部資訊列：攤位、任務字卡、右上角進度與累計時間 */}
      <div className="market-top-bar">
        <div className="task-card-pill">
          <span className="stall-name-tag">{currentStall.stallName}</span>
          <div className="task-items-inline">
            {currentStall.targets.map((t) => (
              <span key={t.id} className="task-item-chip">
                {t.emoji} {t.name} <strong>{t.count}</strong> {t.unit}
              </span>
            ))}
          </div>
        </div>

        <div className="market-status-right">
          {difficulty === 'easy' && (
            <div className="easy-counter-pill">
              已買：{easyCountDisplay} / {currentStall.targets[0].count}
            </div>
          )}
          <div className="progress-pill">第 {stallIdx + 1} / {tasks.length} 攤</div>
          <div className="timer-pill">⏱ {formatTime(elapsedSec)}</div>
        </div>
      </div>

      {/* 中央互動舞台 */}
      <div ref={stageAreaRef} className="canvas-stage-area">
        <canvas ref={canvasRef} width={1280} height={720} className="pose-canvas" />

        {cameraStatus === 'error' && !mouseSim && (
          <div className="camera-overlay-msg error">
            <p>📷 {cameraErrorMsg}</p>
            <button className="btn-primary-large" onClick={onEnableMouseSim}>
              🖱️ 立即切換「滑鼠模擬測試模式」
            </button>
          </div>
        )}

        {/* 中等／困難版：頂部「舉雙手結帳」提示框 */}
        {isMemoryMode && phase === 'playing' && (
          <div className={`checkout-banner ${checkoutProgress > 0 ? 'active' : ''}`}>
            <div
              className="checkout-progress-fill"
              style={{ width: `${checkoutProgress}%` }}
            />
            <span className="checkout-banner-text">
              🙌 買夠了請「舉起雙手高過肩膀」停留 1.5 秒結帳
              {checkoutProgress > 0 ? ` (${checkoutProgress}%)` : ''}
            </span>
          </div>
        )}

        {/* 右下角動態菜籃圖示 */}
        {phase === 'playing' && (
          <div key={basketAnimKey} className="floating-basket-badge pop">
            🧺 菜籃
          </div>
        )}

        {/* 進攤 2 秒任務字卡過場 */}
        {phase === 'intro' && (
          <div className="transition-overlay">
            <div className="task-intro-card">
              <div className="intro-stall-badge">{currentStall.stallName}</div>
              <h2 className="intro-action-title">{currentStall.actionTitle}</h2>
              <div className="intro-targets-box">
                {currentStall.targets.map((t) => (
                  <div key={t.id} className="intro-target-row">
                    <span className="intro-emoji">{t.emoji}</span>
                    <span>
                      {t.name} <strong>{t.count}</strong> {t.unit}
                    </span>
                  </div>
                ))}
              </div>
              <p className="intro-guide">{currentStall.actionGuide}</p>
            </div>
          </div>
        )}

        {feedback && (
          <div className={`feedback-banner ${feedbackType}`}>{feedback}</div>
        )}
      </div>

      {/* 底部動作指引 */}
      <div className="stage-footer-hint">
        {currentStall.stallId === 'veggie' && mouseSim
          ? `🖱️ 模擬抱菜：滑鼠先移到最左或最右「張開」→ 再移回中間「合攏」（目前請先：${
              hugStepHint === 'open' ? '移到兩側張開' : '移回中間合攏'
            }）`
          : currentStall.actionGuide}
      </div>
    </div>
  );
}
