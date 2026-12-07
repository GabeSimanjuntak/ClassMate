<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('notification_logs', function (Blueprint $table) {
            $table->id();

            $table->foreignId('schedule_id')
                ->nullable()
                ->constrained('schedules')
                ->nullOnDelete();

            $table->string('type'); // daily_reminder atau class_reminder
            $table->date('reminder_date');
            $table->string('status')->default('pending');
            $table->string('message_id')->nullable();

            $table->timestamps();

            $table->unique(
                ['schedule_id', 'type', 'reminder_date'],
                'notification_logs_unique'
            );
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('notification_logs');
    }
};
