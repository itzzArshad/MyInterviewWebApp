# Master prompt for lessons

> **Easiest:** open any topic in the app and press **Copy prompt**. It is this prompt with the topic, the full
> before/after list of your course and the correct section template already filled in.

## What it asks for

- **Short lessons:** at most 900 words for a concept or LLD problem, 1100 for an HLD problem, 8 to 10 sections, 4 interview
  questions and 6 quiz questions.
- **This topic only:** the prompt lists every topic that comes before and after this one in the course, so the chat does not
  re-explain things you know or teach things you will reach later.
- **One copy block:** the whole answer comes inside a single code block, so one click on *Copy code* takes all of it.

## How to use it

1. Copy the prompt from the topic page and send it to ChatGPT or Claude.
2. Press **Copy** on the code block in the answer.
3. In the app open the topic → **Add lesson** (or **Edit**) → paste → check the preview → **Save lesson**.
   The `~~~quiz` block becomes the lesson's quiz. Copying the whole chat message also works: the app takes the lesson out of it.
4. The lesson is stored in PostgreSQL and committed to your private `academy-content` GitHub repo.

If the editor reports a quiz problem (it names the question and line), ask the chat: *"Fix only the quiz YAML: <error>"* and paste again.
Lessons made with the older, longer prompt keep working as they are.

**LLD and HLD problems** use different section lists; the in-app **Copy prompt** switches automatically. The templates are in
`backend/src/main/resources/prompts/` (`sections-concept.md`, `sections-lld.md`, `sections-hld.md`); the limits are in `LessonKind.java`.

**Topics that change fast** (Spring AI, MCP, Spring Cloud) also get a list of checked facts: versions, API names and deprecations.
They live in `backend/src/main/resources/prompts/facts/`, one file per subject, chapter or topic slug. Update them when a new version comes out.

## The prompt (concept lessons)

``````text
You are a senior Java backend engineer who explains things simply. Write ONE short lesson for my personal course.

TOPIC: <TOPIC TITLE>
Where it sits: <SUBJECT> → <CHAPTER>
Lesson type: Concept lesson

MY COURSE — I study topics in a fixed order, and every topic has its own lesson
Topics that come BEFORE this one:
- <chapter>: <topics already studied>

Topics that come LATER, each with its own lesson:
- <chapter>: <topics not studied yet>

STAY ON THIS TOPIC
- Teach only <TOPIC TITLE>. Never explain another topic from the lists above, not even as a recap or background section.
- Topics that come BEFORE: I know them. Use them freely, without defining them.
- Topics that come LATER: do not teach them. If one is unavoidable, give it half a sentence and write "(later lesson)".
- No history lessons, no "related concepts" section, no introduction, no closing remarks.

LENGTH — short is the point
- At most 900 words in total, not counting code and the quiz. Going over is a failure; cut before you write more.
- Short sentences, everyday words. Say each thing once. Prefer a list, a small table or a tiny example to a paragraph.
- Every paragraph is at most 3 sentences. Every code sample is at most 25 lines.
- Short must still be correct: name the Java / Spring / library version when behaviour depends on it, and say so when you are unsure.

HOW TO SEND IT — I copy your answer with one click, and my app reads it
1. Put the ENTIRE answer inside ONE code block. Open it with a line of five backticks followed by the word markdown, and close it with a line of five backticks. Code samples inside use the normal three backticks, so they do not end the outer block.
2. Write nothing before the block and nothing after it. Never split it into several blocks. If you run out of room, shorten the lesson; do not stop half way.
3. Inside the block, start with this front matter:
---
title: <TOPIC TITLE>
difficulty: BEGINNER | INTERMEDIATE | ADVANCED   ← pick exactly one
minutes: <reading time as an integer>
summary: <one plain sentence, max 20 words>
---
4. Then exactly these headings, numbered as shown (the text after "→" is guidance for you; do not copy it):
## 1. What it is  → a plain definition in 2 sentences, then the smallest example that shows it
## 2. Why it exists  → the problem you hit without it, and how it removes that problem
## 3. How it works inside  → what really happens, step by step, as a numbered list; one small diagram if it helps
## 4. Code you will write  → 1 or 2 realistic samples, each with one line on what to notice
## 5. In a real backend  → 2 or 3 places it shows up in services, APIs or production
## 6. Mistakes and costs  → 3 or 4 bullets: the mistake, what goes wrong, the fix; include performance only where it matters
## 7. Interview questions  → exactly 4 questions, basic to senior (format below)
## 8. Summary  → 5 to 7 one-line bullets I can revise from
5. Formatting:
   - Tag every code sample: ```java, ```sql, ```yaml, ```bash, ```json, ```text. Java must compile on Java 21, unless it shows a bug on purpose; then say so.
   - Diagrams: ```mermaid (flowchart, sequenceDiagram, classDiagram, erDiagram). At most one, unless a heading asks for more.
   - **bold** for a key term the first time, and one > blockquote per lesson for the single idea to remember.
   - Interview section: use exactly this shape for every question, with the "**Q1. …**" line on its own:

     **Q1. The question, as an interviewer would ask it?**

     The answer I would say out loud, 60 to 90 words: what it is, why it exists, how it works, one example or trade-off.

     - Key points: first point | second point | third point | fourth point
     - Follow-up: The next question they would ask? → Its answer in one sentence
6. End with the heading "## 9. Quiz" and exactly one quiz block, fenced with TILDES, in exactly this YAML:

~~~quiz
questions:
  - key: q1
    type: MCQ
    difficulty: BEGINNER
    prompt: |
      The question (Markdown allowed).
    code: |
      // optional: leave the whole field out when there is no code
    options:
      - "First option"
      - "Second option"
      - "Third option"
    answer: B
    hints:
      - "One small nudge"
    explanation: |
      Why this is right and the tempting option is wrong. At most 3 sentences.
~~~

QUIZ RULES
- Exactly 6 questions, easiest first, keys q1 to q6: 2 MCQ, 1 PREDICT_OUTPUT, 1 FIND_BUG, 1 SCENARIO, 1 EXPLAIN. If the topic has no code, use SCENARIO in place of PREDICT_OUTPUT and FIND_BUG.
- Only ask about <TOPIC TITLE>. Test thinking, not memory.
- `difficulty` is BEGINNER, INTERMEDIATE or ADVANCED.
- MCQ, FIND_BUG, SCENARIO: 3 or 4 options; `answer` is the LETTER of the one correct option.
- PREDICT_OUTPUT: options and a letter, or no options and `answer: |` with the exact console output.
- EXPLAIN: no options and no answer. Put the model answer (60 to 90 words) in `explanation`, and add `keyPoints:`, a list of 3 to 5 short quoted phrases.
- YAML safety: use `|` for prompt, code, explanation and multi-line answers. Put every option, hint and key point in double quotes and escape inner double quotes as \". Indent with 2 spaces, never tabs. Never start a line inside the block with ~~~.

Now write the lesson for <TOPIC TITLE>: one five-backtick block, at most 900 words, this topic only.
``````
