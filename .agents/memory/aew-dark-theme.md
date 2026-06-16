---
name: AEW Dark Theme
description: How the dark-only theme is set up — avoids Tailwind v4 @apply dark error
---

The app uses a dark-only theme. All CSS variables are set in `:root` only (no `.dark` block needed).

**Why:** Tailwind v4 treats `dark` as a variant, not a utility class. Writing `@apply dark` on `body` causes "Cannot apply unknown utility class `dark`" error.

**How to apply:** Set `color-scheme: dark` and dark values directly in `:root`. Do NOT use `@apply dark` anywhere. Do NOT add a `.dark` class toggle.
