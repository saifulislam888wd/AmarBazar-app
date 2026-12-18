<?php

return [
    'name' => env('ADMIN_NAME', 'Administrator'),
    'email' => env('ADMIN_EMAIL'),
    'password' => env('ADMIN_PASSWORD'),
    'token_expiration_minutes' => env('ADMIN_TOKEN_EXPIRATION_MINUTES', 43200),
];
