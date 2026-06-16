---
name: AEW CustomFetch Export
description: customFetch must be explicitly exported from the api-client-react package index
---

`customFetch` is used directly in the Documents page to upload documents via a raw POST (since Orval doesn't generate an upload hook). It must be explicitly exported from `lib/api-client-react/src/index.ts`.

**Why:** The Orval-generated barrel only exports hooks and schemas. `customFetch` is in `custom-fetch.ts` and not auto-exported.

**How to apply:** Keep `export { customFetch, setBaseUrl, setAuthTokenGetter } from "./custom-fetch"` in the index.
