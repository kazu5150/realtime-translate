/**
 * Main app controller.
 */
(function () {
  const startBtn = document.getElementById("start-btn");
  const statusEl = document.getElementById("status");
  const guideEl = document.getElementById("guide");
  const transcriptArea = document.getElementById("transcript-area");
  const outputModeSelect = document.getElementById("output-mode");

  let isConnected = false;
  let errorTimeout = null;

  // Initialize transcript manager
  TranscriptManager.init();

  // Set up WebRTC callbacks
  WebRTCManager.setCallbacks({
    stateChange: handleStateChange,
    inputTranscript: (delta) => TranscriptManager.appendInputDelta(delta),
    outputTranscript: (delta) => TranscriptManager.appendOutputDelta(delta),
    error: showError,
  });

  // Start/Stop button
  startBtn.classList.add("idle");
  startBtn.addEventListener("click", () => {
    if (isConnected) {
      WebRTCManager.disconnect();
    } else {
      const outputMode = outputModeSelect.value;
      WebRTCManager.connect(outputMode);
    }
  });

  // Output mode change
  outputModeSelect.addEventListener("change", () => {
    WebRTCManager.setOutputMode(outputModeSelect.value);
  });

  function handleStateChange(state) {
    statusEl.className = "status " + state;

    switch (state) {
      case "disconnected":
        statusEl.textContent = "未接続";
        startBtn.textContent = "翻訳開始";
        startBtn.className = "start-btn idle";
        isConnected = false;
        break;
      case "connecting":
        statusEl.textContent = "接続中...";
        startBtn.textContent = "接続中...";
        startBtn.className = "start-btn connecting";
        isConnected = false;
        break;
      case "connected":
        statusEl.textContent = "翻訳中";
        startBtn.textContent = "停止";
        startBtn.className = "start-btn active";
        isConnected = true;
        guideEl.classList.add("hidden");
        transcriptArea.classList.add("active");
        TranscriptManager.clear();
        break;
    }
  }

  function showError(message) {
    // Remove existing error toast
    const existing = document.querySelector(".error-toast");
    if (existing) existing.remove();
    if (errorTimeout) clearTimeout(errorTimeout);

    const toast = document.createElement("div");
    toast.className = "error-toast";
    toast.textContent = message;
    document.body.appendChild(toast);

    errorTimeout = setTimeout(() => toast.remove(), 5000);
  }

  // Unregister any existing service worker
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then((regs) => {
      regs.forEach((r) => r.unregister());
    });
  }
})();
