const memoryCount = 35;
const memories = Array.from({ length: memoryCount }, (_, index) => {
  const number = index + 1;
  return {
    number,
    src: `assets/memories/memories ${number}.jpg`,
    alt: `Birthday memory ${number}`,
    caption: `Memory ${String(number).padStart(2, "0")} / ${memoryCount}`
  };
});

let activeIndex = 0;
let touchStartX = 0;
let timelineTimer = 0;
let audioContext = null;
let masterGain = null;
let musicStarted = false;
let musicMuted = false;

const screens = {
  gate: document.getElementById("gateScreen"),
  universe: document.getElementById("universeScreen"),
  envelope: document.getElementById("envelopeScreen"),
  letter: document.getElementById("letterScreen")
};

const timelineTrack = document.getElementById("timelineTrack");
const featuredMemory = document.getElementById("featuredMemory");
const featuredMemoryImage = document.getElementById("featuredMemoryImage");
const memoryCounter = document.getElementById("memoryCounter");
const memoryDialog = document.getElementById("memoryDialog");
const dialogImage = document.getElementById("dialogImage");
const dialogCaption = document.getElementById("dialogCaption");
const envelopeBtn = document.getElementById("envelopeBtn");
const letterPhotoDialog = document.getElementById("letterPhotoDialog");
const musicToggle = document.getElementById("musicToggle");

function showScreen(name) {
  Object.entries(screens).forEach(([screenName, element]) => {
    element.classList.toggle("is-active", screenName === name);
  });

  document.body.style.overflow = name === "letter" ? "auto" : "hidden";
}

function renderTimeline() {
  timelineTrack.innerHTML = "";

  memories.forEach((memory, index) => {
    const item = document.createElement("button");
    item.className = "timeline-item";
    item.type = "button";
    item.setAttribute("aria-label", `Show ${memory.caption}`);
    item.classList.toggle("is-active", index === activeIndex);
    item.innerHTML = `<img src="${memory.src}" alt="${memory.alt}" loading="${index < 8 ? "eager" : "lazy"}">`;
    item.addEventListener("click", () => {
      activeIndex = index;
      updateMemoryView();
      restartTimelineAutoPlay();
    });
    timelineTrack.appendChild(item);
  });

  updateMemoryView();
}

function updateMemoryView() {
  const memory = memories[activeIndex];
  featuredMemoryImage.style.opacity = "0";

  window.setTimeout(() => {
    featuredMemoryImage.src = memory.src;
    featuredMemoryImage.alt = memory.alt;
    featuredMemoryImage.style.opacity = "1";
  }, 120);

  memoryCounter.textContent = memory.caption;

  timelineTrack.querySelectorAll(".timeline-item").forEach((item, index) => {
    item.classList.toggle("is-active", index === activeIndex);
  });

  const activeItem = timelineTrack.querySelector(".timeline-item.is-active");
  activeItem?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
}

function stepMemory(direction) {
  activeIndex = (activeIndex + direction + memoryCount) % memoryCount;
  updateMemoryView();
  restartTimelineAutoPlay();
  if (memoryDialog.open) {
    openMemoryDialog(activeIndex);
  }
}

function restartTimelineAutoPlay() {
  window.clearInterval(timelineTimer);
  timelineTimer = window.setInterval(() => {
    activeIndex = (activeIndex + 1) % memoryCount;
    updateMemoryView();
  }, 4200);
}

function openMemoryDialog(index) {
  const memory = memories[index];
  activeIndex = index;
  dialogImage.src = memory.src;
  dialogImage.alt = memory.alt;
  dialogCaption.textContent = memory.caption;
  if (!memoryDialog.open) memoryDialog.showModal();
}

function closeDialog(dialog) {
  if (dialog.open) dialog.close();
}

function makeTone(frequency, start, duration, type, gainValue) {
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(gainValue, start + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(gain);
  gain.connect(masterGain);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.04);
}

function scheduleMusicLoop() {
  if (!audioContext || musicMuted) return;

  const now = audioContext.currentTime + 0.08;
  const notes = [261.63, 329.63, 392, 523.25, 493.88, 392, 329.63, 349.23];
  notes.forEach((note, index) => {
    const start = now + index * 0.72;
    makeTone(note, start, 1.25, "sine", 0.055);
    makeTone(note / 2, start, 1.8, "triangle", 0.028);
    if (index % 2 === 0) makeTone(note * 1.5, start + 0.2, 1.4, "sine", 0.018);
  });

  window.setTimeout(scheduleMusicLoop, 5200);
}

async function startMusic() {
  if (musicStarted || musicMuted) return;
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return;
  audioContext = audioContext || new AudioEngine();
  if (audioContext.state === "suspended") {
    await audioContext.resume().catch(() => {});
  }
  masterGain = masterGain || audioContext.createGain();
  masterGain.connect(audioContext.destination);
  masterGain.gain.setValueAtTime(0.0001, audioContext.currentTime);
  masterGain.gain.linearRampToValueAtTime(0.25, audioContext.currentTime + 2.5);
  musicStarted = true;
  musicToggle.textContent = "Music On";
  musicToggle.setAttribute("aria-pressed", "false");
  scheduleMusicLoop();
}

function toggleMusic() {
  musicMuted = !musicMuted;
  musicToggle.textContent = musicMuted ? "Music Off" : "Music On";
  musicToggle.setAttribute("aria-pressed", String(musicMuted));

  if (!audioContext || !masterGain) {
    if (!musicMuted) startMusic();
    return;
  }

  const target = musicMuted ? 0.0001 : 0.25;
  masterGain.gain.cancelScheduledValues(audioContext.currentTime);
  masterGain.gain.linearRampToValueAtTime(target, audioContext.currentTime + 0.35);
  if (!musicMuted) scheduleMusicLoop();
}

document.getElementById("beginBtn").addEventListener("click", () => {
  startMusic();
  showScreen("universe");
});
document.getElementById("letterBtn").addEventListener("click", () => showScreen("envelope"));
document.getElementById("backToMemoriesBtn").addEventListener("click", () => showScreen("universe"));
document.getElementById("prevBtn").addEventListener("click", () => stepMemory(-1));
document.getElementById("nextBtn").addEventListener("click", () => stepMemory(1));
document.getElementById("dialogPrevBtn").addEventListener("click", () => stepMemory(-1));
document.getElementById("dialogNextBtn").addEventListener("click", () => stepMemory(1));
document.getElementById("closeDialogBtn").addEventListener("click", () => closeDialog(memoryDialog));
document.getElementById("letterPhotoBtn").addEventListener("click", () => letterPhotoDialog.showModal());
document.getElementById("closeLetterPhotoBtn").addEventListener("click", () => closeDialog(letterPhotoDialog));
document.getElementById("visitMemoriesBtn").addEventListener("click", () => showScreen("universe"));
document.getElementById("replayBtn").addEventListener("click", () => {
  envelopeBtn.classList.remove("is-open");
  showScreen("envelope");
});
featuredMemory.addEventListener("click", () => openMemoryDialog(activeIndex));
musicToggle.addEventListener("click", toggleMusic);

envelopeBtn.addEventListener("click", () => {
  envelopeBtn.classList.add("is-open");
  window.setTimeout(() => showScreen("letter"), 1200);
});

[memoryDialog, letterPhotoDialog].forEach((dialog) => {
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeDialog(dialog);
  });
});

document.addEventListener("keydown", (event) => {
  const activeElementTag = document.activeElement?.tagName;
  if (activeElementTag === "INPUT" || activeElementTag === "TEXTAREA") return;

  if (event.key === "ArrowLeft") stepMemory(-1);
  if (event.key === "ArrowRight") stepMemory(1);
  if (event.key === "Escape") {
    closeDialog(memoryDialog);
    closeDialog(letterPhotoDialog);
  }
});

timelineTrack.addEventListener("touchstart", (event) => {
  touchStartX = event.changedTouches[0].clientX;
}, { passive: true });

timelineTrack.addEventListener("touchend", (event) => {
  const distance = event.changedTouches[0].clientX - touchStartX;
  if (Math.abs(distance) < 40) return;
  stepMemory(distance > 0 ? -1 : 1);
}, { passive: true });

renderTimeline();
restartTimelineAutoPlay();
window.addEventListener("load", () => {
  startMusic().catch(() => {});
}, { once: true });
