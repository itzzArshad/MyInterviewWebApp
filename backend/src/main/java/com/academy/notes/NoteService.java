package com.academy.notes;

import com.academy.curriculum.Concept;
import com.academy.curriculum.ConceptRepository;
import com.academy.github.GitHubContentClient;
import com.academy.github.GitHubContentClient.GitHubException;
import com.academy.lesson.LessonDtos.BulkResult;
import com.academy.lesson.LessonDtos.SyncView;
import com.academy.notes.NoteDtos.*;
import com.academy.notes.NoteParser.ParsedNote;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.io.ResourceLoader;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.server.ResponseStatusException;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

import static org.springframework.http.HttpStatus.*;

/**
 * Personal notes on any topic: paste → parse → store (database + GitHub {@code notes/<folders>/<slug>.md}),
 * organised in nested folders with tags, pins and favourites, optionally linked to a curriculum topic.
 */
@Service
public class NoteService {

    private static final Logger log = LoggerFactory.getLogger(NoteService.class);
    static final String GITHUB_ROOT = "notes/";

    private final NoteRepository notes;
    private final NoteFolderRepository folders;
    private final ConceptRepository concepts;
    private final NoteParser parser;
    private final GitHubContentClient github;
    private final ResourceLoader resources;
    private final ObjectMapper json;

    public NoteService(NoteRepository notes, NoteFolderRepository folders, ConceptRepository concepts, NoteParser parser,
                       GitHubContentClient github, ResourceLoader resources, ObjectMapper json) {
        this.notes = notes;
        this.folders = folders;
        this.concepts = concepts;
        this.parser = parser;
        this.github = github;
        this.resources = resources;
        this.json = json;
    }

    // ================================================================ reading

    @Transactional(readOnly = true)
    public Tree tree(Long userId) {
        List<Note> all = notes.findByUserId(userId);
        Map<Long, Long> counts = all.stream().filter(n -> n.getFolderId() != null)
                .collect(Collectors.groupingBy(Note::getFolderId, Collectors.counting()));
        List<FolderView> fv = folders.findByUserIdOrderBySortOrderAscNameAsc(userId).stream()
                .map(f -> new FolderView(f.getId(), f.getParentId(), f.getName(), counts.getOrDefault(f.getId(), 0L).intValue()))
                .toList();
        Map<String, Integer> tagCounts = new TreeMap<>();
        all.forEach(n -> n.tagList().forEach(t -> tagCounts.merge(t, 1, Integer::sum)));
        return new Tree(fv, tagCounts.entrySet().stream().map(e -> new TagCount(e.getKey(), e.getValue())).toList(), all.size(),
                (int) all.stream().filter(Note::isPinned).count(), (int) all.stream().filter(Note::isFavorite).count(),
                (int) all.stream().filter(n -> n.getFolderId() == null).count());
    }

    /**
     * @param filter all | pinned | favorites | unfiled
     * @param folderId notes directly in this folder (ignored when null)
     */
    @Transactional(readOnly = true)
    public List<NoteSummary> list(Long userId, Long folderId, String filter, String tag, String q, String conceptSlug) {
        Map<Long, NoteFolder> fmap = folderMap(userId);
        Map<Long, Concept> cmap = conceptMap();
        Long conceptId = conceptSlug == null || conceptSlug.isBlank() ? null
                : concepts.findBySlug(conceptSlug).map(Concept::getId).orElse(-1L);
        String query = q == null ? null : q.strip().toLowerCase(Locale.ROOT);

        return notes.findByUserId(userId).stream()
                .filter(n -> folderId == null || folderId.equals(n.getFolderId()))
                .filter(n -> filter == null || switch (filter) {
                    case "pinned" -> n.isPinned();
                    case "favorites" -> n.isFavorite();
                    case "unfiled" -> n.getFolderId() == null;
                    default -> true;
                })
                .filter(n -> tag == null || tag.isBlank() || n.tagList().contains(tag))
                .filter(n -> conceptId == null || conceptId.equals(n.getConceptId()))
                .filter(n -> query == null || query.isEmpty() || matches(n, query))
                .sorted(Comparator.comparing(Note::isPinned).reversed().thenComparing(Note::getUpdatedAt, Comparator.reverseOrder()))
                .map(n -> {
                    Concept c = n.getConceptId() == null ? null : cmap.get(n.getConceptId());
                    return new NoteSummary(n.getId(), n.getTitle(), n.getSummary(), n.tagList(), n.getFolderId(),
                            pathOf(n.getFolderId(), fmap).stream().map(FolderRef::name).collect(Collectors.joining(" / ")),
                            n.isPinned(), n.isFavorite(), n.getUpdatedAt(), c == null ? null : c.getSlug(), c == null ? null : c.getTitle());
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public NoteDetail get(Long userId, Long id) {
        return detail(require(userId, id), folderMap(userId));
    }

    public Preview preview(String markdown) {
        ParsedNote p = parser.parse(markdown);
        return new Preview(p.valid(), p.title(), p.summary(), p.tags(), p.sections(), p.body(), p.errors(), p.warnings());
    }

    public PromptTemplate promptTemplate() {
        try (var in = resources.getResource("classpath:prompts/note-prompt.md").getInputStream()) {
            return new PromptTemplate(new String(in.readAllBytes(), StandardCharsets.UTF_8));
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
    }

    // ================================================================ writing

    @Transactional
    public NoteDetail create(Long userId, CreateRequest req) {
        ParsedNote p = requireValid(req.markdown());
        Note n = new Note(userId, uniqueSlug(userId, p.title()));
        apply(n, p);
        if (req.tags() != null) n.setTags(NoteParser.normaliseTags(req.tags()));
        if (req.folderId() != null) n.setFolderId(requireFolder(userId, req.folderId()).getId());
        n.setConceptId(conceptIdOrNull(req.conceptSlug()));
        n = notes.save(n);
        Map<Long, NoteFolder> fmap = folderMap(userId);
        push(n, fmap, "Add note: " + n.getTitle());
        return detail(n, fmap);
    }

    @Transactional
    public NoteDetail update(Long userId, Long id, UpdateRequest req) {
        Note n = require(userId, id);
        boolean content = false;
        if (req.markdown() != null) {
            apply(n, requireValid(req.markdown()));
            content = true;
        }
        if (req.tags() != null) {
            n.setTags(NoteParser.normaliseTags(req.tags()));
            content = true;
        }
        if (req.conceptSlug() != null) {
            n.setConceptId(req.conceptSlug().isBlank() ? null : conceptIdOrNull(req.conceptSlug()));
            content = true;
        }
        if (req.pinned() != null) n.setPinned(req.pinned());
        if (req.favorite() != null) n.setFavorite(req.favorite());
        Map<Long, NoteFolder> fmap = folderMap(userId);
        if (content) {
            n.touch();
            push(n, fmap, "Update note: " + n.getTitle());
        }
        return detail(n, fmap);
    }

    @Transactional
    public NoteDetail move(Long userId, Long id, Long folderId) {
        Note n = require(userId, id);
        n.setFolderId(folderId == null ? null : requireFolder(userId, folderId).getId());
        Map<Long, NoteFolder> fmap = folderMap(userId);
        push(n, fmap, "Move note: " + n.getTitle());
        return detail(n, fmap);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        Note n = require(userId, id);
        String path = n.getGithubPath();
        notes.delete(n);
        if (github.enabled() && path != null) {
            try {
                github.delete(path, "Delete note: " + n.getTitle());
            } catch (GitHubException e) {
                log.warn("Note deleted locally but not on GitHub: {}", e.getMessage());
            }
        }
    }

    @Transactional
    public SyncView sync(Long userId, Long id) {
        if (!github.enabled()) throw new ResponseStatusException(CONFLICT, "GitHub sync is not configured.");
        Note n = require(userId, id);
        push(n, folderMap(userId), "Sync note: " + n.getTitle());
        return syncView(n);
    }

    // ================================================================ folders

    @Transactional
    public FolderView createFolder(Long userId, FolderCreate req) {
        Long parent = req.parentId() == null ? null : requireFolder(userId, req.parentId()).getId();
        NoteFolder f = folders.save(new NoteFolder(userId, parent, req.name().strip()));
        return new FolderView(f.getId(), f.getParentId(), f.getName(), 0);
    }

    @Transactional
    public void renameFolder(Long userId, Long id, String name) {
        NoteFolder f = requireFolder(userId, id);
        f.setName(name.strip());
        repushSubtree(userId, id, "Rename folder: " + f.getName());
    }

    @Transactional
    public void moveFolder(Long userId, Long id, Long parentId) {
        NoteFolder f = requireFolder(userId, id);
        if (parentId != null) {
            requireFolder(userId, parentId);
            Map<Long, NoteFolder> fmap = folderMap(userId);
            for (Long p = parentId; p != null; p = fmap.get(p).getParentId()) {
                if (p.equals(id)) throw new ResponseStatusException(BAD_REQUEST, "A folder cannot be moved inside itself.");
            }
        }
        f.setParentId(parentId);
        repushSubtree(userId, id, "Move folder: " + f.getName());
    }

    /** Deleting a folder never deletes notes: its notes and sub-folders move up to its parent. */
    @Transactional
    public void deleteFolder(Long userId, Long id) {
        NoteFolder f = requireFolder(userId, id);
        Long parent = f.getParentId();
        folders.findByUserIdAndParentId(userId, id).forEach(child -> child.setParentId(parent));
        List<Note> affected = notes.findByUserIdAndFolderId(userId, id);
        affected.forEach(n -> n.setFolderId(parent));
        folders.flush();
        folders.delete(f);
        Map<Long, NoteFolder> fmap = folderMap(userId);
        affected.forEach(n -> push(n, fmap, "Move note: " + n.getTitle()));
        repushSubtreeOfParent(userId, parent, fmap);
    }

    private void repushSubtreeOfParent(Long userId, Long parent, Map<Long, NoteFolder> fmap) {
        // Sub-folders that moved up change their notes' paths too.
        for (Note n : notes.findByUserId(userId)) {
            if (n.getFolderId() != null && n.getGithubPath() != null && !n.getGithubPath().equals(pathFor(n, fmap))) {
                push(n, fmap, "Move note: " + n.getTitle());
            }
        }
    }

    private void repushSubtree(Long userId, Long folderId, String message) {
        folders.flush();
        Map<Long, NoteFolder> fmap = folderMap(userId);
        Set<Long> subtree = new HashSet<>();
        subtree.add(folderId);
        boolean grew = true;
        while (grew) {
            grew = false;
            for (NoteFolder f : fmap.values()) {
                if (f.getParentId() != null && subtree.contains(f.getParentId()) && subtree.add(f.getId())) grew = true;
            }
        }
        notes.findByUserId(userId).stream().filter(n -> n.getFolderId() != null && subtree.contains(n.getFolderId()))
                .forEach(n -> push(n, fmap, message));
    }

    // ================================================================ GitHub backup / restore

    @Transactional
    public BulkResult pushAll(Long userId) {
        Map<Long, NoteFolder> fmap = folderMap(userId);
        int ok = 0, failed = 0;
        List<String> messages = new ArrayList<>();
        for (Note n : notes.findByUserId(userId)) {
            boolean upToDate = n.getGithubError() == null && n.getGithubSyncedAt() != null
                    && pathFor(n, fmap).equals(n.getGithubPath()) && !n.getGithubSyncedAt().isBefore(n.getUpdatedAt());
            if (upToDate || push(n, fmap, "Backup note: " + n.getTitle())) ok++;
            else {
                failed++;
                messages.add("note '" + n.getTitle() + "': " + n.getGithubError());
            }
        }
        return new BulkResult(ok, failed, messages);
    }

    /** Re-imports notes/**.md: folders are recreated from the path, notes matched by file name (slug). */
    @Transactional
    public BulkResult pullAll(Long userId) {
        int ok = 0, failed = 0;
        List<String> messages = new ArrayList<>();
        for (var f : github.listFiles(".md").entrySet()) {
            String path = f.getKey();
            if (!path.startsWith(GITHUB_ROOT)) continue;
            String[] parts = path.substring(GITHUB_ROOT.length()).split("/");
            String slug = parts[parts.length - 1].replaceFirst("\\.md$", "");
            ParsedNote p = parser.parse(github.read(path));
            if (!p.valid()) {
                failed++;
                messages.add(path + ": " + String.join("; ", p.errors()));
                continue;
            }
            Long folderId = ensureFolderPath(userId, Arrays.copyOf(parts, parts.length - 1));
            Note n = notes.findByUserIdAndSlug(userId, slug).orElseGet(() -> new Note(userId, slug));
            apply(n, p);
            n.setFolderId(folderId);
            n = notes.save(n);
            n.markSynced(path, f.getValue());
            ok++;
        }
        return new BulkResult(ok, failed, messages);
    }

    private Long ensureFolderPath(Long userId, String[] segments) {
        Long parent = null;
        for (String seg : segments) {
            Long p = parent;
            Optional<NoteFolder> existing = folders.findByUserIdOrderBySortOrderAscNameAsc(userId).stream()
                    .filter(f -> Objects.equals(f.getParentId(), p) && slugify(f.getName()).equals(seg)).findFirst();
            parent = existing.map(NoteFolder::getId).orElseGet(() -> {
                String name = seg.replace('-', ' ');
                name = name.isEmpty() ? seg : Character.toUpperCase(name.charAt(0)) + name.substring(1);
                return folders.save(new NoteFolder(userId, p, name)).getId();
            });
        }
        return parent;
    }

    /** @return true if pushed (or GitHub is off) */
    private boolean push(Note n, Map<Long, NoteFolder> fmap, String message) {
        if (!github.enabled()) return true;
        String path = pathFor(n, fmap);
        try {
            if (n.getGithubPath() != null && !n.getGithubPath().equals(path)) {
                github.delete(n.getGithubPath(), "Move note: " + n.getTitle());
                n.clearGithub();
            }
            n.markSynced(path, github.put(path, fileContent(n), message, n.getGithubSha()));
            return true;
        } catch (GitHubException | IllegalArgumentException e) {
            log.warn("GitHub sync failed for note '{}': {}", n.getSlug(), e.getMessage());
            n.markSyncFailed(e.getMessage());
            return false;
        }
    }

    /** The file stored on GitHub: front matter regenerated from the note's current metadata, then the body. */
    String fileContent(Note n) {
        StringBuilder sb = new StringBuilder("---\n");
        sb.append("title: ").append(q(n.getTitle())).append('\n');
        if (n.getSummary() != null) sb.append("summary: ").append(q(n.getSummary())).append('\n');
        if (!n.tagList().isEmpty()) sb.append("tags: ").append(q(n.tagList())).append('\n');
        if (n.getConceptId() != null) concepts.findById(n.getConceptId()).ifPresent(c -> sb.append("topic: ").append(c.getSlug()).append('\n'));
        return sb.append("---\n\n").append(n.getBodyMd()).append('\n').toString();
    }

    String pathFor(Note n, Map<Long, NoteFolder> fmap) {
        StringBuilder sb = new StringBuilder(GITHUB_ROOT);
        for (FolderRef f : pathOf(n.getFolderId(), fmap)) {
            String s = slugify(f.name());
            sb.append(s.isEmpty() ? "folder-" + f.id() : s).append('/');
        }
        return sb.append(n.getSlug()).append(".md").toString();
    }

    // ================================================================ helpers

    private void apply(Note n, ParsedNote p) {
        n.setTitle(p.title().length() > 200 ? p.title().substring(0, 200) : p.title());
        n.setSummary(p.summary() == null ? null : p.summary().length() > 1000 ? p.summary().substring(0, 1000) : p.summary());
        n.setTags(p.tags());
        n.setBodyMd(p.body());
        n.setSourceMd(p.source());
        n.touch();
    }

    private ParsedNote requireValid(String markdown) {
        ParsedNote p = parser.parse(markdown);
        if (!p.valid()) {
            ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_ENTITY, "The note has problems. Fix them and save again.");
            pd.setProperty("errors", p.errors());
            pd.setProperty("warnings", p.warnings());
            throw new ErrorResponseException(HttpStatus.UNPROCESSABLE_ENTITY, pd, null);
        }
        return p;
    }

    private NoteDetail detail(Note n, Map<Long, NoteFolder> fmap) {
        Concept c = n.getConceptId() == null ? null : concepts.findById(n.getConceptId()).orElse(null);
        return new NoteDetail(n.getId(), n.getSlug(), n.getTitle(), n.getSummary(), n.tagList(), n.getFolderId(),
                pathOf(n.getFolderId(), fmap), n.isPinned(), n.isFavorite(), n.getCreatedAt(), n.getUpdatedAt(),
                c == null ? null : c.getSlug(), c == null ? null : c.getTitle(), n.getBodyMd(), n.getSourceMd(), syncView(n));
    }

    SyncView syncView(Note n) {
        if (!github.enabled()) return new SyncView("DISABLED", null, null, null, null);
        String url = n.getGithubPath() == null ? null : github.properties().webUrl(n.getGithubPath());
        if (n.getGithubError() != null) return new SyncView("FAILED", n.getGithubPath(), url, n.getGithubSyncedAt(), n.getGithubError());
        boolean upToDate = n.getGithubSyncedAt() != null && !n.getGithubSyncedAt().isBefore(n.getUpdatedAt());
        return new SyncView(upToDate ? "SYNCED" : "NOT_SYNCED", n.getGithubPath(), url, n.getGithubSyncedAt(), null);
    }

    private static List<FolderRef> pathOf(Long folderId, Map<Long, NoteFolder> fmap) {
        LinkedList<FolderRef> path = new LinkedList<>();
        Set<Long> seen = new HashSet<>();
        for (Long id = folderId; id != null && fmap.containsKey(id) && seen.add(id); id = fmap.get(id).getParentId()) {
            path.addFirst(new FolderRef(id, fmap.get(id).getName()));
        }
        return path;
    }

    private static boolean matches(Note n, String q) {
        return n.getTitle().toLowerCase(Locale.ROOT).contains(q)
                || (n.getSummary() != null && n.getSummary().toLowerCase(Locale.ROOT).contains(q))
                || n.tagList().contains(q)
                || n.getBodyMd().toLowerCase(Locale.ROOT).contains(q);
    }

    private Map<Long, NoteFolder> folderMap(Long userId) {
        return folders.findByUserIdOrderBySortOrderAscNameAsc(userId).stream()
                .collect(Collectors.toMap(NoteFolder::getId, Function.identity()));
    }

    private Map<Long, Concept> conceptMap() {
        return concepts.findAll().stream().collect(Collectors.toMap(Concept::getId, Function.identity()));
    }

    private Note require(Long userId, Long id) {
        return notes.findByIdAndUserId(id, userId).orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Note not found"));
    }

    private NoteFolder requireFolder(Long userId, Long id) {
        return folders.findByIdAndUserId(id, userId).orElseThrow(() -> new ResponseStatusException(NOT_FOUND, "Folder not found"));
    }

    private Long conceptIdOrNull(String slug) {
        if (slug == null || slug.isBlank()) return null;
        return concepts.findBySlug(slug).filter(c -> c.getStatus() != Concept.Status.ARCHIVED).map(Concept::getId)
                .orElseThrow(() -> new ResponseStatusException(BAD_REQUEST, "Unknown topic: " + slug));
    }

    private String uniqueSlug(Long userId, String title) {
        String base = slugify(title);
        if (base.isEmpty()) base = "note";
        String slug = base;
        for (int i = 2; notes.existsByUserIdAndSlug(userId, slug); i++) slug = base + "-" + i;
        return slug;
    }

    static String slugify(String s) {
        String ascii = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        String slug = ascii.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-+|-+$", "");
        return slug.length() > 80 ? slug.substring(0, 80).replaceAll("-+$", "") : slug;
    }

    private String q(Object o) {
        try {
            return json.writeValueAsString(o); // a JSON string/array is valid YAML
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
