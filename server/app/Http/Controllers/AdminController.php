<?php

namespace App\Http\Controllers;

use App\Models\Brand;
use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\Cache;

class AdminController extends Controller
{
    public function getMetrics()
    {
        $metrics = Cache::remember('admin_dashboard_metrics_v2', 60, function () {
            return [
                'total_customers' => User::where('role', 'customer')->count(),
                'active_sellers' => User::where('role', 'seller')->count(),
                'total_employees' => User::where('role', 'employee')->count(),
                'total_products' => Product::count(),
                'total_categories' => Category::count(),
                'total_brands' => Brand::count(),
            ];
        });

        return response()->json([
            'status' => 'success',
            'role' => 'admin',
            'data' => $metrics,
        ]);
    }
}
