/**
 * Transcript display manager.
 * Handles streaming delta text and auto-scroll.
 */
const TranscriptManager = (() => {
  const MAX_SEGMENTS = 50;

  let container = null;
  let scrollBtn = null;
  let segments = [];
  let currentSegment = null;
  let userScrolled = false;

  function init() {
    container = document.getElementById("transcripts");
    scrollBtn = document.getElementById("scroll-btn");

    container.addEventListener("scroll", () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      userScrolled = scrollHeight - scrollTop - clientHeight > 60;
      scrollBtn.classList.toggle("hidden", !userScrolled);
    });

    scrollBtn.addEventListener("click", () => {
      scrollToBottom();
      userScrolled = false;
      scrollBtn.classList.add("hidden");
    });
  }

  function createSegment() {
    const seg = {
      el: document.createElement("div"),
      originalEl: document.createElement("div"),
      translatedEl: document.createElement("div"),
      originalText: "",
      translatedText: "",
    };
    seg.el.className = "segment";
    seg.originalEl.className = "segment-original";
    seg.translatedEl.className = "segment-translated active";
    seg.el.appendChild(seg.originalEl);
    seg.el.appendChild(seg.translatedEl);
    container.appendChild(seg.el);

    segments.push(seg);

    // Limit DOM segments
    while (segments.length > MAX_SEGMENTS) {
      const old = segments.shift();
      old.el.remove();
    }

    return seg;
  }

  function ensureCurrentSegment() {
    if (!currentSegment) {
      currentSegment = createSegment();
    }
    return currentSegment;
  }

  function appendInputDelta(delta) {
    if (delta === null) {
      // Segment done — finalize
      if (currentSegment) {
        currentSegment.translatedEl.classList.remove("active");
      }
      currentSegment = null;
      return;
    }
    const seg = ensureCurrentSegment();
    seg.originalText += delta;
    seg.originalEl.textContent = seg.originalText;
    autoScroll();
  }

  function appendOutputDelta(delta) {
    if (delta === null) {
      if (currentSegment) {
        currentSegment.translatedEl.classList.remove("active");
      }
      currentSegment = null;
      return;
    }
    const seg = ensureCurrentSegment();
    seg.translatedText += delta;
    seg.translatedEl.textContent = seg.translatedText;
    autoScroll();

    // Split into a new segment after sentence-ending punctuation
    if (/[。！？!?]$/.test(seg.translatedText.trim())) {
      seg.translatedEl.classList.remove("active");
      currentSegment = null;
    }
  }

  function autoScroll() {
    if (!userScrolled) {
      scrollToBottom();
    }
  }

  function scrollToBottom() {
    container.scrollTop = container.scrollHeight;
  }

  function clear() {
    segments = [];
    currentSegment = null;
    userScrolled = false;
    if (container) container.innerHTML = "";
    if (scrollBtn) scrollBtn.classList.add("hidden");
  }

  return { init, appendInputDelta, appendOutputDelta, clear };
})();
