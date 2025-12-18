export const trimVideo = async (
  src: string,
  startTime: number,
  endTime: number,
  onProgress?: (progress: number) => void
): Promise<{ blob: Blob; recommendedExt: string }> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.muted = true;
    video.src = src;
    video.crossOrigin = "anonymous";
    video.preload = "auto";

    // Priority: MP4 -> WebM
    // Safari supports mp4, Chrome supports mp4 (recent) or webm
    let mimeType = 'video/webm';
    let recommendedExt = 'webm';
    
    // Check for H.264 MP4 support (most common for compatibility)
    if (MediaRecorder.isTypeSupported('video/mp4;codecs=avc1')) {
        mimeType = 'video/mp4;codecs=avc1';
        recommendedExt = 'mp4';
    } else if (MediaRecorder.isTypeSupported('video/mp4')) {
        mimeType = 'video/mp4';
        recommendedExt = 'mp4';
    }

    video.onloadedmetadata = () => {
      video.currentTime = startTime;
    };

    // Use a flag to prevent double firing of seeked (browser quirks)
    let recordingStarted = false;

    video.onseeked = () => {
      if (recordingStarted) return;
      recordingStarted = true;

      // Type definition hack for non-standard captureStream
      // We attempt to capture at a high frame rate (e.g. 60) to avoid stutter, though it duplicates frames if source is 30.
      const stream = (video as any).captureStream ? (video as any).captureStream(60) : (video as any).mozCaptureStream(60);
      
      if (!stream) {
          reject(new Error("Browser does not support captureStream"));
          return;
      }

      // HIGH BITRATE SETTING: 100 Mbps (100,000,000 bits/sec)
      // This minimizes compression artifacts significantly, making it visually near-lossless.
      const recorder = new MediaRecorder(stream, { 
          mimeType,
          videoBitsPerSecond: 100000000 
      });
      
      const chunks: Blob[] = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        resolve({ blob, recommendedExt });
        // Cleanup
        video.src = "";
        video.remove();
      };

      recorder.start();
      
      video.play().catch(e => {
          reject(e);
      });

      const checkTime = () => {
        if (video.paused && !video.ended && video.currentTime < endTime) {
            // If paused unexpectedly, try resume or just wait?
            // Usually fine, just request frame again.
            requestAnimationFrame(checkTime);
            return;
        }
        
        const currentProgress = (video.currentTime - startTime) / (endTime - startTime);
        if (onProgress) onProgress(Math.min(1, Math.max(0, currentProgress)));

        if (video.currentTime >= endTime || video.ended) {
          video.pause();
          if (recorder.state === 'recording') recorder.stop();
        } else {
          requestAnimationFrame(checkTime);
        }
      };
      
      requestAnimationFrame(checkTime);
    };

    video.onerror = (e) => reject(e);
  });
};