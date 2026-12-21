package com.academy.tools;

import com.academy.config.NeonDatabaseUrl;

import java.io.IOException;
import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.List;
import java.util.Properties;

/**
 * Command line for {@link ProgressMerger}. Preview by default; nothing is saved without {@code --apply}.
 *
 * <p>Reads {@code backend/.env.merge.local} (git-ignored):
 * <pre>
 * OLD_DATABASE_URL=postgresql://...   the database to copy from (only read)
 * NEW_DATABASE_URL=postgresql://...   the database the live app uses now
 * </pre>
 * See docs/DEPLOYMENT.md, "Moving to another database".
 */
public final class ProgressMergeTool {

    private static final Path CONFIG = Path.of(".env.merge.local");

    private ProgressMergeTool() {
    }

    public static void main(String[] args) {
        boolean apply = List.of(args).contains("--apply");
        try {
            run(apply);
        } catch (SQLException e) {
            String hint = "53000".equals(e.getSQLState()) ? " (that database is still over its Neon quota)" : "";
            System.err.println("Nothing was changed. Database error: " + e.getMessage() + hint);
            System.exit(1);
        } catch (IOException | IllegalStateException | IllegalArgumentException e) {
            System.err.println("Nothing was changed. " + e.getMessage());
            System.exit(1);
        }
    }

    private static void run(boolean apply) throws IOException, SQLException {
        if (!Files.exists(CONFIG)) {
            throw new IllegalStateException("Create backend/" + CONFIG + " with OLD_DATABASE_URL and NEW_DATABASE_URL first.");
        }
        Properties config = new Properties();
        try (Reader in = Files.newBufferedReader(CONFIG, StandardCharsets.UTF_8)) {
            config.load(in);
        }
        NeonDatabaseUrl from = url(config, "OLD_DATABASE_URL"), to = url(config, "NEW_DATABASE_URL");
        if (from.jdbcUrl().equals(to.jdbcUrl())) throw new IllegalStateException("OLD_DATABASE_URL and NEW_DATABASE_URL are the same database.");

        System.out.println(apply ? "Merging..." : "Preview (nothing will be saved)...");
        try (Connection source = DriverManager.getConnection(from.jdbcUrl(), from.username(), from.password());
             Connection target = DriverManager.getConnection(to.jdbcUrl(), to.username(), to.password())) {
            source.setReadOnly(true);
            source.setAutoCommit(false);
            target.setAutoCommit(false);
            ProgressMerger.Report report;
            try {
                report = new ProgressMerger(source, target).merge();
                if (apply) target.commit();
                else target.rollback();
            } catch (SQLException | RuntimeException e) {
                target.rollback();
                throw e;
            } finally {
                source.rollback();
            }
            System.out.println();
            report.counts().forEach((label, c) -> System.out.printf("  %-40s %s%n", label, c));
            if (!report.notices().isEmpty()) {
                System.out.println();
                report.notices().forEach(n -> System.out.println("  - " + n));
            }
            System.out.println();
            System.out.println(apply ? "Done. Your history is in the new database." : "Preview only. Run again with --apply to save this.");
        }
    }

    /** Always the direct endpoint: this is one long transaction, which connection poolers handle poorly. */
    private static NeonDatabaseUrl url(Properties config, String key) {
        String value = config.getProperty(key);
        if (!NeonDatabaseUrl.isLibpqUrl(value)) {
            throw new IllegalStateException(key + " in " + CONFIG + " must be a postgresql:// connection string.");
        }
        try {
            return NeonDatabaseUrl.parse(value).direct();
        } catch (IllegalArgumentException e) {
            // The original message contains the whole URL, password included.
            throw new IllegalStateException(key + " in " + CONFIG + " is not a valid connection string. Copy it again from Neon.");
        }
    }
}
