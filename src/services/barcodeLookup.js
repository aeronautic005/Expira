import { findProductByBarcode } from './database';

/**
 * Barcode Lookup Service (Offline-First):
 * 1. Checks local `products` table first for instant offline cache hits.
 * 2. Falls back to the Open Food Facts public API (v2) when online.
 * 3. Returns a clean normalized payload for pre-filling QuickAddModal.
 */
export async function lookupBarcodeProduct(rawBarcode) {
  const barcode = rawBarcode ? String(rawBarcode).trim() : '';
  if (!barcode) {
    return { found: false, source: 'invalid', product: null };
  }

  // 1. Check local offline product cache first
  try {
    const cached = await findProductByBarcode(barcode);
    if (cached) {
      return {
        found: true,
        source: 'local_cache',
        product: {
          barcode: cached.barcode,
          name: cached.name || '',
          brand: cached.brand || '',
          category: cached.category || '',
          image_path: cached.image_path || null,
          default_shelf_life_days: cached.default_shelf_life_days || null,
        },
      };
    }
  } catch {
    // Continue to remote lookup
  }

  // 2. Query Open Food Facts public API with a 6s timeout
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 6000) : null;

  try {
    const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(
      barcode
    )}.json?fields=product_name,brands,categories,image_front_small_url,image_url`;

    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Expira/1.0 (Mobile Pantry App)',
      },
      signal: controller ? controller.signal : undefined,
    });

    if (!res.ok) {
      return { found: false, source: 'not_found', product: null };
    }

    const json = await res.json();
    if (json?.status !== 1 || !json?.product) {
      return { found: false, source: 'not_found', product: null };
    }

    const p = json.product;
    const primaryCategory = p.categories
      ? String(p.categories).split(',')[0].trim()
      : '';

    return {
      found: true,
      source: 'open_food_facts',
      product: {
        barcode,
        name: p.product_name || '',
        brand: p.brands ? String(p.brands).split(',')[0].trim() : '',
        category: primaryCategory,
        image_path: p.image_front_small_url || p.image_url || null,
        default_shelf_life_days: null,
      },
    };
  } catch {
    return { found: false, source: 'offline', product: null };
  } finally {
    if (timer) clearTimeout(timer);
  }
}
