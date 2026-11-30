<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use Illuminate\Http\Request;

class AdminNotificationController extends Controller
{
    /**
     * Get all notifications with unread count
     */
    public function index(Request $request)
    {
        $query = Notification::query()->latest();

        $filter = $request->query('filter', 'all');
        if ($filter === 'unread') {
            $query->where('is_read', false);
        } elseif ($filter === 'emergency') {
            $query->where('type', 'emergency');
        } elseif ($filter === 'sla') {
            $query->whereIn('type', ['sla', 'verify']);
        }

        $notifications = $query->get()->map(function ($notif) {
            return [
                'id' => $notif->id,
                'title' => $notif->title,
                'message' => $notif->message,
                'time' => $notif->time,
                'type' => $notif->type,
                'category' => $notif->category,
                'ticket_code' => $notif->ticket_code,
                'is_read' => (bool) $notif->is_read,
                'created_at' => $notif->created_at?->toIso8601String(),
            ];
        });

        $unreadCount = Notification::where('is_read', false)->count();

        return response()->json([
            'success' => true,
            'data' => $notifications,
            'unread_count' => $unreadCount,
        ]);
    }

    /**
     * Mark a single notification as read
     */
    public function markAsRead(int $id)
    {
        $notif = Notification::findOrFail($id);
        $notif->update(['is_read' => true]);

        $unreadCount = Notification::where('is_read', false)->count();

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $notif->id,
                'is_read' => true,
            ],
            'unread_count' => $unreadCount,
        ]);
    }

    /**
     * Toggle read status of a notification
     */
    public function toggleRead(int $id)
    {
        $notif = Notification::findOrFail($id);
        $notif->update(['is_read' => ! $notif->is_read]);

        $unreadCount = Notification::where('is_read', false)->count();

        return response()->json([
            'success' => true,
            'data' => [
                'id' => $notif->id,
                'is_read' => (bool) $notif->is_read,
            ],
            'unread_count' => $unreadCount,
        ]);
    }

    /**
     * Mark all notifications as read
     */
    public function markAllAsRead()
    {
        Notification::where('is_read', false)->update(['is_read' => true]);

        return response()->json([
            'success' => true,
            'message' => 'Semua notifikasi telah ditandai sudah dibaca.',
            'unread_count' => 0,
        ]);
    }

    /**
     * Delete a single notification
     */
    public function destroy(int $id)
    {
        $notif = Notification::findOrFail($id);
        $notif->delete();

        $unreadCount = Notification::where('is_read', false)->count();

        return response()->json([
            'success' => true,
            'message' => 'Notifikasi berhasil dihapus.',
            'unread_count' => $unreadCount,
        ]);
    }

    /**
     * Clear all notifications (soft delete)
     */
    public function clearAll()
    {
        Notification::query()->delete();

        return response()->json([
            'success' => true,
            'message' => 'Semua riwayat notifikasi telah dibersihkan.',
            'unread_count' => 0,
        ]);
    }
}
