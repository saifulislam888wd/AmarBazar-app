<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use RuntimeException;

class TranslationController extends Controller
{
    public function translate(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'text' => ['required', 'string', 'max:5000'],
            'language' => ['required', 'in:en,bn'],
        ]);

        $text = $validated['text'];
        $language = $validated['language'];
        $cacheKey = 'translation:' . $language . ':' . sha1($text);

        $translation = Cache::remember($cacheKey, now()->addDay(), function () use ($text, $language) {
            $response = Http::acceptJson()
                ->timeout(10)
                ->get('https://translate.googleapis.com/translate_a/single', [
                    'client' => 'gtx',
                    'sl' => 'auto',
                    'tl' => $language,
                    'dt' => 't',
                    'q' => $text,
                ])
                ->throw();

            $parts = $response->json()[0] ?? [];
            $translation = implode('', array_map(
                fn (array $part) => $part[0] ?? '',
                $parts
            ));

            if ($translation === '') {
                throw new RuntimeException('Translation service returned an empty response.');
            }

            return $translation;
        });

        return response()->json(['translation' => $translation]);
    }
}
