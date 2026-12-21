<?php

namespace App\Http\Controllers;

use App\Services\Favorites;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Each user's own Favorites: star a page or a record, rename or remove it. Each answers with the updated list.
 */
class FavoriteController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'kind' => ['required', 'in:page,record'],
            // A page of this system only: a path, never another site
            'url' => ['required', 'string', 'max:1000', 'regex:#^/(?![/\\\\])#'],
            'label' => ['required', 'string', 'max:255'],
            'icon' => ['nullable', 'string', 'max:40', 'regex:/^fa-[a-z0-9-]+$/'],
        ]);
        $user = $request->user();
        if (!Favorites::canOpen($user, $data['url'])) {
            return response()->json(['message' => 'That page is not one you can open.'], 422);
        }
        if (!Favorites::add($user, $data['kind'], $data['url'], $data['label'], $data['icon'] ?? null)) {
            return response()->json(['message' => 'Favorites is full (' . Favorites::KEEP . '). Remove one before adding another.'], 422);
        }

        return response()->json(['favorites' => Favorites::forUser($user), 'message' => "\"{$data['label']}\" was added to Favorites."]);
    }

    public function update(Request $request, string $fingerprint): JsonResponse
    {
        $data = $request->validate(['label' => ['required', 'string', 'max:255']]);
        Favorites::rename($request->user(), $fingerprint, $data['label']);

        return response()->json(['favorites' => Favorites::forUser($request->user())]);
    }

    public function destroy(Request $request, string $fingerprint): JsonResponse
    {
        Favorites::remove($request->user(), $fingerprint);

        return response()->json(['favorites' => Favorites::forUser($request->user()), 'message' => 'Removed from Favorites.']);
    }
}
