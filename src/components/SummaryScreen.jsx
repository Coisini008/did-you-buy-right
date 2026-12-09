import React, { useEffect } from 'react';
import { DIFFICULTY_CONFIG } from '../utils/gameData';
import { playTone, speak } from '../utils/audio';

export function SummaryScreen({
  difficulty,
  tasks,
  elapsedSec,
  touchStats,
  onContinueNextRound,
  onBackHome,
}) {
  const diffInfo = DIFFICULTY_CONFIG[difficulty];
  const allTargets = tasks.flatMap((t) => t.targets);
  const totalTouches = Math.max(1, touchStats.left + touchStats.right);
  const leftPercent = Math.round((touchStats.left / totalTouches) * 100);
  const rightPercent = 100 - leftPercent;

  const formatTime = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return m > 0 ? `${m} 分 ${s} 秒` : `${s} 秒`;
  };

  useEffect(() => {
    playTone('fanfare');
    speak('太棒了！今天買的菜全部都買對了，身體也活動得很健康喔！');
  }, []);

  return (
    <div className="summary-screen">
      <div className="summary-card">
        <div className="summary-hero">
          <span className="summary-trophy">🏆</span>
          <div>
            <h1 className="summary-title">採買大成功！</h1>
            <p className="summary-subtitle">
              完成難度：<strong>{diffInfo.label}（{diffInfo.subtitle}）</strong> ｜ 總花費時間：
              <strong>{formatTime(elapsedSec)}</strong>
            </p>
          </div>
        </div>

        <div className="summary-grid">
          {/* 左欄：今日戰利品清單 */}
          <div className="summary-panel">
            <h2>🧺 今日買齊的戰利品</h2>
            <div className="loot-grid">
              {allTargets.map((item) => (
                <div key={item.id} className="loot-chip">
                  <span className="loot-emoji">{item.emoji}</span>
                  <div className="loot-text">
                    <strong>{item.name}</strong>
                    <span>
                      {item.count} {item.unit}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 右欄：長輩活動力分析 */}
          <div className="summary-panel">
            <h2>💪 長輩雙側肢體活動力分析</h2>
            <div className="activity-stats-row">
              <div className="hand-stat left">
                <span>左手觸碰</span>
                <strong>{touchStats.left} 次</strong>
              </div>
              <div className="hand-stat right">
                <span>右手觸碰</span>
                <strong>{touchStats.right} 次</strong>
              </div>
            </div>

            <div className="balance-bar-track" aria-label="左右手活動比例條">
              <div
                className="balance-bar-left"
                style={{ width: `${leftPercent}%` }}
              >
                {leftPercent}%
              </div>
              <div
                className="balance-bar-right"
                style={{ width: `${rightPercent}%` }}
              >
                {rightPercent}%
              </div>
            </div>

            <p className="clinical-note">
              💡 照服員參考：{diffInfo.clinicalNote}
            </p>
          </div>
        </div>

        <div className="summary-actions">
          <button className="btn-continue-round" onClick={onContinueNextRound}>
            🔄 繼續挑戰下一輪（新買菜清單）
          </button>
          <button className="btn-back-home" onClick={onBackHome}>
            🏠 結束並回到首頁
          </button>
        </div>
      </div>
    </div>
  );
}
