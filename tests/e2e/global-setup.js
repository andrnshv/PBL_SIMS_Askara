// Global setup: pengaman lingkungan → reset DB uji → seed akun → simpan sesi per peran.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { assertSafeEnvironment, ROOT, BASE, AUTH_DIR, USERS } from './lib/env.js';
import { Actor } from './lib/actor.js';

function artisan(...args) {
    execFileSync('php', ['artisan', ...args, '--env=e2e', '--no-interaction'], { cwd: ROOT, stdio: 'inherit' });
}

export default async function globalSetup() {
    const env = assertSafeEnvironment();
    console.log(`[setup] Lingkungan aman: APP_ENV=${env.APP_ENV}, DB=${env.DB_DATABASE}`);

    const g = await Actor.guest();
    const up = await g.get('/signin').catch(() => null);
    await g.dispose();
    if (!up || up.status !== 200) throw new Error(`Server ${BASE} tidak merespons. Jalankan: php artisan serve --env=e2e --port=8010`);

    // DU-01: reset basis data uji + akun.
    artisan('migrate:fresh', '--force');
    artisan('db:seed', '--class=E2eSeeder', '--force');
    artisan('cache:clear'); // membersihkan hitungan rate limiter login

    // Bukti bahwa SERVER memakai DB yang sama: akun yang baru di-seed harus bisa login.
    fs.mkdirSync(AUTH_DIR, { recursive: true });
    const probe = await Actor.login(USERS.korban);
    await probe.dispose();

    for (const role of ['admin', 'gudang', 'penjualan', 'pembelian']) {
        const a = await Actor.login(USERS[role]);
        await a.ctx.storageState({ path: path.join(AUTH_DIR, `${role}.json`) });
        await a.dispose();
    }

    fs.writeFileSync(path.join(AUTH_DIR, 'run.json'), JSON.stringify({ startedAt: new Date().toISOString() }));
    console.log('[setup] Basis data uji di-reset dan sesi peran tersimpan.');
}
