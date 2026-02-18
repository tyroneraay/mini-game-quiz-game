// -----------------------------
// Quiz Game JS
// -----------------------------
console.log("Script file is connected!");

// DOM elements
const startScreen = document.getElementById("start-screen");
const quizScreen = document.getElementById("quiz-screen");
const resultScreen = document.getElementById("result-screen");
const startButton = document.getElementById("start-btn");
const questionText = document.getElementById("question-text");
const answersContainer = document.getElementById("answers-container");
const currentQuestionSpan = document.getElementById("current-question");
const totalQuestionsSpan = document.getElementById("total-questions");
const scoreSpan = document.getElementById("score");
const finalScoreSpan = document.getElementById("final-score");
const maxScoreSpan = document.getElementById("max-score");
const resultMessage = document.getElementById("result-message");
const restartButton = document.getElementById("restart-btn");
const progressBar = document.getElementById("progress");
const difficultySelect = document.getElementById("difficulty");
const questionCountInput = document.getElementById("question-count");
const categorySelect = document.getElementById("category-select");
const timerInput = document.getElementById("timer-input");
const timerText = document.getElementById("timer-text");

// -----------------------------
// Quiz State
// -----------------------------
let quizQuestions = [];
let currentQuestionIndex = 0;
let score = 0;
let answersDisabled = false;
let timerDuration = 15;
let timerInterval;

// -----------------------------
// Load Categories from API
// -----------------------------
async function loadCategories() {
  try {
    const res = await fetch("https://opentdb.com/api_category.php");
    const data = await res.json();

    data.trivia_categories.forEach(cat => {
      const option = document.createElement("option");
      option.value = cat.id;
      option.textContent = cat.name;
      categorySelect.appendChild(option);
    });
  } catch (error) {
    console.error("Categories failed to load:", error);
  }
}
loadCategories();

// -----------------------------
// Event Listeners
// -----------------------------
startButton.addEventListener("click", startQuiz);
restartButton.addEventListener("click", restartQuiz);

// -----------------------------
// Start Quiz
// -----------------------------
async function startQuiz() {
  const difficulty = difficultySelect.value;
  const category = categorySelect.value;
  let amount = parseInt(questionCountInput.value);
  timerDuration = parseInt(timerInput.value);

  if (amount < 5) amount = 5;
  if (amount > 20) amount = 20;
  if (!timerDuration || timerDuration < 5) timerDuration = 5;

  startScreen.classList.remove("active");
  quizScreen.classList.add("active");
  questionText.textContent = "Loading questions...";

  try {
    let apiUrl = `https://opentdb.com/api.php?amount=${amount}&type=multiple`;
    if (difficulty) apiUrl += `&difficulty=${difficulty}`;
    if (category) apiUrl += `&category=${category}`;

    const response = await fetch(apiUrl);
    const data = await response.json();

    quizQuestions = formatQuestions(data.results);

    totalQuestionsSpan.textContent = quizQuestions.length;
    maxScoreSpan.textContent = quizQuestions.length;

    currentQuestionIndex = 0;
    score = 0;
    scoreSpan.textContent = 0;

    showQuestion();
  } catch (error) {
    questionText.textContent = "Failed to load questions.";
    console.error(error);
  }
}

// -----------------------------
// Show Question
// -----------------------------
function showQuestion() {
  clearInterval(timerInterval); // reset timer
  startTimer();

  answersDisabled = false;
  const currentQuestion = quizQuestions[currentQuestionIndex];

  currentQuestionSpan.textContent = currentQuestionIndex + 1;
  const progressPercent = (currentQuestionIndex / quizQuestions.length) * 100;
  progressBar.style.width = progressPercent + "%";

  questionText.textContent = currentQuestion.question;
  answersContainer.innerHTML = "";

  currentQuestion.answers.forEach(answer => {
    const button = document.createElement("button");
    button.textContent = answer.text;
    button.classList.add("answer-btn");
    button.dataset.correct = answer.correct;
    button.addEventListener("click", selectAnswer);
    answersContainer.appendChild(button);
  });
}

// -----------------------------
// Timer
// -----------------------------
function startTimer() {
  let timeLeft = timerDuration;
  timerText.textContent = timeLeft + "s";

  timerInterval = setInterval(() => {
    timeLeft--;
    timerText.textContent = timeLeft + "s";
    if (timeLeft === 0) {
      clearInterval(timerInterval);
      // Auto-select wrong answer
      selectAnswer({ target: { dataset: { correct: "false" } } });
    }
  }, 1000);
}

// -----------------------------
// Select Answer
// -----------------------------
function selectAnswer(event) {
  if (answersDisabled) return;
  answersDisabled = true;
  clearInterval(timerInterval);

  const selectedButton = event.target;
  const isCorrect = selectedButton.dataset.correct === "true";

  Array.from(answersContainer.children).forEach(button => {
    if (button.dataset.correct === "true") {
      button.classList.add("correct");
    } else {
      button.classList.add("incorrect");
    }
  });

  if (isCorrect) {
    score++;
    scoreSpan.textContent = score;
  }

  setTimeout(() => {
    currentQuestionIndex++;
    if (currentQuestionIndex < quizQuestions.length) {
      showQuestion();
    } else {
      showResults();
    }
  }, 1000);
}

// -----------------------------
// Show Results
// -----------------------------
function showResults() {
  quizScreen.classList.remove("active");
  resultScreen.classList.add("active");

  finalScoreSpan.textContent = score;
  const percentage = (score / quizQuestions.length) * 100;

  if (percentage === 100) resultMessage.textContent = "Perfect!";
  else if (percentage >= 80) resultMessage.textContent = "Nice!";
  else if (percentage >= 60) resultMessage.textContent = "Good!";
  else if (percentage >= 40) resultMessage.textContent = "Okay!";
  else resultMessage.textContent = "Yay!";
}

// -----------------------------
// Utility Functions
// -----------------------------
function decodeHTML(html) {
  const txt = document.createElement("textarea");
  txt.innerHTML = html;
  return txt.value;
}

function shuffleArray(array) {
  return array.sort(() => Math.random() - 0.5);
}

function formatQuestions(apiQuestions) {
  return apiQuestions.map(q => {
    const answers = [
      ...q.incorrect_answers.map(answer => ({
        text: decodeHTML(answer),
        correct: false
      })),
      { text: decodeHTML(q.correct_answer), correct: true }
    ];
    return { question: decodeHTML(q.question), answers: shuffleArray(answers) };
  });
}

// -----------------------------
// Restart Quiz
// -----------------------------
function restartQuiz() {
  clearInterval(timerInterval);
  score = 0;
  currentQuestionIndex = 0;
  scoreSpan.textContent = 0;
  timerText.textContent = "";

  quizScreen.classList.remove("active");
  resultScreen.classList.remove("active");
  startScreen.classList.add("active");
}
