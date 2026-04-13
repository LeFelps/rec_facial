export function stopCameraStream(
  video: HTMLVideoElement | null,
  stream: MediaStream | null,
) {
  stream?.getTracks().forEach((track) => track.stop());

  if (video) {
    video.srcObject = null;
  }
}

export async function startCameraStream(
  video: HTMLVideoElement | null,
) {
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      facingMode: "user",
      width: { ideal: 1280 },
      height: { ideal: 720 },
    },
  });

  if (video) {
    video.srcObject = stream;
    await video.play().catch(() => undefined);
  }

  return stream;
}

export function stopAnimationLoop(frameId: number | null) {
  if (frameId !== null) {
    cancelAnimationFrame(frameId);
  }
}
