<?php

namespace App\Helpers;

use App\Models\User;

class MenuHelper
{
    // 'roles' => role yang boleh melihat menu. Tanpa 'roles' = semua user login.
    // Admin selalu melihat semua.
    private static function mainNavItems(): array
    {
        return [
            [
                'icon' => 'dashboard',
                'name' => 'Dashboard',
                'subItems' => [
                    ['name' => 'Ecommerce', 'path' => '/'],
                ],
            ],
            [
                'icon' => 'sales',
                'name' => 'Transaksi Penjualan',
                'path' => '/sales',
                'roles' => ['staff_penjualan'],
            ],
            [
                'icon' => 'history',
                'name' => 'Riwayat Penjualan',
                'path' => '/sales/history',
                'roles' => ['staff_penjualan'],
            ],
            [
                'icon' => 'package',
                'name' => 'Daftar Produk',
                'path' => '/products',
            ],
            [
                'icon' => 'warehouse',
                'name' => 'Stok',
                'subItems' => [
                    ['name' => 'Daftar Stok', 'path' => '/stock'],
                    ['name' => 'Riwayat Stok', 'path' => '/stock/history'],
                    ['name' => 'Stok Masuk', 'path' => '/stock/incoming', 'roles' => ['staff_gudang', 'staff_pembelian']],
                    ['name' => 'Penerimaan Barang', 'path' => '/goods-receipts', 'roles' => ['staff_gudang', 'staff_pembelian']],
                    ['name' => 'Opname Stok', 'path' => '/stock/opname', 'roles' => ['staff_gudang', 'staff_pembelian', 'staff_penjualan']],
                ],
            ],
            [
                'icon' => 'import',
                'name' => 'Migrasi Accurate',
                'path' => '/accurate-migration',
                'roles' => ['staff_gudang'],
            ],
            [
                'icon' => 'bell',
                'name' => 'Reorder Point',
                'path' => '/reorder',
            ],
            [
                'icon' => 'ecommerce',
                'name' => 'Pembelian',
                'path' => '/purchase-orders',
                'roles' => ['staff_pembelian'],
            ],
            [
                'icon' => 'truck',
                'name' => 'Supplier',
                'path' => '/suppliers',
                'roles' => ['staff_pembelian'],
            ],
            [
                'icon' => 'user-profile',
                'name' => 'User Profile',
                'path' => '/profile',
            ],
        ];
    }

    private static function othersItems(): array
    {
        return [
            [
                'icon' => 'authentication',
                'name' => 'Akun',
                'roles' => ['admin'],
                'subItems' => [
                    ['name' => 'Daftar Akun', 'path' => '/users', 'pro' => false],
                    ['name' => 'Tambah Akun', 'path' => '/signup', 'pro' => false],
                ],
            ],
        ];
    }

    private static function canSee(array $item): bool
    {
        /** @var User|null $user */
        $user = request()->user();

        if (! $user) {
            return false;
        }

        return empty($item['roles']) || $user->hasRole(...$item['roles']);
    }

    private static function filter(array $items): array
    {
        $result = [];

        foreach ($items as $item) {
            if (! self::canSee($item)) {
                continue;
            }

            if (isset($item['subItems'])) {
                $item['subItems'] = array_values(
                    array_filter($item['subItems'], fn ($sub) => self::canSee($sub))
                );

                if ($item['subItems'] === []) {
                    continue;
                }
            }

            $result[] = $item;
        }

        return $result;
    }

    public static function getMainNavItems()
    {
        return self::filter(self::mainNavItems());
    }

    public static function getOthersItems()
    {
        return self::filter(self::othersItems());
    }

    public static function getMenuGroups()
    {
        $groups = [
            ['title' => 'Menu', 'items' => self::getMainNavItems()],
            ['title' => 'Lainnya', 'items' => self::getOthersItems()],
        ];

        return array_values(array_filter($groups, fn ($g) => $g['items'] !== []));
    }

    public static function isActive($path)
    {
        $path = trim($path, '/');

        // Mendukung halaman root "/".
        if ($path === '') {
            return request()->is('/');
        }

        if (request()->is($path)) {
            return true;
        }

        // Sub-halaman resource (tidak termasuk '/stock' agar tidak bentrok dengan '/stock/history' dll).
        $prefixRoutes = [
            'products',
            'purchase-orders',
            'suppliers',
            'accurate-migration',
            'stock/opname',
            'sales/history',
            'users',
        ];

        if (in_array($path, $prefixRoutes, true) && request()->is($path.'/*')) {
            return true;
        }

        if ($path === 'goods-receipts' && request()->is('stock/receipts/*')) {
            return true;
        }

        return false;
    }

    public static function getIconSvg($iconName)
    {
        $icons = [
            'dashboard' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3.5 3.5H10V10H3.5V3.5ZM14 3.5H20.5V10H14V3.5ZM3.5 14H10V20.5H3.5V14ZM14 14H20.5V20.5H14V14Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',

            'ecommerce' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M2.5 4H4L6 15H18L21 7H5M8 19.5H8.01M17 19.5H17.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',

            'sales' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 3V19C3 20.1 3.9 21 5 21H21M7 14L11 10L14 13L21 6M16 6H21V11" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',

            'history' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 12A9 9 0 1 0 6 5.3L3 8M3 3V8H8M12 7V12L16 14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',

            'package' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3L21 8L12 13L3 8L12 3ZM3 8V17L12 22L21 17V8M12 13V22M7.5 5.5L16.5 10.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',

            'warehouse' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 10L12 4L21 10V20H3V10ZM9 20V14H15V20M7 10H7.01M12 10H12.01M17 10H17.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',

            'calendar' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3.25" y="5" width="17.5" height="16" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M7.5 2.75V6.5M16.5 2.75V6.5M3.5 9.5H20.5M7.5 13H7.51M12 13H12.01M16.5 13H16.51M7.5 17H7.51M12 17H12.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',

            'user-profile' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="8" r="4" stroke="currentColor" stroke-width="1.5"/><path d="M4 21C4 16.58 7.58 13 12 13C16.42 13 20 16.58 20 21" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',

            'bell' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18 8A6 6 0 0 0 6 8C6 15 3 17 3 17H21S18 15 18 8ZM10 21H14" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',

            'forms' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M8 8H16M8 12H16M8 16H13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',

            'tables' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="4" width="18" height="16" rx="1.5" stroke="currentColor" stroke-width="1.5"/><path d="M3 9H21M3 14H21M9 9V20M15 9V20" stroke="currentColor" stroke-width="1.5"/></svg>',

            'pages' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 3H14L19 8V20C19 20.55 18.55 21 18 21H6C5.45 21 5 20.55 5 20V4C5 3.45 5.45 3 6 3Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M14 3V8H19M8 13H16M8 17H16" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',

            'charts' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 20V12M10 20V4M16 20V9M22 20H2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',

            'ui-elements' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3L21 8V16L12 21L3 16V8L12 3Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M3 8L12 13L21 8M12 13V21" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',

            'authentication' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="10" width="14" height="11" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M8 10V7A4 4 0 0 1 16 7V10M12 14V17" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',

            'chat' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 5H20V17H13L7 21V17H4V5Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 9H16M8 13H13" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',

            'support-ticket' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 7A2 2 0 0 1 6 5H18A2 2 0 0 1 20 7V10A2 2 0 0 0 20 14V17A2 2 0 0 1 18 19H6A2 2 0 0 1 4 17V14A2 2 0 0 0 4 10V7Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 8V16M12 11H12.01" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',

            'email' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="3" y="5" width="18" height="14" rx="2" stroke="currentColor" stroke-width="1.5"/><path d="M4 7L12 13L20 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',

            'import' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3V15M12 15L7.5 10.5M12 15L16.5 10.5M4 17V19C4 20.1 4.9 21 6 21H18C19.1 21 20 20.1 20 19V17" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',

            'truck' => '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 6H14V16H3V6ZM14 9.5H17.5L21 13V16H14M7.5 19.5H7.51M17.5 19.5H17.51" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        ];

        return $icons[$iconName] ?? '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 2L15 9L22 9.5L16.5 14.5L18 22L12 18L6 22L7.5 14.5L2 9.5L9 9L12 2Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
    }
}
