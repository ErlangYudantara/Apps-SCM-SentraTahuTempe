const RESET_VERSION = 1;
export const RECIPE_VERSION = 4;

const canonicalMaterialName = (name = '') => name.trim().toLocaleLowerCase('id-ID').replace(/^pelastik(?=\s)/, 'plastik');

function upgradePackagingRecipe(recipes, inventory) {
  const packaging = inventory.find((item) => canonicalMaterialName(item.item) === 'plastik kemasan');
  if (!packaging) return recipes;
  let changed = false;
  const upgraded = recipes.map((recipe) => {
    if (!recipe.produk.toLowerCase().includes('tempe plastik')) return recipe;
    const existing = recipe.bahan.find((material) => canonicalMaterialName(material.item) === 'plastik kemasan');
    if (existing?.item === packaging.item && existing?.autoFromOutput === true && recipe.bahan.filter((material) => canonicalMaterialName(material.item) === 'plastik kemasan').length === 1) return recipe;
    changed = true;
    const preserved = existing ? { ...existing, item: packaging.item, satuan: packaging.satuan, autoFromOutput: true } : { item: packaging.item, jumlahPerUnit: 1, satuan: packaging.satuan, autoFromOutput: true };
    const bahan = recipe.bahan.filter((material) => canonicalMaterialName(material.item) !== 'plastik kemasan');
    return { ...recipe, bahan: [...bahan, preserved] };
  });
  return changed ? upgraded : recipes;
}

export function resetOperationalData(data, defaults = data, now = new Date()) {
  if (data.operationalResetVersion >= RESET_VERSION) {
    if (data.recipeCompositionVersion >= RECIPE_VERSION) return data;
    return { ...data, recipes: upgradePackagingRecipe(data.recipes || defaults.recipes || [], data.persediaan || defaults.persediaan || []), recipeCompositionVersion: RECIPE_VERSION };
  }

  const inventory = (Array.isArray(data.persediaan) ? data.persediaan : defaults.persediaan).map((item) => ({
    ...item,
    stok: 0,
    expired: '-',
    status: 'Habis',
  }));

  return {
    ...defaults,
    ...data,
    supplier: Array.isArray(data.supplier) ? data.supplier : defaults.supplier,
    persediaan: inventory,
    recipes: upgradePackagingRecipe(Array.isArray(data.recipes) ? data.recipes : defaults.recipes, inventory),
    pembelian: [],
    rencana: [],
    monitoring: [],
    pengiriman: [],
    activities: [],
    stockBaselineAt: now.toISOString(),
    stockOpeningBalances: Object.fromEntries(inventory.map((item) => [String(item.id), 0])),
    stockTransactions: [],
    operationalResetVersion: RESET_VERSION,
    recipeCompositionVersion: RECIPE_VERSION,
  };
}
