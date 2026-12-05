import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import StockInsights from '../components/inventory/StockInsights';

export default function InventoryDetail({ data }) {
  const { itemId } = useParams();
  const item = data.persediaan.find((entry) => String(entry.id) === itemId);
  if (!item) return <><PageHeader title="Barang tidak ditemukan" description="Barang ini mungkin sudah dihapus." /><Link to="/persediaan" className="text-sm font-medium text-[#087C50]">Kembali ke Persediaan</Link></>;
  return <>
    <PageHeader title={`Detail ${item.item}`} description={`${item.kategori} · ${item.satuan} · Stok tersedia ${item.stok} ${item.satuan}`} action={<Link to="/persediaan" className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700"><ArrowLeft className="h-4 w-4" />Kembali ke persediaan</Link>} />
    <StockInsights data={data} initialItemId={itemId} />
  </>;
}
