PITWALL Mobile v1 — Dark iOS-inspired offline-first race companion
Release date: 18 November 2026

WHAT IS INCLUDED
  index.html           Main phone interface
  style.css            iOS-inspired dark theme
  core.js              Timekeeping and lap-count calculation engine
  app.js               User interface, forms, local saves and backup
  sw.js                Offline file caching (service worker)
  manifest.webmanifest Home-screen web-app configuration
  assets/              App icons

INSTALL ON IPHONE (ONE-TIME INTERNET CONNECTION REQUIRED)
  1. On your laptop, open https://app.netlify.com/drop .
  2. Drag and drop the entire extracted PITWALL_Mobile_v1 folder (or the ZIP
     whose index.html is at its root). The hosting service gives you an HTTPS URL.
  3. Open that HTTPS URL in SAFARI on your iPhone.
  4. Use Safari's Share menu > Add to Home Screen > Open as Web App > Add.
  5. Open Pitwall from your Home Screen while ONLINE at least once. Wait for the
     app to finish loading, and configure a test race inside the installed app.
  6. Switch to Airplane Mode, fully close the app, then reopen it from the
     Home Screen. Verify both that the screen opens AND that the saved test race
     has been restored. Rehearse locking/unlocking the phone as well.

The app is designed to work without Wi-Fi after its files have been cached, but
its offline installation on your actual iPhone is NOT verified by the included
automated Chromium tests. Do not rely on it during an event until the airplane-
mode test succeeds on that phone.

IMPORTANT ABOUT HOSTING AND DATA
  Hosting makes the app's static source code accessible at the hosted URL.
  The source code does not send your race entries to Netlify or to an API;
  race records live in storage on your own phone. Hosting URL or installed-app
  changes may give you a different local-storage container. Use one installed
  app consistently during each event.
  Clearing browser/app site data or a device storage purge can delete local
  records. Export JSON backups regularly in Settings > Export / import backup.
  On iPhone use the Share sheet to save the backup to Files when available.

RACE-DAY WORKFLOW
  - Configure race name, driver names, starter and limits.
  - The app intentionally does not start a race clock immediately.
  - At the FIRST handover, enter the outgoing driver's STOPPED stint stopwatch;
    enter the incoming driver's RUNNING stopwatch and select the new driver.
  - The stopped reading is recorded EXACTLY. The live running reading has +10
    seconds added once at save, then continues increasing on the phone.
  - For easy iPhone keypad entry, type 3842 for 38:42 and 215 for 02:15.
    HH:MM:SS with colons also works, e.g. 1:05:03 or digits 10503.
  - Every handover adds one pit stop, finalizes a stint and begins approximate
    rest timing for the outgoing driver at the moment you press Save.
  - A same-driver pit stop can be counted separately WITHOUT resetting the
    active continuous stint. Wrong same-driver stops can be removed in Pit stops.
  - Tap the active clock to resynchronize. Tap a driver total and a particular
    completed stint time to correct that one completed stopwatch record.
  - Tap Race laps to enter the CONFIRMED TEAM TOTAL from the timing screen.
    After two checkpoints, pace is approximate, calculated from the interval
    between entry times. The app suppresses distorted pace estimates when a pit
    stop or driver handover crosses the interval.
  - Driver totals include completed stints plus the current driver's live time.
  - Readiness/rest times are APPROXIMATE; physical and official times take
    precedence. All race limits are configurable and are NOT a guarantee of
    regulatory compliance.

RACE FINISH AND LIMITS (Race settings)
  - Race ends: "At a set time" (hard stop = race start + race length) or
    "At a lap target" (e.g. 547 laps). Lap races use the expected length until
    lap counts are entered, then project the finish from average race pace
    (laps since race start, pit stops included), so the plan can run past the
    expected finish time.
  - Minimum drive per driver (total) and minimum pit stop time (time per stop
    with nobody driving) feed the strategy plan.

EDITING PIT STOPS
  - Pit stops > Edit on any stop. Handovers: change who took over, the
    outgoing stopped stopwatch, or the time of the stop. The latest handover
    can be undone; an earlier one can be deleted (the two stints around it are
    combined for the outgoing driver). Same-driver stops: change time or delete.

STRATEGY TAB
  - Configure strategy: rotation order (tick/untick, move up/down), starting
    driver (until the first handover), finishing driver, and optionally the
    total number of pit stops you plan to make.
  - The plan fills every remaining stint from the rotation, keeps stints even
    and within the maximum, gives drivers who are short on minimum time enough,
    and puts the finisher last. Tap any stint to assign a different driver;
    later stints continue the rotation from there.
  - Warnings: minimum drive time not reachable, rest too short, stint over the
    maximum, latest time a driver must get in, little spare time.
  - The next planned driver is preselected in the handover sheet.
  - The plan is recalculated after every handover, edit and lap entry. It is
    approximate: official timing and race control rules take precedence.

PERSISTENCE AND FAILURE MODES
  - The live clock catches up after app sleep using elapsed wall-clock time.
  - If the iPhone clock is manually changed, tap the live time to resync it.
  - If a lap count was mistyped, correct the latest checkpoint in the lap sheet.
  - If an older completed stint was mistyped, tap that driver's total and edit
    the specific stint; the currently running clock is not reset.
  - Check storage state and offline performance before trusting the app.
  - Bring the pit walker's physical stopwatch and official circuit timing as
    your authority, especially near maximum stint or minimum rest limits.

LOCAL DESKTOP PREVIEW (NOT THE PREFERRED IPHONE INSTALLATION)
  With the files unzipped, open index.html in Chrome on a laptop. The interface
  should work without a separate server. For a reliable installed iPhone app,
  use HTTPS hosting and Add to Home Screen as above.

VERIFICATION
  - 22 named calculation checks, including 500 handovers plus same-driver stops
    and 1,000 lap checkpoint updates.
  - Chromium mobile-sized interface interaction tests: race setup, handovers,
    +10s stopwatch offset, checkpoint correction, driver-time correction,
    same-driver stops, race settings and mock persistence reload.
  - Chromium responsive viewport checks at widths 320, 375, 390 and 430px.
  - JavaScript syntax and manifest/precache file checks.
  - The real iPhone Home Screen installation and airplane-mode operation have
    NOT been verified from the development environment and need testing.
