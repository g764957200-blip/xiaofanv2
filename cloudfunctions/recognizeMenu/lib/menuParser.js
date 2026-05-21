/**
 * @typedef {{
 *   nameOriginal: string,
 *   nameZh: string,
 *   price?: string,
 *   category?: string,
 * }} MenuItemV2
 * @typedef {{ restaurantName: string, items: MenuItemV2[] }} MenuPayloadV2
 */

/**
 * @param {string} message
 * @returns {{ ok: false, error: string }}
 */
function parseError(message) {
  return { ok: false, error: message };
}

/** @param {unknown} value */
function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/**
 * @param {Record<string, unknown>} record
 * @param {string} field
 * @param {string} path
 * @returns {{ ok: false, error: string } | { ok: true, value: string }}
 */
function readRequiredString(record, field, path) {
  const value = record[field];
  if (typeof value !== 'string' || !value.trim()) {
    return parseError(`${path}.${field} is required`);
  }
  return { ok: true, value: value.trim() };
}

/**
 * @param {unknown} entry
 * @param {number} index
 * @returns {{ ok: true, item: MenuItemV2 } | { ok: false, error: string }}
 */
function parseMenuItem(entry, index) {
  const path = `items[${index}]`;
  if (!isPlainObject(entry)) {
    return parseError(`${path} must be an object`);
  }

  const item = /** @type {Record<string, unknown>} */ (entry);
  const nameOriginal = readRequiredString(item, 'nameOriginal', path);
  if (!nameOriginal.ok) {
    return nameOriginal;
  }
  const nameZh = readRequiredString(item, 'nameZh', path);
  if (!nameZh.ok) {
    return nameZh;
  }

  /** @type {MenuItemV2} */
  const normalized = {
    nameOriginal: nameOriginal.value,
    nameZh: nameZh.value,
  };

  if (item.price !== undefined && item.price !== null) {
    normalized.price = String(item.price).trim();
  }
  if (item.category !== undefined && item.category !== null) {
    const category = String(item.category).trim();
    if (category) {
      normalized.category = category;
    }
  }

  return { ok: true, item: normalized };
}

/**
 * @param {unknown} raw
 * @returns {{ ok: true, data: MenuPayloadV2 } | { ok: false, error: string }}
 */
function parseMenuResult(raw) {
  let value = raw;
  if (typeof raw === 'string') {
    try {
      value = JSON.parse(raw);
    } catch {
      return parseError('Invalid JSON from LLM');
    }
  }

  if (!isPlainObject(value)) {
    return parseError('Menu result must be an object');
  }

  const menu = /** @type {Record<string, unknown>} */ (value);
  const restaurantName =
    typeof menu.restaurantName === 'string' ? menu.restaurantName.trim() : '';

  if (!Array.isArray(menu.items)) {
    return parseError('items must be an array');
  }

  /** @type {MenuItemV2[]} */
  const items = [];
  for (let i = 0; i < menu.items.length; i += 1) {
    const parsed = parseMenuItem(menu.items[i], i);
    if (!parsed.ok) {
      return parsed;
    }
    items.push(parsed.item);
  }

  return {
    ok: true,
    data: {
      restaurantName,
      items,
    },
  };
}

module.exports = { parseMenuResult };
