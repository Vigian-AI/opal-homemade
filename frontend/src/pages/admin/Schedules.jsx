import { useEffect, useState } from "react";
import { adminApi, formatDate } from "../../services/apiService";
import { Spinner, EmptyState } from "../../components/common/Badges";
import { useToast } from "../../components/common/Toast";

export default function Schedules() {
  const toast = useToast();
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ schedule_date: "", start_time: "08:00", end_time: "09:00", capacity: 10 });
  const [saving, setSaving] = useState(false);

  const load = () =>
    adminApi
      .schedules()
      .then(setSchedules)
      .catch((err) => {
        setSchedules([]);
        toast.error(err.message || "Gagal memuat jadwal");
      })
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminApi.createSchedule({ ...form, capacity: Number(form.capacity) });
      toast.success("Jadwal ditambahkan");
      setForm({ schedule_date: "", start_time: "08:00", end_time: "09:00", capacity: 10 });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (s) => {
    try {
      await adminApi.setScheduleActive(s.id, !s.is_active);
      toast.success(s.is_active ? "Jadwal ditutup" : "Jadwal dibuka");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const onDelete = async (s) => {
    if (!confirm(`Hapus jadwal ${formatDate(s.schedule_date)} ${s.start_time?.slice(0, 5)}?`)) return;
    try {
      await adminApi.deleteSchedule(s.id);
      toast.success("Jadwal dihapus");
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl font-bold text-brand-dark">Jadwal Pre-Order</h1>

      <form onSubmit={create} className="card grid gap-3 p-4 md:grid-cols-5">
        <div>
          <label className="label">Tanggal</label>
          <input className="input" type="date" value={form.schedule_date} onChange={(e) => setForm((f) => ({ ...f, schedule_date: e.target.value }))} required />
        </div>
        <div>
          <label className="label">Jam Mulai</label>
          <input className="input" type="time" value={form.start_time} onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))} required />
        </div>
        <div>
          <label className="label">Jam Selesai</label>
          <input className="input" type="time" value={form.end_time} onChange={(e) => setForm((f) => ({ ...f, end_time: e.target.value }))} required />
        </div>
        <div>
          <label className="label">Kapasitas</label>
          <input className="input" type="number" min={1} value={form.capacity} onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))} required />
        </div>
        <div className="flex items-end">
          <button className="btn-primary w-full" disabled={saving}>
            {saving ? "..." : "Tambah"}
          </button>
        </div>
      </form>

      {schedules.length === 0 ? (
        <EmptyState title="Belum ada jadwal" />
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3">Jam</th>
                <th className="px-4 py-3">Kapasitas</th>
                <th className="px-4 py-3">Terisi</th>
                <th className="px-4 py-3">Sisa</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {schedules.map((s) => (
                <tr key={s.id} className="border-t border-gray-100">
                  <td className="px-4 py-3">{formatDate(s.schedule_date)}</td>
                  <td className="px-4 py-3">{s.start_time?.slice(0, 5)} - {s.end_time?.slice(0, 5)}</td>
                  <td className="px-4 py-3">{s.capacity}</td>
                  <td className="px-4 py-3">{s.reserved_orders}</td>
                  <td className="px-4 py-3">{s.remaining}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggle(s)}
                      className={`badge ${s.is_active ? "bg-green-100 text-green-800" : "bg-gray-200 text-gray-600"}`}
                    >
                      {s.is_active ? "Dibuka" : "Ditutup"}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-right">
                    {Number(s.reserved_orders) === 0 && (
                      <button
                        onClick={() => onDelete(s)}
                        className="text-xs text-red-600 hover:underline"
                      >
                        Hapus
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}