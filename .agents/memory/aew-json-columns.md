---
name: AEW JSON Columns
description: Pattern for JSON array columns stored as TEXT in Postgres
---

Several tables (meetings, resumes, code_reviews, workflows, research_jobs) store arrays as TEXT columns containing JSON strings.

**Why:** Drizzle ORM on Postgres doesn't have a native array-of-strings column with easy JSON serialization for this schema setup. TEXT + JSON.stringify/parse is simpler.

**How to apply:** Always `JSON.stringify(array)` before insert/update, always `JSON.parse(field)` in the parse helper before sending response. Add a `parse*` helper function per route file.
