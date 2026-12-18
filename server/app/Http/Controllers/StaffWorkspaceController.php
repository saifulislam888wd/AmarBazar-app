<?php

namespace App\Http\Controllers;

use App\Models\StaffWorkspaceRecord;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StaffWorkspaceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate(['module_key' => ['required', 'string', 'max:100']]);
        $records = StaffWorkspaceRecord::query()
            ->where('module_key', $validated['module_key'])
            ->with('employee:id,name,username')
            ->latest()
            ->get();

        return response()->json(['data' => $records]);
    }

    public function store(Request $request): JsonResponse
    {
        $record = StaffWorkspaceRecord::query()->create($this->validated($request));

        return response()->json(['data' => $record->load('employee:id,name,username')], 201);
    }

    public function update(Request $request, StaffWorkspaceRecord $record): JsonResponse
    {
        $record->update($this->validated($request));

        return response()->json(['data' => $record->refresh()->load('employee:id,name,username')]);
    }

    public function destroy(StaffWorkspaceRecord $record): JsonResponse
    {
        $record->delete();

        return response()->json(['message' => 'Staff workspace record deleted.']);
    }

    private function validated(Request $request): array
    {
        return $request->validate([
            'module_key' => ['required', 'string', 'max:100'],
            'title' => ['required', 'string', 'max:180'],
            'employee_id' => ['nullable', 'integer', 'exists:users,id'],
            'status' => ['required', 'string', 'max:40'],
            'event_date' => ['nullable', 'date'],
            'details' => ['nullable', 'string', 'max:5000'],
        ]);
    }
}
