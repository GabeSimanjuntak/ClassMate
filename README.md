# ClassMate

<p align="center">
  <strong>Plan Your Classes. Never Miss One.</strong>
</p>

<p align="center">
  A personal class schedule management application with automated WhatsApp reminders.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" alt="Next.js">
  <img src="https://img.shields.io/badge/Laravel-13-FF2D20?logo=laravel&logoColor=white" alt="Laravel">
  <img src="https://img.shields.io/badge/SQLite-003B57?logo=sqlite&logoColor=white" alt="SQLite">
  <img src="https://img.shields.io/badge/WhatsApp-Fonnte-25D366?logo=whatsapp&logoColor=white" alt="Fonnte">
</p>

---

## Overview

**ClassMate** is a personal academic scheduling application designed to help university students organize their class schedules and stay informed about upcoming classes.

The application provides a centralized dashboard for managing daily and weekly schedules, while integrating WhatsApp notifications to deliver automatic reminders and schedule change updates.

## Features

- **Schedule Management** – Create, view, edit, and delete class schedules.
- **Daily Schedule** – View today's classes and upcoming activities.
- **Weekly Schedule** – Organize classes by day of the week.
- **Daily WhatsApp Reminder** – Receive tomorrow's class schedule every day at 8:00 PM.
- **Class Reminders** – Get notified one hour before each class.
- **Schedule Change Notifications** – Receive WhatsApp notifications when schedules are created, updated, or deleted.

## Tech Stack

| Technology | Purpose |
|---|---|
| Next.js | Frontend application |
| Tailwind CSS | UI styling |
| Laravel REST API | Backend application |
| SQLite | Database |
| Fonnte API | WhatsApp integration |
| Laravel Scheduler | Automated reminder scheduling |

## Architecture

```text
ClassMate
│
├── Frontend (Next.js)
│       │
│       ▼
├── Backend (Laravel REST API)
│       │
│       ├── Schedule Management
│       ├── Notification Management
│       ├── Laravel Scheduler
│       │
│       ▼
├── Database (SQLite)
│
└── Fonnte API
        │
        ▼
    WhatsApp Notifications
```

## Project Structure

```text
ClassMate/
│
├── frontend/          # Next.js application
│
├── backend/           # Laravel REST API
│
├── README.md
└── .gitignore
```

## Getting Started

### Prerequisites

Make sure you have installed:

- Node.js and npm
- PHP
- Composer

### 1. Clone the Repository

```bash
git clone https://github.com/GabeSimanjuntak/ClassMate.git
cd ClassMate
```

### 2. Backend Setup

```bash
cd backend

composer install

cp .env.example .env

php artisan key:generate

touch database/database.sqlite

php artisan migrate

php artisan serve
```

Configure your database and Fonnte credentials in the backend `.env` file before running the application.

### 3. Frontend Setup

Open another terminal:

```bash
cd frontend

npm install

npm run dev
```

The frontend will be available at:

```text
http://localhost:3000
```

### 4. Run the Scheduler

For local development, start Laravel's scheduler:

```bash
cd backend

php artisan schedule:work
```

Keep this process running to execute scheduled reminders.

## WhatsApp Notifications

ClassMate integrates with **Fonnte** to deliver WhatsApp notifications.

The notification system supports:

- Daily schedule summaries.
- One-hour-before-class reminders.
- Schedule creation, update, and deletion notifications.

> **Note:** Automated reminders require the Laravel scheduler to be running and the Fonnte WhatsApp connection to remain active.

## Current Status

**Personal MVP – Development Completed**

Core schedule management, WhatsApp integration, automated reminders, and automated backend tests have been implemented.

Production deployment and continuous 24/7 scheduling are not yet configured.

## Author

**Gabe Akasia Simanjuntak**

Fullstack Developer

GitHub: [@GabeSimanjuntak](https://github.com/GabeSimanjuntak)

---

<p align="center">
  Built to make academic life more organized.
</p>