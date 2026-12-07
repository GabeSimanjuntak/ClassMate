<?php

namespace Tests\Feature;

use App\Models\Schedule;
use App\Services\FonnteService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ScheduleApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->mock(FonnteService::class, function ($mock) {
            $mock->shouldReceive('sendMessage')
                ->zeroOrMoreTimes()
                ->andReturn([
                    'status' => true,
                    'id' => ['test-message-id'],
                ]);
        });
    }

    private function scheduleData(): array
    {
        return [
            'subject_name' => 'Software Engineering',
            'lecturer' => 'Test Lecturer',
            'day_of_week' => 'Monday',
            'start_time' => '09:00',
            'end_time' => '11:00',
            'room' => 'A101',
            'building' => 'Building A',
        ];
    }

    public function test_can_get_schedule_list(): void
    {
        Schedule::create($this->scheduleData());

        $this->getJson('/api/schedules')
            ->assertOk()
            ->assertJsonPath('success', true)
            ->assertJsonCount(1, 'data');
    }

    public function test_can_create_schedule(): void
    {
        $this->postJson('/api/schedules', $this->scheduleData())
            ->assertCreated()
            ->assertJsonPath('success', true);

        $this->assertDatabaseHas('schedules', [
            'subject_name' => 'Software Engineering',
            'day_of_week' => 'Monday',
        ]);
    }

    public function test_can_update_schedule(): void
    {
        $schedule = Schedule::create($this->scheduleData());

        $this->putJson("/api/schedules/{$schedule->id}", [
            'start_time' => '10:00',
            'end_time' => '12:00',
        ])
            ->assertOk()
            ->assertJsonPath('data.start_time', '10:00')
            ->assertJsonPath('data.end_time', '12:00');
    }

    public function test_rejects_invalid_schedule_time(): void
    {
        $schedule = Schedule::create($this->scheduleData());

        $this->putJson("/api/schedules/{$schedule->id}", [
            'start_time' => '12:00',
            'end_time' => '10:00',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['end_time']);

        $this->assertDatabaseHas('schedules', [
            'id' => $schedule->id,
            'start_time' => '09:00',
            'end_time' => '11:00',
        ]);
    }

    public function test_can_delete_schedule(): void
    {
        $schedule = Schedule::create($this->scheduleData());

        $this->deleteJson("/api/schedules/{$schedule->id}")
            ->assertOk()
            ->assertJsonPath('success', true);

        $this->assertDatabaseMissing('schedules', [
            'id' => $schedule->id,
        ]);
    }
}
