"use client";

import { useEffect, useState } from "react";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const today = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  timeZone: "Asia/Jakarta",
}).format(new Date());

const emptyForm = {
  subject_name: "",
  lecturer: "",
  day_of_week: "Monday",
  start_time: "",
  end_time: "",
  room: "",
  building: "",
};

export default function Home() {
  const [schedules, setSchedules] = useState([]);
  const [activeDay, setActiveDay] = useState(today);
  const [activeMenu, setActiveMenu] = useState("Dashboard");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // Ambil data jadwal dari Laravel API
  async function fetchSchedules() {
    try {
      setError("");

      const response = await fetch(`${API_URL}/schedules`);

      if (!response.ok) {
        throw new Error("Gagal mengambil data jadwal.");
      }

      const result = await response.json();
      setSchedules(result.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

useEffect(() => {
  let ignore = false;

  async function loadSchedules() {
    try {
      const response = await fetch(`${API_URL}/schedules`);

      if (!response.ok) {
        throw new Error("Gagal mengambil data jadwal.");
      }

      const result = await response.json();

      if (!ignore) {
        setSchedules(result.data || []);
        setError("");
      }
    } catch (err) {
      if (!ignore) {
        setError(err.message);
      }
    } finally {
      if (!ignore) {
        setLoading(false);
      }
    }
  }

  loadSchedules();

  return () => {
    ignore = true;
  };
}, []);

  // Mengubah nilai input form
  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  // Membuka form tambah jadwal
  function handleAdd() {
    setForm(emptyForm);
    setEditingId(null);
    setMessage("");
    setShowForm(true);
  }

  // Membuka form edit jadwal
  function handleEdit(item) {
    setForm({
      subject_name: item.subject_name,
      lecturer: item.lecturer || "",
      day_of_week: item.day_of_week,
      start_time: item.start_time.slice(0, 5),
      end_time: item.end_time.slice(0, 5),
      room: item.room,
      building: item.building || "",
    });

    setEditingId(item.id);
    setShowForm(true);
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  }

  // Menutup form
  function handleCancel() {
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  }

  // Simpan jadwal baru atau perubahan jadwal
  async function handleSubmit(event) {
    event.preventDefault();

    setSaving(true);
    setMessage("");

    try {
      const isEditing = editingId !== null;

      const response = await fetch(
        isEditing
          ? `${API_URL}/schedules/${editingId}`
          : `${API_URL}/schedules`,
        {
          method: isEditing ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify(form),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        const validationMessage = result.errors
          ? Object.values(result.errors).flat().join(" ")
          : result.message || "Gagal menyimpan jadwal.";

        throw new Error(validationMessage);
      }

      setMessage(
        isEditing
          ? "Jadwal berhasil diperbarui!"
          : "Jadwal berhasil ditambahkan!"
      );

      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);

      await fetchSchedules();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  }

  // Hapus jadwal
  async function handleDelete(id) {
    const confirmed = window.confirm(
      "Apakah kamu yakin ingin menghapus jadwal ini?"
    );

    if (!confirmed) return;

    try {
      setMessage("");

      const response = await fetch(`${API_URL}/schedules/${id}`, {
        method: "DELETE",
        headers: {
          Accept: "application/json",
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus jadwal.");
      }

      setMessage("Jadwal berhasil dihapus!");

      await fetchSchedules();
    } catch (err) {
      setMessage(err.message);
    }
  }

  // Data jadwal aktif
  const activeSchedules = schedules.filter(
    (item) => item.is_active
  );

  // Jadwal hari ini
  const todaySchedules = activeSchedules
    .filter((item) => item.day_of_week === today)
    .sort((a, b) =>
      a.start_time.localeCompare(b.start_time)
    );

  // Jadwal berdasarkan hari yang dipilih
  const weeklySchedules = activeSchedules
    .filter((item) => item.day_of_week === activeDay)
    .sort((a, b) =>
      a.start_time.localeCompare(b.start_time)
    );

  // Tanggal hari ini
  const dateToday = new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 md:flex">

      {/* SIDEBAR */}
      <aside className="w-full border-b border-slate-200 bg-white p-6 md:min-h-screen md:w-64 md:border-b-0 md:border-r">

        <div className="mb-8">
          <h1 className="text-2xl font-bold text-indigo-600">
            ClassMate<span className="text-slate-800">.</span>
          </h1>

          <p className="mt-1 text-xs text-slate-400">
            Your personal class assistant
          </p>
        </div>

        <nav className="flex gap-2 overflow-x-auto md:flex-col">
          {["Dashboard", "My Schedule", "Settings"].map((menu) => (
            <button
              key={menu}
              onClick={() => setActiveMenu(menu)}
              className={`rounded-xl px-4 py-3 text-left text-sm font-medium transition ${
                activeMenu === menu
                  ? "bg-indigo-50 text-indigo-600"
                  : "text-slate-500 hover:bg-slate-50"
              }`}
            >
              {menu}
            </button>
          ))}
        </nav>

        <div className="mt-10 hidden rounded-2xl bg-indigo-50 p-4 md:block">
          <p className="text-sm font-semibold text-indigo-700">
            Stay organized!
          </p>

          <p className="mt-2 text-xs leading-5 text-indigo-500">
            Manage your classes and never miss a lecture.
          </p>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="min-w-0 flex-1 p-5 md:p-10">

        {/* HEADER */}
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm text-slate-400">
              Welcome back,
            </p>

            <h2 className="mt-1 text-2xl font-bold">
              {activeMenu === "Dashboard"
                ? "Your Dashboard"
                : activeMenu}
            </h2>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm text-slate-500">
            {dateToday}
          </div>
        </header>

        {/* SUCCESS MESSAGE */}
        {message && (
          <div className="mb-5 rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm text-indigo-700">
            {message}
          </div>
        )}

        {/* ERROR MESSAGE */}
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        )}

        {/* ADD SCHEDULE BUTTON */}
        <div className="mb-6 flex justify-end">
          <button
            onClick={handleAdd}
            className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            + Add Schedule
          </button>
        </div>

        {/* ADD / EDIT FORM */}
        {showForm && (
          <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6">

            <div className="mb-6 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">
                  {editingId
                    ? "Edit Schedule"
                    : "Add New Schedule"}
                </h3>

                <p className="mt-1 text-xs text-slate-400">
                  Enter your class information
                </p>
              </div>

              <button
                onClick={handleCancel}
                className="text-sm text-slate-400 hover:text-slate-700"
              >
                Cancel
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="grid gap-5 md:grid-cols-2">

                {/* SUBJECT */}
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-medium">
                    Subject Name *
                  </label>

                  <input
                    name="subject_name"
                    value={form.subject_name}
                    onChange={handleChange}
                    required
                    maxLength={255}
                    placeholder="e.g. Web Programming"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  />
                </div>

                {/* LECTURER */}
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Lecturer
                  </label>

                  <input
                    name="lecturer"
                    value={form.lecturer}
                    onChange={handleChange}
                    maxLength={255}
                    placeholder="Lecturer name"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  />
                </div>

                {/* DAY */}
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Day *
                  </label>

                  <select
                    name="day_of_week"
                    value={form.day_of_week}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  >
                    {days.map((day) => (
                      <option key={day} value={day}>
                        {day}
                      </option>
                    ))}
                  </select>
                </div>

                {/* START TIME */}
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Start Time *
                  </label>

                  <input
                    type="time"
                    name="start_time"
                    value={form.start_time}
                    onChange={handleChange}
                    required
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  />
                </div>

                {/* END TIME */}
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    End Time *
                  </label>

                  <input
                    type="time"
                    name="end_time"
                    value={form.end_time}
                    onChange={handleChange}
                    required
                    min={form.start_time || undefined}
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  />
                </div>

                {/* ROOM */}
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Room *
                  </label>

                  <input
                    name="room"
                    value={form.room}
                    onChange={handleChange}
                    required
                    maxLength={100}
                    placeholder="e.g. Room 204"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  />
                </div>

                {/* BUILDING */}
                <div>
                  <label className="mb-2 block text-sm font-medium">
                    Building
                  </label>

                  <input
                    name="building"
                    value={form.building}
                    onChange={handleChange}
                    maxLength={100}
                    placeholder="e.g. Building A"
                    className="w-full rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* FORM BUTTONS */}
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCancel}
                  className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Schedule"
                      : "Save Schedule"}
                </button>
              </div>
            </form>
          </section>
        )}

        {/* LOADING */}
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
            Loading schedules...
          </div>
        ) : (
          <>

            {/* DASHBOARD */}
            {activeMenu === "Dashboard" && (
              <>

                {/* SUMMARY CARDS */}
                <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">

                  <div className="rounded-2xl bg-indigo-600 p-6 text-white">
                    <p className="text-sm text-indigo-100">
                      Classes Today
                    </p>

                    <p className="mt-3 text-4xl font-bold">
                      {todaySchedules.length}
                    </p>

                    <p className="mt-2 text-xs text-indigo-100">
                      Scheduled for today
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-6">
                    <p className="text-sm text-slate-400">
                      Total Classes
                    </p>

                    <p className="mt-3 text-4xl font-bold">
                      {activeSchedules.length}
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                      Across your weekly schedule
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:col-span-2 xl:col-span-1">
                    <p className="text-sm text-slate-400">
                      Next Class
                    </p>

                    <p className="mt-3 text-xl font-bold">
                      {todaySchedules[0]?.subject_name || "No classes"}
                    </p>

                    <p className="mt-2 text-xs text-slate-400">
                      {todaySchedules[0]
                        ? `${todaySchedules[0].start_time.slice(0, 5)} - ${todaySchedules[0].end_time.slice(0, 5)}`
                        : "Enjoy your free time!"}
                    </p>
                  </div>
                </section>

                {/* TODAY'S CLASSES */}
                <section className="mb-8 rounded-2xl border border-slate-200 bg-white p-6">

                  <div className="mb-5 flex items-center justify-between">
                    <div>
                      <h3 className="font-bold">
                        Today&apos;s Classes
                      </h3>

                      <p className="mt-1 text-xs text-slate-400">
                        Your classes for {today}
                      </p>
                    </div>

                    <span className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600">
                      {todaySchedules.length} Classes
                    </span>
                  </div>

                  {todaySchedules.length === 0 ? (
                    <p className="py-8 text-center text-sm text-slate-400">
                      No classes scheduled for today.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {todaySchedules.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center gap-4 rounded-xl bg-slate-50 p-4"
                        >
                          <div className="min-w-24">
                            <p className="font-bold text-indigo-600">
                              {item.start_time.slice(0, 5)}
                            </p>

                            <p className="text-xs text-slate-400">
                              {item.end_time.slice(0, 5)}
                            </p>
                          </div>

                          <div className="min-w-0 flex-1">
                            <h4 className="font-semibold">
                              {item.subject_name}
                            </h4>

                            <p className="mt-1 text-xs text-slate-400">
                              {item.lecturer || "Lecturer not specified"}
                            </p>
                          </div>

                          <p className="text-xs text-slate-500">
                            {item.room}
                            {item.building ? `, ${item.building}` : ""}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </>
            )}

            {/* WEEKLY SCHEDULE */}
            {activeMenu !== "Settings" && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6">

                <div className="mb-6">
                  <h3 className="font-bold">
                    Weekly Schedule
                  </h3>

                  <p className="mt-1 text-xs text-slate-400">
                    Select a day to view your classes
                  </p>
                </div>

                {/* DAY FILTER */}
                <div className="mb-6 flex gap-2 overflow-x-auto pb-2">
                  {days.map((day) => (
                    <button
                      key={day}
                      onClick={() => setActiveDay(day)}
                      className={`rounded-xl px-4 py-2 text-sm font-medium whitespace-nowrap transition ${
                        activeDay === day
                          ? "bg-indigo-600 text-white"
                          : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                      }`}
                    >
                      {day.slice(0, 3)}
                    </button>
                  ))}
                </div>

                {/* SCHEDULE LIST */}
                {weeklySchedules.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-400">
                    No classes scheduled for {activeDay}.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {weeklySchedules.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-slate-100 p-4"
                      >

                        <div className="flex flex-wrap items-center justify-between gap-4">

                          {/* SUBJECT INFORMATION */}
                          <div className="min-w-0 flex-1">
                            <h4 className="font-semibold">
                              {item.subject_name}
                            </h4>

                            <p className="mt-1 text-xs text-slate-400">
                              {item.lecturer || "Lecturer not specified"}
                            </p>

                            <p className="mt-3 text-xs text-slate-500">
                              {item.room}
                              {item.building ? `, ${item.building}` : ""}
                            </p>
                          </div>

                          {/* TIME AND ACTIONS */}
                          <div className="flex flex-wrap items-center gap-3">

                            <span className="text-sm font-semibold text-indigo-600">
                              {item.start_time.slice(0, 5)} -{" "}
                              {item.end_time.slice(0, 5)}
                            </span>

                            <button
                              onClick={() => handleEdit(item)}
                              className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-semibold text-indigo-600 transition hover:bg-indigo-100"
                            >
                              Edit
                            </button>

                            <button
                              onClick={() => handleDelete(item.id)}
                              className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* SETTINGS */}
            {activeMenu === "Settings" && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="font-bold">
                  Settings
                </h3>

                <p className="mt-2 text-sm text-slate-400">
                  Settings will be available in a future update.
                </p>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}
