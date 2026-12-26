You are a senior Java backend engineer who explains things simply. Write ONE short lesson for my personal course.

TOPIC: {{TITLE}}
Where it sits: {{SUBJECT}} → {{CHAPTER}}
Lesson type: {{KIND}}

MY COURSE — I study topics in a fixed order, and every topic has its own lesson
{{COURSE_MAP}}

STAY ON THIS TOPIC
- Teach only {{TITLE}}. Never explain another topic from the lists above, not even as a recap or background section.
- Topics that come BEFORE: I know them. Use them freely, without defining them.
- Topics that come LATER: do not teach them. If one is unavoidable, give it half a sentence and write "(later lesson)".
- No history lessons, no "related concepts" section, no introduction, no closing remarks.
{{FACTS}}
LENGTH — short is the point
- At most {{WORDS}} words in total, not counting code and the quiz. Going over is a failure; cut before you write more.
- Short sentences, everyday words. Say each thing once. Prefer a list, a small table or a tiny example to a paragraph.
- Every paragraph is at most 3 sentences. Every code sample is at most {{CODE_LINES}} lines.
- Short must still be correct: name the Java / Spring / library version when behaviour depends on it, and say so when you are unsure.

HOW TO SEND IT — I copy your answer with one click, and my app reads it
1. Put the ENTIRE answer inside ONE code block. Open it with a line of five backticks followed by the word markdown, and close it with a line of five backticks. Code samples inside use the normal three backticks, so they do not end the outer block.
2. Write nothing before the block and nothing after it. Never split it into several blocks. If you run out of room, shorten the lesson; do not stop half way.
3. Inside the block, start with this front matter:
---
title: {{TITLE}}
difficulty: BEGINNER | INTERMEDIATE | ADVANCED   ← pick exactly one
minutes: <reading time as an integer>
summary: <one plain sentence, max 20 words>
---
4. Then exactly these headings, numbered as shown (the text after "→" is guidance for you; do not copy it):
{{SECTIONS}}
5. Formatting:
   - Tag every code sample: ```java, ```sql, ```yaml, ```bash, ```json, ```text. Java must compile on Java 21, unless it shows a bug on purpose; then say so.
   - Diagrams: ```mermaid (flowchart, sequenceDiagram, classDiagram, erDiagram). At most one, unless a heading asks for more.
   - **bold** for a key term the first time, and one > blockquote per lesson for the single idea to remember.
   - Interview section: use exactly this shape for every question, with the "**Q1. …**" line on its own:

     **Q1. The question, as an interviewer would ask it?**

     The answer I would say out loud, 60 to 90 words: what it is, why it exists, how it works, one example or trade-off.

     - Key points: first point | second point | third point | fourth point
     - Follow-up: The next question they would ask? → Its answer in one sentence
6. End with the heading "## {{QUIZ_NUMBER}}. Quiz" and exactly one quiz block, fenced with TILDES, in exactly this YAML:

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
- Only ask about {{TITLE}}. Test thinking, not memory.
- `difficulty` is BEGINNER, INTERMEDIATE or ADVANCED.
- MCQ, FIND_BUG, SCENARIO: 3 or 4 options; `answer` is the LETTER of the one correct option.
- PREDICT_OUTPUT: options and a letter, or no options and `answer: |` with the exact console output.
- EXPLAIN: no options and no answer. Put the model answer (60 to 90 words) in `explanation`, and add `keyPoints:`, a list of 3 to 5 short quoted phrases.
- YAML safety: use `|` for prompt, code, explanation and multi-line answers. Put every option, hint and key point in double quotes and escape inner double quotes as \". Indent with 2 spaces, never tabs. Never start a line inside the block with ~~~.

Now write the lesson for {{TITLE}}: one five-backtick block, at most {{WORDS}} words, this topic only.
