import "./style.css";

document.addEventListener("DOMContentLoaded", init);

const DEFAULT_WORK_GOAL = 10; //30
const DEFAULT_DAILY_GOAL = 10; //60
const DEFAULT_SESSION_LENGTH = 1; //25
const DEFAULT_BREAK_LENGTH = 1; //5

let timeGoalMinutes = DEFAULT_WORK_GOAL;
let dailyTimeGoalMinutes = DEFAULT_DAILY_GOAL;

let amountOfSessions;
let sessionCounter;
let maxSessionLengthMinutes = DEFAULT_SESSION_LENGTH;
let minutesPerSession;

let totalBreaks = 0;
let breakCounter;
let breaksLengthMinutes = DEFAULT_BREAK_LENGTH;

let currentMode = null;
let timerId = null;
let breakTimerId = null;
let auxTimerSeconds = 0;
let auxTimerMinutes = 0;
let elapsedSecondsTowardsDailyGoal = 0;
let currentSessionTimeSeconds = 0;

// ---- Cached DOM Elements ----

const DOMElement = {
  ringBar: document.querySelector(".ringBar"),
  percentValue: document.querySelector(".percent"),
  countdownProgressBar: document.querySelector(".countdownProgressBar"),
  dailyProgressMinutes: document.querySelector(".dailyProgressToday"),
  breakText: document.querySelector(".breakText"),
  minutesDisplay: document.querySelector(".minutesNum"),
  leftContainer: document.querySelector(".leftContainer"),
  altLeftContainer: document.querySelector(".altLeftContainer"),
  countdownDisplay: document.querySelector(".countdownNum"),
  optionsContainerLeft: document.querySelector(".optionsContainerLeft"),
  optionsContainerRight: document.querySelector(".optionsContainerRight"),
  pauseConcentration: document.querySelector(".pauseBtn"),
  resumeConcentration: document.querySelector(".resumeBtn"),
  endConcentration: document.querySelector(".endBtn"),
  minutesInput: document.querySelector(".minutesNum"),
  breakLengthInput: document.querySelector(".breakLengthInput"),
  breakLengthSetBtn: document.querySelector(".breakLengthSetBtn"),
  sessionLengthInput: document.querySelector(".sessionLengthInput"),
  optionsSessionLengthSetBtn: document.querySelector(
    ".optionsSessionLengthSetBtn"
  ),
  optionsSessionLengthSetAutoBtn: document.querySelector(
    ".optionsSessionLengthSetAutoBtn"
  ),
  dailyTimeGoalText: document.querySelector(".dailyTimeGoal"),
  timeGoalInput: document.querySelector(".timeGoalInput"),
  optionsTimeGoalSetBtn: document.querySelector(".optionsTimeGoalSetBtn"),
  countdownTitle: document.querySelector(".countdownTitle"),
  countdownNote: document.querySelector(".countdownNote"),
};

// ---- Initialization ----
function init() {
  bindEvents();
  renderFirstScreen();
}

function bindEvents() {
  document.querySelector(".showOptionsLeft").addEventListener("click", () => {
    toggleDisplay([DOMElement.optionsContainerLeft]);
  });

  document.querySelector(".showOptionsRight").addEventListener("click", () => {
    toggleDisplay([DOMElement.optionsContainerRight]);
  });

  // Adjust daily goal
  document.querySelector(".timerDisplayAdd").addEventListener("click", () => {
    timeGoalMinutes++;
    renderFirstScreen();
  });
  document.querySelector(".timerDisplaySub").addEventListener("click", () => {
    if (timeGoalMinutes >= 1) {
      timeGoalMinutes = timeGoalMinutes - 1;
      renderFirstScreen();
    }
  });

  // Begin session
  document.querySelector(".beginBtn").addEventListener("click", () => {
    if (timeGoalMinutes >= 1) {
      toggleDisplay([DOMElement.leftContainer, DOMElement.altLeftContainer]);
      sessionCounter = 1;
      breakCounter = 1;
      startWorkScreen();
    }
  });

  DOMElement.pauseConcentration.addEventListener("click", () => {
    currentMode === "work"
      ? clearInterval(timerId)
      : clearInterval(breakTimerId);
    toggleDisplay([
      DOMElement.pauseConcentration,
      DOMElement.resumeConcentration,
      DOMElement.endConcentration,
    ]);
  });

  DOMElement.resumeConcentration.addEventListener("click", () => {
    currentMode === "work" ? runTimer() : runBreakTimer();
    toggleDisplay([
      DOMElement.pauseConcentration,
      DOMElement.resumeConcentration,
      DOMElement.endConcentration,
    ]);
  });

  DOMElement.endConcentration.addEventListener("click", () => endWorkScreen());

  DOMElement.minutesInput.addEventListener("input", () => {
    timeGoalMinutes = parseInt(DOMElement.minutesInput.value);
    renderFirstScreen();
  });

  DOMElement.breakLengthSetBtn.addEventListener("click", () => {
    breaksLengthMinutes = parseInt(DOMElement.breakLengthInput.value);
    renderFirstScreen();
  });

  DOMElement.optionsSessionLengthSetBtn.addEventListener("click", () => {
    maxSessionLengthMinutes = parseInt(DOMElement.sessionLengthInput.value);
    renderFirstScreen();
  });

  // DOMElement.optionsSessionLengthSetAutoBtn.addEventListener("click", () => {
  //   maxSessionLengthMinutes = 25;
  //   renderFirstScreen();
  // });

  DOMElement.optionsTimeGoalSetBtn.addEventListener("click", () => {
    dailyTimeGoalMinutes = parseInt(DOMElement.timeGoalInput.value);
    DOMElement.dailyTimeGoalText.textContent = `Today's Goal: ${dailyTimeGoalMinutes} Minutes`;
  });
}

// ---- Rendering ----
function renderFirstScreen() {
  DOMElement.minutesDisplay.value = timeGoalMinutes;
  amountOfSessions = Math.ceil(timeGoalMinutes / maxSessionLengthMinutes);
  totalBreaks = Math.max(0, amountOfSessions - 1);
  DOMElement.breakText.textContent = `You'll have ${totalBreaks} Breaks (${breaksLengthMinutes} Min)`;
  DOMElement.dailyTimeGoalText.textContent = `Today's Goal: ${dailyTimeGoalMinutes} Minutes`;
}

function renderWorkScreen() {
  DOMElement.countdownTitle.textContent = `Time to concentrate! (${sessionCounter}/${amountOfSessions})`;
  DOMElement.countdownDisplay.textContent =
    auxTimerMinutes + ":" + auxTimerSeconds.toString().padStart(2, "0");
  DOMElement.countdownNote.textContent = `Next up: ${breaksLengthMinutes} Min break! (${breakCounter}/${totalBreaks})`;
  updateProgressBar();
  updateCountdownProgressBar();
}

function renderBreakScreen() {
  DOMElement.countdownTitle.textContent = `Time to Relax (${breakCounter}/${totalBreaks})`;
  DOMElement.countdownDisplay.textContent =
    auxTimerMinutes + ":" + auxTimerSeconds.toString().padStart(2, "0");
  DOMElement.countdownNote.textContent = `Next up: ${maxSessionLengthMinutes} Min work session! (${sessionCounter}/${amountOfSessions})`;
  updateProgressBar();
  updateCountdownProgressBar();
}

// ---- App Control ----
function startWorkScreen() {
  auxTimerSeconds = 0;
  auxTimerMinutes = maxSessionLengthMinutes;
  minutesPerSession = maxSessionLengthMinutes;
  currentMode = "work";
  renderWorkScreen();
  runTimer();
}

function endWorkScreen() {
  clearInterval(timerId);
  clearInterval(breakTimerId);
  toggleDisplay([
    DOMElement.leftContainer,
    DOMElement.altLeftContainer,
    DOMElement.pauseConcentration,
    DOMElement.resumeConcentration,
    DOMElement.endConcentration,
  ]);
  currentSessionTimeSeconds = 0;
  updateCountdownProgressBar();
}

function startBreakScreen() {
  clearInterval(timerId);
  currentMode = "break";
  sessionCounter++;
  auxTimerSeconds = 0;
  auxTimerMinutes = breaksLengthMinutes;
  minutesPerSession = breaksLengthMinutes;
  currentSessionTimeSeconds = 0;
  renderBreakScreen();
  runBreakTimer();
}

function endBreakScreen() {
  clearInterval(breakTimerId);
  breakCounter++;
  currentSessionTimeSeconds = 0;
  startWorkScreen();
}

// ---- Timers ----
function runTimer() {
  timerId = setInterval(() => {
    elapsedSecondsTowardsDailyGoal++;
    currentSessionTimeSeconds++;
    if (auxTimerSeconds <= 0) {
      auxTimerSeconds = 60;
      auxTimerMinutes--;
    }
    auxTimerSeconds--;
    renderWorkScreen();

    if (auxTimerMinutes <= 0 && auxTimerSeconds <= 0) {
      if (amountOfSessions <= 0) {
        endWorkScreen();
      } else {
        amountOfSessions--;
        startBreakScreen();
      }
    }
  }, 1000);
}

function runBreakTimer() {
  breakTimerId = setInterval(() => {
    currentSessionTimeSeconds++;
    if (auxTimerSeconds <= 0) {
      auxTimerSeconds = 60;
      auxTimerMinutes--;
    }
    auxTimerSeconds--;
    renderBreakScreen();

    if (auxTimerMinutes <= 0 && auxTimerSeconds <= 0) {
      endBreakScreen();
    }
  }, 1000);
}

// ---- Progress Bars ----
function updateProgressBar() {
  DOMElement.ringBar.style.background = `conic-gradient(#4285f4 ${
    (elapsedSecondsTowardsDailyGoal / 60 / dailyTimeGoalMinutes) * 360
  }deg, #fff 0deg)`;
  DOMElement.percentValue.textContent = `${Math.floor(
    (elapsedSecondsTowardsDailyGoal / 60 / dailyTimeGoalMinutes) * 100
  )}%`;
  DOMElement.dailyProgressMinutes.textContent = `${Math.floor(
    elapsedSecondsTowardsDailyGoal / 60
  )}
   Minutes Completed`;
}

function updateCountdownProgressBar() {
  DOMElement.countdownProgressBar.style.background = ` conic-gradient(#4285f4 ${
    (currentSessionTimeSeconds / 60 / minutesPerSession) * 360
  }deg, #fff 0deg)`;
}

// ---- UI Changes ----
function toggleDisplay(elements) {
  elements.forEach((element) => {
    element.classList.toggle("hidden");
  });
}
