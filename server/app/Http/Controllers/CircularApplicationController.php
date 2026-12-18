<?php

namespace App\Http\Controllers;

use App\Models\CircularApplication;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CircularApplicationController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'applicant_name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'phone' => ['required', 'string', 'max:32'],
            'nid_number' => ['nullable', 'string', 'digits_between:10,17'],
            'date_of_birth' => ['nullable', 'date', 'before:today'],
            'gender' => ['nullable', 'string', 'max:32'],
            'address' => ['nullable', 'string', 'max:2000'],
            'applied_position' => ['required', 'string', 'max:180'],
            'education' => ['required', 'string', 'max:255'],
            'experience_years' => ['nullable', 'integer', 'min:0', 'max:60'],
            'skills' => ['nullable', 'string', 'max:4000'],
            'resume_url' => ['nullable', 'url', 'max:2048'],
            'cover_letter' => ['required', 'string', 'max:5000'],
        ]);

        $application = CircularApplication::query()->create($validated);

        return response()->json([
            'message' => 'আপনার সার্কুলার আবেদন সফলভাবে জমা হয়েছে।',
            'data' => ['id' => $application->id, 'status' => $application->status],
        ], 201);
    }

    public function index(): JsonResponse
    {
        return response()->json(['data' => CircularApplication::query()->latest()->get()]);
    }

}
