<?php

namespace App\Http\Controllers;

use App\Models\GmailConnection;
use App\Models\User;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

class GmailMarketingController extends Controller
{
    private const GMAIL_SEND_SCOPE = 'https://www.googleapis.com/auth/gmail.send';

    public function status(Request $request): JsonResponse
    {
        $connection = GmailConnection::query()->where('user_id', $request->user()->id)->first();
        $missingConfiguration = collect([
            'GMAIL_CLIENT_ID' => config('services.gmail.client_id'),
            'GMAIL_CLIENT_SECRET' => config('services.gmail.client_secret'),
        ])->filter(fn ($value) => ! filled($value))->keys()->values();

        return response()->json([
            'configured' => $missingConfiguration->isEmpty(),
            'missing_configuration' => $missingConfiguration,
            'redirect_uri' => config('services.gmail.redirect'),
            'connected' => $connection !== null,
            'email' => $connection?->email,
        ]);
    }

    public function connect(Request $request): JsonResponse
    {
        abort_unless($this->isConfigured(), 503, 'Gmail OAuth is not configured on the server.');

        $state = Str::random(64);
        Cache::put($this->stateCacheKey($state), (string) $request->user()->id, now()->addMinutes(10));

        $query = http_build_query([
            'client_id' => config('services.gmail.client_id'),
            'redirect_uri' => config('services.gmail.redirect'),
            'response_type' => 'code',
            'scope' => 'openid email '.self::GMAIL_SEND_SCOPE,
            'access_type' => 'offline',
            'prompt' => 'consent select_account',
            'include_granted_scopes' => 'true',
            'state' => $state,
        ]);

        return response()->json([
            'url' => 'https://accounts.google.com/o/oauth2/v2/auth?'.$query,
        ]);
    }

    public function callback(Request $request): Response
    {
        $state = $request->query('state');
        $userId = is_string($state) ? Cache::pull($this->stateCacheKey($state)) : null;
        if (! $userId) {
            return response()->view('gmail.oauth-result', [
                'success' => false,
                'message' => 'The Gmail connection request expired or could not be verified. Please try again.',
            ], 400);
        }

        if ($request->query('error')) {
            return response()->view('gmail.oauth-result', [
                'success' => false,
                'message' => 'Gmail connection was cancelled.',
            ]);
        }

        $admin = User::query()->whereKey($userId)->where('role', 'admin')->first();
        $code = $request->query('code');
        if (! $admin || ! is_string($code) || ! $this->isConfigured()) {
            return response()->view('gmail.oauth-result', [
                'success' => false,
                'message' => 'Gmail could not be connected. Please return to the admin page and try again.',
            ], 400);
        }

        try {
            $tokens = Http::asForm()
                ->acceptJson()
                ->timeout(15)
                ->post('https://oauth2.googleapis.com/token', [
                    'code' => $code,
                    'client_id' => config('services.gmail.client_id'),
                    'client_secret' => config('services.gmail.client_secret'),
                    'redirect_uri' => config('services.gmail.redirect'),
                    'grant_type' => 'authorization_code',
                ])
                ->throw()
                ->json();

            $accessToken = $tokens['access_token'] ?? null;
            if (! is_string($accessToken) || $accessToken === '') {
                throw new \RuntimeException('Google did not return an access token.');
            }

            $profile = Http::withToken($accessToken)
                ->acceptJson()
                ->timeout(15)
                ->get('https://www.googleapis.com/oauth2/v2/userinfo')
                ->throw()
                ->json();

            $email = $profile['email'] ?? null;
            if (! is_string($email) || ! filter_var($email, FILTER_VALIDATE_EMAIL)) {
                throw new \RuntimeException('Google did not return a valid Gmail address.');
            }

            $connection = GmailConnection::query()->firstOrNew(['user_id' => $admin->id]);
            $refreshToken = $tokens['refresh_token'] ?? null;
            if (! is_string($refreshToken) || $refreshToken === '') {
                $refreshToken = strtolower((string) $connection->email) === strtolower($email)
                    ? $connection->refresh_token
                    : null;
            }
            if (! is_string($refreshToken) || $refreshToken === '') {
                throw new \RuntimeException('Google did not grant offline access. Please reconnect and approve access.');
            }

            $connection->fill([
                'email' => $email,
                'refresh_token' => $refreshToken,
            ])->save();
        } catch (RequestException|ConnectionException $exception) {
            Log::warning('Gmail OAuth request failed.', ['admin_id' => $admin->id]);

            return response()->view('gmail.oauth-result', [
                'success' => false,
                'message' => 'Google could not complete the Gmail connection. Check the OAuth configuration and try again.',
            ], 502);
        } catch (\RuntimeException $exception) {
            Log::warning('Gmail OAuth response was incomplete.', ['admin_id' => $admin->id]);

            return response()->view('gmail.oauth-result', [
                'success' => false,
                'message' => $exception->getMessage(),
            ], 502);
        }

        return response()->view('gmail.oauth-result', [
            'success' => true,
            'message' => 'Gmail is connected. You can close this window and return to the admin page.',
        ]);
    }

    public function disconnect(Request $request): JsonResponse
    {
        GmailConnection::query()->where('user_id', $request->user()->id)->delete();

        return response()->json(['message' => 'Gmail disconnected.']);
    }

    public function send(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'customer_ids' => ['required', 'array', 'min:1', 'max:50'],
            'customer_ids.*' => ['required', 'integer', 'distinct'],
            'subject' => ['required', 'string', 'max:200', 'regex:/^[^\r\n]*$/'],
            'message' => ['required', 'string', 'max:10000'],
            'marketing_consent_confirmed' => ['accepted'],
        ]);

        $connection = GmailConnection::query()->where('user_id', $request->user()->id)->first();
        if (! $connection) {
            return response()->json(['message' => 'Connect a Gmail account before sending email.'], 409);
        }

        $customers = User::query()
            ->where('role', 'customer')
            ->whereIn('id', $validated['customer_ids'])
            ->get(['id', 'email']);

        if ($customers->count() !== count($validated['customer_ids'])) {
            throw ValidationException::withMessages([
                'customer_ids' => ['Select only existing customer accounts.'],
            ]);
        }

        foreach ($customers as $customer) {
            if (! is_string($customer->email) || ! filter_var($customer->email, FILTER_VALIDATE_EMAIL)) {
                throw ValidationException::withMessages([
                    'customer_ids' => ['Every selected customer must have a valid email address.'],
                ]);
            }
        }

        try {
            $accessToken = $this->refreshAccessToken($connection);
        } catch (RequestException|ConnectionException $exception) {
            Log::warning('Gmail access token refresh failed.', ['admin_id' => $request->user()->id]);

            return response()->json([
                'message' => 'Gmail authorization expired or was revoked. Disconnect and reconnect Gmail before sending.',
            ], 502);
        } catch (\RuntimeException $exception) {
            Log::warning('Gmail access token response was incomplete.', ['admin_id' => $request->user()->id]);

            return response()->json([
                'message' => 'Google did not provide an access token. Disconnect and reconnect Gmail before sending.',
            ], 502);
        }

        $sent = 0;
        $sentCustomerIds = [];
        foreach ($customers as $customer) {
            $rawMessage = $this->buildRawMessage(
                $connection->email,
                $customer->email,
                $validated['subject'],
                $validated['message'],
            );

            try {
                Http::withToken($accessToken)
                    ->acceptJson()
                    ->timeout(15)
                    ->post('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', [
                        'raw' => rtrim(strtr(base64_encode($rawMessage), '+/', '-_'), '='),
                    ])
                    ->throw();
                $sent++;
                $sentCustomerIds[] = (string) $customer->id;
            } catch (RequestException|ConnectionException $exception) {
                Log::warning('Gmail message delivery failed.', [
                    'admin_id' => $request->user()->id,
                    'sent_count' => $sent,
                ]);

                return response()->json([
                    'message' => 'Gmail stopped accepting messages. Reconnect if needed, then retry only the unsent recipients.',
                    'sent' => $sent,
                    'sent_customer_ids' => $sentCustomerIds,
                    'failed_customer_id' => (string) $customer->id,
                    'failed' => $customer->email,
                ], 502);
            }
        }

        return response()->json(['sent' => $sent]);
    }

    private function refreshAccessToken(GmailConnection $connection): string
    {
        $tokens = Http::asForm()
            ->acceptJson()
            ->timeout(15)
            ->post('https://oauth2.googleapis.com/token', [
                'client_id' => config('services.gmail.client_id'),
                'client_secret' => config('services.gmail.client_secret'),
                'refresh_token' => $connection->refresh_token,
                'grant_type' => 'refresh_token',
            ])
            ->throw()
            ->json();

        $accessToken = $tokens['access_token'] ?? null;
        if (! is_string($accessToken) || $accessToken === '') {
            throw new \RuntimeException('Google did not return an access token.');
        }

        return $accessToken;
    }

    private function buildRawMessage(string $from, string $to, string $subject, string $message): string
    {
        return "From: {$from}\r\n"
            ."To: {$to}\r\n"
            .'Subject: =?UTF-8?B?'.base64_encode($subject)."?=\r\n"
            ."MIME-Version: 1.0\r\n"
            ."Content-Type: text/plain; charset=UTF-8\r\n"
            ."Content-Transfer-Encoding: base64\r\n\r\n"
            .chunk_split(base64_encode($message));
    }

    private function isConfigured(): bool
    {
        return filled(config('services.gmail.client_id'))
            && filled(config('services.gmail.client_secret'))
            && filled(config('services.gmail.redirect'));
    }

    private function stateCacheKey(string $state): string
    {
        return 'gmail_oauth_state:'.hash('sha256', $state);
    }
}
