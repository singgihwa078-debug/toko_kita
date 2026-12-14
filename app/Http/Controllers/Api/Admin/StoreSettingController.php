<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateStoreSettingRequest;
use App\Http\Resources\StoreSettingResource;
use App\Models\StoreSetting;
use Illuminate\Http\JsonResponse;

class StoreSettingController extends Controller
{
    public function show(): JsonResponse
    {
        return response()->json([
            'data' => new StoreSettingResource(StoreSetting::current()),
        ]);
    }

    public function update(UpdateStoreSettingRequest $request): JsonResponse
    {
        $settings = StoreSetting::current();
        $settings->update($request->validated());

        return response()->json([
            'message' => 'Pengaturan toko berhasil disimpan.',
            'data' => new StoreSettingResource($settings->fresh()),
        ]);
    }
}
