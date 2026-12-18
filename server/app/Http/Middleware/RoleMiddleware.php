<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

class RoleMiddleware
{
    public function handle(Request $request, Closure $next, ...$roles): Response
    {
        $user = $request->user();

        if (! $user || ! in_array($user->role, $roles)) {
            return response()->json([
                'message' => 'Unauthorized Access. Insufficient Permissions.',
            ], 403);
        }

        if ($user->role === 'seller' && $user->seller_status !== 'approved') {
            return response()->json([
                'message' => 'আপনার seller account এখনো সক্রিয় নয়।',
            ], 403);
        }

        if (in_array($user->role, ['admin', 'employee'], true) && in_array($user->role, $roles, true)) {
            $token = $user->currentAccessToken();
            $expirationMinutes = $user->role === 'admin'
                ? (int) config('admin.token_expiration_minutes', 60)
                : (int) config('management.employee_token_expiration_minutes', 480);

            if (
                $token instanceof PersonalAccessToken
                && $token->created_at instanceof Carbon
                && $token->created_at->lte(now()->subMinutes($expirationMinutes))
            ) {
                $token->delete();

                return response()->json([
                    'message' => 'আপনার কর্মী লগইনের মেয়াদ শেষ। আবার লগইন করুন।',
                ], 401);
            }
        }

        return $next($request);
    }
}
