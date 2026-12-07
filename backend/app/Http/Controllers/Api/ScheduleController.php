<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Schedule;
use App\Services\FonnteService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

class ScheduleController extends Controller
{
    public function index()
    {
        return response()->json([
            'success' => true,
            'data' => Schedule::orderByRaw("
                CASE day_of_week
                    WHEN 'Monday' THEN 1
                    WHEN 'Tuesday' THEN 2
                    WHEN 'Wednesday' THEN 3
                    WHEN 'Thursday' THEN 4
                    WHEN 'Friday' THEN 5
                    WHEN 'Saturday' THEN 6
                    WHEN 'Sunday' THEN 7
                    ELSE 8
                END
            ")->orderBy('start_time')->get(),
        ]);
    }

    public function store(Request $request, FonnteService $fonnte)
    {
        $validated = $request->validate([
            'subject_name' => 'required|string|max:255',
            'lecturer' => 'nullable|string|max:255',
            'day_of_week' => 'required|in:Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday',
            'start_time' => 'required|date_format:H:i',
            'end_time' => 'required|date_format:H:i|after:start_time',
            'room' => 'required|string|max:100',
            'building' => 'nullable|string|max:100',
        ]);

        $schedule = Schedule::create($validated);

        $message = "📚 *ClassMate - Jadwal Baru*\n\n";
        $message .= "Jadwal kuliah baru berhasil ditambahkan!\n\n";
        $message .= "📖 Mata Kuliah: {$schedule->subject_name}\n";
        $message .= "📅 Hari: {$schedule->day_of_week}\n";
        $message .= "⏰ Waktu: {$schedule->start_time} - {$schedule->end_time}\n";
        $message .= "📍 Ruangan: {$schedule->room}\n";

        $this->sendScheduleNotification($fonnte, $message);

        return response()->json([
            'success' => true,
            'message' => 'Schedule created successfully.',
            'data' => $schedule,
        ], 201);
    }

    public function show(Schedule $schedule)
    {
        return response()->json([
            'success' => true,
            'data' => $schedule,
        ]);
    }

    public function update(
        Request $request,
        Schedule $schedule,
        FonnteService $fonnte
    ) {
        $validated = $request->validate([
            'subject_name' => 'sometimes|required|string|max:255',
            'lecturer' => 'sometimes|nullable|string|max:255',
            'day_of_week' => 'sometimes|required|in:Monday,Tuesday,Wednesday,Thursday,Friday,Saturday,Sunday',
            'start_time' => 'sometimes|required|date_format:H:i',
            'end_time' => 'sometimes|required|date_format:H:i',
            'room' => 'sometimes|required|string|max:100',
            'building' => 'sometimes|nullable|string|max:100',
            'is_active' => 'sometimes|boolean',
        ]);

        // Validate the effective start and end times.
        $effectiveStartTime = $validated['start_time']
            ?? $schedule->start_time;

        $effectiveEndTime = $validated['end_time']
            ?? $schedule->end_time;

        if ($effectiveEndTime <= $effectiveStartTime) {
            throw ValidationException::withMessages([
                'end_time' => [
                    'Jam selesai harus lebih besar dari jam mulai.',
                ],
            ]);
        }

        $fields = [
            'subject_name' => 'Mata Kuliah',
            'lecturer' => 'Dosen',
            'day_of_week' => 'Hari',
            'start_time' => 'Jam Mulai',
            'end_time' => 'Jam Selesai',
            'room' => 'Ruangan',
            'building' => 'Gedung',
            'is_active' => 'Status',
        ];

        $original = $schedule->only(array_keys($validated));

        $schedule->update($validated);
        $schedule->refresh();

        $changes = [];

        foreach ($validated as $key => $value) {
            $oldValue = $original[$key] ?? null;
            $newValue = $schedule->{$key};

            if ((string) $oldValue !== (string) $newValue) {
                if ($key === 'is_active') {
                    $oldValue = $oldValue ? 'Aktif' : 'Nonaktif';
                    $newValue = $newValue ? 'Aktif' : 'Nonaktif';
                }

                $changes[] = "• {$fields[$key]}: {$oldValue} → {$newValue}";
            }
        }

        if (!empty($changes)) {
            $message = "✏️ *ClassMate - Perubahan Jadwal*\n\n";
            $message .= "Jadwal kuliah *{$schedule->subject_name}* telah diperbarui.\n\n";
            $message .= "Perubahan:\n";
            $message .= implode("\n", $changes);

            $this->sendScheduleNotification($fonnte, $message);
        }

        return response()->json([
            'success' => true,
            'message' => 'Schedule updated successfully.',
            'data' => $schedule,
        ]);
    }

    public function destroy(Schedule $schedule, FonnteService $fonnte)
    {
        $message = "🗑️ *ClassMate - Jadwal Dihapus*\n\n";
        $message .= "Jadwal kuliah berikut telah dihapus:\n\n";
        $message .= "📖 Mata Kuliah: {$schedule->subject_name}\n";
        $message .= "📅 Hari: {$schedule->day_of_week}\n";
        $message .= "⏰ Waktu: {$schedule->start_time} - {$schedule->end_time}\n";
        $message .= "📍 Ruangan: {$schedule->room}\n";

        $schedule->delete();

        $this->sendScheduleNotification($fonnte, $message);

        return response()->json([
            'success' => true,
            'message' => 'Schedule deleted successfully.',
        ]);
    }

    private function sendScheduleNotification(
        FonnteService $fonnte,
        string $message
    ): void {
        try {
            $target = config('services.classmate.whatsapp_target');

            if (!$target) {
                throw new \RuntimeException(
                    'WhatsApp target is not configured.'
                );
            }

            $result = $fonnte->sendMessage($target, $message);

            if (!($result['status'] ?? false)) {
                throw new \RuntimeException(
                    $result['reason'] ?? 'Fonnte failed to accept the message.'
                );
            }

            Log::info('ClassMate schedule notification accepted by Fonnte.');
        } catch (\Throwable $e) {
            Log::error(
                'ClassMate schedule notification failed: ' . $e->getMessage()
            );
        }
    }
}
