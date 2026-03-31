import type { IPage } from '../../types.js';
export declare const DOUBAO_DOMAIN = "www.doubao.com";
export declare const DOUBAO_CHAT_URL = "https://www.doubao.com/chat";
export declare const DOUBAO_NEW_CHAT_URL = "https://www.doubao.com/chat/new-thread/create-by-msg";
export interface DoubaoTurn {
    Role: 'User' | 'Assistant' | 'System';
    Text: string;
}
export interface DoubaoPageState {
    url: string;
    title: string;
    isLogin: boolean | null;
    accountDescription: string;
    placeholder: string;
}
export declare function ensureDoubaoChatPage(page: IPage): Promise<void>;
export declare function getDoubaoPageState(page: IPage): Promise<DoubaoPageState>;
export declare function getDoubaoTurns(page: IPage): Promise<DoubaoTurn[]>;
export declare function getDoubaoVisibleTurns(page: IPage): Promise<DoubaoTurn[]>;
export declare function getDoubaoTranscriptLines(page: IPage): Promise<string[]>;
export declare function sendDoubaoMessage(page: IPage, text: string): Promise<'button' | 'enter'>;
export declare function waitForDoubaoResponse(page: IPage, beforeLines: string[], beforeTurns: DoubaoTurn[], promptText: string, timeoutSeconds: number): Promise<string>;
export declare function startNewDoubaoChat(page: IPage): Promise<string>;
