// ─────────────────────────────────────────
// Quiz Game JS — Redesigned
// ─────────────────────────────────────────
console.log("Quiz Game loaded!");

// ── DOM ──────────────────────────────────
const startScreen        = document.getElementById("start-screen");
const quizScreen         = document.getElementById("quiz-screen");
const resultScreen       = document.getElementById("result-screen");
const startButton        = document.getElementById("start-btn");
const questionText       = document.getElementById("question-text");
const answersContainer   = document.getElementById("answers-container");
const currentQuestionSpan= document.getElementById("current-question");
const totalQuestionsSpan = document.getElementById("total-questions");
const scoreSpan          = document.getElementById("score");
const finalScoreSpan     = document.getElementById("final-score");
const maxScoreSpan       = document.getElementById("max-score");
const resultMessage      = document.getElementById("result-message");
const resultSub          = document.getElementById("result-sub");
const restartButton      = document.getElementById("restart-btn");
const progressBar        = document.getElementById("progress");
const difficultySelect   = document.getElementById("difficulty");
const questionCountInput = document.getElementById("question-count");
const categorySelect     = document.getElementById("category-select");
const timerInput         = document.getElementById("timer-input");
const timerText          = document.getElementById("timer-text");
const timerRing          = document.getElementById("timer-ring");
const streakBadge        = document.getElementById("streak-badge");
const streakCount        = document.getElementById("streak-count");
const confettiCanvas     = document.getElementById("confetti-canvas");

// ── State ─────────────────────────────────
let quizQuestions        = [];
let currentQuestionIndex = 0;
let score                = 0;
let streak               = 0;
let answersDisabled      = false;
let timerDuration        = 15;
let timerInterval;
const RING_CIRCUMFERENCE = 2 * Math.PI * 22; // 138.23

// ── Animated Screen Transition ─────────────
function switchScreen(from, to) {
  return new Promise(resolve => {
    from.classList.add("exit");
    from.addEventListener("animationend", () => {
      from.classList.remove("active", "exit");
      from.style.display = "none";
      to.style.display = "block";
      // force reflow
      void to.offsetWidth;
      to.classList.add("active");
      resolve();
    }, { once: true });
  });
}

// ── Load Categories ────────────────────────
async function loadCategories() {
  try {
    const res  = await fetch("https://opentdb.com/api_category.php");
    const data = await res.json();
    data.trivia_categories.forEach(cat => {
      const opt = document.createElement("option");
      opt.value = cat.id;
      opt.textContent = cat.name;
      categorySelect.appendChild(opt);
    });
  } catch (e) {
    console.error("Categories failed:", e);
  }
}
loadCategories();

// ── Event Listeners ────────────────────────
startButton.addEventListener("click", startQuiz);
restartButton.addEventListener("click", restartQuiz);

// ── Start Quiz ─────────────────────────────
async function startQuiz() {
  const difficulty = difficultySelect.value;
  const category   = categorySelect.value;
  let amount       = parseInt(questionCountInput.value);
  timerDuration    = parseInt(timerInput.value);

  if (amount < 5  || isNaN(amount))       amount = 5;
  if (amount > 20)                         amount = 20;
  if (!timerDuration || timerDuration < 5) timerDuration = 5;

  await switchScreen(startScreen, quizScreen);
  questionText.textContent = "Fetching questions…";

  try {
    let url = `https://opentdb.com/api.php?amount=${amount}&type=multiple`;
    if (difficulty) url += `&difficulty=${difficulty}`;
    if (category)   url += `&category=${category}`;

    const res  = await fetch(url);
    const data = await res.json();

    quizQuestions = formatQuestions(data.results);
    totalQuestionsSpan.textContent = quizQuestions.length;
    maxScoreSpan.textContent       = quizQuestions.length;

    currentQuestionIndex = 0;
    score  = 0;
    streak = 0;
    scoreSpan.textContent = 0;
    updateStreak();

    showQuestion();
  } catch (e) {
    questionText.textContent = "Failed to load questions. Check your connection.";
    console.error(e);
  }
}

// ── Show Question ──────────────────────────
function showQuestion() {
  clearInterval(timerInterval);
  answersDisabled = false;

  const q = quizQuestions[currentQuestionIndex];
  currentQuestionSpan.textContent = currentQuestionIndex + 1;

  // progress bar
  const pct = (currentQuestionIndex / quizQuestions.length) * 100;
  progressBar.style.width = pct + "%";

  // question
  questionText.textContent = q.question;

  // answers
  answersContainer.innerHTML = "";
  q.answers.forEach((answer, i) => {
    const btn = document.createElement("button");
    btn.textContent = answer.text;
    btn.classList.add("answer-btn");
    btn.dataset.correct = answer.correct;
    btn.style.animationDelay = (i * 0.07) + "s";
    btn.style.animation = "screenIn 0.35s ease both";
    btn.addEventListener("click", selectAnswer);
    answersContainer.appendChild(btn);
  });

  startTimer();
}

// ── Timer Ring ─────────────────────────────
function startTimer() {
  let timeLeft = timerDuration;
  timerText.textContent = timeLeft + "s";
  timerRing.style.strokeDashoffset = 0;
  timerRing.classList.remove("urgent");

  timerInterval = setInterval(() => {
    timeLeft--;
    timerText.textContent = timeLeft + "s";

    // update ring
    const progress = timeLeft / timerDuration;
    timerRing.style.strokeDashoffset = RING_CIRCUMFERENCE * (1 - progress);

    if (timeLeft <= 5) timerRing.classList.add("urgent");

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      selectAnswer({ target: { dataset: { correct: "false" }, classList: { contains: () => false } }, _timeout: true });
    }
  }, 1000);
}

// ── Select Answer ──────────────────────────
function selectAnswer(event) {
  if (answersDisabled) return;
  answersDisabled = true;
  clearInterval(timerInterval);

  const selected   = event.target;
  const isCorrect  = !event._timeout && selected.dataset.correct === "true";
  const isTimeout  = event._timeout;

  // mark all buttons
  Array.from(answersContainer.children).forEach(btn => {
    btn.disabled = true;
    if (btn.dataset.correct === "true") {
      btn.classList.add("correct");
    } else {
      btn.classList.add("incorrect");
    }
  });

  // selected gets pop animation
  if (!isTimeout && selected.parentNode) selected.classList.add("selected");

  if (isCorrect) {
    score++;
    streak++;
    scoreSpan.textContent = score;
    // animate score
    scoreSpan.animate([{ transform: "scale(1.4)", color: "var(--accent)" }, { transform: "scale(1)", color: "inherit" }],
      { duration: 350, easing: "cubic-bezier(0.34,1.56,0.64,1)" });
  } else {
    streak = 0;
  }

  updateStreak();

  setTimeout(() => {
    currentQuestionIndex++;
    if (currentQuestionIndex < quizQuestions.length) {
      showQuestion();
    } else {
      showResults();
    }
  }, 1000);
}

// ── Streak Indicator ───────────────────────
function updateStreak() {
  if (streak >= 2) {
    streakBadge.classList.add("visible");
    streakCount.textContent = streak;
    // re-trigger animation
    streakBadge.style.animation = "none";
    void streakBadge.offsetWidth;
    streakBadge.style.animation = "";
  } else {
    streakBadge.classList.remove("visible");
  }
}

// ── Show Results ───────────────────────────
function showResults() {
  switchScreen(quizScreen, resultScreen);

  // fill score ring
  finalScoreSpan.textContent = score;
  const pct = score / quizQuestions.length;

  // animate score count up
  let displayed = 0;
  const target = score;
  const step = () => {
    if (displayed < target) {
      displayed++;
      finalScoreSpan.textContent = displayed;
      setTimeout(step, 80);
    }
  };
  step();

  // message
  if (pct === 1)       { resultMessage.textContent = "Perfect Score! 🎉"; resultSub.textContent = "Flawless — you aced every question!"; }
  else if (pct >= 0.8) { resultMessage.textContent = "Excellent!";         resultSub.textContent = "You really know your stuff."; }
  else if (pct >= 0.6) { resultMessage.textContent = "Well Done!";         resultSub.textContent = "Solid performance — keep it up."; }
  else if (pct >= 0.4) { resultMessage.textContent = "Not Bad!";           resultSub.textContent = "Room to improve — give it another go!"; }
  else                 { resultMessage.textContent = "Keep Practicing!";   resultSub.textContent = "Every expert was once a beginner."; }

  // confetti for 80%+
  if (pct >= 0.8) launchConfetti();
}

// ── Confetti ───────────────────────────────
function launchConfetti() {
  const ctx    = confettiCanvas.getContext("2d");
  confettiCanvas.width  = window.innerWidth;
  confettiCanvas.height = window.innerHeight;

  const COLORS = ["#3D7A6F","#7EC8BE","#F5C842","#F08A5D","#E84545","#B2D8D8"];
  const pieces = Array.from({ length: 130 }, () => ({
    x:    Math.random() * confettiCanvas.width,
    y:    Math.random() * -confettiCanvas.height,
    w:    6 + Math.random() * 8,
    h:    10 + Math.random() * 8,
    rot:  Math.random() * 360,
    rotV: (Math.random() - 0.5) * 4,
    vy:   2.5 + Math.random() * 3,
    vx:   (Math.random() - 0.5) * 2,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    opacity: 0.85 + Math.random() * 0.15
  }));

  let frame;
  let elapsed = 0;

  function draw() {
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    elapsed++;
    let alive = 0;
    pieces.forEach(p => {
      p.y   += p.vy;
      p.x   += p.vx;
      p.rot += p.rotV;
      if (p.y < confettiCanvas.height + 20) alive++;
      ctx.save();
      ctx.globalAlpha = p.opacity;
      ctx.translate(p.x + p.w / 2, p.y + p.h / 2);
      ctx.rotate((p.rot * Math.PI) / 180);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });
    if (alive > 0 && elapsed < 240) frame = requestAnimationFrame(draw);
    else ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  }

  if (frame) cancelAnimationFrame(frame);
  draw();
}

// ── Restart ────────────────────────────────
function restartQuiz() {
  clearInterval(timerInterval);
  score  = 0;
  streak = 0;
  currentQuestionIndex = 0;
  scoreSpan.textContent = 0;
  timerText.textContent = "";
  timerRing.style.strokeDashoffset = 0;
  timerRing.classList.remove("urgent");
  updateStreak();

  switchScreen(resultScreen, startScreen);
}

// ── Utilities ──────────────────────────────
function decodeHTML(html) {
  const t = document.createElement("textarea");
  t.innerHTML = html;
  return t.value;
}

function shuffleArray(arr) {
  return arr.sort(() => Math.random() - 0.5);
}

function formatQuestions(apiQuestions) {
  return apiQuestions.map(q => ({
    question: decodeHTML(q.question),
    answers: shuffleArray([
      ...q.incorrect_answers.map(a => ({ text: decodeHTML(a), correct: false })),
      { text: decodeHTML(q.correct_answer), correct: true }
    ])
  }));
}
