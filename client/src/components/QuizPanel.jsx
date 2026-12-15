/**
 * While a question is open the whole race is frozen (karts, bots, race clock, jams, item timers).
 * `left` is the engine's own answer countdown, so the bar here can never drift from the real timer
 * (and it stops with the game if the player pauses).
 */
import { PauseIcon } from './Hud.jsx';

export default function QuizPanel({ quiz, left, result, onAnswer, touch, compact, portrait }) {
  if (!quiz && !result) return null;
  const total = quiz?.timeLimit ?? 1, secs = Math.max(0, left ?? total), urgent = secs <= 3;
  // The answer banner appears while the race is already running again, so on phones (landscape) it is a slim strip
  // at the very top, between the HUD cards, leaving the kart and the road ahead uncovered.
  const slim = !!result && compact && !portrait;
  const pos = `absolute left-1/2 top-[max(0.5rem,env(safe-area-inset-top))] -translate-x-1/2 max-h-[calc(100dvh-1rem)] overflow-y-auto ${slim ? 'w-[min(26rem,46vw)]' : 'w-[min(40rem,94vw)] sm:top-24'}`;
  return (
    <>
      {quiz && <div className="pointer-events-none absolute inset-0 bg-board-950/55" aria-hidden="true" />}
      <div className={`${pos} rounded-xl border-2 ${slim ? 'p-2' : 'p-3 sm:p-4'} ${result
        ? 'pointer-events-none border-neon-purple/60 bg-board-950/40 [text-shadow:0_1px_3px_rgba(0,0,0,0.95)]' // racing resumes under it: keep the curves visible
        : 'border-neon-purple bg-board-950/95 shadow-2xl backdrop-blur'}`}>
        {result ? (
          <div role="status">
            <div className={`font-display font-bold ${slim ? 'text-sm' : 'text-lg sm:text-xl'} ${result.correct ? 'text-neon-green' : 'text-neon-red'}`}>
              {result.correct ? `Correct! +${result.points} points and a speed boost` : result.timedOut ? 'Time is up' : 'Not quite'}
            </div>
            {!result.correct && <p className={`mt-1 text-slate-200 ${slim ? 'text-[11px]' : 'text-sm'}`}>Correct answer: <b className="text-white">{result.correctText}</b></p>}
            <p className={`mt-1 leading-snug text-slate-100 ${slim ? 'text-[11px]' : 'mt-2 text-xs sm:text-sm'}`}>{result.explanation}</p>
          </div>
        ) : (
          <div key={quiz.id}>
            <div className="mb-1 flex items-center justify-between gap-2 text-xs">
              <span className="font-display text-neon-purple">QUIZ GATE · {quiz.topic}</span>
              <span className="flex items-center gap-1 rounded bg-cyan-950 px-2 py-0.5 font-display text-[10px] font-bold text-neon-cyan"><PauseIcon className="h-2.5 w-2.5" /> RACE FROZEN</span>
            </div>
            <p className="mb-3 text-sm font-semibold text-white sm:text-base">{quiz.question}</p>
            <div className="grid gap-2 sm:grid-cols-2">
              {quiz.options.map((o, i) => (
                <button key={i} type="button" onClick={() => onAnswer(i)}
                  className="pointer-events-auto min-h-11 touch-manipulation rounded-lg border border-board-700 bg-board-800 px-3 py-2 text-left text-sm text-slate-100 active:border-neon-purple active:bg-board-700 hover:border-neon-purple focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-purple">
                  <b className="mr-2 font-display text-neon-purple">{i + 1}</b>{o}
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded bg-board-800">
                <div className={`h-full ${urgent ? 'bg-neon-red' : 'bg-neon-purple'}`} style={{ width: `${(secs / total) * 100}%`, transition: 'width 0.12s linear' }} />
              </div>
              <span className={`w-8 text-right font-display text-sm font-bold ${urgent ? 'text-neon-red' : 'text-white'}`}>{Math.ceil(secs)}s</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-400">The race resumes the moment you answer or time runs out. {touch ? 'Tap an answer.' : 'Press 1 to 4.'}</p>
          </div>
        )}
      </div>
    </>
  );
}
