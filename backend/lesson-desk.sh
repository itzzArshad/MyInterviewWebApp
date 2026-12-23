#!/usr/bin/env bash
# Runs LessonDesk (see its javadoc). Needs only Java 21+: no database, no secrets.
#   ./lesson-desk.sh next CONTENT_DIR 3 | prompt SLUG | check FILE...
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
cp_file="$here/target/lesson-desk.cp"
if [ ! -f "$cp_file" ] || [ ! -f "$here/target/classes/com/academy/tools/LessonDesk.class" ]; then
  (cd "$here" && sh ./mvnw -q -B compile dependency:build-classpath -Dmdep.outputFile=target/lesson-desk.cp >&2)
fi
sep=":"; case "$(uname -s)" in MINGW*|MSYS*) sep=";"; here="$(cygpath -m "$here")";; esac
exec "${JAVA_HOME:+$JAVA_HOME/bin/}java" -cp "$here/target/classes$sep$(cat "$cp_file")" com.academy.tools.LessonDesk "$@"
