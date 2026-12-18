<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * "What's new": remembers the release notes a user has read (resources/js/whatsNew.ts), so they show once per update.
 */
class WhatsNewController extends Controller
{
    public function seen(Request $request): JsonResponse
    {
        $validated = $request->validate(['release' => ['required', 'string', 'max:20', 'regex:/^\d{4}-\d{2}-\d{2}[a-z]?$/']]);

        // A plain update: not a change worth an Activity Log entry
        User::whereKey($request->user()->id)->update(['whats_new_seen' => $validated['release']]);

        return response()->json(['seen' => $validated['release']]);
    }
}
