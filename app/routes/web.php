<?php

use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use App\Http\Controllers\VideoController;

use App\Http\Controllers\AdminUserController;
use App\Http\Controllers\FavoriteController;
use App\Http\Controllers\HlsCacheController;
use App\Http\Controllers\UiModeController;
use App\Services\PageRenderer;
use Illuminate\Http\Request;

Route::get('/ui/{mode}', UiModeController::class)->name('ui.mode');

Route::get('/', function () {
    return auth()->check()
        ? redirect()->route('dashboard')
        : redirect()->route('login');
});

Route::get('/dashboard', function (Request $request, PageRenderer $pages) {
    return $pages->render($request, 'Dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::get('/history', [VideoController::class, 'history'])->name('videos.history');
    Route::get('/videos/{path?}', [VideoController::class, 'index'])->where('path', '.*')->name('videos.index');
    Route::get('/watch/{path}', [VideoController::class, 'watch'])->where('path', '.*')->name('videos.watch');
    Route::get('/stream/{path}', [VideoController::class, 'stream'])->where('path', '.*')->name('videos.stream');
    Route::get('/hls/{hash}/{file}', [VideoController::class, 'serveHls'])->where('file', '.*')->name('videos.hls');
    Route::post('/videos/cache/delete', [VideoController::class, 'deleteCache'])->name('videos.cache.delete');
    Route::post('/videos/watched/toggle', [VideoController::class, 'toggleWatchStatus'])->name('videos.watched.toggle');
    Route::post('/videos/position', [VideoController::class, 'position'])->name('videos.position');
    Route::post('/videos/progress', [VideoController::class, 'updateProgress'])->name('videos.progress');

    Route::resource('playlists', \App\Http\Controllers\PlaylistController::class)->except('show');
    Route::get('/playlists/{playlist}/watch/{item}', [\App\Http\Controllers\PlaylistController::class, 'watch'])->name('playlists.watch');
    Route::get('/playlists/{playlist}/next/{item}', [\App\Http\Controllers\PlaylistController::class, 'next'])->name('playlists.next');

    // Favorites
    Route::get('/favorites', [FavoriteController::class, 'index'])->name('favorites.index');
    Route::post('/favorites/toggle', [FavoriteController::class, 'toggle'])->name('favorites.toggle');

    // Admin User Management
    Route::get('/admin/users', [AdminUserController::class, 'index'])->name('admin.users.index');
    Route::get('/admin/users/create', [AdminUserController::class, 'create'])->name('admin.users.create');
    Route::post('/admin/users', [AdminUserController::class, 'store'])->name('admin.users.store');
    Route::get('/admin/users/{user}/edit', [AdminUserController::class, 'edit'])->name('admin.users.edit');
    Route::put('/admin/users/{user}', [AdminUserController::class, 'update'])->name('admin.users.update');
    Route::delete('/admin/users/{user}', [AdminUserController::class, 'destroy'])->name('admin.users.destroy');

    // HLS Cache Management
    Route::get('/admin/hls-cache', [HlsCacheController::class, 'index'])->name('admin.hls.index');
    Route::get('/admin/hls-cache/size/{hash}', [HlsCacheController::class, 'getSize'])->name('admin.hls.size');
    Route::delete('/admin/hls-cache/all', [HlsCacheController::class, 'destroyAll'])->name('admin.hls.destroy_all');
    Route::post('/admin/hls-cache/multiple', [HlsCacheController::class, 'destroyMultiple'])->name('admin.hls.destroy_multiple');
    Route::delete('/admin/hls-cache/{hash}', [HlsCacheController::class, 'destroy'])->name('admin.hls.destroy');
    Route::get('/admin/users/{user}/allowed-paths', [AdminUserController::class, 'editAllowedPaths'])->name('admin.users.allowed-paths.edit');
    Route::post('/admin/users/{user}/allowed-paths', [AdminUserController::class, 'updateAllowedPaths'])->name('admin.users.allowed-paths.update');
});

require __DIR__.'/auth.php';

Route::fallback(function () {
    return redirect()->route('login');
});
