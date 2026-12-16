/**
 * V20-549 (Dan, Dec 16): the beta getting-started guide as a public page at /guide, so a tester can set up alone
 * (the setup gate: 3 of 5 strangers, alone, in 10 minutes) without a watched walkthrough. Same words as the Claude
 * Doc "L4UNCH P4GE beta: getting started guide". Linked from Welcome's footer and the Feedback sheet, and meant to
 * go in every invite. Light white-sheet look, like Welcome. Readable signed in or out.
 */
export const guidePath = () => typeof window !== 'undefined' && /^\/guide\/?$/.test(window.location.pathname);
export const GUIDE_URL = '/guide';

export function Guide() {
  return (
    <main className="guide">
      <a className="guide-back" href="/">
        ← L4UNCH P4GE
      </a>
      <header className="guide-head">
        <img src="/launchpage-logo.png" alt="L4UNCH P4GE" />
        <h1>Beta: getting started</h1>
        <p className="guide-lede">
          Welcome to the beta, and thank you. L4UNCH P4GE plans your day around timed launches: at the time you set, a pop-up opens
          everything you need for that block of work, so you start on time instead of hunting for tabs.
        </p>
        <p>
          This guide walks you through setup on your own. It takes about <b>10 minutes</b>. Please try it alone first: where you get stuck
          is the most useful thing you can tell me.
        </p>
        <p>
          <b>You'll need:</b> a laptop or desktop (the phone works as a second screen), Chrome or Safari, and 10 quiet minutes.
        </p>
      </header>

      <section>
        <h2>1 · Accept your invite</h2>
        <ol>
          <li>Open the invite email and tap the link. It works once.</li>
          <li>Set a password when asked.</li>
          <li>
            From then on, sign in at <b>app.l4unchp4ge.com</b> with your email and password.
          </li>
        </ol>
        <p>If the link has expired, reply to the invite email and I'll send a fresh one.</p>
      </section>

      <section>
        <h2>2 · Set up your first launch (4 steps)</h2>
        <p>Setup opens on its own the first time you sign in. Your progress saves as you go: if you leave, you'll pick up where you stopped.</p>
        <ol>
          <li>
            <b>Account:</b> your name and business (or what you're working on). The beta is 18+.
          </li>
          <li>
            <b>Routine:</b> your wake-up and bed times, then three blocks of a normal day (for example <i>Deep work 9:00</i>,{' '}
            <i>Admin &amp; email 11:30</i>, <i>Client work 14:00</i>).
          </li>
          <li>
            <b>Rocket:</b> a rocket is a set of links that open together with one tap, like a folder of bookmarks for one block of work.
            Name it, paste the links you use for that block, then press <b>Test</b>. The first time, your browser may block the tabs as
            pop-ups: choose <b>Always allow for this site</b> and test again.
          </li>
          <li>
            <b>Timed launch:</b> pick what it's for, the time, how many minutes it gets, and whether it repeats. Press <b>Finish</b>.
          </li>
        </ol>
        <p>
          When you're done, a quick <b>How was setup?</b> question appears. One tap is enough.
        </p>
      </section>

      <section>
        <h2>3 · When your launch pops up</h2>
        <ul>
          <li>
            <b>Launch</b> opens your rocket's links and starts the clock. (A launch with no rocket says <b>Start</b>.)
          </li>
          <li>
            <b>Snooze</b> gives you +10, +30 or +60 minutes.
          </li>
          <li>
            <b>Skip</b> passes on it for today, on purpose.
          </li>
          <li>
            <b>Move to tomorrow</b> does what it says.
          </li>
        </ul>
        <p>
          When the block's done, mark it <b>Done</b>. That's how your week shows whether you stuck to the plan. Keep the L4UNCH P4GE tab
          open (it can sit in the background) so the pop-up can reach you.
        </p>
      </section>

      <section>
        <h2>4 · Your first week</h2>
        <ul>
          <li>
            <b>Aim for one timed launch a day.</b> That's the whole test. Everything else is optional.
          </li>
          <li>
            <b>Tasks:</b> pick up to three key tasks and see what's due today.
          </li>
          <li>
            <b>Missed a few days?</b> Use <b>Bounce back</b> beside the time at the top. It moves what you missed back into open time in one go.
          </li>
        </ul>
      </section>

      <section>
        <h2>5 · Tell me what's confusing</h2>
        <ul>
          <li>
            <b>Feedback flag:</b> on the right edge of the screen (a corner button on phones). Use it any time something confuses you,
            breaks, or gives you an idea.
          </li>
          <li>
            <b>Day 7:</b> five short questions show up in the app.
          </li>
          <li>
            <b>Day 14:</b> one last question.
          </li>
        </ul>
        <p>There are no wrong answers. If something lost you, that's on the app, not on you.</p>
        <p>
          <b>Stuck and can't get past it?</b> Email <a href="mailto:hello@l4unchp4ge.com">hello@l4unchp4ge.com</a> and say which step you were on.
        </p>
      </section>

      <footer className="guide-foot">Thanks for testing. Dan, STARDVST</footer>
    </main>
  );
}
