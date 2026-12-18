<?php

namespace App\Http\Controllers;

use App\Models\Brand;
use App\Models\Category;
use App\Models\AdminSidebarItem;
use App\Models\EmployeeApplication;
use App\Models\EmployeePosition;
use App\Models\Product;
use App\Models\ProductInventory;
use App\Models\OrderItem;
use App\Models\ProductReviewNotification;
use App\Models\ProductStockNotification;
use App\Models\User;
use App\Services\CatalogCacheService;
use App\Services\ProductCatalogService;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class AdminManagementController extends Controller
{
    public function adminSidebarItems(): JsonResponse
    {
        $this->ensureDefaultOfficeLayers();

        return response()->json(['data' => AdminSidebarItem::query()->orderBy('created_at')->get()]);
    }

    public function storeAdminSidebarItem(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'icon' => ['nullable', 'string', 'max:16'],
            'parent_id' => ['nullable', 'string', 'exists:admin_sidebar_items,_id'],
        ]);
        $item = AdminSidebarItem::create($validated);

        return response()->json(['data' => $item], 201);
    }

    public function updateAdminSidebarItem(Request $request, AdminSidebarItem $item): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'icon' => ['sometimes', 'nullable', 'string', 'max:16'],
            'parent_id' => ['sometimes', 'nullable', 'string', 'exists:admin_sidebar_items,_id'],
        ]);
        $parentId = $validated['parent_id'] ?? null;
        $cursor = $parentId ? AdminSidebarItem::query()->find($parentId) : null;
        $visited = [];
        while ($cursor && ! isset($visited[(string) $cursor->id])) {
            if ((string) $cursor->id === (string) $item->id) {
                throw ValidationException::withMessages(['parent_id' => 'A section cannot be nested under one of its own child sections.']);
            }
            $visited[(string) $cursor->id] = true;
            $cursor = $cursor->parent_id ? AdminSidebarItem::query()->find((string) $cursor->parent_id) : null;
        }
        if (($validated['parent_id'] ?? null) === (string) $item->id) {
            throw ValidationException::withMessages(['parent_id' => 'An item cannot be its own parent.']);
        }
        $item->update($validated);

        return response()->json(['data' => $item->refresh()]);
    }

    public function destroyAdminSidebarItem(AdminSidebarItem $item): JsonResponse
    {
        if (User::query()->where('office_layer_id', (string) $item->id)->exists()) {
            throw ValidationException::withMessages([
                'item' => ['Move assigned staff to another office layer before deleting this layer.'],
            ]);
        }
        AdminSidebarItem::query()->where('parent_id', (string) $item->id)->update(['parent_id' => null]);
        $item->delete();

        return response()->json(['message' => 'Admin sidebar item deleted.']);
    }

    public function uploadImage(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'image' => ['required', 'image', 'mimes:jpeg,png,webp', 'max:8192'],
        ]);
        $path = $validated['image']->store('catalog', 'public');

        if ($path === false) {
            throw new \RuntimeException('Could not store the uploaded catalog image.');
        }

        return response()->json([
            'imageUrl' => url(Storage::disk('public')->url($path)),
        ], 201);
    }

    public function uploadProductMedia(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'media' => ['required', 'file', 'mimes:jpg,jpeg,jfif,png,gif,webp,bmp,tif,tiff,avif,heic,heif,mp4,m4v,webm,ogv,ogg,mov,3gp,avi,mpeg,mpg,mkv,wmv,flv', 'max:35840'],
        ]);
        $file = $validated['media'];
        $extension = strtolower($file->getClientOriginalExtension());
        $isVideo = in_array($extension, ['mp4', 'm4v', 'webm', 'ogv', 'ogg', 'mov', '3gp', 'avi', 'mpeg', 'mpg', 'mkv', 'wmv', 'flv'], true);
        $path = $file->store('catalog', 'public');
        if ($path === false) {
            throw new \RuntimeException('Could not store the uploaded product media.');
        }

        return response()->json([
            'url' => url(Storage::disk('public')->url($path)),
            'type' => $isVideo ? 'video' : 'image',
        ], 201);
    }

    public function updateAdminAccount(Request $request): JsonResponse
    {
        $admin = $request->user();
        $validated = $request->validate([
            'username' => [
                'required',
                'string',
                'alpha_dash',
                'min:3',
                'max:50',
                function (string $attribute, mixed $value, Closure $fail) use ($admin): void {
                    $username = strtolower(trim((string) $value));
                    $exists = User::query()
                        ->whereRaw('LOWER(username) = ?', [$username])
                        ->whereKeyNot($admin->getKey())
                        ->exists();
                    if ($exists) {
                        $fail('এই User ID ইতিমধ্যে ব্যবহৃত হয়েছে।');
                    }
                },
            ],
            'current_password' => ['required', 'string'],
            'new_password' => ['nullable', 'string', 'min:8', 'confirmed'],
        ]);

        if (! Hash::check($validated['current_password'], $admin->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['বর্তমান পাসওয়ার্ড সঠিক নয়।'],
            ]);
        }

        $admin->username = strtolower(trim($validated['username']));
        if (! empty($validated['new_password'])) {
            $admin->password = $validated['new_password'];
        }
        $admin->save();

        return response()->json([
            'message' => 'Admin User ID ও account settings আপডেট হয়েছে।',
            'user' => $admin->refresh(),
        ]);
    }

    public function employees(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'type' => ['sometimes', Rule::in(['orders', 'products'])],
            'status' => ['sometimes', Rule::in(['active', 'suspended'])],
            'all' => ['sometimes', 'boolean'],
        ]);
        $employees = User::query()->where('role', 'employee')->with('employeePosition:id,title');

        if (isset($validated['type'])) {
            $employees->where('employee_type', $validated['type']);
        }
        if (isset($validated['status'])) {
            $employees->where('staff_status', $validated['status']);
        }

        $employees->latest();

        if ($validated['all'] ?? false) {
            return response()->json(['data' => $employees->get()]);
        }

        return response()->json($employees->paginate(20));
    }

    public function employeePositions(): JsonResponse
    {
        $positions = EmployeePosition::query()
            ->withCount(['employees as filled_count' => fn ($query) => $query->where('role', 'employee')])
            ->latest()
            ->get();

        return response()->json(['data' => $positions]);
    }

    public function storeEmployeePosition(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:120', 'unique:employee_positions,title'],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'slots' => ['sometimes', 'integer', 'min:1', 'max:100000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        $validated['slots'] ??= 100000;
        $position = EmployeePosition::create($validated);

        return response()->json(['data' => $position->loadCount(['employees as filled_count' => fn ($query) => $query->where('role', 'employee')])], 201);
    }

    public function updateEmployeePosition(Request $request, EmployeePosition $position): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:120', Rule::unique('employee_positions', 'title')->ignore($position->id)],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'slots' => ['sometimes', 'required', 'integer', 'min:1', 'max:100000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        return DB::transaction(function () use ($position, $validated) {
            $lockedPosition = EmployeePosition::query()->lockForUpdate()->findOrFail($position->id);
            $filledCount = $lockedPosition->employees()->where('role', 'employee')->count();
            if (isset($validated['slots']) && $validated['slots'] < $filledCount) {
                throw ValidationException::withMessages([
                    'slots' => ["এই পদে ইতিমধ্যে {$filledCount} জন কর্মী আছেন; পদসংখ্যা এর কম করা যাবে না।"],
                ]);
            }

            $lockedPosition->update($validated);
            if (array_key_exists('title', $validated)) {
                User::query()->where('role', 'employee')
                    ->where('employee_position_id', $lockedPosition->id)
                    ->update([
                        'job_title' => $lockedPosition->title,
                    ]);
            }

            return response()->json([
                'data' => $lockedPosition->refresh()->loadCount(['employees as filled_count' => fn ($query) => $query->where('role', 'employee')]),
            ]);
        });
    }

    public function destroyEmployeePosition(EmployeePosition $position): JsonResponse
    {
        return DB::transaction(function () use ($position) {
            $lockedPosition = EmployeePosition::query()->lockForUpdate()->findOrFail($position->id);
            if ($lockedPosition->employees()->where('role', 'employee')->exists()) {
                throw ValidationException::withMessages([
                    'position' => ['এই পদে কর্মী নিয়োগ করা আছে। আগে কর্মীদের অন্য পদে দিন।'],
                ]);
            }

            $lockedPosition->delete();

            return response()->json(['message' => 'Employee position deleted.']);
        });
    }

    public function employeeApplications(Request $request): JsonResponse
    {
        $validated = $request->validate(['status' => ['sometimes', Rule::in(['pending', 'approved', 'rejected'])]]);

        return response()->json([
            'data' => EmployeeApplication::query()
                ->where('status', $validated['status'] ?? 'pending')
                ->latest()
                ->get(),
        ]);
    }

    public function reviewEmployeeApplication(Request $request, EmployeeApplication $application): JsonResponse
    {
        abort_unless($application->status === 'pending', 404);
        $this->normalizeEmployeePositionId($request);

        $validated = $request->validate([
            'status' => ['required', Rule::in(['approved', 'rejected'])],
            'employee_position_id' => ['bail', 'required_if:status,approved', 'nullable', 'integer', $this->employeePositionExistsRule()],
            'office_layer_id' => ['required_if:status,approved', 'nullable', 'string', 'exists:admin_sidebar_items,_id'],
        ]);

        if ($validated['status'] === 'rejected') {
            $application->update(['status' => 'rejected']);

            return response()->json(['message' => 'কর্মচারীর আবেদনটি প্রত্যাখ্যান করা হয়েছে।']);
        }

        $usernameTaken = User::query()
            ->whereRaw('LOWER(username) = ?', [strtolower($application->username)])
            ->exists();
        $emailTaken = User::query()
            ->whereRaw('LOWER(email) = ?', [strtolower($application->email)])
            ->exists();

        if ($usernameTaken || $emailTaken) {
            throw ValidationException::withMessages([
                'application' => ['এই আবেদন অনুমোদন করা যাচ্ছে না। User ID বা ইমেইল ইতিমধ্যে ব্যবহৃত হয়েছে।'],
            ]);
        }

        $officeLayer = $this->resolveOfficeLayer($validated['office_layer_id']);

        return DB::transaction(function () use ($application, $validated, $officeLayer) {
            $position = $this->lockOpenEmployeePosition((int) $validated['employee_position_id']);
            $employee = new User([
                'name' => $application->name,
                'nid_number' => $application->nid_number,
                'date_of_birth' => $application->date_of_birth,
                'address' => $application->address,
                'username' => $application->username,
                'email' => $application->email,
                'password' => $application->password,
                'employee_type' => $officeLayer['employee_type'],
                'office_layer_id' => (string) $officeLayer['item']->id,
                'job_title' => $position->title,
                'employee_position_id' => $position->id,
            ]);
            $employee->role = 'employee';
            $employee->save();

            $application->update([
                'status' => 'approved',
                'employee_type' => $officeLayer['employee_type'],
                'password' => Str::random(64),
            ]);

            return response()->json([
                'message' => 'কর্মচারীর আবেদন অনুমোদিত হয়েছে। এখন User ID দিয়ে login করা যাবে।',
                'data' => $employee,
            ]);
        });
    }

    public function resubmitRejectedEmployeeApplication(EmployeeApplication $application): JsonResponse
    {
        abort_unless($application->status === 'rejected', 404);

        $application->update(['status' => 'pending']);

        return response()->json(['message' => 'কর্মী আবেদনটি পুনরায় অনুমোদনের তালিকায় পাঠানো হয়েছে।']);
    }

    public function deleteRejectedEmployeeApplication(EmployeeApplication $application): JsonResponse
    {
        abort_unless($application->status === 'rejected', 404);

        $application->delete();

        return response()->json(['message' => 'প্রত্যাখ্যাত আবেদনটি মুছে ফেলা হয়েছে।']);
    }

    public function sellerApplications(): JsonResponse
    {
        return response()->json(User::query()
            ->where('role', 'seller')
            ->where('seller_status', 'pending')
            ->latest()
            ->paginate(20));
    }

    public function updateSellerApplication(Request $request, User $seller): JsonResponse
    {
        abort_unless($seller->role === 'seller', 404);

        $validated = $request->validate([
            'seller_status' => ['required', Rule::in(['approved', 'rejected'])],
        ]);
        $seller->update($validated);

        return response()->json(['data' => $seller->refresh()]);
    }

    public function storeEmployee(Request $request): JsonResponse
    {
        $this->normalizeEmployeePositionId($request);
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'username' => ['required', 'string', 'regex:/^(?=.*[@._-])[A-Za-z0-9@._-]+$/', 'min:3', 'max:50', $this->uniqueUsernameRule()],
            'password' => ['required', 'string', 'min:8'],
            'employee_position_id' => ['bail', 'required', 'integer', $this->employeePositionExistsRule()],
            'office_layer_id' => ['required', 'string', 'exists:admin_sidebar_items,_id'],
        ]);

        $officeLayer = $this->resolveOfficeLayer($validated['office_layer_id']);

        return DB::transaction(function () use ($validated, $officeLayer) {
            $position = $this->lockOpenEmployeePosition((int) $validated['employee_position_id']);
            $employee = new User([
                'name' => $validated['name'],
                'username' => strtolower($validated['username']),
                'email' => $validated['email'],
                'password' => $validated['password'],
                'employee_type' => $officeLayer['employee_type'],
                'office_layer_id' => (string) $officeLayer['item']->id,
                'job_title' => $position->title,
                'employee_position_id' => $position->id,
            ]);
            $employee->role = 'employee';
            $employee->save();

            return response()->json(['data' => $employee->load('employeePosition:id,title')], 201);
        });
    }

    public function updateEmployee(Request $request, User $employee): JsonResponse
    {
        abort_unless($employee->role === 'employee', 404);
        $this->normalizeEmployeePositionId($request);

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255'],
            'email' => ['sometimes', 'required', 'email', 'max:255', Rule::unique('users', 'email')->ignore($employee->id)],
            'username' => ['sometimes', 'required', 'string', 'regex:/^(?=.*[@._-])[A-Za-z0-9@._-]+$/', 'min:3', 'max:50', $this->uniqueUsernameRule($employee->id)],
            'password' => ['sometimes', 'nullable', 'string', 'min:8'],
            'employee_position_id' => ['bail', 'required', 'integer', $this->employeePositionExistsRule()],
            'office_layer_id' => ['required', 'string', 'exists:admin_sidebar_items,_id'],
        ]);

        $officeLayer = $this->resolveOfficeLayer($validated['office_layer_id']);
        $newType = $officeLayer['employee_type'];
        $incompatibleAssignments = $newType === 'orders'
            ? $employee->assignedProducts()->exists()
            : ($newType === 'products' ? $employee->assignedOrders()->exists() : false);

        if ($incompatibleAssignments) {
            throw ValidationException::withMessages([
                'office_layer_id' => ['Reassign existing work before moving this staff member to a different order or product office layer.'],
            ]);
        }

        if (empty($validated['password'])) {
            unset($validated['password']);
        } else {
            $validated['password'] = Hash::make($validated['password']);
        }

        return DB::transaction(function () use ($employee, $validated, $officeLayer) {
            $positionId = (int) $validated['employee_position_id'];
            $position = $positionId === (int) $employee->employee_position_id
                ? EmployeePosition::query()->lockForUpdate()->findOrFail($positionId)
                : $this->lockOpenEmployeePosition($positionId, $employee->id);
            $incompatibleAssignments = $officeLayer['employee_type'] === 'orders'
                ? $employee->assignedProducts()->exists()
                : ($officeLayer['employee_type'] === 'products' ? $employee->assignedOrders()->exists() : false);
            if ($incompatibleAssignments) {
                throw ValidationException::withMessages([
                    'employee_position_id' => ['নির্বাচিত পদে যেতে হলে আগে অসামঞ্জস্যপূর্ণ কাজের বরাদ্দ সরাতে হবে।'],
                ]);
            }
            $validated['job_title'] = $position->title;
            $validated['employee_type'] = $officeLayer['employee_type'];
            $validated['office_layer_id'] = (string) $officeLayer['item']->id;
            $employee->update($validated);

            return response()->json(['data' => $employee->refresh()->load('employeePosition:id,title')]);
        });
    }

    public function destroyEmployee(User $employee): JsonResponse
    {
        abort_unless($employee->role === 'employee', 404);
        $employee->delete();

        return response()->json(['message' => 'কর্মকর্তা/কর্মচারী মুছে ফেলা হয়েছে।']);
    }

    public function updateEmployeeStatus(Request $request, User $employee): JsonResponse
    {
        abort_unless($employee->role === 'employee', 404);
        $validated = $request->validate(['staff_status' => ['required', Rule::in(['active', 'suspended'])]]);
        $employee->update($validated);

        return response()->json(['data' => $employee->refresh()->load('employeePosition:id,title')]);
    }

    public function customers(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'search' => ['sometimes', 'nullable', 'string', 'max:255'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);
        $search = mb_strtolower(trim($validated['search'] ?? ''));

        $customers = User::query()
            ->where('role', 'customer')
            ->select(['id', 'name', 'email', 'role', 'phone', 'shipping_address', 'created_at'])
            ->withCount('orders')
            ->when(
                $search !== '',
                fn ($query) => $query->where(function ($query) use ($search) {
                    $query->whereRaw('LOWER(name) LIKE ?', ["%{$search}%"])
                        ->orWhereRaw('LOWER(email) LIKE ?', ["%{$search}%"])
                        ->orWhereRaw('LOWER(phone) LIKE ?', ["%{$search}%"]);
                })
            )
            ->latest()
            ->paginate($validated['per_page'] ?? 20);

        return response()->json($customers);
    }

    public function categories(): JsonResponse
    {
        return response()->json([
            'data' => Category::query()
                ->with('parent:id,name')
                ->orderBy('sort_order')
                ->orderBy('name')
                ->get(),
        ]);
    }

    public function storeCategory(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:categories,name'],
            'description' => ['nullable', 'string'],
            'icon' => ['sometimes', 'nullable', 'string', 'max:32'],
            'background_image' => ['sometimes', 'nullable', 'url', 'max:2048'],
            'parent_id' => ['sometimes', 'nullable', 'string', 'exists:categories,_id'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        $parentId = $validated['parent_id'] ?? null;
        $this->assertValidCategoryParent($parentId);
        $siblings = Category::query();
        if ($parentId === null) {
            $siblings->whereNull('parent_id');
        } else {
            $siblings->where('parent_id', $parentId);
        }
        $lastSortOrder = $siblings->get(['sort_order'])->max('sort_order');
        $validated['sort_order'] = is_numeric($lastSortOrder) ? (int) $lastSortOrder + 1 : 0;
        $category = Category::create($validated);

        return response()->json(['data' => $category->load('parent:id,name')], 201);
    }

    public function reorderCategories(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'parent_id' => ['sometimes', 'nullable', 'string', 'exists:categories,_id'],
            'ids' => ['required', 'array', 'min:1', 'max:2000'],
            'ids.*' => ['required', 'string', 'distinct'],
        ]);
        $parentId = $validated['parent_id'] ?? null;
        $siblings = Category::query();
        if ($parentId === null) {
            $siblings->whereNull('parent_id');
        } else {
            $siblings->where('parent_id', $parentId);
        }

        $categories = $siblings->get();
        $categoryIds = $categories->map(fn (Category $category) => (string) $category->getKey())->all();
        $requestedIds = $validated['ids'];

        if (count($requestedIds) !== count($categoryIds) || array_diff($requestedIds, $categoryIds) !== []) {
            throw ValidationException::withMessages([
                'ids' => ['একই parent-এর সব category সঠিক ক্রমে দিতে হবে।'],
            ]);
        }

        $categoriesById = $categories->keyBy(fn (Category $category) => (string) $category->getKey());
        foreach ($requestedIds as $position => $categoryId) {
            $category = $categoriesById->get($categoryId);
            $category->sort_order = $position;
            $category->save();
        }

        return response()->json(['message' => 'Category order saved.']);
    }

    public function syncCategories(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'categories' => ['required', 'array', 'max:2000'],
            'categories.*._id' => ['nullable', 'string', 'max:36'],
            'categories.*.id' => ['nullable', 'string', 'max:36'],
            'categories.*.name' => ['required', 'string', 'max:255'],
            'categories.*.description' => ['nullable', 'string'],
            'categories.*.icon' => ['nullable', 'string', 'max:32'],
            'categories.*.background_image' => ['nullable', 'string', 'max:2048'],
            'categories.*.backgroundImage' => ['nullable', 'string', 'max:2048'],
            'categories.*.is_active' => ['sometimes', 'boolean'],
            'categories.*.isActive' => ['sometimes', 'boolean'],
            'categories.*.subcategories' => ['nullable', 'array', 'max:2000'],
            'categories.*.children' => ['nullable', 'array', 'max:2000'],
        ]);

        $flattened = [];
        $seenIds = [];
        $names = [];

        $flatten = function (array $nodes, ?string $parentId, int &$sequence) use (&$flatten, &$flattened, &$seenIds, &$names): void {
            foreach ($nodes as $sortOrder => $node) {
                $id = trim((string) ($node['_id'] ?? $node['id'] ?? ''));
                $name = trim((string) ($node['name'] ?? ''));
                $normalizedName = mb_strtolower($name, 'UTF-8');
                $subcategories = $node['subcategories'] ?? $node['children'] ?? [];
                $isActive = array_key_exists('is_active', $node)
                    ? (bool) $node['is_active']
                    : (bool) ($node['isActive'] ?? true);
                $backgroundImage = $node['background_image'] ?? $node['backgroundImage'] ?? null;

                if ($normalizedName === '' || isset($names[$normalizedName])) {
                    throw ValidationException::withMessages([
                        'categories' => ['প্রতিটি category-এর নাম দিতে হবে এবং নামগুলো unique হতে হবে।'],
                    ]);
                }
                $names[$normalizedName] = true;

                if ($id !== '') {
                    if (isset($seenIds[$id])) {
                        throw ValidationException::withMessages([
                            'categories' => ['একই category _id একাধিকবার ব্যবহার করা হয়েছে।'],
                        ]);
                    }
                    $seenIds[$id] = true;
                }

                $syncKey = $id !== '' ? $id : "__new_{$sequence}";

                $flattened[] = [
                    '_id' => $id,
                    '_sync_key' => $syncKey,
                    'name' => $name,
                    'description' => $node['description'] ?? null,
                    'icon' => $node['icon'] ?? null,
                    'background_image' => $backgroundImage,
                    'parent_id' => $parentId,
                    'sort_order' => $sortOrder,
                    'is_active' => $isActive,
                    '_has_description' => array_key_exists('description', $node),
                    '_has_icon' => array_key_exists('icon', $node),
                    '_has_background_image' => array_key_exists('background_image', $node) || array_key_exists('backgroundImage', $node),
                    '_has_is_active' => array_key_exists('is_active', $node) || array_key_exists('isActive', $node),
                ];
                $sequence++;

                if (is_array($subcategories) && count($subcategories) > 0) {
                    $flatten($subcategories, $syncKey, $sequence);
                }
            }
        };

        $sequence = 0;
        $flatten($validated['categories'], null, $sequence);

        $syncedIds = [];
        $createdIdMap = [];

        DB::transaction(function () use ($flattened, &$syncedIds, &$createdIdMap): void {
            foreach ($flattened as $node) {
                $requestedId = $node['_id'];
                $syncKey = $node['_sync_key'];
                $category = $requestedId !== ''
                    ? Category::query()->find($requestedId)
                    : null;

                $parentId = $node['parent_id'];
                if (str_starts_with((string) $parentId, '__new_')) {
                    $parentId = $createdIdMap[$parentId] ?? null;
                }
                if ($requestedId === '' && isset($createdIdMap[$syncKey])) {
                    $category = Category::query()->find($createdIdMap[$syncKey]);
                }

                $attributes = [
                    'name' => $node['name'],
                    'parent_id' => $parentId,
                    'sort_order' => $node['sort_order'],
                ];

                if ($node['_has_description'] || ! $category) {
                    $attributes['description'] = $node['description'];
                }
                if ($node['_has_icon'] || ! $category) {
                    $attributes['icon'] = $node['icon'];
                }
                if ($node['_has_background_image'] || ! $category) {
                    $attributes['background_image'] = $node['background_image'];
                }
                if ($node['_has_is_active'] || ! $category) {
                    $attributes['is_active'] = $node['is_active'];
                }

                if ($category) {
                    $category->update($attributes);
                } else {
                    $category = Category::query()->create([
                        ...$attributes,
                        ...($requestedId !== '' ? ['_id' => $requestedId] : []),
                    ]);
                }

                $actualId = (string) $category->getKey();
                $syncedIds[] = $actualId;
                $createdIdMap[$syncKey] = $actualId;
            }

            $omitted = Category::query()
                ->whereNotIn('_id', $syncedIds)
                ->get();

            foreach ($omitted as $category) {
                Product::query()->where('category_id', (string) $category->getKey())->update(['category_id' => null]);
                Category::query()->where('parent_id', (string) $category->getKey())->update(['parent_id' => null]);
                $category->delete();
            }
        });

        $categories = Category::query()
            ->with('parent:id,name')
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return response()->json([
            'message' => 'Category JSON database-sync completed.',
            'data' => $categories,
        ]);
    }

    public function updateCategory(Request $request, Category $category): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255', Rule::unique('categories', 'name')->ignore($category->getKey(), '_id')],
            'description' => ['sometimes', 'nullable', 'string'],
            'icon' => ['sometimes', 'nullable', 'string', 'max:32'],
            'background_image' => ['sometimes', 'nullable', 'url', 'max:2048'],
            'parent_id' => ['sometimes', 'nullable', 'string', 'exists:categories,_id'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        $this->assertValidCategoryParent($validated['parent_id'] ?? null, $category);
        $category->update($validated);

        return response()->json(['data' => $category->refresh()->load('parent:id,name')]);
    }

    public function destroyCategory(Category $category): JsonResponse
    {
        Category::query()->where('parent_id', (string) $category->getKey())->update(['parent_id' => null]);
        Product::query()->where('category_id', (string) $category->getKey())->update(['category_id' => null]);
        $category->delete();

        return response()->json(['message' => 'Category deleted.']);
    }

    public function brands(): JsonResponse
    {
        return response()->json([
            'data' => Brand::query()->latest()->get(),
        ]);
    }

    public function storeBrand(Request $request): JsonResponse
    {
        $brand = Brand::create($request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:brands,name'],
            'description' => ['nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
        ]));

        return response()->json(['data' => $brand], 201);
    }

    public function updateBrand(Request $request, Brand $brand): JsonResponse
    {
        $brand->update($request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:255', Rule::unique('brands', 'name')->ignore($brand->getKey(), '_id')],
            'description' => ['sometimes', 'nullable', 'string'],
            'is_active' => ['sometimes', 'boolean'],
        ]));

        return response()->json(['data' => $brand->refresh()]);
    }

    public function destroyBrand(Brand $brand): JsonResponse
    {
        Product::query()->where('brand_id', (string) $brand->getKey())->update(['brand_id' => null]);
        $brand->delete();

        return response()->json(['message' => 'Brand deleted.']);
    }

    public function products(Request $request, ProductCatalogService $catalog): JsonResponse
    {
        $validated = $request->validate([
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
            'search' => ['sometimes', 'nullable', 'string', 'max:120'],
            'stock_status' => ['sometimes', 'in:all,in_stock,out_of_stock'],
        ]);
        $stockStatus = $validated['stock_status'] ?? 'all';
        $inventoryQuery = ProductInventory::query();
        $totalProducts = Product::query()->count();
        $inStockCount = (clone $inventoryQuery)->where('stock', '>', 0)->count();
        $outOfStockCount = (clone $inventoryQuery)->where('stock', '<=', 0)->count();
        $matchingProductIds = $stockStatus === 'all'
            ? null
            : $inventoryQuery
                ->when($stockStatus === 'in_stock', fn ($query) => $query->where('stock', '>', 0))
                ->when($stockStatus === 'out_of_stock', fn ($query) => $query->where('stock', '<=', 0))
                ->pluck('product_id')
                ->all();
        $products = Product::query()
            ->with(['category:_id,name', 'brand:_id,name'])
            ->when($matchingProductIds !== null, fn ($query) => $query->whereIn('_id', $matchingProductIds))
            ->when(trim((string) ($validated['search'] ?? '')) !== '', function ($query) use ($validated) {
                $search = trim($validated['search']);
                $query->where(function ($products) use ($search) {
                    $products->where('name', 'like', "%{$search}%")
                        ->orWhere('sku', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate((int) ($validated['per_page'] ?? 20));

        $pageProducts = $products->getCollection();
        $catalog->attachInventory($pageProducts);

        $productIds = $pageProducts->pluck('_id')->map(fn ($id) => (string) $id)->all();
        $orderCounts = $productIds === []
            ? collect()
            : OrderItem::query()
                ->whereIn('product_id', $productIds)
                ->select('product_id')
                ->selectRaw('COUNT(DISTINCT order_id) as orders_count')
                ->groupBy('product_id')
                ->pluck('orders_count', 'product_id');

        $pageProducts->each(function (Product $product) use ($orderCounts): void {
            $product->setAttribute('orders_count', (int) ($orderCounts[(string) $product->getKey()] ?? 0));
        });

        return response()->json(array_merge($products->toArray(), [
            'inventory_counts' => [
                'all' => $totalProducts,
                'in_stock' => $inStockCount,
                'out_of_stock' => $outOfStockCount,
            ],
        ]));
    }

    public function showProduct(Product $product, ProductCatalogService $catalog): JsonResponse
    {
        $product = $catalog->attachInventory(
            $product->newCollection([$product->load(['category:_id,name', 'brand:_id,name'])])
        )->first();

        return response()->json(['data' => $product]);
    }

    public function productReviewNotifications(): JsonResponse
    {
        $notifications = ProductReviewNotification::query()
            ->latest()
            ->limit(100)
            ->get()
            ->map(fn (ProductReviewNotification $notification) => [
                '_id' => (string) $notification->getKey(),
                'reviewId' => (string) $notification->review_id,
                'productId' => (string) $notification->product_id,
                'productName' => (string) $notification->product_name,
                'customerName' => (string) $notification->customer_name,
                'comment' => (string) $notification->comment,
                'createdAt' => $notification->review_created_at ?: $notification->created_at?->toIso8601String(),
            ])
            ->values();

        return response()->json(['data' => $notifications]);
    }

    public function productStockNotifications(): JsonResponse
    {
        $notifications = ProductStockNotification::query()
            ->latest()
            ->limit(100)
            ->get()
            ->map(fn (ProductStockNotification $notification) => [
                '_id' => (string) $notification->getKey(),
                'productId' => (string) $notification->product_id,
                'productName' => (string) $notification->product_name,
                'stock' => (int) $notification->stock,
                'createdAt' => $notification->created_at?->toIso8601String(),
            ])
            ->values();

        return response()->json(['data' => $notifications]);
    }

    public function storeProduct(Request $request, ProductCatalogService $catalog, CatalogCacheService $catalogCache): JsonResponse
    {
        $this->normalizeAssignedEmployeeId($request);
        $validated = $this->calculateProductPrice($request->validate($this->productRules()));
        $id = (string) Str::uuid();
        $inventory = ProductInventory::create([
            'product_id' => $id,
            'stock' => $validated['stock'],
            'assigned_employee_id' => $validated['assigned_employee_id'] ?? null,
        ]);

        try {
            $product = Product::create(collect($validated)->except([
                'stock',
                'assigned_employee_id',
            ])->all() + ['_id' => $id]);
        } catch (\Throwable $exception) {
            $inventory->delete();
            throw $exception;
        }

        $product->load(['category:_id,name', 'brand:_id,name']);
        $catalogCache->invalidate();

        return response()->json(['data' => $catalog->attachInventory($product->newCollection([$product]))->first()], 201);
    }

    public function updateProduct(Request $request, Product $product, ProductCatalogService $catalog, CatalogCacheService $catalogCache): JsonResponse
    {
        $this->normalizeAssignedEmployeeId($request);
        $validated = $this->calculateProductPrice($request->validate($this->productRules($product)));
        $productUpdates = collect($validated)->except(['stock', 'assigned_employee_id'])->all();

        if ($productUpdates !== []) {
            $product->update($productUpdates);
        }

        $inventoryUpdates = array_intersect_key($validated, array_flip(['stock', 'assigned_employee_id']));
        if ($inventoryUpdates !== []) {
            DB::transaction(function () use ($catalog, $product, $inventoryUpdates) {
                $catalog->requireInventory((string) $product->getKey(), true)->update($inventoryUpdates);
            });
        }

        $product->refresh()->load(['category:_id,name', 'brand:_id,name']);
        $catalogCache->invalidate();

        return response()->json(['data' => $catalog->attachInventory($product->newCollection([$product]))->first()]);
    }

    public function destroyProduct(Product $product, ProductCatalogService $catalog): JsonResponse
    {
        $productId = (string) $product->getKey();
        $catalog->requireInventory($productId);

        if (! $product->delete()) {
            throw new \RuntimeException("Could not delete catalog product {$productId}.");
        }

        DB::transaction(function () use ($catalog, $productId) {
            DB::table('order_items')->where('product_id', $productId)->update(['product_id' => null]);
            $catalog->requireInventory($productId, true)->delete();
        });

        return response()->json(['message' => 'Product deleted.']);
    }

    private function productRules(?Product $product = null): array
    {
        $required = $product ? 'sometimes' : 'required';

        return [
            'name' => [$required, 'string', 'max:255'],
            'sku' => ['sometimes', 'nullable', 'string', 'max:100', Rule::unique('products', 'sku')->ignore($product?->getKey(), '_id')],
            'image_url' => ['sometimes', 'nullable', 'url', 'max:2048'],
            'description' => ['sometimes', 'nullable', 'string'],
            'price' => [$required, 'numeric', 'decimal:0,2', 'min:0'],
            'cost_price' => ['sometimes', 'required', 'numeric', 'decimal:0,2', 'min:0'],
            'profit_type' => ['required_with:cost_price', Rule::in(['fixed', 'percentage'])],
            'profit_value' => ['required_with:cost_price', 'numeric', 'decimal:0,2', 'min:0'],
            'discount_percentage' => ['required_if:discount_type,percentage', 'integer', 'between:0,100'],
            'discount_type' => ['sometimes', Rule::in(['percentage', 'fixed'])],
            'discount_amount' => ['sometimes', 'nullable', 'numeric', 'decimal:0,2', 'min:0'],
            'stock' => [$product ? 'sometimes' : 'required', 'integer', 'min:0'],
            'category_id' => ['sometimes', 'nullable', 'string', 'exists:categories,_id'],
            'brand_id' => ['sometimes', 'nullable', 'string', 'exists:brands,_id'],
            'status' => ['sometimes', Rule::in(['published', 'draft', 'archived'])],
            'is_featured' => ['sometimes', 'boolean'],
            'tax_percentage' => ['sometimes', 'numeric', 'decimal:0,2', 'min:0'],
            'low_stock_alert' => ['sometimes', 'integer', 'min:0'],
            'tags' => ['sometimes', 'array'],
            'tags.*' => ['string', 'max:100'],
            'seo_title' => ['sometimes', 'nullable', 'string', 'max:255'],
            'seo_description' => ['sometimes', 'nullable', 'string', 'max:500'],
            'attributes' => ['sometimes', 'array'],
            'attributes.compareAtPrice' => ['sometimes', 'nullable', 'numeric', 'decimal:0,2', 'min:0'],
            'attributes.unit' => ['sometimes', 'string', 'max:24'],
            'attributes.productType' => ['sometimes', 'string', 'max:30'],
            'attributes.productionDate' => ['sometimes', 'nullable', 'date'],
            'attributes.expiryDate' => ['sometimes', 'nullable', 'date'],
            'attributes.weightBased' => ['sometimes', 'boolean'],
            'attributes.quantityStep' => ['sometimes', 'numeric', 'decimal:0,3', 'gt:0'],
            'attributes.images' => ['sometimes', 'array'],
            'attributes.images.*' => ['url', 'max:2048'],
            'attributes.gallery' => ['sometimes', 'array'],
            'attributes.gallery.*.url' => ['required', 'url', 'max:2048'],
            'attributes.gallery.*.type' => ['required', Rule::in(['image', 'video'])],
            'attributes.colorVariants' => ['sometimes', 'array'],
            'attributes.colorVariants.*' => ['array'],
            'attributes.colorVariants.*.id' => ['sometimes', 'string', 'max:100'],
            'attributes.colorVariants.*.color' => ['sometimes', 'nullable', 'string', 'max:80'],
            'attributes.colorVariants.*.size' => ['sometimes', 'nullable', 'string', 'max:80'],
            'attributes.colorVariants.*.price' => ['sometimes', 'nullable', 'numeric', 'decimal:0,2', 'min:0'],
            'attributes.colorVariants.*.stock' => ['required', 'integer', 'min:0'],
            'attributes.colorVariants.*.images' => ['sometimes', 'array'],
            'attributes.colorVariants.*.images.*' => ['url', 'max:2048'],
            'assigned_employee_id' => [
                'sometimes',
                'nullable',
                'bail',
                'integer',
                function (string $attribute, mixed $value, Closure $fail): void {
                    $isEligible = User::query()
                        ->whereKey($value)
                        ->where('role', 'employee')
                        ->where('employee_type', 'products')
                        ->exists();

                    if (! $isEligible) {
                        $fail('নির্বাচিত কর্মকর্তার product management permission নেই।');
                    }
                },
            ],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    private function calculateProductPrice(array $validated): array
    {
        $status = $validated['status'] ?? 'published';
        $validated['status'] = $status;
        $validated['is_active'] = $status === 'published';
        $validated['attributes'] = array_merge($validated['attributes'] ?? [], [
            'status' => $status,
            'isFeatured' => (bool) ($validated['is_featured'] ?? false),
            'lowStockAlert' => (int) ($validated['low_stock_alert'] ?? 0),
            'taxPercentage' => (float) ($validated['tax_percentage'] ?? 0),
            'tags' => $validated['tags'] ?? [],
            'seoTitle' => $validated['seo_title'] ?? null,
            'seoDescription' => $validated['seo_description'] ?? null,
        ]);

        if (! array_key_exists('cost_price', $validated)) {
            return $validated;
        }

        $marketPrice = Product::calculateMarketPrice(
            (float) $validated['cost_price'],
            $validated['profit_type'],
            (float) $validated['profit_value'],
        );
        $discountType = $validated['discount_type'] ?? 'percentage';
        $discountAmount = $discountType === 'fixed'
            ? min((float) ($validated['discount_amount'] ?? 0), $marketPrice)
            : round($marketPrice * (float) ($validated['discount_percentage'] ?? 0) / 100, 2);

        $validated['discount_amount'] = round($discountAmount, 2);
        $validated['discount_percentage'] = $discountType === 'percentage'
            ? (int) ($validated['discount_percentage'] ?? 0)
            : 0;
        $validated['price'] = round(max(0, $marketPrice - $discountAmount), 2);
        $validated['attributes'] = array_merge($validated['attributes'] ?? [], [
            'compareAtPrice' => $marketPrice,
        ]);

        return $validated;
    }

    private function employeePositionExistsRule(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail): void {
            if ($value === null || $value === '') {
                return;
            }

            if (! ctype_digit((string) $value) || ! EmployeePosition::query()->whereKey((int) $value)->exists()) {
                $fail('নির্বাচিত পদটি পাওয়া যায়নি।');
            }
        };
    }

    private function normalizeAssignedEmployeeId(Request $request): void
    {
        $employeeId = $request->input('assigned_employee_id');
        if (is_int($employeeId) || (is_string($employeeId) && ctype_digit($employeeId))) {
            $request->merge(['assigned_employee_id' => (string) $employeeId]);
        }
    }

    private function normalizeEmployeePositionId(Request $request): void
    {
        $value = $request->input('employee_position_id');
        if (is_int($value)) {
            $request->merge(['employee_position_id' => (string) $value]);
            return;
        }

        if (! is_string($value)) {
            return;
        }

        $value = trim($value);
        if (preg_match('~^/?\^?([0-9]+)\$?/?i?$~iD', $value, $matches) === 1) {
            $request->merge(['employee_position_id' => $matches[1]]);
        }
    }

    private function resolveOfficeLayer(string $officeLayerId): array
    {
        $item = AdminSidebarItem::query()->findOrFail($officeLayerId);
        $name = mb_strtolower((string) $item->name);
        $employeeType = str_contains($name, 'order')
            ? 'orders'
            : (str_contains($name, 'product') ? 'products' : null);

        return ['item' => $item, 'employee_type' => $employeeType];
    }

    private function ensureDefaultOfficeLayers(): void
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
    }

    private function lockOpenEmployeePosition(int $positionId, ?int $excludeEmployeeId = null): EmployeePosition
    {
        $position = EmployeePosition::query()->lockForUpdate()->findOrFail($positionId);
        if (! $position->is_active) {
            throw ValidationException::withMessages([
                'employee_position_id' => ['এই পদে বর্তমানে নিয়োগ বন্ধ আছে।'],
            ]);
        }

        $employees = $position->employees()->where('role', 'employee');
        if ($excludeEmployeeId !== null) {
            $employees->where('id', '<>', $excludeEmployeeId);
        }

        if ($employees->count() >= $position->slots) {
            throw ValidationException::withMessages([
                'employee_position_id' => ['এই পদের সব নিয়োগসংখ্যা পূর্ণ হয়েছে।'],
            ]);
        }

        return $position;
    }

    private function uniqueUsernameRule(?int $ignoreId = null): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) use ($ignoreId): void {
            $query = User::query()->whereRaw('LOWER(username) = ?', [strtolower(trim((string) $value))]);
            if ($ignoreId !== null) {
                $query->where('id', '<>', $ignoreId);
            }

            if ($query->exists()) {
                $fail('এই User ID ইতিমধ্যে ব্যবহৃত হয়েছে।');
            }
        };
    }

    private function assertValidCategoryParent(?string $parentId, ?Category $category = null): void
    {
        $visited = [];

        while ($parentId !== null) {
            if ($category && $parentId === (string) $category->getKey()) {
                throw ValidationException::withMessages([
                    'parent_id' => ['একটি category নিজে বা নিজের descendant-এর parent হতে পারে না।'],
                ]);
            }

            if (isset($visited[$parentId])) {
                throw ValidationException::withMessages([
                    'parent_id' => ['Category hierarchy-তে circular reference পাওয়া গেছে।'],
                ]);
            }

            $visited[$parentId] = true;
            $parentId = Category::query()->find($parentId)?->parent_id;
        }
    }
}
