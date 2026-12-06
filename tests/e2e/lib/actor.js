// Aktor HTTP ([API]) dengan sesi login sendiri. Mengirim formulir seperti peramban:
// token CSRF dari halaman, method spoofing (_method), dan header Referer (agar back() benar).
import { request } from '@playwright/test';
import { BASE, PASSWORD } from './env.js';

/** Ubah objek bersarang menjadi kunci bergaya PHP: items[0][variant_id]. */
export function flatten(data, prefix = '', out = {}) {
    for (const [k, v] of Object.entries(data ?? {})) {
        const key = prefix ? `${prefix}[${k}]` : k;
        if (v === undefined) continue;
        if (v !== null && typeof v === 'object') flatten(v, key, out);
        else out[key] = v === null ? '' : String(v);
    }
    return out;
}

const ENTITIES = { '&quot;': '"', '&#039;': "'", '&#39;': "'", '&amp;': '&', '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' };

/** Teks polos dari HTML (tag dibuang, entitas didekode, spasi dirapikan). */
export function plain(html) {
    return String(html)
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&(quot|#039|#39|amp|lt|gt|nbsp);/g, (m) => ENTITIES[m])
        .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
        .replace(/\s+/g, ' ')
        .trim();
}

export class Actor {
    constructor(ctx, email) {
        this.ctx = ctx;
        this.email = email;
    }

    static async guest(base = BASE) {
        return new Actor(await request.newContext({ baseURL: base }), null);
    }

    static async login(email, password = PASSWORD, base = BASE) {
        const a = await Actor.guest(base);
        const r = await a.send('POST', '/signin', { email, password }, { referer: '/signin', follow: false });
        if (r.status !== 302 || /\/signin$/.test(r.location || '')) {
            throw new Error(`Login ${email} gagal (status ${r.status}, location ${r.location}).`);
        }
        a.email = email;
        return a;
    }

    /** Buat aktor yang memakai sesi (cookie) yang sama ke base URL lain (untuk uji paralel). */
    static async cloneTo(actor, base) {
        const state = await actor.ctx.storageState();
        return new Actor(await request.newContext({ baseURL: base, storageState: state }), actor.email);
    }

    async dispose() {
        await this.ctx.dispose();
    }

    async get(url, { follow = true } = {}) {
        const res = await this.ctx.get(url, { maxRedirects: follow ? 20 : 0, failOnStatusCode: false });
        return this.#wrap(res, follow);
    }

    async token(from = '/') {
        const res = await this.ctx.get(from, { failOnStatusCode: false });
        let html = await res.text();
        let m = html.match(/name="csrf-token"\s+content="([^"]+)"/) || html.match(/name="_token"\s+value="([^"]+)"/);
        if (!m) {
            html = await (await this.ctx.get('/signin', { failOnStatusCode: false })).text();
            m = html.match(/name="csrf-token"\s+content="([^"]+)"/) || html.match(/name="_token"\s+value="([^"]+)"/);
        }
        if (!m) throw new Error('Token CSRF tidak ditemukan.');
        return m[1];
    }

    /**
     * Kirim formulir. method: POST/PUT/PATCH/DELETE (spoofing via _method).
     * opts.referer: halaman asal (default '/'), opts.follow: ikuti redirect (default true).
     */
    async send(method, url, data = {}, { referer = '/', follow = true, tokenFrom } = {}) {
        const token = await this.token(tokenFrom || referer || '/');
        const form = { _token: token, ...flatten(data) };
        if (method !== 'POST') form._method = method;
        const res = await this.ctx.post(url, {
            form,
            headers: { Referer: BASE + referer, Accept: 'text/html' },
            maxRedirects: follow ? 20 : 0,
            failOnStatusCode: false,
        });
        return this.#wrap(res, follow);
    }

    /** Kirim multipart (unggah berkas). */
    async upload(url, fields, file, { referer = '/' } = {}) {
        const token = await this.token(referer);
        const res = await this.ctx.post(url, {
            multipart: { _token: token, ...fields, ...file },
            headers: { Referer: BASE + referer },
            failOnStatusCode: false,
        });
        return this.#wrap(res, true);
    }

    async #wrap(res, follow) {
        const headers = res.headers();
        let html = '';
        try {
            html = await res.text();
        } catch {
            html = '';
        }
        return {
            status: res.status(),
            url: res.url(),
            location: headers.location,
            headers,
            html,
            text: plain(html),
            body: async () => res.body(),
            followed: follow,
        };
    }
}

/** Ekstrak id terakhir dari URL redirect, mis. /stock/receipts/12 → 12. */
export function idFrom(location, pattern) {
    const m = String(location || '').match(pattern);
    return m ? Number(m[1]) : null;
}
