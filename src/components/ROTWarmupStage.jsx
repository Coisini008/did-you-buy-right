import React, { useEffect, useRef, useState } from 'react';
import { drawCameraAndPose } from '../utils/canvasDraw';
import { playTone, speak } from '../utils/audio';

const HOLD_DURATION_MS = 1500; // 停留 1.5 秒確定選擇

export function ROTWarmupStage({
  questions,
  videoRef,
  poseDataRef,
  cameraStatus,
  cameraErrorMsg,
  mouseSim,
  onEnableMouseSim,
  onUpdateMouseSim,
  paused = false,
  onComplete,
}) {
  const stageAreaRef = useRef(null);
  const canvasRef = useRef(null);
  const [qIndex, setQIndex] = useState(0);
  const [isFinished, setIsFinished] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [feedbackType, setFeedbackType] = useState('neutral'); // 'neutral' | 'success' | 'retry'
  const [leftProgress, setLeftProgress] = useState(0);
  const [rightProgress, setRightProgress] = useState(0);

  const stateRef = useRef({
    qIndex: 0,
    isFinished: false,
    locked: false,
    leftHoldMs: 0,
    rightHoldMs: 0,
    lastFrameTime: performance.now(),
    paused: false,
  });

  useEffect(() => {
    stateRef.current.paused = paused;
  }, [paused]);

  useEffect(() => {
    stateRef.current.qIndex = qIndex;
    stateRef.current.leftHoldMs = 0;
    stateRef.current.rightHoldMs = 0;
    setLeftProgress(0);
    setRightProgress(0);

    if (!isFinished && questions[qIndex]) {
      const q = questions[qIndex];
      speak(`熱身第 ${qIndex + 1} 題：${q.question} 左邊是${q.left.text}，右邊是${q.right.text}。`);
    }
  }, [qIndex, isFinished, questions]);

  useEffect(() => {
    stateRef.current.isFinished = isFinished;
    if (isFinished) {
      speak('熱身完成！請點擊或舉手觸碰「準備進入菜市場」，開始今天的買菜任務！');
    }
  }, [isFinished]);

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

  useEffect(() => {
    let rafId = null;

    const loop = (now) => {
      const dt = Math.min(100, now - stateRef.current.lastFrameTime);
      stateRef.current.lastFrameTime = now;

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        drawCameraAndPose(ctx, canvas.width, canvas.height, videoRef.current, poseDataRef.current);
      }

      const pose = poseDataRef.current;
      const st = stateRef.current;

      if (!st.paused && !st.isFinished && !st.locked && pose?.detected) {
        // 判定區：左框 (x: 0.03~0.33, y: 0.25~0.78)，右框 (x: 0.67~0.97, y: 0.25~0.78)
        const inLeftBox = (pt) => pt && pt.x >= 0.02 && pt.x <= 0.34 && pt.y >= 0.22 && pt.y <= 0.82;
        const inRightBox = (pt) => pt && pt.x >= 0.66 && pt.x <= 0.98 && pt.y >= 0.22 && pt.y <= 0.82;

        const touchLeft = inLeftBox(pose.leftWrist) || inLeftBox(pose.rightWrist);
        const touchRight = inRightBox(pose.leftWrist) || inRightBox(pose.rightWrist);

        if (touchLeft && !touchRight) {
          st.leftHoldMs = Math.min(HOLD_DURATION_MS, st.leftHoldMs + dt);
          st.rightHoldMs = Math.max(0, st.rightHoldMs - dt * 2);
        } else if (touchRight && !touchLeft) {
          st.rightHoldMs = Math.min(HOLD_DURATION_MS, st.rightHoldMs + dt);
          st.leftHoldMs = Math.max(0, st.leftHoldMs - dt * 2);
        } else {
          st.leftHoldMs = Math.max(0, st.leftHoldMs - dt * 2);
          st.rightHoldMs = Math.max(0, st.rightHoldMs - dt * 2);
        }

        const lp = Math.round((st.leftHoldMs / HOLD_DURATION_MS) * 100);
        const rp = Math.round((st.rightHoldMs / HOLD_DURATION_MS) * 100);
        setLeftProgress(lp);
        setRightProgress(rp);

        if (st.leftHoldMs >= HOLD_DURATION_MS) {
          handleAnswer('left');
        } else if (st.rightHoldMs >= HOLD_DURATION_MS) {
          handleAnswer('right');
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    const handleAnswer = (side) => {
      const st = stateRef.current;
      if (st.locked) return;
      st.locked = true;
      st.leftHoldMs = 0;
      st.rightHoldMs = 0;
      setLeftProgress(0);
      setRightProgress(0);

      const currentQ = questions[st.qIndex];
      const chosen = side === 'left' ? currentQ.left : currentQ.right;

      if (chosen.isCorrect) {
        playTone('success');
        setFeedbackType('success');
        setFeedback('🎉 答對了，記憶力真好！');
        speak('答對了，記憶力真好！');
        setTimeout(() => {
          setFeedback('');
          setFeedbackType('neutral');
          st.locked = false;
          if (st.qIndex + 1 < questions.length) {
            setQIndex((prev) => prev + 1);
          } else {
            setIsFinished(true);
          }
        }, 1800);
      } else {
        playTone('error');
        setFeedbackType('retry');
        setFeedback('😊 差一點點喔，再想一下，換另一邊試試看！');
        speak('差一點點喔，再想一下，換另一邊試試看！');
        setTimeout(() => {
          st.locked = false;
        }, 1600);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [questions, videoRef, poseDataRef]);

  const handlePointerInput = (e) => {
    if (!mouseSim) return;
    const target = stageAreaRef.current || e.currentTarget;
    const rect = target.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    onUpdateMouseSim(x, y);
  };

  const currentQ = questions[qIndex];

  return (
    <div
      className="stage-wrapper"
      onPointerMove={handlePointerInput}
      onPointerDown={handlePointerInput}
    >
      {/* 頂部題目提示列 */}
      <div className="stage-header-bar">
        <div className="stage-badge">☀️ 階段一：現時導向熱身（第 {Math.min(qIndex + 1, questions.length)} / {questions.length} 題）</div>
        <div className="stage-question-text">
          {isFinished ? '熱身大成功！準備出發去菜市場囉！' : currentQ?.question}
        </div>
      </div>

      {/* 中央互動區 */}
      <div ref={stageAreaRef} className="canvas-stage-area">
        <canvas ref={canvasRef} width={1280} height={720} className="pose-canvas" />

        {cameraStatus === 'loading' && !mouseSim && (
          <div className="camera-overlay-msg">
            <div className="spinner" />
            <p>正在啟動攝影機與姿勢偵測，請稍候⋯⋯</p>
          </div>
        )}

        {cameraStatus === 'error' && !mouseSim && (
          <div className="camera-overlay-msg error">
            <p>📷 {cameraErrorMsg}</p>
            <button className="btn-primary-large" onClick={onEnableMouseSim}>
              🖱️ 立即切換「滑鼠模擬測試模式」
            </button>
          </div>
        )}

        {/* 左右大型選項框 */}
        {!isFinished && currentQ && (
          <>
            <div
              className={`rot-option-box rot-left ${leftProgress > 0 ? 'holding' : ''}`}
              style={{ '--progress': `${leftProgress}%` }}
            >
              <div className="rot-progress-ring" style={{ width: `${leftProgress}%` }} />
              <span className="rot-side-hint">舉左手選這裡</span>
              <span className="rot-option-label">{currentQ.left.text}</span>
              {leftProgress > 0 && (
                <span className="rot-hold-text">
                  確認中 {((1 - leftProgress / 100) * 1.5).toFixed(1)}s
                </span>
              )}
            </div>

            <div
              className={`rot-option-box rot-right ${rightProgress > 0 ? 'holding' : ''}`}
              style={{ '--progress': `${rightProgress}%` }}
            >
              <div className="rot-progress-ring" style={{ width: `${rightProgress}%` }} />
              <span className="rot-side-hint">舉右手選這裡</span>
              <span className="rot-option-label">{currentQ.right.text}</span>
              {rightProgress > 0 && (
                <span className="rot-hold-text">
                  確認中 {((1 - rightProgress / 100) * 1.5).toFixed(1)}s
                </span>
              )}
            </div>
          </>
        )}

        {/* 回饋浮動提示 */}
        {feedback && (
          <div className={`feedback-banner ${feedbackType}`}>{feedback}</div>
        )}

        {/* 2 題完成過場按鈕 */}
        {isFinished && (
          <div className="transition-overlay">
            <div className="transition-card">
              <h2>🌟 熱身完成，精神真好！</h2>
              <p>我們即將前往菜市場，挑戰三個好玩的買菜攤位！</p>
              <button className="btn-enter-market" onClick={onComplete}>
                🛒 準備進入菜市場 ➔
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="stage-footer-hint">
        {mouseSim
          ? '🖱️ 模擬模式：將滑鼠游標移至左側或右側選項框停留 1.5 秒即可作答'
          : '💡 請舉起左手觸碰左框，或舉起右手觸碰右框，停留 1.5 秒即可確定'}
      </div>
    </div>
  );
}
