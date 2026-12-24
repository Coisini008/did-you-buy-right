import React, { useEffect, useRef, useState } from 'react';
import { playTone, speak, stopSpeak } from '../utils/audio';

const PRACTICE_STEPS = [
  {
    id: 'reach',
    title: '練習 1：左右手觸碰',
    badge: '熱身題 ＆ 水果攤',
    instruction: '將滑鼠移到左邊蘋果停留一下，再移到右邊橘子停留一下！',
    voice: '第一個練習，左右手觸碰。請把滑鼠移到左邊的蘋果停一下，再移到右邊的橘子。',
  },
  {
    id: 'hug',
    title: '練習 2：開合抱青菜',
    badge: '青菜攤',
    instruction: '先把滑鼠移到「最左或最右兩側」張開雙手，再移回「正中間」合攏抱菜（完成 2 次）。',
    voice: '第二個練習，青菜攤開合抱菜。請先把滑鼠移到畫面最左邊或最右邊張開雙手，再移回中間抱起青菜，做兩次喔！',
  },
  {
    id: 'catch',
    title: '練習 3：移動接食材',
    badge: '雜貨魚肉攤',
    instruction: '左右移動滑鼠控制下方菜籃，接住 3 個掉落的食材！',
    voice: '第三個練習，左右移動滑鼠控制下面的菜籃，接住三個掉下來的食材！',
  },
  {
    id: 'checkout',
    title: '練習 4：高舉雙手結帳',
    badge: '中等 ＆ 困難版結帳',
    instruction: '將滑鼠移到畫面「最上方結帳區」並停留 1.5 秒，就能請老闆結帳！',
    voice: '最後一個練習，把滑鼠移到畫面最上方的結帳區，停留一點五秒，就能請老闆結帳囉！',
  },
];

export function MouseTutorialStage({ onBackHome, onStartGameWithMouse }) {
  const [tab, setTab] = useState('guide'); // 'guide' | 'practice'
  const [stepIndex, setStepIndex] = useState(0);
  const [completedSteps, setCompletedSteps] = useState({
    reach: false,
    hug: false,
    catch: false,
    checkout: false,
  });
  const [allDone, setAllDone] = useState(false);

  // Practice interactive states
  const areaRef = useRef(null);
  const [cursor, setCursor] = useState({ x: 0.5, y: 0.55 });

  // Step 1: reach (left & right targets)
  const [reachState, setReachState] = useState({
    leftDone: false,
    rightDone: false,
    leftProg: 0,
    rightProg: 0,
  });

  // Step 2: hug (open -> close x2)
  const [hugState, setHugState] = useState({
    phase: 'need_open', // 'need_open' | 'opened'
    count: 0,
  });

  // Step 3: catch (falling items)
  const [catchCount, setCatchCount] = useState(0);
  const [fallingItems, setFallingItems] = useState([]);
  const basketXRef = useRef(0.5);
  const catchCountRef = useRef(0);

  // Step 4: checkout (hold top zone 1.5s)
  const [checkoutProg, setCheckoutProg] = useState(0);

  const currentStep = PRACTICE_STEPS[stepIndex];

  // Stop speech on unmount
  useEffect(() => {
    return () => stopSpeak();
  }, []);

  // Speak when entering practice step
  useEffect(() => {
    if (tab === 'practice' && !allDone && currentStep) {
      speak(currentStep.voice);
    }
  }, [tab, stepIndex, allDone]);

  // Reset step-specific state when switching step
  const resetStepState = (idx) => {
    const id = PRACTICE_STEPS[idx]?.id;
    if (id === 'reach') {
      setReachState({ leftDone: false, rightDone: false, leftProg: 0, rightProg: 0 });
    } else if (id === 'hug') {
      setHugState({ phase: 'need_open', count: 0 });
    } else if (id === 'catch') {
      setCatchCount(0);
      catchCountRef.current = 0;
      setFallingItems([
        { id: 1, emoji: '🐟', x: 0.3, y: 0.05, speed: 0.24 },
        { id: 2, emoji: '🍗', x: 0.7, y: -0.3, speed: 0.22 },
      ]);
    } else if (id === 'checkout') {
      setCheckoutProg(0);
    }
  };

  const handleSelectStep = (idx) => {
    setAllDone(false);
    setStepIndex(idx);
    resetStepState(idx);
  };

  const markStepComplete = (stepId) => {
    playTone('success');
    setCompletedSteps((prev) => {
      const next = { ...prev, [stepId]: true };
      return next;
    });

    if (stepIndex < PRACTICE_STEPS.length - 1) {
      speak('太棒了！準備進入下一個練習！');
      setTimeout(() => {
        const nextIdx = stepIndex + 1;
        setStepIndex(nextIdx);
        resetStepState(nextIdx);
      }, 950);
    } else {
      playTone('fanfare');
      speak('恭喜您完成所有滑鼠操作練習！現在可以開始逛菜市場囉！');
      setTimeout(() => {
        setAllDone(true);
      }, 650);
    }
  };

  // Pointer tracking inside practice arena
  const handlePointerMove = (e) => {
    if (!areaRef.current) return;
    const rect = areaRef.current.getBoundingClientRect();
    const x = Math.max(0.02, Math.min(0.98, (e.clientX - rect.left) / rect.width));
    const y = Math.max(0.02, Math.min(0.98, (e.clientY - rect.top) / rect.height));
    setCursor({ x, y });
    basketXRef.current = x;
  };

  // Loop for Step 1 (reach) & Step 4 (checkout)
  useEffect(() => {
    if (tab !== 'practice' || allDone) return;
    if (currentStep.id !== 'reach' && currentStep.id !== 'checkout') return;

    let rafId;
    let lastTime = performance.now();

    const tick = (now) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      if (currentStep.id === 'reach') {
        setReachState((prev) => {
          if (prev.leftDone && prev.rightDone) return prev;
          const distL = Math.hypot(cursor.x - 0.25, cursor.y - 0.5);
          const distR = Math.hypot(cursor.x - 0.75, cursor.y - 0.5);

          let leftProg = prev.leftDone ? 1 : distL < 0.14 ? Math.min(1, prev.leftProg + dt / 1.0) : Math.max(0, prev.leftProg - dt * 1.2);
          let rightProg = prev.rightDone ? 1 : distR < 0.14 ? Math.min(1, prev.rightProg + dt / 1.0) : Math.max(0, prev.rightProg - dt * 1.2);

          let leftDone = prev.leftDone;
          let rightDone = prev.rightDone;

          if (!leftDone && leftProg >= 1) {
            leftDone = true;
            playTone('collect');
          }
          if (!rightDone && rightProg >= 1) {
            rightDone = true;
            playTone('collect');
          }

          return { leftDone, rightDone, leftProg, rightProg };
        });
      } else if (currentStep.id === 'checkout') {
        setCheckoutProg((prev) => {
          if (prev >= 1) return prev;
          if (cursor.y < 0.25) {
            return Math.min(1, prev + dt / 1.5);
          }
          return Math.max(0, prev - dt * 1.2);
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [tab, allDone, currentStep.id, cursor.x, cursor.y]);

  // Trigger completion for Step 1
  const reachDoneTriggered = useRef(false);
  useEffect(() => {
    if (currentStep.id !== 'reach') {
      reachDoneTriggered.current = false;
      return;
    }
    if (reachState.leftDone && reachState.rightDone && !reachDoneTriggered.current) {
      reachDoneTriggered.current = true;
      markStepComplete('reach');
    }
  }, [reachState.leftDone, reachState.rightDone, currentStep.id]);

  // Trigger completion for Step 4
  const checkoutDoneTriggered = useRef(false);
  useEffect(() => {
    if (currentStep.id !== 'checkout') {
      checkoutDoneTriggered.current = false;
      return;
    }
    if (checkoutProg >= 1 && !checkoutDoneTriggered.current) {
      checkoutDoneTriggered.current = true;
      markStepComplete('checkout');
    }
  }, [checkoutProg, currentStep.id]);

  // Step 2: Hug detection
  const hugDoneTriggered = useRef(false);
  useEffect(() => {
    if (tab !== 'practice' || allDone || currentStep.id !== 'hug') {
      hugDoneTriggered.current = false;
      return;
    }

    const isOpenZone = cursor.x < 0.22 || cursor.x > 0.78;
    const isCenterZone = cursor.x > 0.36 && cursor.x < 0.64;

    if (hugState.phase === 'need_open' && isOpenZone) {
      playTone('tick');
      setHugState((prev) => ({ ...prev, phase: 'opened' }));
    } else if (hugState.phase === 'opened' && isCenterZone) {
      playTone('collect');
      setHugState((prev) => {
        const nextCount = prev.count + 1;
        return { phase: 'need_open', count: nextCount };
      });
    }
  }, [cursor.x, tab, allDone, currentStep.id, hugState.phase]);

  useEffect(() => {
    if (currentStep.id === 'hug' && hugState.count >= 2 && !hugDoneTriggered.current) {
      hugDoneTriggered.current = true;
      markStepComplete('hug');
    }
  }, [hugState.count, currentStep.id]);

  // Step 3: Catch falling items loop
  const catchDoneTriggered = useRef(false);
  useEffect(() => {
    if (tab !== 'practice' || allDone || currentStep.id !== 'catch') {
      catchDoneTriggered.current = false;
      return;
    }

    let rafId;
    let lastTime = performance.now();
    const emojis = ['🐟', '🍗', '🥚', '🥩', '🦐'];
    let nextId = 10;

    const tick = (now) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      setFallingItems((items) => {
        const updated = [];
        let caughtNow = 0;

        for (const it of items) {
          const ny = it.y + it.speed * dt;
          const hitBasket = ny >= 0.76 && ny <= 0.9 && Math.abs(it.x - basketXRef.current) < 0.14;
          if (hitBasket) {
            caughtNow += 1;
            continue;
          }
          if (ny > 1.05) {
            // Respawn at top
            updated.push({
              id: nextId++,
              emoji: emojis[Math.floor(Math.random() * emojis.length)],
              x: 0.15 + Math.random() * 0.7,
              y: -0.05,
              speed: 0.22 + Math.random() * 0.08,
            });
          } else {
            updated.push({ ...it, y: ny });
          }
        }

        while (updated.length < 2) {
          updated.push({
            id: nextId++,
            emoji: emojis[Math.floor(Math.random() * emojis.length)],
            x: 0.15 + Math.random() * 0.7,
            y: -0.15 - Math.random() * 0.2,
            speed: 0.22 + Math.random() * 0.08,
          });
        }

        if (caughtNow > 0) {
          playTone('collect');
          catchCountRef.current += caughtNow;
          setCatchCount(catchCountRef.current);
        }

        return updated;
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [tab, allDone, currentStep.id]);

  useEffect(() => {
    if (currentStep.id === 'catch' && catchCount >= 3 && !catchDoneTriggered.current) {
      catchDoneTriggered.current = true;
      markStepComplete('catch');
    }
  }, [catchCount, currentStep.id]);

  const handleRestartAllPractice = () => {
    setCompletedSteps({ reach: false, hug: false, catch: false, checkout: false });
    setAllDone(false);
    setStepIndex(0);
    resetStepState(0);
  };

  const handleReadGuide = () => {
    speak(
      '只要一顆滑鼠就能玩完整個遊戲。滑鼠移到左半邊代表左手，右半邊代表右手；青菜攤請先移到左右兩側張開，再移回中間抱菜；魚肉攤左右移動接食材；最後移到最上方結帳區停留就能結帳。'
    );
  };

  return (
    <div className="tutorial-screen">
      {/* 頂部切換列 */}
      <div className="tutorial-header">
        <div>
          <h2 className="tutorial-title">🖱️ 滑鼠操作教學與練習模式</h2>
          <p className="tutorial-sub">只需要一顆滑鼠（或觸控板），就能輕鬆模擬所有體感動作！</p>
        </div>

        <div className="tutorial-tabs">
          <button
            className={`tab-btn ${tab === 'guide' ? 'active' : ''}`}
            onClick={() => {
              stopSpeak();
              setTab('guide');
            }}
          >
            📖 操作說明
          </button>
          <button
            className={`tab-btn ${tab === 'practice' ? 'active' : ''}`}
            onClick={() => {
              setTab('practice');
              setAllDone(false);
              resetStepState(stepIndex);
            }}
          >
            🎮 互動練習模式
          </button>
        </div>
      </div>

      {/* 分頁一：圖文操作說明 */}
      {tab === 'guide' && (
        <div className="tutorial-guide-wrap">
          <div className="guide-grid">
            <div className="guide-card">
              <div className="guide-icon">🍎 ✋</div>
              <h3>1. 左右手切換（熱身 ＆ 水果攤）</h3>
              <p>
                滑鼠移到畫面<strong>左半邊</strong>自動模擬「舉左手」，移到<strong>右半邊</strong>模擬「舉右手」。停在選項或水果上即可觸發！
              </p>
            </div>

            <div className="guide-card">
              <div className="guide-icon">🥬 ↔️</div>
              <h3>2. 開合抱菜（青菜攤）</h3>
              <p>
                先把滑鼠移到畫面<strong>最左或最右側</strong>（雙手張開），再移回<strong>畫面正中間</strong>（合攏抱進菜籃）。
              </p>
            </div>

            <div className="guide-card">
              <div className="guide-icon">🐟 🧺</div>
              <h3>3. 左右微傾接食材（魚肉攤）</h3>
              <p>
                直接<strong>左右移動滑鼠</strong>，就能控制底部的菜籃接住上方掉落的魚肉與食材。
              </p>
            </div>

            <div className="guide-card">
              <div className="guide-icon">🙌 💰</div>
              <h3>4. 高舉雙手結帳（中等／困難版）</h3>
              <p>
                買夠數量後，把滑鼠移到畫面<strong>最上方結帳區</strong>停留 <strong>1.5 秒</strong>，即可請老闆核對結帳。
              </p>
            </div>
          </div>

          <div className="guide-actions">
            <button className="btn-secondary-large" onClick={handleReadGuide}>
              🔊 語音朗讀說明
            </button>
            <button
              className="btn-primary-large"
              onClick={() => {
                setTab('practice');
                handleRestartAllPractice();
              }}
            >
              開始互動練習模式 ➔
            </button>
          </div>
        </div>
      )}

      {/* 分頁二：互動練習模式 */}
      {tab === 'practice' && (
        <div className="tutorial-practice-wrap">
          {/* 步驟進度條 */}
          <div className="practice-step-bar">
            {PRACTICE_STEPS.map((st, idx) => (
              <button
                key={st.id}
                className={`step-pill ${idx === stepIndex && !allDone ? 'current' : ''} ${
                  completedSteps[st.id] ? 'done' : ''
                }`}
                onClick={() => handleSelectStep(idx)}
              >
                {completedSteps[st.id] ? '✅ ' : `${idx + 1}. `}
                {st.title.replace(/^練習 \d：/, '')}
              </button>
            ))}
          </div>

          {allDone ? (
            <div className="practice-complete-card">
              <div className="complete-emoji">🎉</div>
              <h3>太棒了！您已經熟練所有滑鼠操作！</h3>
              <p>系統已自動為您開啟「滑鼠模擬模式」，現在可以直接進入菜市場開始買菜囉。</p>
              <div className="complete-actions">
                <button className="btn-secondary-large" onClick={handleRestartAllPractice}>
                  🔄 再練習一次
                </button>
                <button className="btn-primary-large" onClick={() => onStartGameWithMouse('easy')}>
                  🛒 用滑鼠開始遊戲（簡單版）
                </button>
                <button className="btn-util" onClick={onBackHome}>
                  🏠 回首頁選擇其他難度
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="practice-instruction-bar">
                <span className="practice-badge">{currentStep.badge}</span>
                <span className="practice-text">{currentStep.instruction}</span>
                <button
                  className="btn-util"
                  onClick={() => speak(currentStep.voice)}
                  title="重聽語音提示"
                >
                  🔊 重聽
                </button>
              </div>

              {/* 互動練習畫布區 */}
              <div
                ref={areaRef}
                className="practice-arena"
                onMouseMove={handlePointerMove}
                onTouchMove={(e) => {
                  if (e.touches[0]) {
                    handlePointerMove(e.touches[0]);
                  }
                }}
              >
                {/* 練習 1：左右手觸碰 */}
                {currentStep.id === 'reach' && (
                  <>
                    <div className="arena-divider" />
                    <div className="arena-zone-label left">左半邊＝左手區</div>
                    <div className="arena-zone-label right">右半邊＝右手區</div>

                    <div
                      className={`practice-target ${reachState.leftDone ? 'done' : ''}`}
                      style={{ left: '25%', top: '50%' }}
                    >
                      <div className="target-emoji">{reachState.leftDone ? '✅' : '🍎'}</div>
                      <div className="target-label">左手碰蘋果</div>
                      <div className="target-prog-track">
                        <div
                          className="target-prog-fill"
                          style={{ width: `${Math.round(reachState.leftProg * 100)}%` }}
                        />
                      </div>
                    </div>

                    <div
                      className={`practice-target ${reachState.rightDone ? 'done' : ''}`}
                      style={{ left: '75%', top: '50%' }}
                    >
                      <div className="target-emoji">{reachState.rightDone ? '✅' : '🍊'}</div>
                      <div className="target-label">右手碰橘子</div>
                      <div className="target-prog-track">
                        <div
                          className="target-prog-fill"
                          style={{ width: `${Math.round(reachState.rightProg * 100)}%` }}
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* 練習 2：開合抱青菜 */}
                {currentStep.id === 'hug' && (
                  <>
                    <div className={`hug-side-zone left ${hugState.phase === 'need_open' ? 'highlight' : ''}`}>
                      <span>👈 移到左側張開</span>
                    </div>
                    <div className={`hug-side-zone right ${hugState.phase === 'need_open' ? 'highlight' : ''}`}>
                      <span>移到右側張開 👉</span>
                    </div>
                    <div className={`hug-center-zone ${hugState.phase === 'opened' ? 'highlight' : ''}`}>
                      <div className="hug-emoji">🥬</div>
                      <div className="hug-status">
                        {hugState.phase === 'need_open'
                          ? '步驟 1：先移到最左或最右側「張開」'
                          : '步驟 2：移回正中間「合攏抱菜」！'}
                      </div>
                      <div className="hug-counter">已完成：{hugState.count} / 2 次</div>
                    </div>
                  </>
                )}

                {/* 練習 3：移動接食材 */}
                {currentStep.id === 'catch' && (
                  <>
                    <div className="catch-counter-badge">已接住：{catchCount} / 3 個</div>
                    {fallingItems.map((it) => (
                      <div
                        key={it.id}
                        className="practice-falling-item"
                        style={{ left: `${it.x * 100}%`, top: `${it.y * 100}%` }}
                      >
                        {it.emoji}
                      </div>
                    ))}
                    <div
                      className="practice-basket"
                      style={{ left: `${cursor.x * 100}%` }}
                    >
                      🧺
                    </div>
                  </>
                )}

                {/* 練習 4：上方結帳 */}
                {currentStep.id === 'checkout' && (
                  <>
                    <div className={`checkout-top-zone ${cursor.y < 0.25 ? 'active' : ''}`}>
                      <div className="checkout-zone-title">🙌 結帳區（將滑鼠移到此處停留 1.5 秒）</div>
                      <div className="checkout-prog-track">
                        <div
                          className="checkout-prog-fill"
                          style={{ width: `${Math.round(checkoutProg * 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className="checkout-hint-center">
                      {cursor.y < 0.25 ? '很好！請繼續停留...' : '⬆️ 請把滑鼠往上移到橘色結帳區'}
                    </div>
                  </>
                )}

                {/* 模擬手部游標 */}
                <div
                  className="practice-cursor"
                  style={{ left: `${cursor.x * 100}%`, top: `${cursor.y * 100}%` }}
                >
                  {currentStep.id === 'checkout' && cursor.y < 0.25
                    ? '🙌'
                    : cursor.x < 0.5
                    ? '🤚'
                    : '✋'}
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
