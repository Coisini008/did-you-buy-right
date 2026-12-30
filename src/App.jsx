import React, { useCallback, useEffect, useState } from 'react';
import { HomeScreen } from './components/HomeScreen';
import { ROTWarmupStage } from './components/ROTWarmupStage';
import { MarketStallStage } from './components/MarketStallStage';
import { SummaryScreen } from './components/SummaryScreen';
import { DesignInfoModal } from './components/DesignInfoModal';
import { usePoseTracker } from './hooks/usePoseTracker';
import { generateMarketTasks, generateROTQuestions } from './utils/gameData';
import { setAudioMuted, stopSpeak } from './utils/audio';

export default function App() {
  const [screen, setScreen] = useState('home'); // 'home' | 'rot' | 'market' | 'summary'
  const [difficulty, setDifficulty] = useState('easy');
  const [muted, setMuted] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [endConfirmOpen, setEndConfirmOpen] = useState(false);

  const [rotQuestions, setRotQuestions] = useState(() => generateROTQuestions());
  const [marketTasks, setMarketTasks] = useState(() => generateMarketTasks('easy'));
  const [elapsedSec, setElapsedSec] = useState(0);
  const [touchStats, setTouchStats] = useState({ left: 0, right: 0 });
  const [roundKey, setRoundKey] = useState(0);

  const isPoseActive = screen === 'rot' || screen === 'market';

  const {
    videoRef,
    poseDataRef,
    cameraStatus,
    cameraErrorMsg,
  } = usePoseTracker({ active: isPoseActive });

  const isGamePaused = paused || endConfirmOpen;

  // 累計遊戲時間（熱身 + 3 攤買菜，暫停時不計時）
  useEffect(() => {
    if (!isPoseActive || isGamePaused) return;
    const id = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isPoseActive, isGamePaused]);

  const startRound = useCallback((chosenDiff) => {
    setDifficulty(chosenDiff);
    setRotQuestions(generateROTQuestions());
    setMarketTasks(generateMarketTasks(chosenDiff));
    setElapsedSec(0);
    setTouchStats({ left: 0, right: 0 });
    setRoundKey((k) => k + 1);
    setPaused(false);
    setEndConfirmOpen(false);
    setScreen('rot');
  }, []);

  const handleContinueNextRound = useCallback(() => {
    startRound(difficulty);
  }, [difficulty, startRound]);

  const handleBackHome = useCallback(() => {
    stopSpeak();
    setPaused(false);
    setEndConfirmOpen(false);
    setScreen('home');
  }, []);

  const handleTogglePause = useCallback(() => {
    setPaused((prev) => {
      const next = !prev;
      if (next) stopSpeak();
      return next;
    });
  }, []);

  const handleRequestEndGame = useCallback(() => {
    stopSpeak();
    setEndConfirmOpen(true);
  }, []);

  const handleRecordTouch = useCallback((hand) => {
    setTouchStats((prev) => ({
      left: prev.left + (hand === 'left' ? 1 : 0),
      right: prev.right + (hand === 'right' ? 1 : 0),
    }));
  }, []);

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    setAudioMuted(next);
  };

  return (
    <div className="app-shell">
      {/* MediaPipe Pose 使用的隱藏影像源 */}
      <video ref={videoRef} playsInline muted className="hidden-video" />

      {/* 頂部全域控制列（低調不干擾遊戲：滑鼠模擬測試開關、靜音、回首頁） */}
      <header className="global-utility-bar">
        <div className="utility-left">
          {screen !== 'home' && (
            <button className="btn-util" onClick={handleBackHome}>
              🏠 回首頁
            </button>
          )}
          <span className="brand-mini">《你買對了嗎？》</span>
        </div>

        <div className="utility-right">
          {isPoseActive && (
            <>
              <button
                className={`btn-util pause-toggle ${paused ? 'active' : ''}`}
                onClick={handleTogglePause}
                title="暫停或繼續目前遊戲"
              >
                {paused ? '▶️ 繼續遊戲' : '⏸️ 暫停遊戲'}
              </button>
              <button
                className="btn-util btn-end-game"
                onClick={handleRequestEndGame}
                title="結束目前遊戲並返回首頁"
              >
                ⏹️ 結束遊戲
              </button>
            </>
          )}
          <button className="btn-util" onClick={toggleMute} title="切換語音與音效">
            {muted ? '🔇 靜音中' : '🔊 語音開'}
          </button>
        </div>
      </header>

      {/* 主畫面容器 */}
      <main className="main-viewport">
        {screen === 'home' && (
          <HomeScreen
            onSelectDifficulty={startRound}
            onOpenInfo={() => setInfoOpen(true)}
          />
        )}

        {screen === 'rot' && (
          <ROTWarmupStage
            key={`rot_${roundKey}`}
            questions={rotQuestions}
            videoRef={videoRef}
            poseDataRef={poseDataRef}
            cameraStatus={cameraStatus}
            cameraErrorMsg={cameraErrorMsg}
            paused={isGamePaused}
            onComplete={() => setScreen('market')}
          />
        )}

        {screen === 'market' && (
          <MarketStallStage
            key={`mkt_${roundKey}`}
            difficulty={difficulty}
            tasks={marketTasks}
            elapsedSec={elapsedSec}
            videoRef={videoRef}
            poseDataRef={poseDataRef}
            cameraStatus={cameraStatus}
            cameraErrorMsg={cameraErrorMsg}
            onRecordTouch={handleRecordTouch}
            paused={isGamePaused}
            onAllComplete={() => setScreen('summary')}
          />
        )}

        {screen === 'summary' && (
          <SummaryScreen
            difficulty={difficulty}
            tasks={marketTasks}
            elapsedSec={elapsedSec}
            touchStats={touchStats}
            onContinueNextRound={handleContinueNextRound}
            onBackHome={handleBackHome}
          />
        )}
      </main>

      {/* 遊戲暫停遮罩 */}
      {isPoseActive && paused && !endConfirmOpen && (
        <div className="modal-backdrop pause-backdrop" role="dialog" aria-modal="true">
          <div className="pause-card">
            <div className="pause-icon">⏸️</div>
            <h2>遊戲暫停中</h2>
            <p>休息一下，準備好了再繼續買菜喔！</p>
            <div className="pause-actions">
              <button className="btn-primary-large" onClick={() => setPaused(false)}>
                ▶️ 繼續遊戲
              </button>
              <button className="btn-danger-large" onClick={handleRequestEndGame}>
                ⏹️ 結束遊戲
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 結束遊戲確認視窗 */}
      {endConfirmOpen && (
        <div className="modal-backdrop pause-backdrop" role="dialog" aria-modal="true">
          <div className="pause-card">
            <div className="pause-icon">⏹️</div>
            <h2>確定要結束遊戲嗎？</h2>
            <p>結束後將直接關閉目前關卡並回到首頁。</p>
            <div className="pause-actions">
              <button
                className="btn-secondary-large"
                onClick={() => setEndConfirmOpen(false)}
              >
                ↩️ 繼續遊玩
              </button>
              <button className="btn-danger-large" onClick={handleBackHome}>
                ⏹️ 確定結束
              </button>
            </div>
          </div>
        </div>
      )}

      <DesignInfoModal open={infoOpen} onClose={() => setInfoOpen(false)} />
    </div>
  );
}
