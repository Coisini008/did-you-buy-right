import React from 'react';

export function DesignInfoModal({ open, onClose }) {
  if (!open) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="modal-title" className="modal-title">
            📋 設計理念與安全說明（照服員／評審參考）
          </h2>
          <button className="btn-close-modal" onClick={onClose} aria-label="關閉說明">
            ✕ 關閉
          </button>
        </div>

        <div className="modal-body">
          <section className="info-section">
            <h3>1. 現實導向治療（ROT, Reality Orientation Therapy）</h3>
            <p>
              遊戲第一階段結合電腦即時系統時間，動態生成「今日星期」、「目前月份」與「日常時段／用餐」等現時導向題目，協助長輩在進入任務前建立時間與生活定向感，並透過正向語音鼓勵減少挫折感。
            </p>
          </section>

          <section className="info-section">
            <h3>2. 上肢坐姿防跌設計（Safe Seated Exergame）</h3>
            <ul>
              <li>
                <strong>全程坐姿可玩：</strong>無須站立或大幅度跨步，大幅降低高齡者跌倒風險。
              </li>
              <li>
                <strong>關節保護高度：</strong>第一攤摘果高度限制於肩膀與眉毛之間，避免過度高舉造成肩夾擠或拉傷。
              </li>
              <li>
                <strong>動靜交替節奏：</strong>第一攤（上肢伸展）→ 第二攤（胸前擴胸開合）→ 第三攤（雙手放下休息、軀幹微幅左右傾），讓上肢肌肉適度休息並訓練核心穩定。
              </li>
            </ul>
          </section>

          <section className="info-section">
            <h3>3. 三種難度分級臨床意義</h3>
            <ul>
              <li>
                <strong>簡單版（引導計數）：</strong>無干擾物且即時語音報數，適合輕度認知障礙或初次接觸體感遊戲的長輩，建立成就感。
              </li>
              <li>
                <strong>中等版（記憶結帳）：</strong>移除自動過關，長輩須自行默數並「舉雙手高過肩膀 1.5 秒」觸發結帳，訓練工作記憶與動作計畫能力。
              </li>
              <li>
                <strong>困難版（雙品項混合）：</strong>混合出現兩種目標食材，考驗選擇性注意力、抑制衝動與雙重記憶追蹤。
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
