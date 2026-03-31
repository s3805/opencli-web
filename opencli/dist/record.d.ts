/**
 * Record mode — capture API calls from a live browser session.
 *
 * Flow:
 *   1. Navigate to the target URL in an automation tab
 *   2. Inject a full-capture fetch/XHR interceptor (records url + method + body)
 *   3. Poll every 2s and print newly captured requests
 *   4. User operates the page; press Enter to stop
 *   5. Analyze captured requests → infer capabilities → write YAML candidates
 *
 * Design: no new daemon endpoints, no extension changes.
 * Uses existing exec + navigate actions only.
 */
import type { IPage } from './types.js';
export interface RecordedRequest {
    url: string;
    method: string;
    status: number | null;
    contentType: string;
    body: unknown;
    capturedAt: number;
}
export interface RecordResult {
    site: string;
    url: string;
    requests: RecordedRequest[];
    outDir: string;
    candidateCount: number;
    candidates: Array<{
        name: string;
        path: string;
        strategy: string;
    }>;
}
export interface RecordOptions {
    BrowserFactory: new () => {
        connect(o?: unknown): Promise<IPage>;
        close(): Promise<void>;
    };
    site?: string;
    url: string;
    outDir?: string;
    pollMs?: number;
    timeoutMs?: number;
}
export declare function recordSession(opts: RecordOptions): Promise<RecordResult>;
export declare function renderRecordSummary(result: RecordResult): string;
