const TOTAL_PAGES = 21;
const STORE_KEY = "misi-ai-progress";
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

const state = {
  currentPage: 1,
  readPages: new Set(),
  bookmarks: new Set(),
  startTime: Date.now(),
  activityScore: 0,
  touchStartX: 0,
  zoomed: false
};

const getProgress = () => JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
const saveProgress = data => localStorage.setItem(STORE_KEY, JSON.stringify({ ...getProgress(), ...data }));

window.addEventListener("load", () => {
  setTimeout(() => $("#loader").classList.add("hidden"), 2000);
  initApp();
});

function initApp() {
  const progress = getProgress();
  state.currentPage = progress.lastPage || 1;
  state.readPages = new Set(progress.readPages || []);
  state.bookmarks = new Set(progress.bookmarks || []);
  if (progress.darkMode) document.body.classList.add("dark");

  buildThumbnails();
  bindNavigation();
  bindReader();
  buildActivities();
  buildQuiz();
  Certificate.initCertificate();
  showView("home");
  goToPage(state.currentPage, false);

  if ("serviceWorker" in navigator) navigator.serviceWorker.register("./service-worker.js").catch(() => {});
  setInterval(updateStats, 1000);
}

function bindNavigation() {
  $$("[data-view]").forEach(btn => btn.addEventListener("click", () => showView(btn.dataset.view)));
  $("#startReading").addEventListener("click", () => showView("comic"));
  $("#darkToggle").addEventListener("click", () => {
    document.body.classList.toggle("dark");
    saveProgress({ darkMode: document.body.classList.contains("dark") });
  });
  $("#fullscreenBtn").addEventListener("click", () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
}

function showView(id) {
  $$(".view").forEach(view => view.classList.remove("active"));
  const view = document.getElementById(id);
  view.classList.add("active");
  view.focus();
  if (id === "certificate") Certificate.updateCertificate();
}

function buildThumbnails() {
  const list = $("#thumbnailList");
  list.innerHTML = "";
  for (let i = 1; i <= TOTAL_PAGES; i++) {
    const btn = document.createElement("button");
    btn.className = "thumb";
    btn.innerHTML = `<img src="assets/comic/${i}.png" alt="Thumbnail halaman ${i}" loading="lazy"><span>${i}</span>`;
    btn.addEventListener("click", () => goToPage(i));
    list.appendChild(btn);
  }
}

function bindReader() {
  $("#prevPage").addEventListener("click", () => goToPage(state.currentPage - 1));
  $("#nextPage").addEventListener("click", () => goToPage(state.currentPage + 1));
  $("#pageSlider").addEventListener("input", e => goToPage(Number(e.target.value)));
  $("#goPage").addEventListener("click", () => goToPage(Number($("#pageSearch").value)));
  $("#speakBtn").addEventListener("click", speakNarration);
  $("#bookmarkBtn").addEventListener("click", toggleBookmark);
  $("#finishReading").addEventListener("click", finishReading);
  $("#rereadBtn").addEventListener("click", () => { goToPage(1); showView("comic"); });
  $("#stickyNote").addEventListener("input", e => saveNote(state.currentPage, e.target.value));

  document.addEventListener("keydown", e => {
    if (!$("#comic").classList.contains("active")) return;
    if (e.key === "ArrowRight") goToPage(state.currentPage + 1);
    if (e.key === "ArrowLeft") goToPage(state.currentPage - 1);
  });
  $("#bookStage").addEventListener("touchstart", e => state.touchStartX = e.changedTouches[0].screenX, { passive: true });
  $("#bookStage").addEventListener("touchend", e => {
    const delta = e.changedTouches[0].screenX - state.touchStartX;
    if (delta < -45) goToPage(state.currentPage + 1);
    if (delta > 45) goToPage(state.currentPage - 1);
  });
  $("#bookStage").addEventListener("dblclick", toggleZoom);
}

function goToPage(page, animate = true) {
  if (!Number.isFinite(page)) return;
  const next = Math.min(TOTAL_PAGES, Math.max(1, page));
  const sheet = $("#paperSheet");
  if (animate) {
    sheet.classList.remove("flip-next", "flip-prev");
    void sheet.offsetWidth;
    sheet.classList.add(next >= state.currentPage ? "flip-next" : "flip-prev");
    playPageSound();
  }
  state.currentPage = next;
  state.readPages.add(next);
  $("#comicImage").src = `assets/comic/${next}.png`;
  $("#comicImage").alt = `Halaman komik ${next}`;
  $("#pageFallback").textContent = `Halaman ${next}`;
  $("#coverImage").onerror = () => $("#coverImage").style.display = "none";
  $("#comicImage").onerror = () => $("#pageFallback").classList.add("show");
  $("#comicImage").onload = () => $("#pageFallback").classList.remove("show");
  $("#pageLabel").textContent = `Halaman ${next} / ${TOTAL_PAGES}`;
  $("#pageSlider").value = next;
  $("#readingProgress").style.width = `${(next / TOTAL_PAGES) * 100}%`;
  $("#stickyNote").value = getNote(next);
  $("#bookmarkBtn").textContent = state.bookmarks.has(next) ? "â˜… Bookmark" : "â˜† Bookmark";
  $$(".thumb").forEach((thumb, index) => thumb.classList.toggle("active", index + 1 === next));
  saveProgress({ lastPage: next, readPages: [...state.readPages], bookmarks: [...state.bookmarks] });
  updateStats();
}

function playPageSound() {
  const audio = $("#pageSound");
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(210, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.18);
  gain.gain.setValueAtTime(0.08, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.22);
  audio.currentTime = 0;
}

function speakNarration() {
  speechSynthesis.cancel();
  const text = narration[state.currentPage - 1] || `Halaman ${state.currentPage}`;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "ms-MY";
  speechSynthesis.speak(utterance);
}

function toggleBookmark() {
  state.bookmarks.has(state.currentPage) ? state.bookmarks.delete(state.currentPage) : state.bookmarks.add(state.currentPage);
  saveProgress({ bookmarks: [...state.bookmarks] });
  goToPage(state.currentPage, false);
}

function saveNote(page, value) {
  const notes = getProgress().notes || {};
  notes[page] = value;
  saveProgress({ notes });
}

function getNote(page) {
  return (getProgress().notes || {})[page] || "";
}

function updateStats() {
  const seconds = Math.max(1, Math.floor((Date.now() - state.startTime) / 1000));
  const percent = Math.round((state.readPages.size / TOTAL_PAGES) * 100);
  $("#readTime").textContent = `${Math.ceil(seconds / 60)} minit`;
  $("#pagesRead").textContent = `${state.readPages.size} / ${TOTAL_PAGES} dibaca`;
  $("#readPercent").textContent = `${percent}% kemajuan`;
}

function finishReading() {
  if (state.readPages.size === TOTAL_PAGES) showView("finish");
  else goToPage(Math.min(TOTAL_PAGES, state.currentPage + 1));
}

function toggleZoom() {
  state.zoomed = !state.zoomed;
  $("#paperSheet").classList.toggle("zoomed", state.zoomed);
}

function buildActivities() {
  const words = ["ALGORITMA", "AI", "ARAHAN", "RBT"];
  $("#wordBank").textContent = words.join("  â€¢  ");
  $("#checkWord").addEventListener("click", () => {
    const ok = words.includes($("#wordInput").value.trim().toUpperCase());
    addActivityScore(ok ? 10 : 0);
  });

  const visuals = {
    Robot: `<svg class="match-svg" viewBox="0 0 96 96" aria-label="Gambar robot"><rect x="22" y="28" width="52" height="44" rx="10" fill="#ffffff"/><rect x="30" y="40" width="10" height="10" rx="3" fill="#0D47A1"/><rect x="56" y="40" width="10" height="10" rx="3" fill="#0D47A1"/><path d="M36 60h24" stroke="#0D47A1" stroke-width="6" stroke-linecap="round"/><path d="M48 28V14" stroke="#FFD600" stroke-width="6" stroke-linecap="round"/><circle cx="48" cy="12" r="6" fill="#FFD600"/><path d="M22 50H12M84 50H74" stroke="#ffffff" stroke-width="7" stroke-linecap="round"/></svg>`,
    AI: `<svg class="match-svg" viewBox="0 0 96 96" aria-label="Gambar AI"><circle cx="48" cy="48" r="30" fill="#ffffff"/><path d="M30 52c10-24 26-24 36 0M33 63h30" fill="none" stroke="#0D47A1" stroke-width="6" stroke-linecap="round"/><circle cx="35" cy="32" r="5" fill="#FFD600"/><circle cx="61" cy="32" r="5" fill="#FFD600"/><text x="48" y="58" text-anchor="middle" font-size="18" font-weight="800" fill="#0D47A1">AI</text></svg>`,
    Algoritma: `<svg class="match-svg" viewBox="0 0 96 96" aria-label="Gambar algoritma"><rect x="24" y="14" width="48" height="18" rx="6" fill="#ffffff"/><rect x="24" y="40" width="48" height="18" rx="6" fill="#ffffff"/><rect x="24" y="66" width="48" height="18" rx="6" fill="#ffffff"/><path d="M48 32v8M48 58v8" stroke="#FFD600" stroke-width="6" stroke-linecap="round"/><path d="M35 23h26M35 49h26M35 75h26" stroke="#0D47A1" stroke-width="5" stroke-linecap="round"/></svg>`
  };
  const pairs = [[visuals.Robot, "Robot"], [visuals.AI, "AI"], [visuals.Algoritma, "Algoritma"]];
  $("#matchArea").innerHTML = pairs.map(([visual, label]) => `<button class="match-choice" draggable="true" data-match="${label}">${visual}</button><span data-target="${label}">${label}</span>`).join("");
  let dragged = null;
  $$("#matchArea button").forEach(btn => btn.addEventListener("dragstart", () => dragged = btn.dataset.match));
  $$("#matchArea span").forEach(target => {
    target.addEventListener("dragover", e => e.preventDefault());
    target.addEventListener("drop", () => {
      const ok = dragged === target.dataset.target;
      target.classList.toggle("correct", ok);
      addActivityScore(ok ? 10 : 0);
    });
  });

  const steps = ["Uji penyelesaian", "Kenal pasti masalah", "Baiki ralat", "Rancang algoritma"];
  $("#algorithmSteps").innerHTML = steps.map(step => `<button draggable="true">${step}</button>`).join("");
  enableReorder($("#algorithmSteps"));
  $("#checkAlgorithm").addEventListener("click", () => {
    const answer = [...$("#algorithmSteps").children].map(x => x.textContent);
    addActivityScore(JSON.stringify(answer) === JSON.stringify(["Kenal pasti masalah", "Rancang algoritma", "Uji penyelesaian", "Baiki ralat"]) ? 30 : 0);
  });
}

function addActivityScore(points) {
  state.activityScore += points;
  $("#activityScore").textContent = state.activityScore;
}

function enableReorder(container) {
  let dragItem = null;
  container.querySelectorAll("button").forEach(item => {
    item.addEventListener("dragstart", () => dragItem = item);
    item.addEventListener("dragover", e => e.preventDefault());
    item.addEventListener("drop", () => {
      if (dragItem && dragItem !== item) container.insertBefore(dragItem, item);
    });
  });
}

function buildQuiz() {
  const form = $("#quizForm");
  form.innerHTML = quizQuestions.map((q, i) => {
    if (q.type === "order") return `<fieldset class="question"><legend>${i + 1}. ${q.question}</legend><div class="drag-list quiz-order" data-index="${i}">${q.steps.map(s => `<button type="button" draggable="true">${s}</button>`).join("")}</div></fieldset>`;
    const options = q.type === "tf" ? ["Betul", "Salah"] : q.options;
    return `<fieldset class="question"><legend>${i + 1}. ${q.question}</legend>${options.map(opt => `<label><input type="radio" name="q${i}" value="${opt}"> ${opt}</label>`).join("")}</fieldset>`;
  }).join("");
  $$(".quiz-order").forEach(enableReorder);
  $("#submitQuiz").addEventListener("click", gradeQuiz);
}

function gradeQuiz() {
  let correct = 0;
  const corrections = [];
  quizQuestions.forEach((q, i) => {
    let answer;
    if (q.type === "order") answer = [...document.querySelector(`.quiz-order[data-index="${i}"]`).children].map(x => x.textContent);
    else answer = document.querySelector(`input[name="q${i}"]:checked`)?.value || "";
    const ok = Array.isArray(q.answer) ? JSON.stringify(answer) === JSON.stringify(q.answer) : answer === q.answer;
    if (ok) correct++;
    else corrections.push(`<li><strong>Soalan ${i + 1}:</strong> Jawapan betul ialah ${Array.isArray(q.answer) ? q.answer.join(" â†’ ") : q.answer}.</li>`);
  });
  const percent = Math.round((correct / quizQuestions.length) * 100);
  saveProgress({ quizScore: correct, quizPercent: percent });
  $("#quizResult").innerHTML = `<h3>Keputusan Kuiz</h3><p>Markah: ${correct}/${quizQuestions.length}</p><p>Peratus: ${percent}%</p><p>Betul: ${correct}</p><p>Salah: ${quizQuestions.length - correct}</p><ul>${corrections.join("")}</ul>`;
  Certificate.updateCertificate();
}


