<?php

namespace App\Support;

use Illuminate\Support\Facades\DB;

class SqlHelper
{
    public static function driver(): string
    {
        return DB::connection()->getDriverName();
    }

    public static function likeOperator(): string
    {
        return self::driver() === 'pgsql' ? 'ilike' : 'like';
    }

    public static function likePattern(string $query): string
    {
        if (self::driver() === 'sqlite') {
            return "%{$query}%";
        }

        $escaped = str_replace(['\\', '%', '_'], ['\\\\', '\\%', '\\_'], $query);

        return "%{$escaped}%";
    }

    public static function castText(string $column): string
    {
        return in_array(self::driver(), ['mysql', 'mariadb'], true)
            ? "CAST({$column} AS CHAR)"
            : "CAST({$column} AS TEXT)";
    }

    public static function concat(string ...$parts): string
    {
        return in_array(self::driver(), ['mysql', 'mariadb'], true)
            ? 'CONCAT(' . implode(', ', $parts) . ')'
            : implode(' || ', $parts);
    }
}
