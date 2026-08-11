import '@testing-library/jest-dom';

// Provide a simple fetch mock placeholder; tests can override
if (!globalThis.fetch) {
  // @ts-ignore
  globalThis.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve({}) });
}

// Minimal Request/Response/Headers polyfills for Next.js server route imports
if (typeof (globalThis as any).Request === 'undefined') {
  // @ts-ignore
  globalThis.Request = class Request {
    _input: any; _init: any;
    constructor(input: any, init?: any) { this._input = input; this._init = init; this.url = typeof input === 'string' ? input : input?.url; }
    url: string;
    get [Symbol.toStringTag]() { return 'Request'; }
    // expose url property used by Next handlers
    get urlProp() { return this.url; }
    async json() {
      if (this._init && typeof this._init.body === 'string') return JSON.parse(this._init.body);
      if (this._init && this._init.body && typeof this._init.body.json === 'function') return this._init.body.json();
      return {};
    }
  };
}
if (typeof (globalThis as any).Response === 'undefined') {
  // @ts-ignore
  globalThis.Response = class Response {
    _body: any; status: number;
    constructor(body: any, init?: any) { this._body = body; this.status = init?.status ?? 200; }
    async json() { return typeof this._body === 'string' ? JSON.parse(this._body) : this._body; }
  };
  // @ts-ignore
  globalThis.Response.json = (body: any, init?: any) => new (globalThis as any).Response(body, init);
}
if (typeof (globalThis as any).Headers === 'undefined') {
  // @ts-ignore
  globalThis.Headers = class Headers { constructor(){} };
}
