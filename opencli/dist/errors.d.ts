/**
 * Unified error types for opencli.
 *
 * All errors thrown by the framework should extend CliError so that
 * the top-level handler in commanderAdapter.ts can render consistent,
 * helpful output with emoji-coded severity and actionable hints.
 */
export declare class CliError extends Error {
    /** Machine-readable error code (e.g. 'BROWSER_CONNECT', 'AUTH_REQUIRED') */
    readonly code: string;
    /** Human-readable hint on how to fix the problem */
    readonly hint?: string;
    constructor(code: string, message: string, hint?: string);
}
export type BrowserConnectKind = 'daemon-not-running' | 'extension-not-connected' | 'command-failed' | 'unknown';
export declare class BrowserConnectError extends CliError {
    readonly kind: BrowserConnectKind;
    constructor(message: string, hint?: string, kind?: BrowserConnectKind);
}
export declare class AdapterLoadError extends CliError {
    constructor(message: string, hint?: string);
}
export declare class CommandExecutionError extends CliError {
    constructor(message: string, hint?: string);
}
export declare class ConfigError extends CliError {
    constructor(message: string, hint?: string);
}
export declare class AuthRequiredError extends CliError {
    readonly domain: string;
    constructor(domain: string, message?: string);
}
export declare class TimeoutError extends CliError {
    constructor(label: string, seconds: number, hint?: string);
}
export declare class ArgumentError extends CliError {
    constructor(message: string, hint?: string);
}
export declare class EmptyResultError extends CliError {
    constructor(command: string, hint?: string);
}
export declare class SelectorError extends CliError {
    constructor(selector: string, hint?: string);
}
/** Extract a human-readable message from an unknown caught value. */
export declare function getErrorMessage(error: unknown): string;
/** Error code → emoji mapping for CLI output rendering. */
export declare const ERROR_ICONS: Record<string, string>;
