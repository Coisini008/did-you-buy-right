import React, { useCallback, useEffect, useState } from 'react';
import { HomeScreen } from './components/HomeScreen';
import { ROTWarmupStage } from './components/ROTWarmupStage';
import { MarketStallStage } from './components/MarketStallStage';
import { SummaryScreen } from './components/SummaryScreen';
import { DesignInfoModal } from './components/DesignInfoModal';
import { MouseTutorialStage } from './components/MouseTutorialStage';
import { usePoseTracker } from './hooks/usePoseTracker';
import { generateMarketTasks, generateROTQuestions } from './utils/gameData';
import { setAudioMuted, stopSpeak } from './utils/audio';

export default function App() {
  const [screen, setScreen] = useState('home'); // 'home' | 'tutorial' | 'rot' | 'market' | 'summary'
  const [difficulty, setDifficulty] = useState('easy');
  const [mouseSim, setMouseSim] = useState(false);
  const [muted, setMuted] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);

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
    updateMouseSimPos,
  } = usePoseTracker({ active: isPoseActive, mouseSim });

  // 累計遊戲時間（熱身 + 3 攤買菜）
  useEffect(() => {
    if (!isPoseActive) return;
    const id = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isPoseActive]);

  const startRound = useCallback((chosenDiff) => {
    setDifficulty(chosenDiff);
    setRotQuestions(generateROTQuestions());
    setMarketTasks(generateMarketTasks(chosenDiff));
    setElapsedSec(0);
    setTouchStats({ left: 0, right: 0 });
    setRoundKey((k) => k + 1);
    setScreen('rot');
  }, []);

  const handleContinueNextRound = useCallback(() => {
    startRound(difficulty);
  }, [difficulty, startRound]);

  const handleBackHome = useCallback(() => {
    stopSpeak();
    setScreen('home');
  }, []);

  const handleOpenTutorial = useCallback(() => {
    stopSpeak();
    setMouseSim(true);
    setScreen('tutorial');
  }, []);

  const handleStartGameWithMouse = useCallback(
    (chosenDiff) => {
      setMouseSim(true);
      startRound(chosenDiff);
    },
    [startRound]
  );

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
          {screen !== 'tutorial' && (
            <button className="btn-util" onClick={handleOpenTutorial} title="學習如何用滑鼠操作遊戲">
              🎓 滑鼠教學
            </button>
          )}
          <button className="btn-util" onClick={toggleMute} title="切換語音與音效">
            {muted ? '🔇 靜音中' : '🔊 語音開'}
          </button>
          <button
            className={`btn-util sim-toggle ${mouseSim ? 'active' : ''}`}
            onClick={() => setMouseSim((v) => !v)}
            title="無鏡頭或權限受限時，可用滑鼠或手指觸控模擬手部與身體移動"
          >
            🖱️ 模擬測試：{mouseSim ? '開' : '關'}
          </button>
        </div>
      </header>

      {/* 主畫面容器 */}
      <main className="main-viewport">
        {screen === 'home' && (
          <HomeScreen
            onSelectDifficulty={startRound}
            onOpenInfo={() => setInfoOpen(true)}
            onOpenTutorial={handleOpenTutorial}
          />
        )}

        {screen === 'tutorial' && (
          <MouseTutorialStage
            onBackHome={handleBackHome}
            onStartGameWithMouse={handleStartGameWithMouse}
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
            mouseSim={mouseSim}
            onEnableMouseSim={() => setMouseSim(true)}
            onUpdateMouseSim={updateMouseSimPos}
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
            mouseSim={mouseSim}
            onEnableMouseSim={() => setMouseSim(true)}
            onUpdateMouseSim={updateMouseSimPos}
            onRecordTouch={handleRecordTouch}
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

      <DesignInfoModal open={infoOpen} onClose={() => setInfoOpen(false)} />
    </div>
  );
}
