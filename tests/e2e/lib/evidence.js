// Pembaca bukti tambahan: email di laravel.log ([LOG]) dan teks PDF (H-12).
import fs from 'node:fs';
import pdfParse from 'pdf-parse/lib/pdf-parse.js';
import { LOG_FILE } from './env.js';

/** Penanda posisi log saat ini (byte). */
export function logMark() {
    return fs.existsSync(LOG_FILE) ? fs.statSync(LOG_FILE).size : 0;
}

/** Email yang tertulis ke log sejak penanda. Mengembalikan [{subject, to, raw}]. */
export function mailsSince(mark) {
    if (!fs.existsSync(LOG_FILE)) return [];
    const fd = fs.openSync(LOG_FILE, 'r');
    const size = fs.statSync(LOG_FILE).size;
    const buf = Buffer.alloc(Math.max(0, size - mark));
    fs.readSync(fd, buf, 0, buf.length, mark);
    fs.closeSync(fd);
    const text = buf.toString('utf8');
    const entries = text.split(/\r?\n(?=\[\d{4}-\d\d-\d\d[ T][^\]]*\]\s+\w+\.\w+:)/);
    return entries
        .filter((e) => /^Subject:/m.test(e))
        .map((raw) => {
            const unfold = raw.replace(/\r?\n[ \t]+/g, ' ');
            const subject = (unfold.match(/^Subject:\s*(.*)$/m) || [])[1]?.trim() ?? '';
            const toLine = (unfold.match(/^To:\s*(.*)$/m) || [])[1] ?? '';
            const to = [...toLine.matchAll(/[\w.+-]+@[\w.-]+/g)].map((m) => m[0].toLowerCase());
            return { subject, to, raw };
        });
}

/** Ekstrak teks dari buffer PDF. */
export async function pdfText(buffer) {
    const data = await pdfParse(buffer);
    return data.text.replace(/\s+/g, ' ');
}
