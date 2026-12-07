<?php

namespace Tests\Feature;

use App\Models\Schedule;
use App\Models\NotificationLog;
use App\Services\FonnteService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ScheduleReminderTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();
        parent::tearDown();
    }

    private function createSchedule(string $day, string $start = '09:00'): Schedule
    {
        return Schedule::create([
            'subject_name' => 'Software Engineering',
            'lecturer' => 'Test Lecturer',
            'day_of_week' => $day,
            'start_time' => $start,
            'end_time' => '11:00',
            'room' => 'A101',
            'building' => 'Building A',
            'is_active' => true,
        ]);
    }

    public function test_sends_daily_reminder_for_tomorrow(): void
    {
        Carbon::setTestNow(
            Carbon::parse('2026-12-07 20:00:00', 'Asia/Jakarta')
        );

        $this->mock(FonnteService::class, function ($mock) {
            $mock->shouldReceive('sendMessage')
                ->once()
                ->withArgs(function ($target, $message) {
                    return str_contains($message, 'Jadwal Besok');
                })
                ->andReturn([
                    'status' => true,
                    'id' => ['daily-test-id'],
                ]);
        });

        $schedule = $this->createSchedule('Tuesday');

        $this->artisan('schedule:send-reminders', ['--test' => true])
            ->assertSuccessful();

        $this->assertDatabaseHas('notification_logs', [
            'schedule_id' => $schedule->id,
            'type' => 'daily_reminder',
            'status' => 'sent',
            'message_id' => 'daily-test-id',
        ]);
    }

    public function test_sends_one_hour_class_reminder(): void
    {
        Carbon::setTestNow(
            Carbon::parse('2026-12-07 08:00:00', 'Asia/Jakarta')
        );

        $this->mock(FonnteService::class, function ($mock) {
            $mock->shouldReceive('sendMessage')
                ->once()
                ->withArgs(function ($target, $message) {
                    return str_contains($message, 'Pengingat Kuliah');
                })
                ->andReturn([
                    'status' => true,
                    'id' => ['class-test-id'],
                ]);
        });

        $schedule = $this->createSchedule('Monday', '09:00');

        $this->artisan('schedule:send-reminders')
            ->assertSuccessful();

        $this->assertDatabaseHas('notification_logs', [
            'schedule_id' => $schedule->id,
            'type' => 'class_reminder',
            'status' => 'sent',
            'message_id' => 'class-test-id',
        ]);
    }

    public function test_does_not_send_daily_reminder_twice(): void
    {
        Carbon::setTestNow(
            Carbon::parse('2026-12-07 20:00:00', 'Asia/Jakarta')
        );

        $schedule = $this->createSchedule('Tuesday');

        NotificationLog::create([
            'schedule_id' => $schedule->id,
            'type' => 'daily_reminder',
            'reminder_date' => '2026-12-08',
            'status' => 'sent',
            'message_id' => 'already-sent',
        ]);

        $this->mock(FonnteService::class, function ($mock) {
            $mock->shouldNotReceive('sendMessage');
        });

        $this->artisan('schedule:send-reminders', ['--test' => true])
            ->assertSuccessful();

        $this->assertDatabaseCount('notification_logs', 1);
    }
}
