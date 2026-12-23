# Daily lessons

A Claude cloud scheduled task writes the next lessons every day, with the laptop off.

1. It clones this repo and the private content repo, and asks `backend/lesson-desk.sh next` for the next topics without a lesson.
2. It writes each lesson from `lesson-desk.sh prompt <slug>` (the same prompt as **Copy prompt** in the app).
3. `lesson-desk.sh check` must pass before a lesson is committed to `main` of the content repo.
4. `NewLessonImporter` adds new files when the app is opened (at most every 30 minutes). It only fills topics that have no lesson.

Change the number of lessons, the time or the model at <https://claude.ai/code/routines>. It uses the normal Claude plan limits.
