<p align="center"><a href="https://laravel.com" target="_blank"><img src="https://raw.githubusercontent.com/laravel/art/master/logo-lockup/5%20SVG/2%20CMYK/1%20Full%20Color/laravel-logolockup-cmyk-red.svg" width="400" alt="Laravel Logo"></a></p>

<p align="center">
<a href="https://github.com/laravel/framework/actions"><img src="https://github.com/laravel/framework/workflows/tests/badge.svg" alt="Build Status"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/dt/laravel/framework" alt="Total Downloads"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/v/laravel/framework" alt="Latest Stable Version"></a>
<a href="https://packagist.org/packages/laravel/framework"><img src="https://img.shields.io/packagist/l/laravel/framework" alt="License"></a>
</p>

## About Laravel

Laravel is a web application framework with expressive, elegant syntax. We believe development must be an enjoyable and creative experience to be truly fulfilling. Laravel takes the pain out of development by easing common tasks used in many web projects, such as:

- [Simple, fast routing engine](https://laravel.com/docs/routing).
- [Powerful dependency injection container](https://laravel.com/docs/container).
- Multiple back-ends for [session](https://laravel.com/docs/session) and [cache](https://laravel.com/docs/cache) storage.
- Expressive, intuitive [database ORM](https://laravel.com/docs/eloquent).
- Database agnostic [schema migrations](https://laravel.com/docs/migrations).
- [Robust background job processing](https://laravel.com/docs/queues).
- [Real-time event broadcasting](https://laravel.com/docs/broadcasting).

Laravel is accessible, powerful, and provides tools required for large, robust applications.

## Learning Laravel

Laravel has the most extensive and thorough [documentation](https://laravel.com/docs) and video tutorial library of all modern web application frameworks, making it a breeze to get started with the framework.

In addition, [Laracasts](https://laracasts.com) contains thousands of video tutorials on a range of topics including Laravel, modern PHP, unit testing, and JavaScript. Boost your skills by digging into our comprehensive video library.

You can also watch bite-sized lessons with real-world projects on [Laravel Learn](https://laravel.com/learn), where you will be guided through building a Laravel application from scratch while learning PHP fundamentals.

## Agentic Development

Laravel's predictable structure and conventions make it ideal for AI coding agents like Claude Code, Cursor, and GitHub Copilot. Install [Laravel Boost](https://laravel.com/docs/ai) to supercharge your AI workflow:

```bash
composer require laravel/boost --dev

php artisan boost:install
```

Boost provides your agent 15+ tools and skills that help agents build Laravel applications while following best practices.

## Contributing

Thank you for considering contributing to the Laravel framework! The contribution guide can be found in the [Laravel documentation](https://laravel.com/docs/contributions).

## Code of Conduct

In order to ensure that the Laravel community is welcoming to all, please review and abide by the [Code of Conduct](https://laravel.com/docs/contributions#code-of-conduct).

## Security Vulnerabilities

If you discover a security vulnerability within Laravel, please send an e-mail to Taylor Otwell via [taylor@laravel.com](mailto:taylor@laravel.com). All security vulnerabilities will be promptly addressed.

## AmarBajar Admin Setup

The backend uses MySQL/MariaDB as its only database:

- Users, customers, employees, orders, inventory, catalog, chat, wishlists, gifts, and notifications are stored in the MySQL database.
- PostgreSQL and MongoDB connections and packages are no longer required.

Configure MySQL in `server/.env` (`DB_CONNECTION=mysql`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD`).

From the `server` directory, run `php artisan migrate --force` and `php artisan db:seed --force`.

To create an admin login, set `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in `server/.env`, then run `php artisan db:seed`. No default admin password is created.

The admin and employee APIs are available under the configurable `/api/{MANAGEMENT_API_PREFIX}` path, require an allowlisted client IP, and then require a Sanctum token with the matching role.

Admins can create order-management and product-management employees under `/api/{MANAGEMENT_API_PREFIX}/admin/employees`, assign orders from the order page, and assign products from the product page. Employees can only view and update work assigned to them in the employee portal; employees assigned to both responsibilities can manage both types.

The seller login/registration page is served only at the configured frontend `SELLER_AUTH_PATH` (default `/auth/v2/vendor-entry-k4p9`). Set the same path in `client/.env.local` and `server/.env`. Seller applications start as `pending`; an admin can review them using `GET /api/{MANAGEMENT_API_PREFIX}/admin/seller-applications` and approve or reject one using `PATCH /api/{MANAGEMENT_API_PREFIX}/admin/seller-applications/{seller}` with `{"seller_status":"approved"}` or `{"seller_status":"rejected"}`. These management endpoints retain the configured IP allowlist and admin-token protections. Existing sellers are marked approved by the seller-status migration.

The admin sign-in page is served at `ADMIN_LOGIN_PATH` (default `/auth/admin/login/admin-entry-v1`) and the employee sign-in page at `EMPLOYEE_LOGIN_PATH` (default `/auth/employee/login/staff-entry-p41k`). Keep `NEXT_PUBLIC_ADMIN_LOGIN_PATH`, `NEXT_PUBLIC_EMPLOYEE_LOGIN_PATH`, and `NEXT_PUBLIC_MANAGEMENT_API_PREFIX` in `client/.env.local` synchronized with `ADMIN_LOGIN_PATH` and `MANAGEMENT_API_PREFIX` in `server/.env`; set `NEXT_PUBLIC_MANAGEMENT_API_BASE_URL` to the Laravel API URL (default `http://localhost:8000/api`). The admin page supports password login when enabled and Microsoft SSO when configured; it is not linked from customer login. These paths are only obscurity; authorization is enforced independently. With no allowlist, management entry points are blocked in production and allowed only for non-production development. Enter IPv4/IPv6 addresses or CIDRs as a comma-separated list. If behind a reverse proxy, set `MANAGEMENT_TRUSTED_PROXIES` to the exact proxy IPs; never trust arbitrary forwarded client-IP headers. Set `APP_DEBUG=false` in production.

Admin and employee password login is only available through the allowlisted management API. In production, password login is disabled by default; set `MANAGEMENT_PASSWORD_LOGIN_ENABLED=true` only if you explicitly want password fallback. Public registration cannot create management accounts. Login and registration are rate-limited; admin tokens expire after 60 minutes and employee tokens after 8 hours by default, including legacy tokens. `/api/logout` revokes the current token. Keep all passwords and OAuth secrets private and configure HTTPS in production.

Customer accounts can be created with `POST /api/register` or signed in/created
with a verified Google ID token at `POST /api/google-auth`. Configure
`GOOGLE_CLIENT_ID` to the same OAuth client ID used by the frontend; Google
credentials are verified against Google's token-info endpoint before issuing a
customer token.

Customer checkout uses `POST /api/customer/orders`; on successful order creation,
the shipping address and phone are saved to the customer's profile in the same
database transaction. Customers can retrieve the saved address from
`GET /api/customer/profile` and update it with
`PATCH /api/customer/profile/shipping-address`. Both profile routes require
customer authentication. Admins manage orders under
`/api/{MANAGEMENT_API_PREFIX}/admin/orders`. Online payment gateways are not
configured; checkout currently supports cash on delivery.

Microsoft Entra SSO is integrated but remains disabled until configured. Set `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, a specific GUID `MICROSOFT_TENANT_ID`, `MICROSOFT_REDIRECT_URI`, and `MANAGEMENT_FRONTEND_URL` in the backend secret store. Configure the Entra app's callback URI to `https://your-api-host/management/{MANAGEMENT_API_PREFIX}/auth/microsoft/callback` and use an Entra Conditional Access policy to require MFA. SSO only accepts the configured tenant and existing admin/employee accounts; it does not provision users. A one-use grant expires after 90 seconds.

### Gmail marketing email

The Email & SMS admin workspace can send individual emails to selected customer accounts through Gmail. To enable it:

1. In Google Cloud, enable the Gmail API and configure an OAuth consent screen for your app.
2. Create an OAuth 2.0 web application client. Add the exact backend callback URL as an authorized redirect URI: `http://localhost:8000/api/marketing/gmail/callback` for local development, or `https://your-api-host/api/marketing/gmail/callback` in production.
3. Set `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, and `GMAIL_REDIRECT_URI` in `server/.env` (or the production secret store). The redirect value must exactly match the Google Cloud URI. Restart/reload Laravel configuration after changing these values.
4. Run `php artisan migrate` to create the encrypted Gmail connection storage.

The app requests only the Gmail send scope. Each admin connects their own Gmail account; refresh tokens are encrypted with `APP_KEY` and must never be exposed to the client. Keep `APP_KEY` stable and backed up, use HTTPS in production, and do not commit OAuth credentials. The workspace sends one message per selected customer (maximum 50 per send) so recipient addresses are not shared. Only send to customers who have consented to marketing email; include sender identification and opt-out instructions in each campaign. SMS remains drafts-only until an SMS provider is configured.

## License

The Laravel framework is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).
