/**
 * Bundled Editorial Studio Photography (100% offline-ready via static require).
 */

export const HERO_PANTRY_IMAGE = require('../../assets/images/hero-pantry-v3.jpg');

const ZONE_IMAGES = {
  'loc-pantry': require('../../assets/images/zone-pantry.jpg'),
  'loc-fridge': require('../../assets/images/zone-fridge.jpg'),
  'loc-freezer': require('../../assets/images/zone-freezer.jpg'),
  'loc-cellar': require('../../assets/images/zone-cellar.jpg'),
  'loc-other': require('../../assets/images/zone-other.jpg'),
};

const STARTER_ITEM_IMAGES = {
  'prod-milk': require('../../assets/images/item-milk.jpg'),
  'prod-oats': require('../../assets/images/item-oats.jpg'),
  'prod-yogurt': require('../../assets/images/item-yogurt.jpg'),
};

/**
 * Returns the circular studio photo for a storage zone (falls back to Other for custom zones).
 */
export function getZoneImageSource(location) {
  if (!location) return ZONE_IMAGES['loc-other'];
  if (ZONE_IMAGES[location.id]) return ZONE_IMAGES[location.id];
  const lower = String(location.name || '').toLowerCase();
  if (lower.includes('fridge') || lower.includes('cool')) return ZONE_IMAGES['loc-fridge'];
  if (lower.includes('freez') || lower.includes('ice')) return ZONE_IMAGES['loc-freezer'];
  if (lower.includes('cellar') || lower.includes('wine') || lower.includes('bar')) {
    return ZONE_IMAGES['loc-cellar'];
  }
  if (lower.includes('pantry') || lower.includes('kitchen') || lower.includes('shelf')) {
    return ZONE_IMAGES['loc-pantry'];
  }
  return ZONE_IMAGES['loc-other'];
}

/**
 * Returns a React Native Image `source` for an inventory item:
 * 1. User-uploaded or Open Food Facts `image_path` URI
 * 2. Bundled studio photo for starter products
 * 3. Matching storage zone studio photo as an aesthetic fallback
 */
export function getItemImageSource(item) {
  if (item?.product?.image_path) {
    return { uri: item.product.image_path };
  }
  if (item?.product?.id && STARTER_ITEM_IMAGES[item.product.id]) {
    return STARTER_ITEM_IMAGES[item.product.id];
  }
  return getZoneImageSource(item?.location);
}
