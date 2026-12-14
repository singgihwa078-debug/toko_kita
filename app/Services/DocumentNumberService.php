<?php

namespace App\Services;

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class DocumentNumberService
{
    public function generate(string $prefix, string $table, string $column): string
    {
        $date = now()->format('Ymd');

        do {
            $number = sprintf('%s-%s-%s', $prefix, $date, Str::upper(Str::random(4)));
        } while (DB::table($table)->where($column, $number)->exists());

        return $number;
    }
}
