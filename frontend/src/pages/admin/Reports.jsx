import { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import { adminApi, rupiah, formatDate } from "../../services/apiService";
import { Spinner } from "../../components/common/Badges";
import { useToast } from "../../components/common/Toast";

export default function Reports() {
  const toast = useToast();
  const [days, setDays] = useState(7);
  const [sales, setSales] = useState(null);
  const [finance, setFinance] = useState(null);
  const [expenseCats, setExpenseCats] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expForm, setExpForm] = useState({ category_id: "", description: "", amount: "", expense_date: "" });

  const loadSales = () =>
    adminApi.salesReport(days).then(setSales).catch(() => {});

  const loadFinanceData = () =>
    Promise.all([
      adminApi.financeReport({}).then(setFinance).catch(() => {}),
      adminApi.expenses({}).then(setExpenses).catch(() => setExpenses([])),
    ]);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      loadSales(),
      loadFinanceData(),
      adminApi.expenseCategories().then(setExpenseCats).catch(() => setExpenseCats([])),
    ]).finally(() => setLoading(false));
  }, [days]);

  const addExpense = async (e) => {
    e.preventDefault();
    try {
      await adminApi.createExpense({
        category_id: Number(expForm.category_id),
        description: expForm.description,
        amount: Number(expForm.amount),
        expense_date: expForm.expense_date || undefined,
      });
      toast.success("Pengeluaran dicatat");
      setExpForm({ category_id: "", description: "", amount: "", expense_date: "" });
      loadFinanceData();
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (loading) return <Spinner />;

  const chartData = (sales?.sales_by_day || []).map((d) => ({
    date: new Date(d.date).toLocaleDateString("id-ID", { day: "numeric", month: "short" }),
    total: Number(d.total),
  }));

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-brand-dark">Laporan</h1>

      <div className="flex gap-2">
        {[7, 30].map((d) => (
          <button key={d} onClick={() => setDays(d)} className={`btn text-sm ${days === d ? "btn-primary" : "btn-outline"}`}>
            {d} hari
          </button>
        ))}
      </div>

      <div className="card p-5">
        <h2 className="mb-4 font-semibold text-brand-dark">Penjualan {days} Hari</h2>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#EDE5F2" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip formatter={(v) => rupiah(v)} />
            <Bar dataKey="total" fill="#732B88" radius={[2, 2, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-5">
          <h2 className="mb-3 font-semibold text-brand-dark">Produk Terlaris</h2>
          {(sales?.top_products || []).length === 0 ? (
            <p className="text-sm text-gray-500">Belum ada data.</p>
          ) : (
            <ul className="space-y-1 text-sm">
              {sales.top_products.map((p, i) => (
                <li key={p.product_name} className="flex justify-between">
                  <span>{i + 1}. {p.product_name}</span>
                  <span>{p.total_sold} terjual</span>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 border-t border-gray-100 pt-3">
            <p className="mb-1 text-sm font-semibold text-gray-700">Outstanding (belum lunas)</p>
            <p className="text-brand">{rupiah(sales?.outstanding?.outstanding_amount || 0)}</p>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-3 font-semibold text-brand-dark">Ringkasan Keuangan</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>Uang Masuk (DP + Pelunasan)</span><span className="font-medium text-green-700">{rupiah(finance?.income || 0)}</span></div>
            <div className="flex justify-between"><span>Pengeluaran</span><span className="font-medium text-red-600">{rupiah(finance?.expense || 0)}</span></div>
            <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-bold text-brand-dark"><span>Estimasi Laba</span><span>{rupiah(finance?.profit || 0)}</span></div>
          </div>
        </div>
      </div>

      <form onSubmit={addExpense} className="card grid gap-3 p-5 md:grid-cols-5">
        <div>
          <label className="label">Kategori</label>
          <select className="input" value={expForm.category_id} onChange={(e) => setExpForm((f) => ({ ...f, category_id: e.target.value }))} required>
            <option value="">- Pilih -</option>
            {expenseCats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="label">Keterangan</label>
          <input className="input" value={expForm.description} onChange={(e) => setExpForm((f) => ({ ...f, description: e.target.value }))} required />
        </div>
        <div>
          <label className="label">Nominal</label>
          <input className="input" type="number" value={expForm.amount} onChange={(e) => setExpForm((f) => ({ ...f, amount: e.target.value }))} required />
        </div>
        <div className="flex items-end">
          <button className="btn-primary w-full">Catat</button>
        </div>
      </form>

      <div className="card p-5">
        <h2 className="mb-3 font-semibold text-brand-dark">Riwayat Pengeluaran</h2>
        {expenses.length === 0 ? (
          <p className="text-sm text-gray-500">Belum ada pengeluaran tercatat.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">Tanggal</th>
                  <th className="px-3 py-2">Kategori</th>
                  <th className="px-3 py-2">Keterangan</th>
                  <th className="px-3 py-2 text-right">Nominal</th>
                </tr>
              </thead>
              <tbody>
                {expenses.slice(0, 15).map((ex) => (
                  <tr key={ex.id} className="border-t border-gray-100">
                    <td className="px-3 py-2">{formatDate(ex.expense_date || ex.created_at)}</td>
                    <td className="px-3 py-2">{ex.category_name || "-"}</td>
                    <td className="px-3 py-2">{ex.description}</td>
                    <td className="px-3 py-2 text-right font-medium text-red-600">{rupiah(ex.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}