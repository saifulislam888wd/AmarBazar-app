<?php

namespace App\Http\Controllers;

use App\Models\CustomerAudioAnnouncement;
use App\Models\ThemeSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class CustomerAudioAnnouncementController extends Controller
{
    public function index(): JsonResponse
    {
        $settings = ThemeSetting::query()->first();
        $tracks = $settings?->customer_audio_active
            ? CustomerAudioAnnouncement::query()->where('is_active', true)->orderBy('sort_order')->orderBy('id')->get()
            : collect();

        return response()->json(['data' => $tracks->map(fn (CustomerAudioAnnouncement $track) => $this->present($track))->values()]);
    }

    public function adminIndex(): JsonResponse
    {
        $settings = ThemeSetting::query()->first() ?? new ThemeSetting();

        return response()->json([
            'data' => [
                'is_active' => (bool) $settings->customer_audio_active,
                'audios' => CustomerAudioAnnouncement::query()->orderBy('sort_order')->orderBy('id')->get()
                    ->map(fn (CustomerAudioAnnouncement $track) => $this->present($track))->values(),
            ],
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'audio' => ['nullable', 'file', 'mimes:mp3,wav,ogg,m4a,aac', 'max:20480'],
            'audios' => ['nullable', 'array', 'max:20'],
            'audios.*' => ['nullable', 'file', 'mimes:mp3,wav,ogg,m4a,aac', 'max:20480'],
            'is_active' => ['required', 'boolean'],
        ]);

        $settings = ThemeSetting::query()->first() ?? new ThemeSetting();
        $settings->customer_audio_active = $validated['is_active'];
        $settings->save();

        $audioFiles = array_values(array_filter([
            $request->file('audio'),
            ...($request->file('audios') ?: []),
        ]));

        $nextOrder = (int) CustomerAudioAnnouncement::query()->max('sort_order') + 1;
        foreach ($audioFiles as $audio) {
            $path = $audio->store('customer-announcements', 'public');
            if ($path === false) {
                throw new \RuntimeException('Could not store the customer audio file.');
            }

            CustomerAudioAnnouncement::query()->create([
                'file_path' => $path,
                'filename' => $audio->getClientOriginalName(),
                'is_active' => true,
                'sort_order' => $nextOrder++,
            ]);
        }

        return $this->adminIndex();
    }

    public function update(Request $request, CustomerAudioAnnouncement $announcement): JsonResponse
    {
        $validated = $request->validate(['is_active' => ['required', 'boolean']]);
        $announcement->is_active = $validated['is_active'];
        $announcement->save();

        return response()->json(['data' => $this->present($announcement->refresh())]);
    }

    public function reorder(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array'],
            'ids.*' => ['required', 'integer', 'exists:customer_audio_announcements,id'],
        ]);

        DB::transaction(function () use ($validated): void {
            foreach ($validated['ids'] as $sortOrder => $id) {
                CustomerAudioAnnouncement::query()
                    ->whereKey($id)
                    ->update(['sort_order' => $sortOrder]);
            }
        });

        return $this->adminIndex();
    }

    public function destroy(CustomerAudioAnnouncement $announcement): JsonResponse
    {
        Storage::disk('public')->delete($announcement->file_path);
        $announcement->delete();

        return response()->json(['message' => 'Customer audio track deleted.']);
    }

    private function present(CustomerAudioAnnouncement $track): array
    {
        return [
            'id' => $track->id,
            'audio_url' => url(Storage::disk('public')->url($track->file_path)),
            'audio_filename' => $track->filename,
            'is_active' => (bool) $track->is_active,
            'sort_order' => (int) $track->sort_order,
        ];
    }
}
