// Konstanta lingkungan uji + pengaman agar pengujian TIDAK PERNAH menyentuh Supabase/produksi.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');
export const BASE = 'http://127.0.0.1:8010';
export const PASSWORD = 'password123';
export const AUTH_DIR = path.join(ROOT, 'tests', 'e2e', '.auth');
export const FIXTURES = path.join(ROOT, 'tests', 'e2e', 'fixtures');
export const LOG_FILE = path.join(ROOT, 'storage', 'logs', 'laravel.log');

export const USERS = {
    admin: 'admin@test.com',
    gudang: 'gudang@test.com',
    penjualan: 'penjualan@test.com',
    pembelian: 'pembelian@test.com',
    nonaktif: 'nonaktif@test.com',
    ratelimit: 'ratelimit@test.com',
    korban: 'korban@test.com',
    profil: 'profil@test.com',
    akunUbah: 'akun-ubah@test.com',
};

function readEnvE2e() {
    const file = path.join(ROOT, '.env.e2e');
    if (!fs.existsSync(file)) throw new Error('PENGAMAN: .env.e2e tidak ditemukan.');
    const env = {};
    for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
        const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
        if (m) env[m[1]] = m[2].replace(/^"|"$/g, '');
    }
    return { env, raw: fs.readFileSync(file, 'utf8') };
}

/** Lempar error bila lingkungan bukan SQLite e2e. Dipanggil global-setup dan helper DB. */
export function assertSafeEnvironment() {
    const { env, raw } = readEnvE2e();
    if (/supabase/i.test(raw)) throw new Error('PENGAMAN: .env.e2e memuat "supabase".');
    if (env.DB_CONNECTION !== 'sqlite') throw new Error(`PENGAMAN: DB_CONNECTION=${env.DB_CONNECTION}, harus sqlite.`);
    if (!/e2e\.sqlite$/i.test(env.DB_DATABASE || '')) throw new Error(`PENGAMAN: DB_DATABASE=${env.DB_DATABASE} bukan e2e.sqlite.`);
    if (env.APP_ENV !== 'e2e') throw new Error(`PENGAMAN: APP_ENV=${env.APP_ENV}, harus e2e.`);
    if (fs.existsSync(path.join(ROOT, '.env'))) {
        throw new Error('PENGAMAN: folder QA memiliki .env; server bisa jatuh ke koneksi lain. Hapus/ganti nama dulu.');
    }
    return env;
}

export function dbPath() {
    return assertSafeEnvironment().DB_DATABASE;
}

/** Tanggal lokal YYYY-MM-DD dengan pergeseran hari. */
export function day(offset = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
