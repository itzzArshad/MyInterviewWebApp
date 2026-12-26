package com.academy.lesson;

/** Which section template and size limits a topic follows (decided by its chapter). */
public enum LessonKind {
    CONCEPT("Concept lesson", "prompts/sections-concept.md", 8, 900, 25),
    LLD_PROBLEM("Low-level design problem", "prompts/sections-lld.md", 10, 900, 120),
    HLD_PROBLEM("High-level design problem", "prompts/sections-hld.md", 10, 1100, 25);

    private final String label;
    private final String sectionsResource;
    private final int sections;
    private final int maxWords;
    private final int maxCodeLines;

    LessonKind(String label, String sectionsResource, int sections, int maxWords, int maxCodeLines) {
        this.label = label;
        this.sectionsResource = sectionsResource;
        this.sections = sections;
        this.maxWords = maxWords;
        this.maxCodeLines = maxCodeLines;
    }

    public String label() {
        return label;
    }

    public String sectionsResource() {
        return sectionsResource;
    }

    /** Numbered sections before the quiz. */
    public int sections() {
        return sections;
    }

    public int maxWords() {
        return maxWords;
    }

    public int maxCodeLines() {
        return maxCodeLines;
    }

    public static LessonKind forChapter(String chapterSlug) {
        return switch (chapterSlug) {
            case "lld-problems" -> LLD_PROBLEM;
            case "hld-problems", "ai-design-problems" -> HLD_PROBLEM;
            default -> CONCEPT;
        };
    }
}
