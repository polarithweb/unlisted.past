# Unlisted.Past — Firestore Security Specification

## 1. Data Invariants
1. **Collection Scope**: Only `/posts/{slug}` is active. All other document paths are denied by a global default-deny rule (`match /{document=**} { allow read, write: if false; }`).
2. **Slug & Path Integrity**: Every document ID (`{slug}`) must strictly match `^[a-z0-9]+(?:-[a-z0-9]+)*$` with length `2..120`, and `incoming().slug == slug`.
3. **Strict Schema Blueprint (`isValidArticle`)**: Every `create` and `update` must satisfy exact required and allowed keys (`hasAll` + `hasOnly`), strict types, enum checks (`era`, `status`), bounded string lengths matching `firebase-blueprint.json`, and bounded `keywords` list (`size() <= 15`).
4. **Temporal & Immutability Invariants**: `createdAt == request.time` on `create`; `updatedAt == request.time` on `create` and `update`; `createdAt` and `slug` are immutable on `update`.
5. **Action-Based Updates**: Every `update` explicitly validates `isValidArticle(incoming())` first and constrains `affectedKeys().hasOnly(...)` to the exact permitted action fields (Full Editorial Revision or Publication Toggle).
6. **Public Read Discipline**: Readers can retrieve published dispatches (`resource.data.status == 'published'`) without authentication; draft retrieval is scoped to the publishing workflow.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Shadow Field Injection**: Create/update a post with an extra undeclared field (`isVerified: true`). Must be rejected by `keys().hasOnly(...)` / `affectedKeys().hasOnly(...)`.
2. **Oversized Slug Poisoning**: Attempt to write `/posts/` with a 1.5KB or uppercase/invalid-character slug (`../admin` or `A*200`). Must be rejected by `isValidSlug(slug)`.
3. **Slug-Body Mismatch**: Write to `/posts/real-slug` with `data.slug: "different-slug"`. Must be rejected by `incoming().slug == slug`.
4. **Unbounded Content Payload**: Submit `contentHtml` > 250,000 bytes or `title` > 180 chars. Must be rejected by `.size()` bounds.
5. **Unbounded Keywords Array**: Submit `keywords` array with 16+ items or non-string first element `[123]`. Must be rejected by Total Array Guarding (`size() <= 15` and type check).
6. **Invalid Enum Injection**: Set `status: "archived"` or `era: "Sci-Fi"`. Must be rejected by enum allowlist checks.
7. **Forged Creation Timestamp**: Create a document with client-chosen `createdAt` instead of `request.time`. Must be rejected by `incoming().createdAt == request.time`.
8. **Backdated Update Timestamp**: Update a document with stale `updatedAt != request.time`. Must be rejected by `incoming().updatedAt == request.time`.
9. **Immutable Field Tampering**: Attempt to alter `createdAt` or `slug` during `update`. Must be rejected by `incoming().createdAt == existing().createdAt && incoming().slug == existing().slug`.
10. **Value Poisoning on Allowed Key**: Update allowed field `featured` with a string `"yes"` instead of boolean, or `readingTimeMinutes` with `-5`. Must be rejected because `isValidArticle(incoming())` runs on every update.
11. **Unauthorized Collection Write**: Attempt to create `/admins/attacker` or `/users/victim`. Must be rejected by global catch-all `allow read, write: if false;`.
12. **Script Protocol Cover URL**: Submit `coverImageUrl: "javascript:alert(1)"` or `canonicalUrl: "data:text/html,..."`. Must be rejected by URL regex guard (`^$|^https?://.*`).
