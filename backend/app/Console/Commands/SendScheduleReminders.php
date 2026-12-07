<?php

namespace App\Console\Commands;

use App\Models\Schedule;
use App\Models\NotificationLog;
use App\Services\FonnteService;
use Carbon\Carbon;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class SendScheduleReminders extends Command
{
    protected $signature = 'schedule:send-reminders {--test : Simulate daily reminder time}';

    protected $description = 'Send daily and upcoming class WhatsApp reminders';

    public function handle(FonnteService $fonnte): int
    {
        $now = Carbon::now('Asia/Jakarta');

        $this->sendTomorrowReminder(
            $fonnte,
            $now,
            (bool) $this->option('test')
        );

        $this->sendUpcomingClassReminders($fonnte, $now);

        return self::SUCCESS;
    }

    private function sendTomorrowReminder(
        FonnteService $fonnte,
        Carbon $now,
        bool $test = false
    ): void {
        $currentTime = $now->format('H:i');

        if (
            !$test &&
            ($currentTime < '20:00' || $currentTime > '20:05')
        ) {
            return;
        }

        $tomorrow = $now->copy()->addDay();
        $dayName = $tomorrow->format('l');

        $schedules = Schedule::where('day_of_week', $dayName)
            ->where('is_active', true)
            ->orderBy('start_time')
            ->get();

        if ($schedules->isEmpty()) {
            $this->info("No active classes scheduled for {$dayName}.");
            return;
        }

        $logs = $schedules->map(function ($schedule) use ($tomorrow) {
            $log = NotificationLog::where('schedule_id', $schedule->id)
                ->where('type', 'daily_reminder')
                ->whereDate('reminder_date', $tomorrow->toDateString())
                ->first();

            return $log ?? NotificationLog::create([
                'schedule_id' => $schedule->id,
                'type' => 'daily_reminder',
                'reminder_date' => $tomorrow->toDateString(),
                'status' => 'pending',
            ]);
        });

        // Do not resend if every schedule was already sent.
        if ($logs->every(fn ($log) => $log->status === 'sent')) {
            $this->info('Daily reminder already sent.');
            return;
        }

        $message = "📚 *ClassMate - Jadwal Besok*\n\n";
        $message .= "Berikut jadwal kuliah kamu besok:\n\n";

        foreach ($schedules as $index => $schedule) {
            $message .= ($index + 1) . ". *{$schedule->subject_name}*\n";
            $message .= "⏰ {$schedule->start_time} - {$schedule->end_time}\n";
            $message .= "📍 {$schedule->room}\n\n";
        }

        // Retry pending or failed notifications.
        $logsToUpdate = $logs
            ->filter(fn ($log) => $log->status !== 'sent')
            ->values();

        $this->sendAndUpdateLogs(
            $fonnte,
            $logsToUpdate,
            $message
        );
    }

    private function sendUpcomingClassReminders(
        FonnteService $fonnte,
        Carbon $now
    ): void {
        $today = $now->format('l');

        $schedules = Schedule::where('day_of_week', $today)
            ->where('is_active', true)
            ->get();

        foreach ($schedules as $schedule) {
            $classTime = Carbon::parse(
                $now->toDateString() . ' ' . $schedule->start_time,
                'Asia/Jakarta'
            );

            $reminderTime = $classTime->copy()->subHour();

            // Retry during the first five minutes after reminder time.
            if (
                $now->lt($reminderTime) ||
                $now->gte($reminderTime->copy()->addMinutes(5))
            ) {
                continue;
            }

            $log = NotificationLog::where('schedule_id', $schedule->id)
                ->where('type', 'class_reminder')
                ->whereDate('reminder_date', $now->toDateString())
                ->first();

            $log ??= NotificationLog::create([
                'schedule_id' => $schedule->id,
                'type' => 'class_reminder',
                'reminder_date' => $now->toDateString(),
                'status' => 'pending',
            ]);

            // Never resend a notification already marked as sent.
            if ($log->status === 'sent') {
                continue;
            }

            $message = "⏰ *ClassMate - Pengingat Kuliah*\n\n";
            $message .= "Kuliah akan dimulai dalam 1 jam!\n\n";
            $message .= "📚 Mata Kuliah: {$schedule->subject_name}\n";
            $message .= "🕒 Waktu: {$schedule->start_time}\n";
            $message .= "📍 Ruangan: {$schedule->room}\n";

            $this->sendAndUpdateLogs(
                $fonnte,
                collect([$log]),
                $message
            );
        }
    }

    private function sendAndUpdateLogs(
        FonnteService $fonnte,
        $logs,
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

            DB::transaction(function () use ($logs, $result) {
                foreach ($logs as $log) {
                    $log->update([
                        'status' => 'sent',
                        'message_id' => isset($result['id'][0])
                            ? (string) $result['id'][0]
                            : null,
                    ]);
                }
            });

            $this->info('WhatsApp reminder accepted by Fonnte.');
        } catch (\Throwable $e) {
            foreach ($logs as $log) {
                $log->update(['status' => 'failed']);
            }

            Log::error(
                'ClassMate reminder failed: ' . $e->getMessage()
            );

            $this->error($e->getMessage());
        }
    }
}
