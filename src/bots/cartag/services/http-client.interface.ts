/**
 * Abstraction over HTTP POST requests (DIP — depend on interface, not fetch directly)
 */
export interface IHttpClient {
    post(url: string, headers: Record<string, string>, body: FormData): Promise<globalThis.Response>;
}

/**
 * Default implementation backed by the global fetch API
 */
export class FetchHttpClient implements IHttpClient {
    async post(url: string, headers: Record<string, string>, body: FormData): Promise<globalThis.Response> {
        return fetch(url, { method: 'POST', headers, body });
    }
}
