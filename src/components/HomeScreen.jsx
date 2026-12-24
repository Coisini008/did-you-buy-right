import React from 'react';
import { DIFFICULTY_CONFIG } from '../utils/gameData';

export function HomeScreen({ onSelectDifficulty, onOpenInfo, onOpenTutorial }) {
  const levels = [DIFFICULTY_CONFIG.easy, DIFFICULTY_CONFIG.medium, DIFFICULTY_CONFIG.hard];

  return (
    <div className="home-screen">
      <div className="home-top-actions">
        <button className="btn-info btn-tutorial-entry" onClick={onOpenTutorial}>
          🖱️ 滑鼠教學與練習模式
        </button>
        <button className="btn-info" onClick={onOpenInfo}>
          📖 設計理念與安全說明
        </button>
      </div>

      <div className="home-hero">
        <div className="hero-badge">🥬 樂齡肢體認知互動遊戲 • 支援坐姿遊玩</div>
        <h1 className="game-title">《你買對了嗎？》</h1>
        <p className="game-subtitle">
          動動雙手與身體，一起到台灣傳統菜市場採買新鮮蔬果吧！
          <br />
          請選擇適合今天的難度開始遊戲：
        </p>
      </div>

      <div className="difficulty-grid">
        {levels.map((lv) => (
          <button
            key={lv.id}
            className={`difficulty-card difficulty-${lv.id}`}
            onClick={() => onSelectDifficulty(lv.id)}
          >
            <div className="diff-header">
              <span className="diff-label">{lv.label}</span>
              <span className="diff-sub" style={{ backgroundColor: lv.badgeColor }}>
                {lv.subtitle}
              </span>
            </div>
            <p className="diff-desc">{lv.description}</p>
            <div className="diff-cta">點此開始 ➔</div>
          </button>
        ))}
      </div>

      <footer className="home-footer">
        💡 小提醒：若電腦沒有攝影機，可點擊右上角「滑鼠模擬測試」體驗完整關卡。
      </footer>
    </div>
  );
}
