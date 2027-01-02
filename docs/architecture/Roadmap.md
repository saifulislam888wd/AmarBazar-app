
On Windows, start all frontend dev servers by double-clicking `start-dev.bat` in the project root.
Vite hot reload updates the browser when frontend files change.

Start the Laravel backend by double-clicking `start-server.bat` in the project root.
It runs pending migrations first, then serves the API at `http://127.0.0.1:8000`.


.\start-dev.bat

.\start-server.bat

cd server
php artisan migrate
php artisan serve --port=8000


http://localhost:8080/phpmyadmin/index.php?route=/sql&db=amarbazar&table=brands&pos=0



git add .

git commit -m "your message"

git push -u origin main

























client/
├── public/
│   └── favicon.ico
├── src/
│   ├── assets/
│   ├── (storefront)/
│   │   ├── common/
│   │   ├── checkout/
│   │   │   ├── Checkout.jsx
│   │   │   └── success/
│   │   │       └── success.jsx
│   │   ├── search/
│   │   │   └── search.jsx
│   │   ├── cart/
│   │   │   └── cart.jsx
│   │   ├── (auth)/
│   │   │   ├── login/login.jsx
│   │   │   ├── register/register.jsx
│   │   │   └── forgot-password/forgot-password.jsx
│   │   └── (info)/
│   │       ├── about/about.jsx
│   │       └── contact/contact.jsx
│   ├── context/
│   │   ├── AuthContext.jsx
│   │   ├── CartContext.jsx
│   │   ├── NotificationContext.jsx
│   │   ├── SocketContext.jsx
│   │   ├── ThemeContext.jsx
│   │   └── LanguageContext.jsx
│   ├── store/
│   │   ├── store.js
│   │   └── slices/
│   │       ├── productSlice.js
│   │       └── adminSlice.js
│   ├── services/
│   │   ├── api.js
│   │   ├── customerApi.js
│   │   ├── sellerApi.js
│   │   └── adminApi.js
│   ├── hooks/
│   │   ├── useAuth.jsx
│   │   ├── useFetch.jsx
│   │   ├── useSocket.jsx
│   │   ├── useNotification.jsx
│   │   └── useForm.js
│   ├── shared/
│   │   ├── common/
│   │   └── ui/
│   │       ├── components/
│   │       │   ├── buttons/
│   │       │   │   └── Button.jsx
│   │       │   ├── catalog/
│   │       │   │   ├── ShoppingCart.jsx
│   │       │   │   ├── ProductDetails.jsx
│   │       │   │   ├── HeroSlider.jsx
│   │       │   │   └── Checkout.jsx
│   │       │   ├── feedback/
│   │       │   └── navigation/
│   │       │       ├── Tabs.jsx
│   │       │       ├── Pagination.jsx
│   │       │       └── Breadcrumb.jsx
│   │       ├── layouts/
│   │       │   ├── Sidebar.jsx
│   │       │   ├── Footer.jsx
│   │       │   ├── Header.jsx
│   │       │   └── MasterBaseLayout.jsx
│   │       └── styles/
│   │           ├── global.css
│   │           ├── index.css
│   │           ├── reset.css
│   │           ├── utilities.css
│   │           ├── variables.css
│   │           └── typography.css
│   │
│   ├── app/
│   │   ├── customer/
│   │   │   ├── profile/
│   │   │   ├── orders/
│   │   │   ├── wishlist/
│   │   │   │   └──Wishlist.jsx
│   │   │   ├── checkout/
│   │   │   │   └──Checkout.jsx
│   │   │   ├── cart/
│   │   │   │   └──ShoppingCart.jsx
│   │   │   ├── Invoice/
│   │   │   │   ├── TrackOrder.jsx
│   │   │   │   └──Invoice.jsx
│   │   │   ├── categories/
│   │   │   ├── product-details/
│   │   │   ├── products/
│   │   │   ├── Campaign.jsx
│   │   │   ├── Brands.jsx
│   │   │   ├── RefundRequest.jsx
│   │   │   ├── OrderHistory.jsx
│   │   │   ├── LiveChat.jsx
│   │   │   └── Homepage.jsx
│   │   ├── seller/
│   │   │   ├── SellerDashboard.jsx
│   │   │   ├── AddProduct.jsx
│   │   │   ├── BulkUpload.jsx
│   │   │   ├── MyProducts.jsx
│   │   │   ├── OrderManagement.jsx
│   │   │   ├── Earnings.jsx
│   │   │   ├── WithdrawRequest.jsx
│   │   │   ├── CustomerChat.jsx
│   │   │   └── StoreSettings.jsx
│   │   ├── admin/
│   │   │   ├── dashboard/
│   │   │   │   ├── AdminDashboard.jsx
│   │   │   │   ├── SystemReport.jsx
│   │   │   │   ├── MyProducts.jsx
│   │   │   │   └── Earnings.jsx
│   │   │   ├── products/
│   │   │   ├── categories/
│   │   │   ├── inventory/
│   │   │   ├── orders/
│   │   │   ├── customers/
│   │   │   ├── sellers/
│   │   │   ├── payments/
│   │   │   ├── employees/
│   │   │   ├── payroll/
│   │   │   ├── finance/
│   │   │   ├── reports/
│   │   │   ├── roles/
│   │   │   ├── permissions/
│   │   │   ├── settings/
│   │   │   └── ecommerce/
│   │   │       ├── AddProduct.jsx
│   │   │       ├── AddCategory.jsx
│   │   │       ├── OrderDetails.jsx
│   │   │       ├── OrderList.jsx
│   │   │       ├── CategoryManage.jsx
│   │   │       ├── BrandManage.jsx
│   │   │       ├── FlashSaleManage.jsx
│   │   │       ├── RefundManage.jsx
│   │   │       ├── WithdrawManage.jsx
│   │   │       ├── SupportTickets.jsx
│   │   │       ├── SystemSetting.jsx
│   │   │       └── Invoice.jsx
│   │   │
│   │   ├── components/
│   │   │
│   │   ├── auth/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   └── ForgotPassword.jsx
│   │   └── errors/
│   │       ├── Page500.jsx
│   │       └── Page404.jsx
│   ├── routes/
│   │   ├── protected/
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── AdminRoute.jsx
│   │   │   ├── SellerRoute.jsx
│   │   │   └── EmployeeRoute.jsx
│   │   ├── customer.routes.jsx
│   │   ├── seller.routes.jsx
│   │   ├── employee.routes.jsx
│   │   ├── admin.routes.jsx
│   │   └── AppRoutes.jsx
├── index.html
└── package.json


│   ├── routes/
│   │   ├── protected/
│   │   │   ├── ProtectedRoute.jsx
│   │   │   ├── AdminRoute.jsx
│   │   │   ├── SellerRoute.jsx
│   │   │   └── EmployeeRoute.jsx
│   │   ├── customer.routes.jsx
│   │   ├── seller.routes.jsx
│   │   ├── employee.routes.jsx
│   │   ├── admin.routes.jsx
│   │   └── AppRoutes.jsx
├── index.html
└── package.json



backend/
├── app/
│   ├── Http/
│   │   ├── Controllers/
│   │   │   └── Api/
│   │   │       ├── Auth/
│   │   │       │   ├── AuthController.php
│   │   │       │   └── OtpController.php
│   │   │       ├── Admin/
│   │   │       │   ├── DashboardController.php
│   │   │       │   ├── UserManagementController.php
│   │   │       │   └── SystemSettingController.php
│   │   │       ├── Customer/
│   │   │       │   ├── ProfileController.php
│   │   │       │   ├── AddressController.php
│   │   │       │   └── WishlistController.php
│   │   │       ├── Product/
│   │   │       │   ├── ProductController.php
│   │   │       │   └── ReviewController.php
│   │   │       ├── Category/
│   │   │       │   ├── CategoryController.php
│   │   │       │   └── BrandController.php
│   │   │       ├── Inventory/
│   │   │       │   └── StockController.php
│   │   │       ├── Cart/
│   │   │       │   └── CartController.php
│   │   │       ├── Order/
│   │   │       │   ├── OrderController.php
│   │   │       │   └── OrderTrackingController.php
│   │   │       ├── Payment/
│   │   │       │   ├── PaymentController.php
│   │   │       │   └── RefundController.php
│   │   │       ├── Shipping/
│   │   │       │   └── ShippingController.php
│   │   │       ├── Employee/
│   │   │       │   ├── EmployeeController.php
│   │   │       │   └── RolePermissionController.php
│   │   │       └── Finance/
│   │   │           ├── ExpenseController.php
│   │   │           └── SalesReportController.php
│   │   ├── Middleware/
│   │   │   ├── EnsureRole.php
│   │   │   ├── EnsureActiveUser.php
│   │   │   └── ForceJsonResponse.php
│   │   ├── Requests/
│   │   │   ├── Auth/
│   │   │   │   ├── LoginRequest.php
│   │   │   │   └── RegisterRequest.php
│   │   │   ├── Product/
│   │   │   │   ├── StoreProductRequest.php
│   │   │   │   └── UpdateProductRequest.php
│   │   │   ├── Order/
│   │   │   │   └── StoreOrderRequest.php
│   │   │   └── Payment/
│   │   │       └── InitiatePaymentRequest.php
│   │   └── Resources/
│   │       ├── UserResource.php
│   │       ├── ProductResource.php
│   │       └── OrderResource.php
│   ├── Models/
│   │   ├── Auth/
│   │   │   └── User.php
│   │   ├── Catalog/
│   │   │   ├── Product.php
│   │   │   ├── Category.php
│   │   │   └── Brand.php
│   │   ├── Inventory/
│   │   │   └── Inventory.php
│   │   ├── Cart/
│   │   │   ├── Cart.php
│   │   │   └── CartItem.php
│   │   ├── Order/
│   │   │   ├── Order.php
│   │   │   ├── OrderItem.php
│   │   │   └── Shipment.php
│   │   ├── Payment/
│   │   │   ├── Payment.php
│   │   │   └── Refund.php
│   │   ├── Finance/
│   │   │   └── Expense.php
│   │   └── System/
│   │       └── AuditLog.php
│   ├── Services/
│   │   ├── AuthService.php
│   │   ├── ProductService.php
│   │   ├── CartService.php
│   │   ├── OrderService.php
│   │   ├── PaymentService.php
│   │   ├── InventoryService.php
│   │   └── ReportService.php
│   ├── Policies/
│   │   ├── OrderPolicy.php
│   │   ├── ProductPolicy.php
│   │   └── RefundPolicy.php
│   ├── Events/
│   │   ├── OrderPlaced.php
│   │   ├── PaymentCompleted.php
│   │   └── LowStockDetected.php
│   ├── Listeners/
│   │   ├── DeductProductStock.php
│   │   ├── SendOrderConfirmation.php
│   │   └── NotifyAdminLowStock.php
│   ├── Jobs/
│   │   ├── GenerateInvoicePdfJob.php
│   │   └── ExportSalesReportJob.php
│   └── Notifications/
│       ├── OrderStatusNotification.php
│       └── PaymentAlertNotification.php
├── bootstrap/
├── config/
├── database/
│   ├── migrations/
│   ├── seeders/
│   │   ├── DatabaseSeeder.php
│   │   ├── RolePermissionSeeder.php
│   │   └── CategoryProductSeeder.php
│   └── factories/
│       ├── UserFactory.php
│       └── ProductFactory.php
├── routes/
│   ├── api.php
│   └── console.php
├── storage/
├── tests/
│   ├── Feature/
│   │   ├── Auth/
│   │   ├── Order/
│   │   └── Payment/
│   └── Unit/
│       └── Services/
├── public/
├── .env.example
├── artisan
└── composer.json





storage
├── tests
│   ├── Feature
│   │   ├── Auth
│   │   ├── Order
│   │   └── Payment
│   └── Unit
│       └── Services
├── public
├── .env.example
├── artisan
└── composer.json
