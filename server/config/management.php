<?php

return [
    'api_prefix' => env('MANAGEMENT_API_PREFIX', 'internal-portal-v1'),
    'allowed_ips' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env('MANAGEMENT_ALLOWED_IPS', ''))
    ))),
    'trusted_proxies' => array_values(array_filter(array_map(
        'trim',
        explode(',', (string) env('MANAGEMENT_TRUSTED_PROXIES', ''))
    ))),
    'admin_login_path' => trim((string) env('ADMIN_LOGIN_PATH', 'auth/admin/login/admin-entry-v1'), '/'),
    'employee_login_path' => trim((string) env('EMPLOYEE_LOGIN_PATH', 'auth/employee/login/staff-entry-p41k'), '/'),
    'seller_auth_path' => trim((string) env('SELLER_AUTH_PATH', 'auth/v2/vendor-entry-k4p9'), '/'),
    'frontend_url' => env('MANAGEMENT_FRONTEND_URL'),
    'password_login_enabled' => (bool) env(
        'MANAGEMENT_PASSWORD_LOGIN_ENABLED',
        in_array((string) env('APP_ENV', 'production'), ['local', 'testing'], true)
    ),
    'sso_grant_ttl_seconds' => 90,
    'employee_token_expiration_minutes' => (int) env('EMPLOYEE_TOKEN_EXPIRATION_MINUTES', 43200),
];
