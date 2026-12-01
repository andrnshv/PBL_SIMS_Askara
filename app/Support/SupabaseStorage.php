<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;

class SupabaseStorage
{
    private static function base(): string
    {
        $url = rtrim((string) config('services.supabase.url'), '/');

        return $url !== '' ? $url . '/storage/v1/object' : '';
    }

    private static function bucket(): string
    {
        return (string) config('services.supabase.bucket');
    }

    private static function headers(): array
    {
        $key = (string) config('services.supabase.key');

        $headers = ['apikey' => $key];

        // Key lama (service_role) berupa JWT dan perlu dikirim juga sebagai Bearer.
        if (str_starts_with($key, 'eyJ')) {
            $headers['Authorization'] = 'Bearer ' . $key;
        }

        return $headers;
    }

    /** Unggah file, kembalikan path (mis. variants/abc.jpg). Melempar exception jika gagal. */
    public static function upload(UploadedFile $file, string $folder = 'variants'): string
    {
        $ext = $file->extension() ?: 'bin';
        $mime = $file->getMimeType() ?: 'application/octet-stream';
        $path = $folder . '/' . Str::uuid() . '.' . $ext;

        Http::timeout(10)
            ->withHeaders(self::headers())
            ->withBody($file->get(), $mime)
            ->post(self::base() . '/' . self::bucket() . '/' . $path)
            ->throw();

        return $path;
    }

    public static function delete(string $path): void
    {
        if (self::base() === '' || self::bucket() === '') {
            return;
        }

        Http::timeout(10)
            ->withHeaders(self::headers())
            ->delete(self::base() . '/' . self::bucket() . '/' . $path)
            ->throw();
    }

    public static function url(?string $path): ?string
    {
        if (! $path) {
            return null;
        }

        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }

        $base = self::base();
        $bucket = self::bucket();

        if ($base === '' || $bucket === '') {
            return null;
        }

        return $base . '/public/' . $bucket . '/' . ltrim($path, '/');
    }
}