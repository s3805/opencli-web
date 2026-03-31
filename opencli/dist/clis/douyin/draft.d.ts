/**
 * Douyin draft — 6-phase pipeline for saving video as draft.
 *
 * Phases:
 *   1. STS2 credentials
 *   2. Apply TOS upload URL
 *   3. TOS multipart upload
 *   4. Cover upload (optional, via ImageX)
 *   5. Enable video
 *   6. Poll transcode
 *   7. (skipped — no safety check for drafts)
 *   8. create_v2 with is_draft: 1
 */
export {};
