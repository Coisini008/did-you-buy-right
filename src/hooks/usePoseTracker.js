import { useEffect, useRef, useState } from 'react';

/**
 * 封裝 MediaPipe Pose 骨架偵測
 * 回傳即時更新的 poseDataRef (避免 60fps 觸發 React re-render) 與攝影機狀態
 */
export function usePoseTracker({ active }) {
  const videoRef = useRef(null);
  const poseDataRef = useRef({
    detected: false,
    nose: null,
    leftWrist: null,
    rightWrist: null,
    leftShoulder: null,
    rightShoulder: null,
  });

  const [cameraStatus, setCameraStatus] = useState('idle'); // 'idle' | 'loading' | 'ready' | 'error'
  const [cameraErrorMsg, setCameraErrorMsg] = useState('');

  useEffect(() => {
    if (!active) {
      setCameraStatus('idle');
      return;
    }

    let cancelled = false;
    let stream = null;
    let rafId = null;
    let poseInstance = null;
    let isProcessing = false;

    async function initPoseAndCamera() {
      setCameraStatus('loading');
      setCameraErrorMsg('');

      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
          throw new Error('此瀏覽器不支援攝影機存取，請改用支援鏡頭的瀏覽器（HTTPS 環境）。');
        }

        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        const videoEl = videoRef.current;
        if (videoEl) {
          videoEl.srcObject = stream;
          await videoEl.play();
        }

        if (!window.Pose) {
          throw new Error('MediaPipe Pose 套件尚未載入完成，請檢查網路連線並重新整理頁面。');
        }

        poseInstance = new window.Pose({
          locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`,
        });

        poseInstance.setOptions({
          modelComplexity: 1,
          smoothLandmarks: true,
          enableSegmentation: false,
          minDetectionConfidence: 0.55,
          minTrackingConfidence: 0.55,
        });

        poseInstance.onResults((results) => {
          if (cancelled) return;
          const lm = results.poseLandmarks;
          if (!lm || lm.length === 0) {
            poseDataRef.current.detected = false;
            return;
          }

          const mirror = (idx) => {
            const p = lm[idx];
            if (!p || (p.visibility !== undefined && p.visibility < 0.35)) return null;
            return {
              x: 1 - p.x, // 水平翻轉（鏡像模式）
              y: p.y,
              visibility: p.visibility ?? 1,
            };
          };

          poseDataRef.current = {
            ...poseDataRef.current,
            detected: true,
            nose: mirror(0),
            leftShoulder: mirror(11),
            rightShoulder: mirror(12),
            leftWrist: mirror(15),
            rightWrist: mirror(16),
          };
        });

        setCameraStatus('ready');

        const processFrame = async () => {
          if (cancelled) return;
          if (videoRef.current && videoRef.current.readyState >= 2 && !isProcessing) {
            isProcessing = true;
            try {
              await poseInstance.send({ image: videoRef.current });
            } catch {
              // ignore single frame error
            } finally {
              isProcessing = false;
            }
          }
          rafId = requestAnimationFrame(processFrame);
        };

        rafId = requestAnimationFrame(processFrame);
      } catch (err) {
        if (!cancelled) {
          setCameraStatus('error');
          setCameraErrorMsg(
            err?.message || '無法開啟攝影機，請確認瀏覽器已允許攝影機權限。'
          );
        }
      }
    }

    initPoseAndCamera();

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (poseInstance && typeof poseInstance.close === 'function') {
        try {
          poseInstance.close();
        } catch {
          // ignore
        }
      }
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [active]);

  return {
    videoRef,
    poseDataRef,
    cameraStatus,
    cameraErrorMsg,
  };
}
