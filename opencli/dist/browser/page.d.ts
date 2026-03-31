/**
 * Page abstraction — implements IPage by sending commands to the daemon.
 *
 * All browser operations are ultimately 'exec' (JS evaluation via CDP)
 * plus a few native Chrome Extension APIs (tabs, cookies, navigate).
 *
 * IMPORTANT: After goto(), we remember the tabId returned by the navigate
 * action and pass it to all subsequent commands. This avoids the issue
 * where resolveTabId() in the extension picks a chrome:// or
 * chrome-extension:// tab that can't be debugged.
 */
import type { BrowserCookie, IPage, ScreenshotOptions, SnapshotOptions, WaitOptions } from '../types.js';
/**
 * Page — implements IPage by talking to the daemon via HTTP.
 */
export declare class Page implements IPage {
    private readonly workspace;
    constructor(workspace?: string);
    /** Active tab ID, set after navigate and used in all subsequent commands */
    private _tabId;
    /** Last navigated URL, tracked in-memory to avoid extra round-trips */
    private _lastUrl;
    /** Helper: spread workspace into command params */
    private _wsOpt;
    /** Helper: spread workspace + tabId into command params */
    private _cmdOpts;
    goto(url: string, options?: {
        waitUntil?: 'load' | 'none';
        settleMs?: number;
    }): Promise<void>;
    getCurrentUrl(): Promise<string | null>;
    /** Close the automation window in the extension */
    closeWindow(): Promise<void>;
    evaluate(js: string): Promise<unknown>;
    getCookies(opts?: {
        domain?: string;
        url?: string;
    }): Promise<BrowserCookie[]>;
    snapshot(opts?: SnapshotOptions): Promise<unknown>;
    /** Fallback basic snapshot — original buildTree approach */
    private _basicSnapshot;
    click(ref: string): Promise<void>;
    typeText(ref: string, text: string): Promise<void>;
    pressKey(key: string): Promise<void>;
    scrollTo(ref: string): Promise<unknown>;
    getFormState(): Promise<Record<string, unknown>>;
    wait(options: number | WaitOptions): Promise<void>;
    tabs(): Promise<unknown[]>;
    closeTab(index?: number): Promise<void>;
    newTab(): Promise<void>;
    selectTab(index: number): Promise<void>;
    networkRequests(includeStatic?: boolean): Promise<unknown[]>;
    /**
     * Console messages are not available in lightweight daemon mode.
     * Would require CDP Runtime.consoleAPICalled event listener.
     * @returns Always returns empty array.
     */
    consoleMessages(_level?: string): Promise<unknown[]>;
    /**
     * Capture a screenshot via CDP Page.captureScreenshot.
     * @param options.format - 'png' (default) or 'jpeg'
     * @param options.quality - JPEG quality 0-100
     * @param options.fullPage - capture full scrollable page
     * @param options.path - save to file path (returns base64 if omitted)
     */
    screenshot(options?: ScreenshotOptions): Promise<string>;
    scroll(direction?: string, amount?: number): Promise<void>;
    autoScroll(options?: {
        times?: number;
        delayMs?: number;
    }): Promise<void>;
    installInterceptor(pattern: string): Promise<void>;
    getInterceptedRequests(): Promise<unknown[]>;
}
