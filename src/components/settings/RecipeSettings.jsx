import { useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';

const clone = (value) => JSON.parse(JSON.stringify(value || []));

export default function RecipeSettings({ data, commit, notify }) {
  const [recipes, setRecipes] = useState(() => clone(data.recipes));
  const products = data.persediaan.filter((item) => item.kategori === 'Produk jadi');
  const materials = data.persediaan.filter((item) => item.kategori !== 'Produk jadi');
  const unitFor = (material) => data.persediaan.find((item) => item.item === material.item)?.satuan || material.satuan || '';

  const updateRecipe = (recipeIndex, update) => setRecipes((current) => current.map((recipe, index) => index === recipeIndex ? update(recipe) : recipe));
  const updateMaterial = (recipeIndex, materialIndex, update) => updateRecipe(recipeIndex, {
    ...recipes[recipeIndex],
    bahan: recipes[recipeIndex].bahan.map((material, index) => index === materialIndex ? update(material) : material),
  });
  const addRecipe = () => setRecipes((current) => [...current, {
    id: `RESEP-${Date.now()}`,
    produk: products.find((product) => !current.some((recipe) => recipe.produk === product.item))?.item || products[0]?.item || '',
    bahan: [],
  }]);

  const save = (event) => {
    event.preventDefault();
    const duplicateProduct = recipes.some((recipe, index) => recipes.findIndex((entry) => entry.produk === recipe.produk) !== index);
    const invalid = recipes.some((recipe) => !recipe.produk || !recipe.bahan.length || recipe.bahan.some((material) => !material.item || !(Number(material.jumlahPerUnit) > 0)));
    if (duplicateProduct || invalid) {
      notify('Resep belum disimpan', duplicateProduct ? 'Setiap produk hanya boleh memiliki satu resep.' : 'Pilih produk dan bahan, lalu isi rasio kebutuhan yang lebih besar dari nol.');
      return;
    }
    const normalized = recipes.map((recipe) => ({ ...recipe, bahan: recipe.bahan.map((material) => ({ ...material, jumlahPerUnit: Number(material.jumlahPerUnit), satuan: unitFor(material) })) }));
    commit((current) => ({ ...current, recipes: normalized }), 'Komposisi resep produksi diperbarui', 'settings');
    setRecipes(clone(normalized));
    notify('Resep diperbarui', 'Kebutuhan bahan produksi tersimpan.');
  };

  return <section className="rounded-xl border border-slate-200/80 bg-white shadow-xs">
    <div className="border-b border-slate-100 px-5 py-4">
      <h2 className="font-semibold text-slate-900">Resep produksi</h2>
      <p className="mt-1 text-sm text-slate-500">Atur bahan yang diperlukan untuk setiap produk.</p>
    </div>
    <form onSubmit={save} className="space-y-4 p-5">
      {recipes.map((recipe, recipeIndex) => <article key={recipe.id || recipeIndex} className="rounded-lg border border-slate-200 p-4">
        <label className="block text-sm font-medium text-slate-700">Produk
          <select required value={recipe.produk} onChange={(event) => updateRecipe(recipeIndex, { ...recipe, produk: event.target.value })} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800">
            <option value="">Pilih produk</option>
            {products.map((product) => <option key={product.id} value={product.item}>{product.item}</option>)}
          </select>
        </label>

        <div className="mt-4 space-y-3">
          <div className="hidden grid-cols-[minmax(0,1fr)_150px_70px_36px] gap-2 px-1 text-xs font-medium text-slate-500 sm:grid">
            <span>Bahan</span><span>Rasio per pcs</span><span>Satuan</span><span />
          </div>
          {recipe.bahan.map((material, materialIndex) => <div key={`${recipe.id}-${materialIndex}`} className="grid grid-cols-[minmax(0,1fr)_90px_30px_36px] items-end gap-2 sm:grid-cols-[minmax(0,1fr)_150px_70px_36px]">
            <label className="text-xs font-medium text-slate-600 sm:hidden">Bahan
              <select required value={material.item} onChange={(event) => {
                const item = materials.find((entry) => entry.item === event.target.value);
                updateMaterial(recipeIndex, materialIndex, { ...material, item: event.target.value, satuan: item?.satuan || '', autoFromOutput: event.target.value === 'Plastik kemasan' });
              }} className="mt-1 block h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm font-normal text-slate-800">
                <option value="">Pilih bahan</option>{materials.map((entry) => <option key={entry.id} value={entry.item}>{entry.item}</option>)}
              </select>
            </label>
            <div className="hidden sm:block">
              <select required aria-label="Bahan" value={material.item} onChange={(event) => {
                const item = materials.find((entry) => entry.item === event.target.value);
                updateMaterial(recipeIndex, materialIndex, { ...material, item: event.target.value, satuan: item?.satuan || '', autoFromOutput: event.target.value === 'Plastik kemasan' });
              }} className="h-10 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-800">
                <option value="">Pilih bahan</option>{materials.map((entry) => <option key={entry.id} value={entry.item}>{entry.item}</option>)}
              </select>
            </div>
            <label className="text-xs font-medium text-slate-600">Rasio
              <input required aria-label={`Rasio ${material.item}`} type="number" min="0.000001" step="any" value={material.jumlahPerUnit} onChange={(event) => updateMaterial(recipeIndex, materialIndex, { ...material, jumlahPerUnit: Number(event.target.value) })} className="mt-1 block h-10 w-full rounded-lg border border-slate-200 px-2 text-sm font-normal text-slate-800" />
            </label>
            <span className="pb-3 text-xs text-slate-500">{unitFor(material)}</span>
            <button type="button" aria-label={`Hapus bahan ${material.item}`} onClick={() => updateRecipe(recipeIndex, { ...recipe, bahan: recipe.bahan.filter((_, index) => index !== materialIndex) })} className="mb-1 rounded-md p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><Trash2 className="h-4 w-4" /></button>
            <label className="col-span-full inline-flex items-center gap-2 text-xs font-normal text-slate-500">
              <input type="checkbox" checked={Boolean(material.autoFromOutput)} onChange={(event) => updateMaterial(recipeIndex, materialIndex, { ...material, autoFromOutput: event.target.checked })} className="rounded border-slate-300 text-[#087C50] focus:ring-[#087C50]" />
              Jumlah mengikuti produk baik
            </label>
          </div>)}
        </div>

        <button type="button" onClick={() => updateRecipe(recipeIndex, { ...recipe, bahan: [...recipe.bahan, { item: '', jumlahPerUnit: 1, satuan: '' }] })} className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#087C50]"><Plus className="h-3.5 w-3.5" />Tambah bahan</button>
      </article>)}
      <div className="flex flex-col justify-between gap-3 sm:flex-row">
        <button type="button" onClick={addRecipe} className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"><Plus className="h-4 w-4" />Tambah resep</button>
        <button className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#087C50] px-4 py-2 text-sm font-medium text-white hover:bg-[#066340]"><Save className="h-4 w-4" />Simpan resep</button>
      </div>
    </form>
  </section>;
}
