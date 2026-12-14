import { useEffect, useState } from "react";
import { adminApi } from "../../services/apiService";
import { Spinner, EmptyState } from "../../components/common/Badges";
import { useToast } from "../../components/common/Toast";

export default function Settings() {
  const toast = useToast();
  const [settings, setSettings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState({});
  const [savingKey, setSavingKey] = useState(null);

  const load = () =>
    adminApi
      .settings()
      .then((rows) => {
        setSettings(rows);
        const d = {};
        rows.forEach((r) => (d[r.setting_key] = JSON.stringify(r.setting_value, null, 2)));
        setDrafts(d);
      })
      .catch((err) => toast.error(err.message || "Gagal memuat pengaturan"))
      .finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const save = async (key) => {
    let value;
    try {
      value = JSON.parse(drafts[key]);
    } catch {
      toast.error("Format JSON tidak valid");
      return;
    }
    setSavingKey(key);
    try {
      await adminApi.updateSetting(key, value);
      toast.success("Pengaturan disimpan");
    } catch (err) {
      toast.error(err.message || "Gagal menyimpan pengaturan");
    } finally {
      setSavingKey(null);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl font-bold text-brand-dark">Pengaturan Toko</h1>
      {settings.length === 0 && <EmptyState title="Belum ada pengaturan" />}
      {settings.map((s) => (
        <div key={s.setting_key} className="card p-5">
          <div className="mb-2 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-brand-dark">{s.description || s.setting_key}</h2>
              <p className="text-xs text-gray-500">{s.setting_key}</p>
            </div>
          </div>
          <textarea
            className="input font-mono text-xs"
            rows={6}
            value={drafts[s.setting_key] || ""}
            onChange={(e) => setDrafts((d) => ({ ...d, [s.setting_key]: e.target.value }))}
          />
          <div className="mt-3 flex justify-end">
            <button onClick={() => save(s.setting_key)} className="btn-primary text-sm" disabled={savingKey === s.setting_key}>
              {savingKey === s.setting_key ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}