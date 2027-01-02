<?php

namespace App\Http\Controllers;

use App\Models\EmployeeApplication;
use App\Models\AdminSidebarItem;
use App\Models\EmployeePosition;
use App\Models\ManagementLoginGrant;
use App\Models\User;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Socialite;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

class AuthController extends Controller
{
    public function verifyOfficeControlPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'password' => ['required', 'string', 'max:255'],
        ]);

        if (! Hash::check($validated['password'], $request->user()->password)) {
            return response()->json(['message' => 'পাসওয়ার্ড সঠিক নয়।'], 422);
        }

        return response()->json(['verified' => true]);
    }

    public function requestOfficeControlPasswordReset(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_id' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', 'max:32'],
        ]);

        $user = $this->findAdminForPhoneReset($validated['user_id'], $validated['phone']);
        $genericResponse = ['message' => 'তথ্য মিললে নিবন্ধিত মোবাইলে OTP পাঠানো হয়েছে।'];
        if (! $user) return response()->json($genericResponse);

        $twilio = config('services.twilio');
        if (blank($twilio['account_sid'] ?? null) || blank($twilio['auth_token'] ?? null) || blank($twilio['from'] ?? null)) {
            return response()->json(['message' => 'Password recovery-এর SMS service এখনো configure করা হয়নি।'], 503);
        }

        $otp = (string) random_int(100000, 999999);
        try {
            $smsResponse = Http::asForm()
                ->withBasicAuth($twilio['account_sid'], $twilio['auth_token'])
                ->timeout(12)
                ->post('https://api.twilio.com/2010-04-01/Accounts/'.$twilio['account_sid'].'/Messages.json', [
                    'From' => $twilio['from'],
                    'To' => $user->phone,
                    'Body' => 'Your AmarBazar Office Control password reset code is '.$otp.'. It expires in 10 minutes.',
                ]);
            $smsResponse->throw();
        } catch (\Throwable $error) {
            report($error);
            return response()->json(['message' => 'OTP পাঠানো যায়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।'], 503);
        }

        $expiresAt = now()->addMinutes(10);
        Cache::put($this->officeControlResetCacheKey($user->id), [
            'otp_hash' => Hash::make($otp),
            'attempts' => 0,
            'expires_at' => $expiresAt->timestamp,
        ], $expiresAt);

        return response()->json($genericResponse);
    }

    public function resetOfficeControlPassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_id' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', 'max:32'],
            'otp' => ['required', 'digits:6'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = $this->findAdminForPhoneReset($validated['user_id'], $validated['phone']);
        $cacheKey = $user ? $this->officeControlResetCacheKey($user->id) : '';
        $challenge = $cacheKey ? Cache::get($cacheKey) : null;
        if (! $user || ! is_array($challenge) || ! Hash::check($validated['otp'], $challenge['otp_hash'] ?? '')) {
            if ($cacheKey && is_array($challenge)) {
                $challenge['attempts'] = (int) ($challenge['attempts'] ?? 0) + 1;
                if ($challenge['attempts'] >= 5) Cache::forget($cacheKey);
                else Cache::put($cacheKey, $challenge, max(1, (int) ($challenge['expires_at'] ?? now()->timestamp) - now()->timestamp));
            }
            return response()->json(['message' => 'তথ্য বা OTP সঠিক নয়, অথবা OTP-এর মেয়াদ শেষ হয়েছে।'], 422);
        }

        $user->forceFill(['password' => $validated['password']])->save();
        $currentTokenId = $request->user()->currentAccessToken()?->getKey();
        $user->tokens()->when($currentTokenId, fn ($query) => $query->where('id', '!=', $currentTokenId))->delete();
        Cache::forget($cacheKey);

        return response()->json(['message' => 'নতুন password সেট হয়েছে।']);
    }

    private function findAdminForPhoneReset(string $userId, string $phone): ?User
    {
        $user = User::query()
            ->where('role', 'admin')
            ->where(function ($query) use ($userId) {
                $query->where('username', strtolower(trim($userId)));
                if (ctype_digit($userId)) $query->orWhere('id', (int) $userId);
            })
            ->first();

        if (! $user || ! $user->phone || $this->normalizeResetPhone($user->phone) !== $this->normalizeResetPhone($phone)) {
            return null;
        }

        return $user;
    }

    private function normalizeResetPhone(string $phone): string
    {
        $digits = preg_replace('/\D+/', '', $phone) ?? '';
        return str_starts_with($digits, '880') ? '0'.substr($digits, 3) : $digits;
    }

    private function officeControlResetCacheKey(int|string $userId): string
    {
        return 'office-control-password-reset:'.$userId;
    }

    private function profilePhotoUrl(User $user): ?string
    {
        return $user->profile_photo_path
            ? url('/api/storage/'.$user->profile_photo_path)
            : null;
    }

    private function customerUserPayload(User $user): array
    {
        return array_merge($user->toArray(), [
            'profilePic' => $this->profilePhotoUrl($user),
        ]);
    }

    public function profile(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json([
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'shippingAddress' => $user->shipping_address,
            'profilePic' => $this->profilePhotoUrl($user),
        ]);
    }

    public function updateProfilePhoto(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'photo' => ['required', 'image', 'mimes:jpeg,png,webp', 'max:5120'],
        ]);

        $user = $request->user();
        $path = $validated['photo']->store('customer-profiles', 'public');

        if ($path === false) {
            throw new \RuntimeException('Could not store the uploaded profile photo.');
        }

        $previousPath = $user->profile_photo_path;
        $user->profile_photo_path = $path;
        $user->save();

        if ($previousPath && $previousPath !== $path) {
            Storage::disk('public')->delete($previousPath);
        }

        return response()->json([
            'message' => 'Profile photo updated.',
            'profilePic' => $this->profilePhotoUrl($user),
        ]);
    }

    public function updateShippingAddress(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'address' => ['required', 'string', 'max:2000'],
            'city' => ['required', 'string', 'max:255'],
            'phone' => ['required', 'string', 'max:32'],
        ]);

        $user = $request->user();
        $user->phone = $validated['phone'];
        $user->shipping_address = [
            'address' => $validated['address'],
            'city' => $validated['city'],
            'phone' => $validated['phone'],
        ];
        $user->save();

        return response()->json([
            'message' => 'Delivery address saved.',
            'shippingAddress' => $user->shipping_address,
        ]);
    }

    // রেজিস্ট্রেশন মেথড (কাস্টমার অ্যাকাউন্ট তৈরির জন্য)
    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255|unique:users,email',
            'password' => 'required|string|min:8|confirmed',
            'role' => 'sometimes|in:customer',
        ]);

        $user = new User([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => $validated['password'],
        ]);
        $user->role = 'customer';
        $user->save();

        $token = $user->createToken('auth_token', ['*'], now()->addDays(30))->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Registration successful',
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $this->customerUserPayload($user),
        ], 201);
    }

    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => 'required|email',
            'password' => 'required',
            'role' => 'required|in:customer',
        ]);

        $user = User::where('email', $validated['email'])->first();

        if (! $user || ! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['প্রদানকৃত তথ্য সঠিক নয়।'],
            ]);
        }

        // সিকিউরিটি চেক: ইউজার সঠিক প্যানেল থেকে লগইন করছে কি না
        if ($user->role !== $validated['role']) {
            return response()->json([
                'message' => 'আপনার এই প্যানেলে প্রবেশ করার অনুমতি নেই।',
            ], 403);
        }

        $token = $user->createToken('auth_token', ['*'], now()->addDays(30))->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Login successful',
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $this->customerUserPayload($user),
        ]);
    }

    public function googleLogin(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'credential' => ['required', 'string', 'max:8192'],
        ]);
        $clientId = (string) config('services.google.client_id');

        if ($clientId === '') {
            return response()->json(['message' => 'Google sign-in is not configured.'], 503);
        }

        try {
            $googleResponse = Http::acceptJson()
                ->timeout(5)
                ->get('https://oauth2.googleapis.com/tokeninfo', [
                    'id_token' => $validated['credential'],
                ]);
        } catch (ConnectionException $exception) {
            report($exception);

            return response()->json(['message' => 'Google sign-in is temporarily unavailable. Please try again.'], 503);
        }

        $claims = $googleResponse->json();
        $emailVerified = is_array($claims)
            && in_array($claims['email_verified'] ?? null, [true, 'true'], true);

        if (
            ! $googleResponse->successful()
            || ! is_array($claims)
            || ($claims['aud'] ?? null) !== $clientId
            || ! in_array($claims['iss'] ?? null, ['accounts.google.com', 'https://accounts.google.com'], true)
            || (int) ($claims['expires_in'] ?? 0) <= 0
            || ! is_string($claims['sub'] ?? null)
            || ! $emailVerified
            || ! filter_var($claims['email'] ?? null, FILTER_VALIDATE_EMAIL)
        ) {
            throw ValidationException::withMessages([
                'credential' => ['Google sign-in credential is invalid or expired.'],
            ]);
        }

        $email = Str::lower($claims['email']);
        $user = User::where('email', $email)->first();

        if ($user && $user->role !== 'customer') {
            return response()->json(['message' => 'This email is already used by a non-customer account.'], 403);
        }

        if (! $user) {
            $user = new User([
                'name' => Str::limit(trim((string) ($claims['name'] ?? '')) ?: Str::before($email, '@'), 255, ''),
                'email' => $email,
                'password' => Str::random(64),
            ]);
            $user->role = 'customer';
            $user->email_verified_at = now();
            $user->save();
        }

        $token = $user->createToken('auth_token', ['*'], now()->addDays(30))->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Google sign-in successful',
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $this->customerUserPayload($user),
        ]);
    }

    public function registerSeller(Request $request): JsonResponse
    {
        $request->merge(['email' => strtolower(trim((string) $request->input('email')))]);
        $username = $request->input('username');
        if (is_string($username)) {
            $request->merge(['username' => strtolower(trim($username))]);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => [
                'required',
                'string',
                'alpha_dash',
                'min:3',
                'max:50',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (User::query()->whereRaw('LOWER(username) = ?', [strtolower((string) $value)])->exists()) {
                        $fail('এই User ID ইতিমধ্যে ব্যবহৃত হয়েছে।');
                    }
                },
            ],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        $user = new User([
            'name' => $validated['name'],
            'username' => $validated['username'],
            'email' => strtolower($validated['email']),
            'password' => $validated['password'],
        ]);
        $user->role = 'seller';
        $user->seller_status = 'pending';
        $user->save();

        return response()->json([
            'status' => 'pending',
            'message' => 'আপনার seller আবেদন জমা হয়েছে। Admin অনুমোদনের পর login করতে পারবেন।',
            'username' => $user->username,
        ], 201);
    }

    public function loginSeller(Request $request): JsonResponse
    {
        $username = $request->input('username');
        if (is_string($username)) {
            $request->merge(['username' => strtolower(trim($username))]);
        }

        $validated = $request->validate([
            'username' => ['required', 'string', 'max:50'],
            'password' => ['required', 'string'],
        ]);
        $user = User::query()->where('username', $validated['username'])->first();
        if (! $user && str_contains($validated['username'], '@')) {
            $user = User::query()->where('email', $validated['username'])->first();
        }

        if (! $user || $user->role !== 'seller' || ! Hash::check($validated['password'], $user->password)) {
            throw ValidationException::withMessages([
                'username' => ['প্রদানকৃত তথ্য সঠিক নয়।'],
            ]);
        }

        if ($user->seller_status !== 'approved') {
            throw ValidationException::withMessages([
                'username' => [
                    $user->seller_status === 'rejected'
                        ? 'আপনার seller আবেদন অনুমোদিত হয়নি।'
                        : 'আপনার seller আবেদনটি এখনো যাচাই করা হচ্ছে।',
                ],
            ]);
        }

        $token = $user->createToken('seller_auth', ['*'], now()->addDays(30))->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Login successful',
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $user,
        ]);
    }

    public function registerEmployee(Request $request): JsonResponse
    {
        $positionId = $request->input('employee_position_id');
        if (is_int($positionId)) {
            $request->merge(['employee_position_id' => (string) $positionId]);
        } elseif (is_string($positionId)) {
            $positionId = trim($positionId);
            if (preg_match('~^/?\^?([0-9]+)\$?/?i?$~iD', $positionId, $matches) === 1) {
                $request->merge(['employee_position_id' => $matches[1]]);
            }
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'nid_number' => [
                'required',
                'string',
                'digits_between:10,17',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    $nid = trim((string) $value);
                    if (! in_array(strlen($nid), [10, 13, 17], true)) {
                        $fail('NID নম্বর ১০, ১৩ অথবা ১৭ সংখ্যার হতে হবে।');
                        return;
                    }
                    $existsInUsers = User::query()->where('nid_number', $nid)->exists();
                    $existsInApplications = EmployeeApplication::query()->where('nid_number', $nid)->where('status', 'pending')->exists();
                    if ($existsInUsers || $existsInApplications) {
                        $fail('এই NID নম্বরটি আগে ব্যবহার করা হয়েছে।');
                    }
                },
            ],
            'date_of_birth' => ['required', 'date', 'before:today'],
            'address' => ['required', 'string', 'max:1000'],
            'employee_position_id' => [
                'required',
                'integer',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    if (! EmployeePosition::query()->whereKey((int) $value)->exists()) {
                        $fail('নির্বাচিত পদটি পাওয়া যায়নি।');
                    }
                },
            ],
            'username' => [
                'required',
                'string',
                'regex:/^(?=.*[@._-])[A-Za-z0-9@._-]+$/',
                'min:3',
                'max:50',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    $username = strtolower(trim((string) $value));
                    $existsInUsers = User::query()->whereRaw('LOWER(username) = ?', [$username])->exists();
                    $existsInApplications = EmployeeApplication::query()
                        ->whereRaw('LOWER(username) = ?', [$username])
                        ->where('status', 'pending')
                        ->exists();

                    if ($existsInUsers || $existsInApplications) {
                        $fail('এই User ID ইতিমধ্যে ব্যবহৃত হয়েছে।');
                    }
                },
            ],
            'email' => [
                'required',
                'email',
                'max:255',
                function (string $attribute, mixed $value, \Closure $fail): void {
                    $email = strtolower(trim((string) $value));
                    $existsInUsers = User::query()->whereRaw('LOWER(email) = ?', [$email])->exists();
                    $existsInApplications = EmployeeApplication::query()
                        ->whereRaw('LOWER(email) = ?', [$email])
                        ->where('status', 'pending')
                        ->exists();

                    if ($existsInUsers || $existsInApplications) {
                        $fail('এই ইমেইল দিয়ে account বা আবেদন আগে থেকেই আছে।');
                    }
                },
            ],
            'password' => ['required', 'string', 'min:8', 'confirmed'],
            'office_layer_id' => ['required', 'string', 'exists:admin_sidebar_items,_id'],
        ]);

        $application = EmployeeApplication::query()->create([
            'name' => trim($validated['name']),
            'nid_number' => trim($validated['nid_number']),
            'date_of_birth' => $validated['date_of_birth'],
            'address' => trim($validated['address']),
            'username' => strtolower(trim($validated['username'])),
            'email' => strtolower(trim($validated['email'])),
            'password' => $validated['password'],
            'office_layer_id' => $validated['office_layer_id'],
            'employee_position_id' => $validated['employee_position_id'],
            'status' => 'pending',
        ]);

        return response()->json([
            'status' => 'pending',
            'message' => 'আপনার কর্মচারী account-এর আবেদন জমা হয়েছে। Admin অনুমোদনের পর User ID ও পাসওয়ার্ড দিয়ে login করতে পারবেন।',
            'application_id' => $application->id,
        ], 201);
    }

    public function employeeOfficeLayers(): JsonResponse
    {
        $defaults = [
            ['id' => 'Product', 'name' => 'Product Management', 'icon' => '📦'],
            ['id' => 'Order', 'name' => 'Order Management', 'icon' => '🧾'],
            ['id' => 'Customer', 'name' => 'Customer Management', 'icon' => '👥'],
            ['id' => 'Financial', 'name' => 'Financial Management', 'icon' => '💳'],
            ['id' => 'SupportReviews', 'name' => 'Support Management', 'icon' => '💬'],
            ['id' => 'Inventory', 'name' => 'Inventory Management', 'icon' => '🏬'],
            ['id' => 'Marketing', 'name' => 'Marketing Management', 'icon' => '📣'],
            ['id' => 'AdminStaffOverview', 'name' => 'Staff Management', 'icon' => '🧑‍💼'],
        ];

        foreach ($defaults as $default) {
            AdminSidebarItem::query()->firstOrCreate(
                ['_id' => $default['id']],
                ['name' => $default['name'], 'icon' => $default['icon'], 'parent_id' => null],
            );
        }

        return response()->json([
            'data' => AdminSidebarItem::query()->orderBy('created_at')->get(['_id', 'name'])
                ->map(fn (AdminSidebarItem $item) => ['id' => (string) $item->id, 'name' => $item->name])
                ->values(),
        ]);
    }

    public function managementLogin(Request $request): JsonResponse
    {
        abort_unless(config('management.password_login_enabled'), 404);

        $role = $request->input('role');
        $identifierField = 'username';
        $identifier = $request->input($identifierField);
        if (is_string($identifier)) {
            $request->merge([$identifierField => strtolower(trim($identifier))]);
        }

        $validated = $request->validate([
            $identifierField => ['required', 'string', 'max:255'],
            'password' => ['required', 'string'],
            'role' => ['required', 'in:admin,employee'],
        ]);
        $user = User::query()->whereRaw('LOWER(username) = ?', [$validated[$identifierField]])->first();
        if (! $user && str_contains($validated[$identifierField], '@')) {
            $legacyUser = User::query()
                ->whereRaw('LOWER(email) = ?', [$validated[$identifierField]])
                ->first();
            if ($legacyUser && ($validated['role'] === 'employee' || blank($legacyUser->username))) {
                $user = $legacyUser;
            }
        }

        if (
            ! $user
            || $user->role !== $validated['role']
            || ! Hash::check($validated['password'], $user->password)
        ) {
            throw ValidationException::withMessages([
                $identifierField => ['প্রদানকৃত তথ্য সঠিক নয়।'],
            ]);
        }

        if ($user->role === 'employee' && $user->staff_status === 'suspended') {
            throw ValidationException::withMessages([
                $identifierField => ['This staff account is suspended. Contact an administrator.'],
            ]);
        }

        $user->last_login_at = now();
        $user->save();

        return response()->json($this->issueManagementToken($user));
    }

    public function managementGateway(): JsonResponse
    {
        return response()->json([
            'password_login_enabled' => (bool) config('management.password_login_enabled'),
            'sso_enabled' => $this->microsoftSsoConfigured(),
        ]);
    }

    public function microsoftRedirect(): RedirectResponse|JsonResponse
    {
        abort_unless($this->microsoftSsoConfigured(), 404);

        return Socialite::driver('microsoft')
            ->scopes(['openid', 'profile', 'User.Read'])
            ->with(['prompt' => 'select_account'])
            ->redirect();
    }

    public function microsoftCallback(): RedirectResponse
    {
        abort_unless($this->microsoftSsoConfigured(), 404);

        $identity = Socialite::driver('microsoft')->user();
        $tenantId = $identity->getClaims()?->tid;

        if (
            ! is_string($tenantId)
            || ! hash_equals(strtolower((string) config('services.microsoft.tenant')), strtolower($tenantId))
        ) {
            abort(403);
        }

        $email = strtolower((string) $identity->getEmail());
        abort_if($email === '', 403);
        $user = User::query()->whereRaw('LOWER(email) = ?', [$email])->first();

        if (! $user || ! in_array($user->role, ['admin', 'employee'], true)) {
            abort(403);
        }

        $grant = Str::random(64);
        ManagementLoginGrant::query()->where('expires_at', '<', now())->delete();
        ManagementLoginGrant::create([
            'token_hash' => hash('sha256', $grant),
            'user_id' => $user->id,
            'expires_at' => now()->addSeconds((int) config('management.sso_grant_ttl_seconds', 90)),
        ]);

        $loginPath = $user->role === 'admin'
            ? config('management.admin_login_path')
            : config('management.employee_login_path');
        $frontendUrl = rtrim((string) config('management.frontend_url'), '/');

        return redirect()->away($frontendUrl.'/'.$loginPath.'?'.http_build_query([
            'management_code' => $grant,
        ]));
    }

    public function exchangeMicrosoftGrant(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'size:64'],
        ]);
        $user = DB::transaction(function () use ($validated) {
            $grant = ManagementLoginGrant::query()
                ->where('token_hash', hash('sha256', $validated['code']))
                ->lockForUpdate()
                ->first();

            if (! $grant || $grant->used_at || $grant->expires_at->isPast()) {
                throw ValidationException::withMessages([
                    'code' => ['লগইন লিংকটি মেয়াদোত্তীর্ণ বা ইতিমধ্যে ব্যবহার করা হয়েছে।'],
                ]);
            }

            $grant->update(['used_at' => now()]);

            return $grant->user;
        });

        if (! in_array($user->role, ['admin', 'employee'], true)) {
            throw ValidationException::withMessages([
                'code' => ['এই অ্যাকাউন্টের কর্মী পোর্টালে প্রবেশের অনুমতি নেই।'],
            ]);
        }

        if ($user->role === 'employee' && $user->staff_status === 'suspended') {
            throw ValidationException::withMessages(['code' => ['This staff account is suspended. Contact an administrator.']]);
        }
        $user->last_login_at = now();
        $user->save();

        return response()->json($this->issueManagementToken($user));
    }

    public function logout(Request $request): JsonResponse
    {
        $accessToken = $request->user()->currentAccessToken();
        if ($accessToken instanceof PersonalAccessToken) {
            $accessToken->delete();
        }

        return response()->json(['message' => 'লগআউট সম্পন্ন হয়েছে।']);
    }

    private function issueManagementToken(User $user): array
    {
        $expirationMinutes = $user->role === 'admin'
            ? (int) config('admin.token_expiration_minutes', 60)
            : (int) config('management.employee_token_expiration_minutes', 480);
        $token = $user->createToken(
            'management_auth',
            ['*'],
            now()->addMinutes($expirationMinutes)
        )->plainTextToken;

        return [
            'status' => 'success',
            'message' => 'Login successful',
            'access_token' => $token,
            'token_type' => 'Bearer',
            'user' => $user,
        ];
    }

    private function microsoftSsoConfigured(): bool
    {
        $tenantId = (string) config('services.microsoft.tenant');

        return (bool) preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i', $tenantId)
            && filled(config('services.microsoft.client_id'))
            && filled(config('services.microsoft.client_secret'))
            && filled(config('services.microsoft.redirect'))
            && filled(config('management.frontend_url'))
            && filled(config('management.admin_login_path'))
            && filled(config('management.employee_login_path'));
    }
}
