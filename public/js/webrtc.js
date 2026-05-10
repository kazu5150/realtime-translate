/**
 * WebRTC connection manager for OpenAI Realtime Translation API.
 */
const WebRTCManager = (() => {
  let pc = null;
  let dataChannel = null;
  let micStream = null;
  let audioEl = null;

  // Callbacks set by app.js
  let onStateChange = () => {};
  let onInputTranscript = () => {};
  let onOutputTranscript = () => {};
  let onError = () => {};

  function setCallbacks({ stateChange, inputTranscript, outputTranscript, error }) {
    if (stateChange) onStateChange = stateChange;
    if (inputTranscript) onInputTranscript = inputTranscript;
    if (outputTranscript) onOutputTranscript = outputTranscript;
    if (error) onError = error;
  }

  async function connect(outputMode) {
    onStateChange("connecting");

    // 1. Get ephemeral token
    let clientSecret;
    try {
      const tokenRes = await fetch("/api/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetLanguage: "ja" }),
      });
      const tokenData = await tokenRes.json();
      if (!tokenRes.ok) {
        throw new Error(tokenData.error?.message || "トークン取得に失敗しました");
      }
      clientSecret = tokenData.value;
      if (!clientSecret) {
        throw new Error("クライアントシークレットが取得できませんでした");
      }
    } catch (err) {
      onError(err.message);
      onStateChange("disconnected");
      return;
    }

    // 2. Get microphone
    try {
      micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      onError("マイクへのアクセスが拒否されました。設定からマイク権限を許可してください。");
      onStateChange("disconnected");
      return;
    }

    // 3. Create PeerConnection
    pc = new RTCPeerConnection();
    pc.addTrack(micStream.getAudioTracks()[0], micStream);

    // 4. Handle translated audio output
    audioEl = document.createElement("audio");
    audioEl.autoplay = true;

    if (outputMode === "subtitle") {
      audioEl.volume = 0;
    } else {
      audioEl.volume = 1;
    }

    pc.ontrack = ({ streams }) => {
      audioEl.srcObject = streams[0];
      audioEl.play().catch(() => {});
    };

    // 5. Setup DataChannel for events
    dataChannel = pc.createDataChannel("oai-events");

    dataChannel.onopen = () => {
      onStateChange("connected");
    };

    dataChannel.onclose = () => {
      onStateChange("disconnected");
    };

    dataChannel.onmessage = ({ data }) => {
      try {
        const event = JSON.parse(data);
        switch (event.type) {
          case "session.input_transcript.delta":
            onInputTranscript(event.delta);
            break;
          case "session.output_transcript.delta":
            onOutputTranscript(event.delta);
            break;
          case "session.input_transcript.done":
            onInputTranscript(null); // Signal segment end
            break;
          case "session.output_transcript.done":
            onOutputTranscript(null); // Signal segment end
            break;
        }
      } catch (e) {
        // Ignore parse errors
      }
    };

    // 6. SDP exchange
    try {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      const sdpRes = await fetch(
        "https://api.openai.com/v1/realtime/translations/calls",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${clientSecret}`,
            "Content-Type": "application/sdp",
          },
          body: offer.sdp,
        }
      );

      if (!sdpRes.ok) {
        throw new Error(await sdpRes.text());
      }

      const answerSdp = await sdpRes.text();
      await pc.setRemoteDescription({ type: "answer", sdp: answerSdp });
    } catch (err) {
      onError("接続に失敗しました: " + err.message);
      disconnect();
      return;
    }

    // Handle connection failure
    pc.oniceconnectionstatechange = () => {
      if (pc && (pc.iceConnectionState === "failed" || pc.iceConnectionState === "disconnected")) {
        onError("接続が切断されました");
        disconnect();
      }
    };
  }

  function disconnect() {
    if (dataChannel) {
      dataChannel.close();
      dataChannel = null;
    }
    if (micStream) {
      micStream.getTracks().forEach((t) => t.stop());
      micStream = null;
    }
    if (audioEl) {
      audioEl.pause();
      audioEl.srcObject = null;
      audioEl = null;
    }
    if (pc) {
      pc.close();
      pc = null;
    }
    onStateChange("disconnected");
  }

  function setOutputMode(mode) {
    if (!audioEl) return;
    audioEl.volume = mode === "subtitle" ? 0 : 1;
  }

  return { connect, disconnect, setCallbacks, setOutputMode };
})();
