import './firebase.js';
import { GRADES, SHOP_ITEMS, STORAGE_KEYS, TOTAL_CARDS } from './data.js';
import { calculateQuizXP, GENERAL_QUIZ_QUESTION_COUNT, selectRandomQuestions } from './quiz.js';
import {
  addXP,
  getAvailableXP,
  getCompletedTopics,
  getGradeInfo,
  getOwnedItems,
  getXP,
  getXPSpent,
  markTopicCompleted,
  updateStreakUI
} from './storage.js';

let SUJETS = [];
let currentTopicIndex = 0;
let currentCardIndex = 0;
let quizState = { questionIndex: 0, score: 0, answered: false };
let generalQuizState = { questions: [], questionIndex: 0, score: 0, answered: false };
let heroMap = null;
let heroMapUnlocked = false;

async function loadTopics() {
  try {
    const res = await fetch(`./sujets.json?t=${Date.now()}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    SUJETS = await res.json();
  } catch (err) {
    console.error('Impossible de charger sujets.json :', err);
    showToast('Erreur de chargement de sujets.json');
  }
}



// Catalogue des emblèmes classés par puissance économique (PIB) et grade requis


















function updateXPUI() {
  const xp = getXP();
  const el = document.getElementById('xp-count');
  if (el) el.textContent = xp;

  const gradeBadge = document.getElementById('header-grade-badge');
  const profileBtn = document.getElementById('open-profile-btn');
  if (gradeBadge) {
    const grade = getGradeInfo(xp);
    gradeBadge.textContent = grade.current.badge;
    if (profileBtn) {
      profileBtn.title = `Niveau ${grade.level} • ${grade.current.nom}`;
    }
  }
}

// Met à jour l'affichage de la série quotidienne (streak)


// Marque une capsule comme terminée et met à jour la série quotidienne


// Sélectionne le premier sujet non lu ou le sujet du jour
function selectInitialTopic() {
  if (SUJETS.length === 0) return;
  const completed = getCompletedTopics();
  const firstUnread = SUJETS.findIndex(s => !completed.includes(s.id));
  currentTopicIndex = firstUnread !== -1 ? firstUnread : 0;
}

function renderTopic(index) {
  currentTopicIndex = index;
  currentCardIndex = 0;
  quizState = { questionIndex: 0, score: 0, answered: false };

  const topic = SUJETS[index];
  const labelEl = document.getElementById('topic-day-label');
  if (labelEl) labelEl.textContent = `Jour ${topic.jour} • ${topic.categorie}`;

  const container = document.getElementById('cards-container');
  container.innerHTML = `
    <section class="snap-card relative flex flex-col justify-between p-6 pt-24 pb-10 overflow-hidden bg-geo-bg">
      <div id="hero-map" class="absolute inset-0 z-0 w-full h-full"></div>
      <div id="hero-gradient" class="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[#0B0F19]/65 via-[#0B0F19]/15 to-[#0B0F19] transition-opacity duration-300"></div>

      <div class="relative z-20 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 flex-wrap">
          <span class="px-3 py-1 rounded-full bg-geo-amber/20 backdrop-blur-md border border-geo-amber/40 text-geo-amber text-xs font-bold uppercase tracking-wider">
            ${topic.categorie}
          </span>
          <span class="px-3 py-1 rounded-full bg-geo-bg/70 backdrop-blur-md border border-slate-700/70 text-geo-text text-xs font-medium">
            ⏱ ${topic.tempsLecture}
          </span>
        </div>

        <button id="toggle-map-btn" onclick="toggleHeroMapInteraction()" class="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-geo-bg/80 hover:bg-geo-cardLight backdrop-blur-md border border-slate-600/80 text-xs font-semibold text-geo-text shadow-lg transition active:scale-95">
          <span id="toggle-map-icon">🔓</span>
          <span id="toggle-map-text">Explorer</span>
        </button>
      </div>

      <div id="hero-content" class="relative z-20 mt-auto space-y-3.5 transition-opacity duration-300">
        <p class="text-xs font-semibold text-geo-blue flex items-center gap-1.5 drop-shadow">
          <span>📍</span> ${topic.localisation}
        </p>
        <h2 class="text-3xl sm:text-[32px] font-extrabold tracking-tight leading-[1.12] text-geo-text drop-shadow-md">
          ${topic.titre}
        </h2>
        <p class="text-sm sm:text-[15px] text-slate-200 leading-relaxed font-normal drop-shadow">
          ${topic.resume}
        </p>

        <div class="flex flex-col items-center gap-2 pt-3">
          <button onclick="scrollToCard(1)" class="flex flex-col items-center gap-1 text-slate-300 hover:text-geo-amber transition animate-float">
            <span class="text-[11px] font-semibold tracking-wide uppercase">Glisse vers le haut</span>
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 15l7-7 7 7"></path>
            </svg>
          </button>
        </div>
      </div>
    </section>

    <section class="snap-card flex flex-col justify-center p-6 pt-24 pb-10 bg-geo-bg">
      <div class="rounded-3xl bg-geo-card border border-slate-800/80 p-6 shadow-xl space-y-6">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold uppercase tracking-widest text-geo-blue">01 • Le Contexte</span>
          <span class="w-8 h-1 rounded-full bg-geo-blue/40"></span>
        </div>

        <div class="py-2">
          <div class="text-6xl font-extrabold tracking-tighter text-geo-amber leading-none">
            ${topic.contexte.chiffre}
          </div>
          <p class="mt-3 text-base font-semibold text-geo-text leading-snug">
            ${topic.contexte.legende}
          </p>
        </div>

        <div class="h-px bg-slate-800"></div>

        <p class="text-sm text-slate-300 leading-relaxed">
          ${topic.contexte.details}
        </p>
      </div>

      <button onclick="scrollToCard(2)" class="mt-8 mx-auto text-xs font-semibold text-geo-muted hover:text-geo-text flex items-center gap-1.5 transition">
        <span>Les acteurs & intérêts</span>
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"></path>
        </svg>
      </button>
    </section>

    <section class="snap-card flex flex-col justify-center p-6 pt-24 pb-10 bg-geo-bg">
      <div class="space-y-4">
        <div class="mb-2">
          <span class="text-xs font-bold uppercase tracking-widest text-geo-blue">02 • Les Acteurs clés</span>
          <h3 class="text-xl font-bold text-geo-text mt-1">Qui tire les ficelles ?</h3>
        </div>

        ${topic.acteurs.map((acteur, idx) => `
          <div class="rounded-2xl bg-geo-card border border-slate-800/80 p-4 flex gap-3.5 items-start">
            <div class="w-7 h-7 shrink-0 rounded-lg bg-geo-blue/15 text-geo-blue text-xs font-bold flex items-center justify-center mt-0.5">
              ${idx + 1}
            </div>
            <div>
              <h4 class="text-sm font-bold text-geo-text">${acteur.nom}</h4>
              <p class="text-xs text-slate-300 leading-relaxed mt-1">${acteur.role}</p>
            </div>
          </div>
        `).join('')}
      </div>

      <button onclick="scrollToCard(3)" class="mt-8 mx-auto text-xs font-semibold text-geo-muted hover:text-geo-text flex items-center gap-1.5 transition">
        <span>Pourquoi ça nous concerne</span>
        <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7"></path>
        </svg>
      </button>
    </section>

    <section class="snap-card flex flex-col justify-center p-6 pt-24 pb-10 bg-geo-bg">
      <div class="rounded-3xl bg-gradient-to-br from-geo-card to-[#17213A] border border-geo-amber/30 p-6 shadow-xl space-y-5">
        <div class="flex items-center justify-between">
          <span class="text-xs font-bold uppercase tracking-widest text-geo-amber">03 • L'Enjeu pour demain</span>
          <span class="text-lg">🌍</span>
        </div>

        <h3 class="text-2xl font-extrabold text-geo-text leading-tight">
          ${topic.enjeuDemain.titre}
        </h3>

        <p class="text-[15px] text-slate-200 leading-relaxed">
          ${topic.enjeuDemain.texte}
        </p>

        <div class="pt-3">
          <button onclick="scrollToCard(4)" class="w-full py-3.5 px-4 rounded-2xl bg-geo-amber hover:bg-amber-400 text-slate-950 font-bold text-sm transition active:scale-[0.98] shadow-lg shadow-amber-500/20">
            Passer au Mini-Quiz (3 questions) →
          </button>
        </div>
      </div>
    </section>

    <section id="quiz-card" class="snap-card flex flex-col justify-center p-6 pt-24 pb-10 bg-geo-bg">
      <div id="quiz-content" class="w-full"></div>
    </section>
  `;

  container.scrollTo({ top: 0, behavior: 'instant' });
  renderProgressIndicators();
  renderQuiz();
  initHeroMap(topic);
}

function initHeroMap(topic) {
  heroMapUnlocked = false;

  if (heroMap) {
    heroMap.remove();
    heroMap = null;
  }

  const mapEl = document.getElementById('hero-map');
  if (!mapEl || typeof L === 'undefined') return;

  const { lat, lng, zoom, label } = topic.map;

  heroMap = L.map('hero-map', {
    center: [lat, lng],
    zoom: zoom,
    zoomControl: false,
    dragging: false,
    touchZoom: false,
    doubleClickZoom: false,
    scrollWheelZoom: false,
    boxZoom: false,
    keyboard: false,
    tap: false,
    attributionControl: true
  });

  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri',
    maxZoom: 16
  }).addTo(heroMap);

  L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}', {
    maxZoom: 16,
    opacity: 0.85
  }).addTo(heroMap);

  const pulseIcon = L.divIcon({
    className: '',
    html: `
      <div class="pulse-marker-wrapper" title="${label}">
        <div class="pulse-marker-ring"></div>
        <div class="pulse-marker-core"></div>
      </div>
    `,
    iconSize: [24, 24],
    iconAnchor: [12, 12]
  });

  L.marker([lat, lng], { icon: pulseIcon }).addTo(heroMap);

  setTimeout(() => {
    if (!heroMap) return;
    heroMap.invalidateSize();
    const offsetPx = Math.round(mapEl.clientHeight * 0.22);
    const point = heroMap.latLngToContainerPoint([lat, lng]);
    const newCenterPoint = L.point(point.x, point.y + offsetPx);
    const newCenter = heroMap.containerPointToLatLng(newCenterPoint);
    heroMap.setView(newCenter, zoom, { animate: false });
  }, 150);
}

function toggleHeroMapInteraction() {
  if (!heroMap) return;
  heroMapUnlocked = !heroMapUnlocked;

  const btnIcon = document.getElementById('toggle-map-icon');
  const btnText = document.getElementById('toggle-map-text');
  const heroContent = document.getElementById('hero-content');
  const heroGradient = document.getElementById('hero-gradient');

  if (heroMapUnlocked) {
    heroMap.dragging.enable();
    heroMap.touchZoom.enable();
    heroMap.doubleClickZoom.enable();
    heroMap.scrollWheelZoom.enable();
    heroMap.boxZoom.enable();
    btnIcon.textContent = '🔒';
    btnText.textContent = 'Verrouiller';
    heroContent.classList.add('opacity-20', 'pointer-events-none');
    heroGradient.classList.add('opacity-40');
    showToast('Carte déverrouillée : zoome et déplace librement');
  } else {
    heroMap.dragging.disable();
    heroMap.touchZoom.disable();
    heroMap.doubleClickZoom.disable();
    heroMap.scrollWheelZoom.disable();
    heroMap.boxZoom.disable();
    btnIcon.textContent = '🔓';
    btnText.textContent = 'Explorer';
    heroContent.classList.remove('opacity-20', 'pointer-events-none');
    heroGradient.classList.remove('opacity-40');
  }
}

function renderQuiz() {
  const topic = SUJETS[currentTopicIndex];
  const container = document.getElementById('quiz-content');

  if (quizState.questionIndex >= topic.quiz.length) {
    const total = topic.quiz.length;
    const score = quizState.score;
    const isFirstTime = markTopicCompleted(topic.id);

    const xpLecture = isFirstTime ? 20 : 0;
    const gainedXP = xpLecture + calculateQuizXP(score, total);
    const totalXP = addXP(gainedXP);
    const grade = getGradeInfo(totalXP);

    const feedback = score === total
      ? "Sans faute ! Tu maîtrises le sujet."
      : score >= 2
        ? "Bien joué ! L'essentiel est retenu."
        : "Bien tenté ! Tu feras mieux demain.";

    const nextTopicIndex = (currentTopicIndex + 1) % SUJETS.length;

    container.innerHTML = `
      <div class="rounded-3xl bg-geo-card border border-slate-700/70 p-6 text-center space-y-5 shadow-xl">
        <div class="w-16 h-16 mx-auto rounded-2xl bg-geo-amber/15 border border-geo-amber/40 flex items-center justify-center text-3xl">
          ${score === total ? '🏆' : '🎯'}
        </div>
        <div>
          <p class="text-xs font-bold uppercase tracking-widest text-geo-amber">Capsule terminée</p>
          <h3 class="text-3xl font-extrabold text-geo-text mt-1">${score} / ${total}</h3>
          <p class="text-sm text-slate-300 mt-2">${feedback}</p>
        </div>

        <div class="p-4 rounded-2xl bg-geo-bg border border-geo-blue/30 text-left space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="text-lg">${grade.current.badge}</span>
              <div class="min-w-0">
                <p class="text-[10px] font-bold uppercase tracking-wider text-geo-blue">Niveau ${grade.level}</p>
                <p class="text-xs font-bold text-geo-text truncate">${grade.current.nom}</p>
              </div>
            </div>
            <span class="px-2.5 py-1 rounded-full bg-geo-blue/15 text-geo-blue text-xs font-extrabold shrink-0">
              +${gainedXP} XP
            </span>
          </div>
          <div class="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
            <div class="h-full rounded-full bg-gradient-to-r from-geo-blue to-geo-amber transition-all duration-700" style="width: ${grade.progress}%"></div>
          </div>
          <p class="text-[11px] text-geo-muted">
            ${grade.next
              ? `${totalXP} / ${grade.next.min} XP — Prochain grade : <strong class="text-slate-200">${grade.next.nom}</strong>`
              : `${totalXP} XP — Grade maximal atteint !`}
          </p>
        </div>

        <div class="p-3.5 rounded-2xl bg-geo-bg border border-slate-800 text-xs text-geo-muted">
          🔥 Ta série quotidienne est à jour dans cet appareil.
        </div>
        ${topic.pourAllerPlusLoin && topic.pourAllerPlusLoin.length > 0 ? `
          <div class="text-left space-y-2 pt-1">
            <p class="text-[11px] font-bold uppercase tracking-wider text-geo-blue px-1">Pour aller plus loin</p>
            ${topic.pourAllerPlusLoin.map(item => `
              <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="flex items-center justify-between gap-3 p-3 rounded-2xl bg-geo-bg hover:bg-geo-cardLight border border-slate-700/80 transition">
                <div class="min-w-0">
                  <span class="text-[10px] font-bold uppercase text-geo-amber">${item.type}</span>
                  <p class="text-xs font-semibold text-geo-text truncate">${item.titre}</p>
                </div>
                <span class="text-geo-muted text-xs shrink-0">↗</span>
              </a>
            `).join('')}
          </div>
        ` : ''}
        <div class="flex flex-col gap-2.5 pt-2">
          <button onclick="renderTopic(${nextTopicIndex})" class="w-full py-3.5 rounded-2xl bg-geo-blue hover:bg-sky-400 text-slate-950 font-bold text-sm transition active:scale-[0.98]">
            Sujet suivant : ${SUJETS[nextTopicIndex].categorie} →
          </button>
          <button onclick="openLibrary()" class="w-full py-3 rounded-2xl bg-geo-bg hover:bg-geo-cardLight border border-slate-700 text-geo-text font-semibold text-xs transition">
            Voir tous les sujets
          </button>
        </div>
      </div>
    `;
    return;
  }

  const q = topic.quiz[quizState.questionIndex];
  container.innerHTML = `
    <div class="rounded-3xl bg-geo-card border border-slate-800 p-5 space-y-4 shadow-xl">
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold uppercase tracking-widest text-geo-amber">Quiz Express</span>
        <span class="text-xs font-semibold text-geo-muted">Question ${quizState.questionIndex + 1} / ${topic.quiz.length}</span>
      </div>

      <h3 class="text-base sm:text-lg font-bold text-geo-text leading-snug">
        ${q.question}
      </h3>

      <div class="space-y-2.5 pt-1">
        ${q.options.map((opt, i) => `
          <button onclick="answerQuestion(${i})" id="opt-${i}" class="w-full text-left p-3.5 rounded-2xl bg-geo-bg hover:bg-geo-cardLight border border-slate-700/80 text-sm font-medium text-geo-text transition active:scale-[0.99]">
            ${opt}
          </button>
        `).join('')}
      </div>

      <div id="quiz-explanation" class="hidden pt-2 space-y-3">
        <p id="explanation-text" class="text-xs text-slate-200 leading-relaxed p-3 rounded-xl bg-geo-bg border border-slate-700"></p>
        <button onclick="nextQuestion()" class="w-full py-3 rounded-2xl bg-geo-amber hover:bg-amber-400 text-slate-950 font-bold text-sm transition active:scale-[0.98]">
          ${quizState.questionIndex + 1 === topic.quiz.length ? 'Voir mon score →' : 'Question suivante →'}
        </button>
      </div>
    </div>
  `;
}

function answerQuestion(selectedIndex) {
  if (quizState.answered) return;
  quizState.answered = true;

  const topic = SUJETS[currentTopicIndex];
  const q = topic.quiz[quizState.questionIndex];
  const isCorrect = selectedIndex === q.reponse;

  if (isCorrect) quizState.score++;

  q.options.forEach((_, i) => {
    const btn = document.getElementById(`opt-${i}`);
    btn.disabled = true;
    btn.classList.remove('hover:bg-geo-cardLight');
    if (i === q.reponse) {
      btn.classList.add('border-emerald-500', 'bg-emerald-500/15', 'text-emerald-200');
    } else if (i === selectedIndex && !isCorrect) {
      btn.classList.add('border-rose-500', 'bg-rose-500/15', 'text-rose-200');
    } else {
      btn.classList.add('opacity-50');
    }
  });

  const expBox = document.getElementById('quiz-explanation');
  const expText = document.getElementById('explanation-text');
  expText.innerHTML = `<strong class="${isCorrect ? 'text-emerald-400' : 'text-rose-400'}">${isCorrect ? 'Exact !' : 'Pas tout à fait.'}</strong> ${q.explication}`;
  expBox.classList.remove('hidden');
}

function nextQuestion() {
  quizState.questionIndex++;
  quizState.answered = false;
  renderQuiz();
}

function startGeneralQuiz() {
  if (SUJETS.length === 0) {
    showToast('Les questions ne sont pas encore disponibles.');
    return;
  }

  closeLibrary();
  generalQuizState = {
    questions: selectRandomQuestions(SUJETS),
    questionIndex: 0,
    score: 0,
    answered: false
  };
  const modal = document.getElementById('general-quiz-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  renderGeneralQuiz();
}

function renderGeneralQuiz() {
  const { questions, questionIndex, score } = generalQuizState;
  const container = document.getElementById('general-quiz-content');

  if (questionIndex >= questions.length) {
    const gainedXP = calculateQuizXP(score, GENERAL_QUIZ_QUESTION_COUNT);
    const totalXP = addXP(gainedXP);
    const grade = getGradeInfo(totalXP);
    container.innerHTML = `
      <div class="rounded-3xl bg-geo-card border border-slate-700/70 p-6 text-center space-y-5 shadow-xl">
        <div class="w-16 h-16 mx-auto rounded-2xl bg-geo-amber/15 border border-geo-amber/40 flex items-center justify-center text-3xl">
          ${score === GENERAL_QUIZ_QUESTION_COUNT ? '🏆' : '🎯'}
        </div>
        <div>
          <p class="text-xs font-bold uppercase tracking-widest text-geo-amber">Quiz XP terminé</p>
          <h3 class="text-3xl font-extrabold text-geo-text mt-1">${score} / ${GENERAL_QUIZ_QUESTION_COUNT}</h3>
          <p class="text-sm text-slate-300 mt-2">Tu gagnes de l'XP à chaque quiz, même en rejouant un sujet.</p>
        </div>
        <div class="p-4 rounded-2xl bg-geo-bg border border-geo-blue/30 text-left space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="text-lg">${grade.current.badge}</span>
              <div class="min-w-0">
                <p class="text-[10px] font-bold uppercase tracking-wider text-geo-blue">Niveau ${grade.level}</p>
                <p class="text-xs font-bold text-geo-text truncate">${grade.current.nom}</p>
              </div>
            </div>
            <span class="px-2.5 py-1 rounded-full bg-geo-blue/15 text-geo-blue text-xs font-extrabold shrink-0">+${gainedXP} XP</span>
          </div>
          <p class="text-[11px] text-geo-muted">${totalXP} XP au total</p>
        </div>
        <div class="flex flex-col gap-2.5 pt-2">
          <button onclick="replayGeneralQuiz()" class="w-full py-3.5 rounded-2xl bg-geo-blue hover:bg-sky-400 text-slate-950 font-bold text-sm transition active:scale-[0.98]">
            Rejouer un quiz XP
          </button>
          <button onclick="closeGeneralQuiz()" class="w-full py-3 rounded-2xl bg-geo-bg hover:bg-geo-cardLight border border-slate-700 text-geo-text font-semibold text-xs transition">
            Fermer
          </button>
        </div>
      </div>
    `;
    return;
  }

  const question = questions[questionIndex];
  container.innerHTML = `
    <div class="rounded-3xl bg-geo-card border border-slate-800 p-5 space-y-4 shadow-xl">
      <div class="flex items-center justify-between">
        <span class="text-xs font-bold uppercase tracking-widest text-geo-amber">Quiz XP</span>
        <span class="text-xs font-semibold text-geo-muted">Question ${questionIndex + 1} / ${GENERAL_QUIZ_QUESTION_COUNT}</span>
      </div>
      <h3 class="text-base sm:text-lg font-bold text-geo-text leading-snug">${question.question}</h3>
      <div class="space-y-2.5 pt-1">
        ${question.options.map((option, index) => `
          <button onclick="answerGeneralQuestion(${index})" id="general-opt-${index}" class="w-full text-left p-3.5 rounded-2xl bg-geo-bg hover:bg-geo-cardLight border border-slate-700/80 text-sm font-medium text-geo-text transition active:scale-[0.99]">
            ${option}
          </button>
        `).join('')}
      </div>
      <div id="general-quiz-explanation" class="hidden pt-2 space-y-3">
        <p id="general-explanation-text" class="text-xs text-slate-200 leading-relaxed p-3 rounded-xl bg-geo-bg border border-slate-700"></p>
        <button onclick="nextGeneralQuestion()" class="w-full py-3 rounded-2xl bg-geo-amber hover:bg-amber-400 text-slate-950 font-bold text-sm transition active:scale-[0.98]">
          ${questionIndex + 1 === GENERAL_QUIZ_QUESTION_COUNT ? 'Voir mon score →' : 'Question suivante →'}
        </button>
      </div>
    </div>
  `;
}

function answerGeneralQuestion(selectedIndex) {
  if (generalQuizState.answered) return;
  generalQuizState.answered = true;

  const question = generalQuizState.questions[generalQuizState.questionIndex];
  const isCorrect = selectedIndex === question.reponse;
  if (isCorrect) generalQuizState.score++;

  question.options.forEach((_, index) => {
    const button = document.getElementById(`general-opt-${index}`);
    button.disabled = true;
    button.classList.remove('hover:bg-geo-cardLight');
    if (index === question.reponse) {
      button.classList.add('border-emerald-500', 'bg-emerald-500/15', 'text-emerald-200');
    } else if (index === selectedIndex && !isCorrect) {
      button.classList.add('border-rose-500', 'bg-rose-500/15', 'text-rose-200');
    } else {
      button.classList.add('opacity-50');
    }
  });

  document.getElementById('general-explanation-text').innerHTML =
    `<strong class="${isCorrect ? 'text-emerald-400' : 'text-rose-400'}">${isCorrect ? 'Exact !' : 'Pas tout à fait.'}</strong> ${question.explication}`;
  document.getElementById('general-quiz-explanation').classList.remove('hidden');
}

function nextGeneralQuestion() {
  generalQuizState.questionIndex++;
  generalQuizState.answered = false;
  renderGeneralQuiz();
}

function replayGeneralQuiz() {
  startGeneralQuiz();
}

function closeGeneralQuiz() {
  const modal = document.getElementById('general-quiz-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function renderProgressIndicators() {
  const bars = document.getElementById('progress-bars');
  const dots = document.getElementById('vertical-dots');

  bars.innerHTML = Array.from({ length: TOTAL_CARDS }).map((_, i) => `
    <div class="h-1 rounded-full overflow-hidden bg-slate-800">
      <div class="h-full transition-all duration-300 ${i <= currentCardIndex ? 'bg-geo-amber w-full' : 'w-0'}"></div>
    </div>
  `).join('');

  dots.innerHTML = Array.from({ length: TOTAL_CARDS }).map((_, i) => `
    <div class="w-1.5 rounded-full transition-all duration-300 ${i === currentCardIndex ? 'h-5 bg-geo-amber' : 'h-1.5 bg-slate-700'}"></div>
  `).join('');
}

function scrollToCard(cardIdx) {
  const container = document.getElementById('cards-container');
  container.scrollTo({
    top: cardIdx * container.clientHeight,
    behavior: 'smooth'
  });
}

const cardsContainer = document.getElementById('cards-container');
cardsContainer.addEventListener('scroll', () => {
  const newIndex = Math.round(cardsContainer.scrollTop / cardsContainer.clientHeight);
  if (newIndex !== currentCardIndex && newIndex >= 0 && newIndex < TOTAL_CARDS) {
    currentCardIndex = newIndex;
    renderProgressIndicators();
    if (newIndex === 0 && heroMap) {
      setTimeout(() => heroMap.invalidateSize(), 120);
    }
  }
}, { passive: true });

function openLibrary() {
  const completed = getCompletedTopics();
  const list = document.getElementById('library-list');

  list.innerHTML = `
    <button onclick="startGeneralQuiz()" class="w-full text-left p-4 rounded-2xl border border-geo-blue/40 bg-gradient-to-r from-geo-blue/10 to-geo-card transition flex items-center justify-between gap-3 hover:border-geo-blue/70">
      <div class="flex items-center gap-3">
        <span class="w-10 h-10 shrink-0 rounded-xl bg-geo-blue/15 text-geo-blue flex items-center justify-center text-lg">⚡</span>
        <div>
          <h3 class="text-sm font-bold text-geo-text">Quiz XP</h3>
          <p class="text-[11px] text-geo-muted mt-1">5 questions mélangées • rejouable</p>
        </div>
      </div>
      <span class="shrink-0 px-2.5 py-1 rounded-full bg-geo-blue/15 text-geo-blue text-[10px] font-bold">Jouer →</span>
    </button>
    ${SUJETS.map((s, idx) => {
      const isDone = completed.includes(s.id);
      const isCurrent = idx === currentTopicIndex;
      return `
        <button onclick="selectTopicFromLibrary(${idx})" class="w-full text-left p-4 rounded-2xl border transition flex items-start justify-between gap-3 ${isCurrent ? 'bg-geo-cardLight border-geo-amber/60' : 'bg-geo-bg border-slate-800 hover:border-slate-600'}">
          <div>
            <div class="flex items-center gap-2">
              <span class="text-[11px] font-bold uppercase tracking-wider text-geo-blue">${s.categorie}</span>
              <span class="text-[11px] text-geo-muted">• Jour ${s.jour}</span>
            </div>
            <h4 class="text-sm font-bold text-geo-text mt-1 leading-snug">${s.titre}</h4>
            <p class="text-[11px] text-geo-muted mt-1">📍 ${s.localisation}</p>
          </div>
          <div class="shrink-0 mt-1">
            ${isDone
              ? '<span class="px-2 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-[10px] font-bold">✓ Lu</span>'
              : '<span class="px-2 py-1 rounded-full bg-slate-800 text-geo-muted text-[10px] font-semibold">2 min</span>'}
          </div>
        </button>
      `;
    }).join('')}
  `;

  const modal = document.getElementById('library-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeLibrary() {
  const modal = document.getElementById('library-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function selectTopicFromLibrary(idx) {
  closeLibrary();
  renderTopic(idx);
}

document.getElementById('open-library-btn').addEventListener('click', openLibrary);
document.getElementById('close-library-btn').addEventListener('click', closeLibrary);
document.getElementById('library-modal').addEventListener('click', (e) => {
  if (e.target.id === 'library-modal') closeLibrary();
});
document.getElementById('general-quiz-modal').addEventListener('click', (e) => {
  if (e.target.id === 'general-quiz-modal') closeGeneralQuiz();
});

function switchProfileTab(tab) {
  const isGrade = tab === 'grade';
  const isMuseum = tab === 'museum';
  const isAccount = tab === 'account';

  document.getElementById('tab-panel-grade').classList.toggle('hidden', !isGrade);
  document.getElementById('tab-panel-museum').classList.toggle('hidden', !isMuseum);
  document.getElementById('tab-panel-account').classList.toggle('hidden', !isAccount);

  const btnGrade = document.getElementById('tab-btn-grade');
  const btnMuseum = document.getElementById('tab-btn-museum');
  const btnAccount = document.getElementById('tab-btn-account');

  const activeClass = 'py-2 px-3 rounded-xl text-xs font-bold transition bg-geo-cardLight text-geo-text border border-slate-700/80';
  const inactiveClass = 'py-2 px-3 rounded-xl text-xs font-bold transition text-geo-muted hover:text-geo-text';

  btnGrade.className = isGrade ? activeClass : inactiveClass;
  btnMuseum.className = isMuseum ? activeClass : inactiveClass;
  btnAccount.className = isAccount ? activeClass : inactiveClass;
}

function openProfile(defaultTab = 'grade') {
  const xp = getXP();
  const grade = getGradeInfo(xp);
  const streak = parseInt(localStorage.getItem(STORAGE_KEYS.STREAK) || '0', 10);
  const completedCount = getCompletedTopics().length;
  const owned = getOwnedItems();

  document.getElementById('profile-header-badge').textContent = grade.current.badge;
  document.getElementById('profile-header-level').textContent = `Niveau ${grade.level}`;
  document.getElementById('profile-header-grade').textContent = grade.current.nom;

  document.getElementById('profile-xp-total').textContent = `${xp} XP`;
  document.getElementById('profile-xp-bar').style.width = `${grade.progress}%`;
  document.getElementById('profile-xp-next').innerHTML = grade.next
    ? `${xp} / ${grade.next.min} XP — Prochain grade : <strong class="text-slate-200">${grade.next.nom}</strong>`
    : `${xp} XP — Grade maximal atteint !`;

  document.getElementById('profile-streak').textContent = streak;
  document.getElementById('profile-completed').textContent = completedCount;

  document.getElementById('profile-grades-list').innerHTML = GRADES.map((g, i) => {
    const unlocked = xp >= g.min;
    const isCurrent = g.nom === grade.current.nom;
    return `
      <div class="flex items-center justify-between p-3 rounded-2xl border ${isCurrent ? 'bg-geo-cardLight border-geo-blue/50' : 'bg-geo-bg border-slate-800'} ${unlocked ? '' : 'opacity-50'}">
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="text-lg shrink-0">${g.badge}</span>
          <div class="min-w-0">
            <p class="text-xs font-bold text-geo-text truncate">Niv. ${i + 1} • ${g.nom}</p>
            <p class="text-[10px] text-geo-muted">${g.min} XP requis</p>
          </div>
        </div>
        <span class="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${unlocked ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-800 text-geo-muted'}">
          ${isCurrent ? 'Actuel' : unlocked ? '✓' : 'Verrouillé'}
        </span>
      </div>
    `;
  }).join('');

  // Remplir l'onglet Musée avec les emblèmes achetés
  const ownedItems = SHOP_ITEMS.filter(item => owned.includes(item.id));
  document.getElementById('museum-count').textContent = `${ownedItems.length} / ${SHOP_ITEMS.length}`;
  const museumList = document.getElementById('profile-museum-list');

  if (ownedItems.length === 0) {
    museumList.innerHTML = `
      <div class="col-span-2 p-6 rounded-2xl bg-geo-bg border border-slate-800 text-center space-y-3">
        <div class="text-3xl">🏛️</div>
        <p class="text-xs text-geo-muted leading-relaxed">Ton musée est encore vide.<br>Achète des emblèmes dans la boutique pour exposer ta collection ici !</p>
        <button onclick="closeProfile(); openShop();" class="px-4 py-2 rounded-xl bg-geo-amber hover:bg-amber-400 text-slate-950 text-xs font-bold transition active:scale-95">
          Aller à la boutique
        </button>
      </div>
    `;
  } else {
    museumList.innerHTML = ownedItems.map(item => `
      <div class="p-3.5 rounded-2xl bg-geo-bg border border-geo-amber/30 text-center space-y-1.5 shadow-sm">
        <img src="${item.emblem}" alt="${item.nom}" class="w-16 h-16 mx-auto object-contain drop-shadow-lg" />
        <p class="text-xs font-extrabold text-geo-text leading-tight">${item.nom}</p>
        <p class="text-[10px] font-semibold text-geo-blue">${item.flag} ${item.pays}</p>
        <p class="text-[9px] text-geo-muted">PIB : ${item.pib}</p>
      </div>
    `).join('');
  }

  switchProfileTab(defaultTab);
  const modal = document.getElementById('profile-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeProfile() {
  const modal = document.getElementById('profile-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

document.getElementById('open-profile-btn').addEventListener('click', () => openProfile('grade'));
document.getElementById('close-profile-btn').addEventListener('click', closeProfile);
document.getElementById('profile-modal').addEventListener('click', (e) => {
  if (e.target.id === 'profile-modal') closeProfile();
});

function openShop() {
  const xpTotal = getXP();
  const availableXP = getAvailableXP();
  const grade = getGradeInfo(xpTotal);
  const owned = getOwnedItems();

  document.getElementById('shop-xp-balance').textContent = availableXP;

  document.getElementById('shop-list').innerHTML = SHOP_ITEMS.map(item => {
    const isOwned = owned.includes(item.id);
    const isUnlocked = grade.level >= item.minLevel;
    const canAfford = availableXP >= item.prix;
    const reqGrade = GRADES[item.minLevel - 1];

    let actionHtml = '';
    if (isOwned) {
      actionHtml = `<span class="w-full py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-bold text-center">✓ Possédé</span>`;
    } else if (!isUnlocked) {
      actionHtml = `<span class="w-full py-1.5 rounded-xl bg-slate-800/80 text-geo-muted text-[10px] font-bold text-center">🔒 Niv. ${item.minLevel} (${reqGrade.nom})</span>`;
    } else {
      actionHtml = `<button onclick="buyShopItem('${item.id}')" class="w-full py-1.5 rounded-xl text-[11px] font-extrabold transition active:scale-95 ${canAfford ? 'bg-geo-amber hover:bg-amber-400 text-slate-950' : 'bg-slate-800 text-slate-500 cursor-not-allowed'}" ${canAfford ? '' : 'disabled'}>⚡ ${item.prix} XP</button>`;
    }

    return `
      <div class="p-3 rounded-2xl border flex flex-col justify-between gap-2.5 ${isOwned ? 'bg-geo-cardLight border-emerald-500/40' : isUnlocked ? 'bg-geo-bg border-slate-700/80' : 'bg-geo-bg/60 border-slate-800 opacity-70'}">
        <div class="text-center space-y-1">
          <img src="${item.emblem}" alt="${item.nom}" class="w-16 h-16 mx-auto object-contain drop-shadow-lg" />
          <p class="text-xs font-extrabold text-geo-text leading-tight">${item.nom}</p>
          <p class="text-[10px] font-semibold text-geo-blue">${item.flag} ${item.pays}</p>
          <p class="text-[9px] text-geo-muted">PIB : ${item.pib}</p>
        </div>
        ${actionHtml}
      </div>
    `;
  }).join('');

  const modal = document.getElementById('shop-modal');
  modal.classList.remove('hidden');
  modal.classList.add('flex');
}

function closeShop() {
  const modal = document.getElementById('shop-modal');
  modal.classList.add('hidden');
  modal.classList.remove('flex');
}

function buyShopItem(itemId) {
  const item = SHOP_ITEMS.find(i => i.id === itemId);
  if (!item) return;

  const owned = getOwnedItems();
  if (owned.includes(itemId)) return;

  const grade = getGradeInfo(getXP());
  if (grade.level < item.minLevel) {
    showToast(`Grade Niveau ${item.minLevel} requis !`);
    return;
  }

  if (getAvailableXP() < item.prix) {
    showToast('Pas assez d’XP disponible !');
    return;
  }

  owned.push(itemId);
  localStorage.setItem(STORAGE_KEYS.OWNED_ITEMS, JSON.stringify(owned));
  localStorage.setItem(STORAGE_KEYS.XP_SPENT, String(getXPSpent() + item.prix));

  if (typeof window.syncProgressToCloud === 'function') window.syncProgressToCloud();
  showToast(`🏛️ ${item.nom} ajouté à ta collection !`);
  openShop();
}

document.getElementById('open-shop-btn').addEventListener('click', openShop);
document.getElementById('close-shop-btn').addEventListener('click', closeShop);
document.getElementById('shop-modal').addEventListener('click', (e) => {
  if (e.target.id === 'shop-modal') closeShop();
});

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('opacity-0');
  setTimeout(() => toast.classList.add('opacity-0'), 3000);
}

Object.assign(window, {
  answerQuestion,
  answerGeneralQuestion,
  buyShopItem,
  closeGeneralQuiz,
  closeProfile,
  nextQuestion,
  nextGeneralQuestion,
  openLibrary,
  openShop,
  replayGeneralQuiz,
  renderTopic,
  scrollToCard,
  selectTopicFromLibrary,
  startGeneralQuiz,
  showToast,
  switchProfileTab,
  toggleHeroMapInteraction,
  updateStreakUI,
  updateXPUI
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch((error) => {
    console.error('Impossible d’enregistrer le service worker :', error);
  });
}
window.addEventListener('DOMContentLoaded', async () => {
  updateStreakUI();
  updateXPUI();
  await loadTopics();
  if (SUJETS.length > 0) {
    selectInitialTopic();
    renderTopic(currentTopicIndex);
  }
});
