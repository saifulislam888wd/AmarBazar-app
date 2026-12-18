<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ManagementIpAllowlist
{
    public function handle(Request $request, Closure $next): Response
    {
        $allowedIps = config('management.allowed_ips', []);

        if ($allowedIps === [] && app()->environment('production')) {
            abort(404);
        }

        if ($allowedIps !== []) {
            $clientIp = $request->ip();
            $isAllowed = is_string($clientIp)
                && collect($allowedIps)->contains(fn (string $range) => $this->matches($clientIp, $range));

            if (! $isAllowed) {
                abort(404);
            }
        }

        $response = $next($request);
        $response->headers->set('Cache-Control', 'no-store, private');
        $response->headers->set('Referrer-Policy', 'no-referrer');
        $response->headers->set('X-Content-Type-Options', 'nosniff');

        return $response;
    }

    private function matches(string $ip, string $range): bool
    {
        [$network, $prefix] = array_pad(explode('/', $range, 2), 2, null);
        $ipBytes = @inet_pton($ip);
        $networkBytes = @inet_pton($network);

        if ($ipBytes === false || $networkBytes === false || strlen($ipBytes) !== strlen($networkBytes)) {
            return false;
        }

        $maxPrefix = strlen($ipBytes) * 8;
        $prefix = $prefix === null ? $maxPrefix : filter_var($prefix, FILTER_VALIDATE_INT);

        if ($prefix === false || $prefix < 0 || $prefix > $maxPrefix) {
            return false;
        }

        $wholeBytes = intdiv($prefix, 8);
        $remainingBits = $prefix % 8;

        if (substr($ipBytes, 0, $wholeBytes) !== substr($networkBytes, 0, $wholeBytes)) {
            return false;
        }

        if ($remainingBits === 0) {
            return true;
        }

        $mask = (0xFF << (8 - $remainingBits)) & 0xFF;

        return (ord($ipBytes[$wholeBytes]) & $mask) === (ord($networkBytes[$wholeBytes]) & $mask);
    }
}
