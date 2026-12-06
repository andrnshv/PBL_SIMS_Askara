# 10 — Traceability Matrix

**LAPORAN TESTING DAN AUDIT SISTEM SIMS ASKARA**

| Atribut | Keterangan |
|---|---|
| ID Dokumen | PRJ-01 / Dokumen 10 |
| Tahap | ST-06 — Laporan Akhir (bagian traceability) |
| Tanggal | 6 Desember 2026 |
| Sumber data | `04_Test_Scenario.md` (TS → kebutuhan), `05_Test_Case.md` (TC → TS), `docs/evidence/test-1/summary.json`, `docs/evidence/test-2/summary.json`, `07_Tahapan_Perbaikan.md` (FIX) |

> Tabel di dokumen ini dibangkitkan dari berkas sumber di atas, bukan diketik ulang, sehingga setiap ID dapat ditelusuri balik ke dokumen asalnya. UAT belum dilaksanakan (ST-05 ditunda atas keputusan pemilik proyek), sehingga kolom UAT belum disertakan.

---

## 1. Alur Keterkaitan

```text
Kebutuhan (FR/NFR) → Butir scope (SC) → Calon scenario → Test scenario (TS) → Test case (TC)
     → Hasil Test 1 → Temuan (TMN) → Perbaikan (FIX, commit) → Hasil Test 2 (RT) → Status akhir
```

## 2. Rekap Status Akhir

| Status Akhir | Jumlah TC |
|---|---:|
| Lulus | 189 |
| Lulus setelah perbaikan | 10 |
| Gagal — risiko diterima | 1 |
| Dibatalkan (CR-01) | 1 |
| Dibatalkan (CR-02) | 1 |
| **Total** | **202** |

| Status Akhir | Arti |
|---|---|
| Lulus | Pass pada Test 1 dan Test 2 |
| Lulus setelah perbaikan | Fail pada Test 1, Pass pada Test 2 setelah FIX |
| Gagal — risiko diterima | Fail pada Test 1 dan Test 2; pemilik proyek memutuskan tidak memperbaiki (TMN-07) |
| Dibatalkan (CR) | Kebutuhan diubah melalui *change request*; TC tidak dijalankan pada Test 2 |

## 3. Keterlacakan Kebutuhan

Status "Terpenuhi" berarti seluruh TC kebutuhan tersebut yang dieksekusi pada Test 2 lulus.

| Kebutuhan | Jumlah TS | Jumlah TC | Pass (Test 2) | Fail | Not Run | % Pass (dieksekusi) | Status |
|---|---:|---:|---:|---:|---:|---:|---|
| FR-01 | 10 | 26 | 26 | 0 | 0 | 100.0% | Terpenuhi |
| FR-02 | 6 | 13 | 12 | 0 | 1 | 100.0% | Terpenuhi |
| FR-03 | 10 | 22 | 22 | 0 | 0 | 100.0% | Terpenuhi |
| FR-04 | 4 | 9 | 9 | 0 | 0 | 100.0% | Terpenuhi |
| FR-05 | 3 | 4 | 4 | 0 | 0 | 100.0% | Terpenuhi |
| FR-06 | 6 | 12 | 11 | 0 | 1 | 100.0% | Terpenuhi |
| FR-07 | 2 | 7 | 7 | 0 | 0 | 100.0% | Terpenuhi |
| FR-08 | 8 | 16 | 16 | 0 | 0 | 100.0% | Terpenuhi |
| FR-09 | 7 | 14 | 14 | 0 | 0 | 100.0% | Terpenuhi |
| FR-10 | 4 | 7 | 7 | 0 | 0 | 100.0% | Terpenuhi |
| FR-11 | 4 | 7 | 7 | 0 | 0 | 100.0% | Terpenuhi |
| FR-12 | 8 | 17 | 17 | 0 | 0 | 100.0% | Terpenuhi |
| FR-13 | 2 | 5 | 4 | 1 | 0 | 80.0% | Terpenuhi dengan catatan |
| FR-14 | 16 | 35 | 35 | 0 | 0 | 100.0% | Terpenuhi |
| FR-15 | 3 | 5 | 5 | 0 | 0 | 100.0% | Terpenuhi |
| FR-16 | 3 | 4 | 4 | 0 | 0 | 100.0% | Terpenuhi |
| NFR-02 | 8 | 16 | 16 | 0 | 0 | 100.0% | Terpenuhi |
| NFR-03 | 3 | 3 | 3 | 0 | 0 | 100.0% | Terpenuhi |
| NFR-04 | 1 | 1 | 1 | 0 | 0 | 100.0% | Terpenuhi |
| Migrasi | 6 | 14 | 14 | 0 | 0 | 100.0% | Terpenuhi |

Catatan:
- **FR-02** dan **FR-06**: masing-masing satu TC dibatalkan oleh CR-02/CR-01; kebutuhan sesudah perubahan terpenuhi.
- **FR-13**: TC-047 (pencarian dengan `%`/`_`) gagal hanya pada SQLite; pencarian normal (nama produk, varian, SKU, kategori — TC-046) lulus.
- **NFR-03**: dibuktikan pada SQLite sebagai invarian data; mekanisme penguncian baris PostgreSQL belum teruji (BT-01, OBS-01).
- **NFR-04**: diukur di lingkungan lokal (1.626 / 534 / 553 ms pada Test 2).

## 4. Keterlacakan Perbaikan

| ID FIX | Commit | Temuan | ID TC (Test 1) | ID RT (Test 2) | Hasil Retest |
|---|---|---|---|---|---|
| FIX-01 | `353fc68` | TMN-01 | TC-033, TC-034, TC-035, TC-036 | RT-033, RT-034, RT-035, RT-036 | TC-033: Pass; TC-034: Pass; TC-035: Pass; TC-036: Pass |
| FIX-02 | `a4fcd9c` | TMN-05 | TC-103 | RT-103 | TC-103: Pass |
| FIX-03 | `b508eab` | TMN-06 | TC-196 | RT-196 | TC-196: Pass |
| FIX-04 | `281f7a0` | TMN-02; TMN-01 (bagian AKUN-005) | TC-037, TC-167 | RT-037, RT-167 | TC-037: Not Run; TC-167: Not Run |
| FIX-05 | `a784302` | TMN-09 | TC-001 | RT-001 | TC-001: Pass |
| FIX-06 | `5bd640c` | TMN-08 | TC-118 | RT-118 | TC-118: Pass |
| FIX-07 | `24c3940` | TMN-08 | TC-142, TC-143 | RT-142, RT-143 | TC-142: Pass; TC-143: Pass |

## 5. Matriks Lengkap

| ID TS | ID TC | Hasil Test 1 | Temuan | ID FIX | Hasil Test 2 (ID RT) | Status Akhir |
|---|---|---|---|---|---|---|
| TS-01 | TC-001 | **Fail** | TMN-09 | FIX-05 | Pass (RT-001) | Lulus setelah perbaikan |
| TS-01 | TC-002 | Pass | — | — | Pass (RT-002) | Lulus |
| TS-02 | TC-003 | Pass | — | — | Pass (RT-003) | Lulus |
| TS-02 | TC-004 | Pass | — | — | Pass (RT-004) | Lulus |
| TS-02 | TC-005 | Pass | — | — | Pass (RT-005) | Lulus |
| TS-02 | TC-006 | Pass | — | — | Pass (RT-006) | Lulus |
| TS-03 | TC-007 | Pass | — | — | Pass (RT-007) | Lulus |
| TS-04 | TC-008 | Pass | — | — | Pass (RT-008) | Lulus |
| TS-04 | TC-009 | Pass | — | — | Pass (RT-009) | Lulus |
| TS-05 | TC-010 | Pass | — | — | Pass (RT-010) | Lulus |
| TS-05 | TC-011 | Pass | — | — | Pass (RT-011) | Lulus |
| TS-06 | TC-012 | Pass | — | — | Pass (RT-012) | Lulus |
| TS-06 | TC-013 | Pass | — | — | Pass (RT-013) | Lulus |
| TS-07 | TC-014 | Pass | — | — | Pass (RT-014) | Lulus |
| TS-08 | TC-015 | Pass | — | — | Pass (RT-015) | Lulus |
| TS-08 | TC-016 | Pass | — | — | Pass (RT-016) | Lulus |
| TS-08 | TC-017 | Pass | — | — | Pass (RT-017) | Lulus |
| TS-08 | TC-018 | Pass | — | — | Pass (RT-018) | Lulus |
| TS-09 | TC-019 | Pass | — | — | Pass (RT-019) | Lulus |
| TS-10 | TC-020 | Pass | — | — | Pass (RT-020) | Lulus |
| TS-10 | TC-021 | Pass | — | — | Pass (RT-021) | Lulus |
| TS-10 | TC-022 | Pass | — | — | Pass (RT-022) | Lulus |
| TS-10 | TC-023 | Pass | — | — | Pass (RT-023) | Lulus |
| TS-10 | TC-024 | Pass | — | — | Pass (RT-024) | Lulus |
| TS-11 | TC-025 | Pass | — | — | Pass (RT-025) | Lulus |
| TS-12 | TC-026 | Pass | — | — | Pass (RT-026) | Lulus |
| TS-12 | TC-027 | Pass | — | — | Pass (RT-027) | Lulus |
| TS-12 | TC-028 | Pass | — | — | Pass (RT-028) | Lulus |
| TS-13 | TC-029 | Pass | — | — | Pass (RT-029) | Lulus |
| TS-13 | TC-030 | Pass | — | — | Pass (RT-030) | Lulus |
| TS-13 | TC-031 | Pass | — | — | Pass (RT-031) | Lulus |
| TS-13 | TC-032 | Pass | — | — | Pass (RT-032) | Lulus |
| TS-14 | TC-033 | **Fail** | TMN-01 | FIX-01 | Pass (RT-033) | Lulus setelah perbaikan |
| TS-14 | TC-034 | **Fail** | TMN-01 | FIX-01 | Pass (RT-034) | Lulus setelah perbaikan |
| TS-15 | TC-035 | **Fail** | TMN-01 | FIX-01 | Pass (RT-035) | Lulus setelah perbaikan |
| TS-15 | TC-036 | **Fail** | TMN-01 | FIX-01 | Pass (RT-036) | Lulus setelah perbaikan |
| TS-15 | TC-037 | **Fail** | TMN-01 | FIX-04 | **Not Run** (RT-037) | Dibatalkan (CR-02) |
| TS-16 | TC-038 | Pass | — | — | Pass (RT-038) | Lulus |
| TS-17 | TC-039 | Pass | — | — | Pass (RT-039) | Lulus |
| TS-17 | TC-040 | Pass | — | — | Pass (RT-040) | Lulus |
| TS-17 | TC-041 | Pass | — | — | Pass (RT-041) | Lulus |
| TS-18 | TC-042 | Pass | — | — | Pass (RT-042) | Lulus |
| TS-18 | TC-043 | Pass | — | — | Pass (RT-043) | Lulus |
| TS-19 | TC-044 | Pass | — | — | Pass (RT-044) | Lulus |
| TS-19 | TC-045 | Pass | — | — | Pass (RT-045) | Lulus |
| TS-20 | TC-046 | Pass | — | — | Pass (RT-046) | Lulus |
| TS-20 | TC-047 | **Fail** | TMN-07 | — | **Fail** (RT-047) | Gagal — risiko diterima |
| TS-21 | TC-048 | Pass | — | — | Pass (RT-048) | Lulus |
| TS-22 | TC-049 | Pass | — | — | Pass (RT-049) | Lulus |
| TS-23 | TC-050 | Pass | — | — | Pass (RT-050) | Lulus |
| TS-23 | TC-051 | Pass | — | — | Pass (RT-051) | Lulus |
| TS-23 | TC-052 | Pass | — | — | Pass (RT-052) | Lulus |
| TS-23 | TC-053 | Pass | — | — | Pass (RT-053) | Lulus |
| TS-23 | TC-054 | Pass | — | — | Pass (RT-054) | Lulus |
| TS-24 | TC-055 | Pass | — | — | Pass (RT-055) | Lulus |
| TS-24 | TC-056 | Pass | — | — | Pass (RT-056) | Lulus |
| TS-25 | TC-057 | Pass | — | — | Pass (RT-057) | Lulus |
| TS-25 | TC-058 | Pass | — | — | Pass (RT-058) | Lulus |
| TS-25 | TC-059 | Pass | — | — | Pass (RT-059) | Lulus |
| TS-26 | TC-060 | Pass | — | — | Pass (RT-060) | Lulus |
| TS-27 | TC-061 | Pass | — | — | Pass (RT-061) | Lulus |
| TS-27 | TC-062 | Pass | — | — | Pass (RT-062) | Lulus |
| TS-28 | TC-063 | Pass | — | — | Pass (RT-063) | Lulus |
| TS-28 | TC-064 | Pass | — | — | Pass (RT-064) | Lulus |
| TS-29 | TC-065 | Pass | — | — | Pass (RT-065) | Lulus |
| TS-29 | TC-066 | Pass | — | — | Pass (RT-066) | Lulus |
| TS-29 | TC-067 | Pass | — | — | Pass (RT-067) | Lulus |
| TS-29 | TC-068 | Pass | — | — | Pass (RT-068) | Lulus |
| TS-30 | TC-069 | Pass | — | — | Pass (RT-069) | Lulus |
| TS-31 | TC-070 | Pass | — | — | Pass (RT-070) | Lulus |
| TS-31 | TC-071 | Pass | — | — | Pass (RT-071) | Lulus |
| TS-32 | TC-072 | Pass | — | — | Pass (RT-072) | Lulus |
| TS-32 | TC-073 | Pass | — | — | Pass (RT-073) | Lulus |
| TS-32 | TC-074 | Pass | — | — | Pass (RT-074) | Lulus |
| TS-32 | TC-075 | Pass | — | — | Pass (RT-075) | Lulus |
| TS-32 | TC-076 | Pass | — | — | Pass (RT-076) | Lulus |
| TS-32 | TC-077 | Pass | — | — | Pass (RT-077) | Lulus |
| TS-33 | TC-078 | Pass | — | — | Pass (RT-078) | Lulus |
| TS-33 | TC-079 | Pass | — | — | Pass (RT-079) | Lulus |
| TS-34 | TC-080 | Pass | — | — | Pass (RT-080) | Lulus |
| TS-34 | TC-081 | Pass | — | — | Pass (RT-081) | Lulus |
| TS-35 | TC-082 | Pass | — | — | Pass (RT-082) | Lulus |
| TS-35 | TC-083 | Pass | — | — | Pass (RT-083) | Lulus |
| TS-35 | TC-084 | Pass | — | — | Pass (RT-084) | Lulus |
| TS-36 | TC-085 | Pass | — | — | Pass (RT-085) | Lulus |
| TS-37 | TC-086 | Pass | — | — | Pass (RT-086) | Lulus |
| TS-38 | TC-087 | Pass | — | — | Pass (RT-087) | Lulus |
| TS-39 | TC-088 | Pass | — | — | Pass (RT-088) | Lulus |
| TS-39 | TC-089 | Pass | — | — | Pass (RT-089) | Lulus |
| TS-39 | TC-090 | Pass | — | — | Pass (RT-090) | Lulus |
| TS-40 | TC-091 | Pass | — | — | Pass (RT-091) | Lulus |
| TS-40 | TC-092 | Pass | — | — | Pass (RT-092) | Lulus |
| TS-40 | TC-093 | Pass | — | — | Pass (RT-093) | Lulus |
| TS-41 | TC-094 | Pass | — | — | Pass (RT-094) | Lulus |
| TS-41 | TC-095 | Pass | — | — | Pass (RT-095) | Lulus |
| TS-41 | TC-096 | Pass | — | — | Pass (RT-096) | Lulus |
| TS-42 | TC-097 | Pass | — | — | Pass (RT-097) | Lulus |
| TS-42 | TC-098 | Pass | — | — | Pass (RT-098) | Lulus |
| TS-42 | TC-099 | Pass | — | — | Pass (RT-099) | Lulus |
| TS-43 | TC-100 | Pass | — | — | Pass (RT-100) | Lulus |
| TS-43 | TC-101 | Pass | — | — | Pass (RT-101) | Lulus |
| TS-43 | TC-102 | Pass | — | — | Pass (RT-102) | Lulus |
| TS-44 | TC-103 | **Fail** | TMN-05 | FIX-02 | Pass (RT-103) | Lulus setelah perbaikan |
| TS-45 | TC-104 | Pass | — | — | Pass (RT-104) | Lulus |
| TS-45 | TC-105 | Pass | — | — | Pass (RT-105) | Lulus |
| TS-46 | TC-106 | Pass | — | — | Pass (RT-106) | Lulus |
| TS-46 | TC-107 | Pass | — | — | Pass (RT-107) | Lulus |
| TS-46 | TC-108 | Pass | — | — | Pass (RT-108) | Lulus |
| TS-46 | TC-109 | Pass | — | — | Pass (RT-109) | Lulus |
| TS-46 | TC-110 | Pass | — | — | Pass (RT-110) | Lulus |
| TS-46 | TC-111 | Pass | — | — | Pass (RT-111) | Lulus |
| TS-47 | TC-112 | Pass | — | — | Pass (RT-112) | Lulus |
| TS-48 | TC-113 | Pass | — | — | Pass (RT-113) | Lulus |
| TS-48 | TC-114 | Pass | — | — | Pass (RT-114) | Lulus |
| TS-49 | TC-115 | Pass | — | — | Pass (RT-115) | Lulus |
| TS-50 | TC-116 | Pass | — | — | Pass (RT-116) | Lulus |
| TS-50 | TC-117 | Pass | — | — | Pass (RT-117) | Lulus |
| TS-50 | TC-118 | **Fail** | TMN-08 | FIX-06 | Pass (RT-118) | Lulus setelah perbaikan |
| TS-50 | TC-119 | Pass | — | — | Pass (RT-119) | Lulus |
| TS-51 | TC-120 | Pass | — | — | Pass (RT-120) | Lulus |
| TS-52 | TC-121 | Pass | — | — | Pass (RT-121) | Lulus |
| TS-52 | TC-122 | Pass | — | — | Pass (RT-122) | Lulus |
| TS-52 | TC-123 | Pass | — | — | Pass (RT-123) | Lulus |
| TS-53 | TC-124 | Pass | — | — | Pass (RT-124) | Lulus |
| TS-53 | TC-125 | Pass | — | — | Pass (RT-125) | Lulus |
| TS-54 | TC-126 | Pass | — | — | Pass (RT-126) | Lulus |
| TS-54 | TC-127 | Pass | — | — | Pass (RT-127) | Lulus |
| TS-54 | TC-128 | Pass | — | — | Pass (RT-128) | Lulus |
| TS-55 | TC-129 | Pass | — | — | Pass (RT-129) | Lulus |
| TS-56 | TC-130 | Pass | — | — | Pass (RT-130) | Lulus |
| TS-56 | TC-131 | Pass | — | — | Pass (RT-131) | Lulus |
| TS-57 | TC-132 | Pass | — | — | Pass (RT-132) | Lulus |
| TS-57 | TC-133 | Pass | — | — | Pass (RT-133) | Lulus |
| TS-57 | TC-134 | Pass | — | — | Pass (RT-134) | Lulus |
| TS-58 | TC-135 | Pass | — | — | Pass (RT-135) | Lulus |
| TS-58 | TC-136 | Pass | — | — | Pass (RT-136) | Lulus |
| TS-58 | TC-137 | Pass | — | — | Pass (RT-137) | Lulus |
| TS-58 | TC-138 | Pass | — | — | Pass (RT-138) | Lulus |
| TS-59 | TC-139 | Pass | — | — | Pass (RT-139) | Lulus |
| TS-59 | TC-140 | Pass | — | — | Pass (RT-140) | Lulus |
| TS-60 | TC-141 | Pass | — | — | Pass (RT-141) | Lulus |
| TS-60 | TC-142 | **Fail** | TMN-08 | FIX-07 | Pass (RT-142) | Lulus setelah perbaikan |
| TS-60 | TC-143 | **Fail** | TMN-08 | FIX-07 | Pass (RT-143) | Lulus setelah perbaikan |
| TS-60 | TC-144 | Pass | — | — | Pass (RT-144) | Lulus |
| TS-60 | TC-145 | Pass | — | — | Pass (RT-145) | Lulus |
| TS-61 | TC-146 | Pass | — | — | Pass (RT-146) | Lulus |
| TS-61 | TC-147 | Pass | — | — | Pass (RT-147) | Lulus |
| TS-62 | TC-148 | Pass | — | — | Pass (RT-148) | Lulus |
| TS-62 | TC-149 | Pass | — | — | Pass (RT-149) | Lulus |
| TS-63 | TC-150 | Pass | — | — | Pass (RT-150) | Lulus |
| TS-64 | TC-151 | Pass | — | — | Pass (RT-151) | Lulus |
| TS-65 | TC-152 | Pass | — | — | Pass (RT-152) | Lulus |
| TS-65 | TC-153 | Pass | — | — | Pass (RT-153) | Lulus |
| TS-66 | TC-154 | Pass | — | — | Pass (RT-154) | Lulus |
| TS-66 | TC-155 | Pass | — | — | Pass (RT-155) | Lulus |
| TS-66 | TC-156 | Pass | — | — | Pass (RT-156) | Lulus |
| TS-66 | TC-157 | Pass | — | — | Pass (RT-157) | Lulus |
| TS-67 | TC-158 | Pass | — | — | Pass (RT-158) | Lulus |
| TS-67 | TC-159 | Pass | — | — | Pass (RT-159) | Lulus |
| TS-68 | TC-160 | Pass | — | — | Pass (RT-160) | Lulus |
| TS-68 | TC-161 | Pass | — | — | Pass (RT-161) | Lulus |
| TS-69 | TC-162 | Pass | — | — | Pass (RT-162) | Lulus |
| TS-69 | TC-163 | Pass | — | — | Pass (RT-163) | Lulus |
| TS-69 | TC-164 | Pass | — | — | Pass (RT-164) | Lulus |
| TS-69 | TC-165 | Pass | — | — | Pass (RT-165) | Lulus |
| TS-69 | TC-166 | Pass | — | — | Pass (RT-166) | Lulus |
| TS-70 | TC-167 | **Fail** | TMN-02 | FIX-04 | **Not Run** (RT-167) | Dibatalkan (CR-01) |
| TS-71 | TC-168 | Pass | — | — | Pass (RT-168) | Lulus |
| TS-71 | TC-169 | Pass | — | — | Pass (RT-169) | Lulus |
| TS-72 | TC-170 | Pass | — | — | Pass (RT-170) | Lulus |
| TS-72 | TC-171 | Pass | — | — | Pass (RT-171) | Lulus |
| TS-72 | TC-172 | Pass | — | — | Pass (RT-172) | Lulus |
| TS-72 | TC-173 | Pass | — | — | Pass (RT-173) | Lulus |
| TS-73 | TC-174 | Pass | — | — | Pass (RT-174) | Lulus |
| TS-73 | TC-175 | Pass | — | — | Pass (RT-175) | Lulus |
| TS-73 | TC-176 | Pass | — | — | Pass (RT-176) | Lulus |
| TS-73 | TC-177 | Pass | — | — | Pass (RT-177) | Lulus |
| TS-74 | TC-178 | Pass | — | — | Pass (RT-178) | Lulus |
| TS-74 | TC-179 | Pass | — | — | Pass (RT-179) | Lulus |
| TS-75 | TC-180 | Pass | — | — | Pass (RT-180) | Lulus |
| TS-76 | TC-181 | Pass | — | — | Pass (RT-181) | Lulus |
| TS-76 | TC-182 | Pass | — | — | Pass (RT-182) | Lulus |
| TS-77 | TC-183 | Pass | — | — | Pass (RT-183) | Lulus |
| TS-78 | TC-184 | Pass | — | — | Pass (RT-184) | Lulus |
| TS-79 | TC-185 | Pass | — | — | Pass (RT-185) | Lulus |
| TS-80 | TC-186 | Pass | — | — | Pass (RT-186) | Lulus |
| TS-81 | TC-187 | Pass | — | — | Pass (RT-187) | Lulus |
| TS-82 | TC-188 | Pass | — | — | Pass (RT-188) | Lulus |
| TS-82 | TC-189 | Pass | — | — | Pass (RT-189) | Lulus |
| TS-83 | TC-190 | Pass | — | — | Pass (RT-190) | Lulus |
| TS-84 | TC-191 | Pass | — | — | Pass (RT-191) | Lulus |
| TS-84 | TC-192 | Pass | — | — | Pass (RT-192) | Lulus |
| TS-84 | TC-193 | Pass | — | — | Pass (RT-193) | Lulus |
| TS-85 | TC-194 | Pass | — | — | Pass (RT-194) | Lulus |
| TS-85 | TC-195 | Pass | — | — | Pass (RT-195) | Lulus |
| TS-86 | TC-196 | **Fail** | TMN-06 | FIX-03 | Pass (RT-196) | Lulus setelah perbaikan |
| TS-87 | TC-197 | Pass | — | — | Pass (RT-197) | Lulus |
| TS-88 | TC-198 | Pass | — | — | Pass (RT-198) | Lulus |
| TS-89 | TC-199 | Pass | — | — | Pass (RT-199) | Lulus |
| TS-90 | TC-200 | Pass | — | — | Pass (RT-200) | Lulus |
| TS-91 | TC-201 | Pass | — | — | Pass (RT-201) | Lulus |
| TS-92 | TC-202 | Pass | — | — | Pass (RT-202) | Lulus |
