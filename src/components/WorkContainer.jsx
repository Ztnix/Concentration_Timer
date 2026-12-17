import Timer from "./Timer";

export default function WorkContainer({
  sessionLengthMinutes,
  initialRemainingMs,
  initialActive,
  onTimerComplete,
  onCancel,
  onPause,
  onResume,
  onRemainingChange,
  onWorkSecondsElapsed,
  sessionsCounter,
  sessionsToHave,
  breakCounter,
  totalBreaksToHave,
  breakLengthMinutes,
  estimatedEndText,
  pausedSummary,
  isTimerPaused,
  showFinishDetails,
  onToggleFinishDetails,
  mode,
}) {
  const hasUpcomingBreak = sessionsCounter < sessionsToHave;
  const nextUpText = hasUpcomingBreak
    ? `Next up: ${breakLengthMinutes} Min Break (${breakCounter}/${totalBreaksToHave})`
    : sessionsToHave === 1
      ? "Single focus session"
      : "Final session — almost done!";

  return (
    <div className="workContainer">
      <div className="workTitle">
        Time to concentrate! ({sessionsCounter}/{sessionsToHave})
      </div>
      <Timer
        key={`work-${sessionsCounter}`}
        minutesThisTimer={sessionLengthMinutes}
        initialRemainingMs={initialRemainingMs}
        initialActive={initialActive}
        onTimerComplete={onTimerComplete}
        onCancel={onCancel}
        onPause={onPause}
        onResume={onResume}
        onRemainingChange={onRemainingChange}
        onWorkSecondsElapsed={onWorkSecondsElapsed}
        mode={mode}
      />
      <div className="workText">{nextUpText}</div>

      <button
        type="button"
        className="showOptionsBtn"
        onClick={onToggleFinishDetails}
      >
        {showFinishDetails ? "↑ Hide finish estimate" : "↓ Finish estimate"}
      </button>

      {showFinishDetails && (
        <div className="finishEstimateBox">
          <div className="finishEstimateRow">
            <span className="finishEstimateLabel">Est. finish</span>
            <span className="finishEstimateValue">
              {isTimerPaused
                ? `~${estimatedEndText}+ (paused)`
                : `~${estimatedEndText}`}
            </span>
          </div>
          <div className="finishEstimateRow">
            <span className="finishEstimateLabel">Total paused</span>
            <span className="finishEstimateValue">{pausedSummary}</span>
          </div>
          {isTimerPaused && (
            <div className="finishPausedNote">Updates when you resume</div>
          )}
        </div>
      )}
    </div>
  );
}
