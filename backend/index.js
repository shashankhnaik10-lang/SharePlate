'use strict';

const { URL } = require('url');

const MAX_BODY_BYTES = 1024 * 1024; // 1 MB
const VALID_CATEGORIES = ['Meals', 'Bakery', 'Produce'];
const EARTH_RADIUS_KM = 6371;

/**
 * Fictional NGO directory seeded around Bengaluru neighborhoods for demo matching.
 * All contact details are explicitly fictional demo placeholders.
 */
const NGOS = [
  {
    id: 'ngo-indiranagar-harvest',
    name: 'Indiranagar Harvest Collective',
    area: 'Indiranagar, Bengaluru',
    address: '100 Feet Road, 12th Main Cross, Indiranagar (Demo Address)',
    latitude: 12.9719,
    longitude: 77.6412,
    demoContact: 'demo-indiranagar@shareplate.example | +91 80 0000 1001 (Demo)',
    focus: ['Meals', 'Bakery', 'Produce'],
    capacityNote: 'Accepts 10-80 portions per pickup'
  },
  {
    id: 'ngo-koramangala-hearth',
    name: 'Koramangala Community Hearth',
    area: 'Koramangala 5th Block, Bengaluru',
    address: '80 Feet Road, near Jyoti Nivas Lane, Koramangala (Demo Address)',
    latitude: 12.9352,
    longitude: 77.6245,
    demoContact: 'demo-koramangala@shareplate.example | +91 80 0000 1002 (Demo)',
    focus: ['Meals', 'Bakery'],
    capacityNote: 'Evening hot meal pickups until 10 PM'
  },
  {
    id: 'ngo-jayanagar-pantry',
    name: 'Jayanagar Kindness Pantry',
    area: 'Jayanagar 4th Block, Bengaluru',
    address: '11th Main Road, Jayanagar 4th Block (Demo Address)',
    latitude: 12.9250,
    longitude: 77.5938,
    demoContact: 'demo-jayanagar@shareplate.example | +91 80 0000 1003 (Demo)',
    focus: ['Produce', 'Bakery', 'Meals'],
    capacityNote: 'Fresh produce sorting volunteers daily'
  },
  {
    id: 'ngo-shivajinagar-kitchen',
    name: 'Shivajinagar Hope Kitchen',
    area: 'Shivajinagar / MG Road, Bengaluru',
    address: 'Infantry Road Cross, Shivajinagar (Demo Address)',
    latitude: 12.9857,
    longitude: 77.6057,
    demoContact: 'demo-shivajinagar@shareplate.example | +91 80 0000 1004 (Demo)',
    focus: ['Meals'],
    capacityNote: 'Community kitchen serving 150+ meals daily'
  },
  {
    id: 'ngo-malleswaram-grain',
    name: 'Malleswaram Grain & Care Trust',
    area: 'Malleswaram 8th Cross, Bengaluru',
    address: 'Sampige Road, 8th Cross, Malleswaram (Demo Address)',
    latitude: 13.0031,
    longitude: 77.5643,
    demoContact: 'demo-malleswaram@shareplate.example | +91 80 0000 1005 (Demo)',
    focus: ['Produce', 'Bakery'],
    capacityNote: 'Dry rations, breads, and packaged boxes'
  },
  {
    id: 'ngo-hsr-plates',
    name: 'HSR Helping Plates Network',
    area: 'HSR Layout Sector 2, Bengaluru',
    address: '27th Main Road, Sector 2, HSR Layout (Demo Address)',
    latitude: 12.9116,
    longitude: 77.6474,
    demoContact: 'demo-hsr@shareplate.example | +91 80 0000 1006 (Demo)',
    focus: ['Meals', 'Produce'],
    capacityNote: 'Volunteer riders available for quick pickups'
  },
  {
    id: 'ngo-whitefield-table',
    name: 'Whitefield Shared Table',
    area: 'Whitefield Main Road, Bengaluru',
    address: 'ITPL Main Road, Brookefield Border, Whitefield (Demo Address)',
    latitude: 12.9698,
    longitude: 77.7499,
    demoContact: 'demo-whitefield@shareplate.example | +91 80 0000 1007 (Demo)',
    focus: ['Meals', 'Bakery', 'Produce'],
    capacityNote: 'Partners with campus cafeterias and bakeries'
  },
  {
    id: 'ngo-hebbal-bridge',
    name: 'Hebbal Food Bridge Foundation',
    area: 'Hebbal, Bengaluru',
    address: 'Bellary Road Service Lane, Hebbal (Demo Address)',
    latitude: 13.0358,
    longitude: 77.5970,
    demoContact: 'demo-hebbal@shareplate.example | +91 80 0000 1008 (Demo)',
    focus: ['Meals', 'Produce'],
    capacityNote: 'North Bengaluru family shelter deliveries'
  }
];

/**
 * Seeded demo pickup areas for fallback when browser geolocation is denied or unavailable.
 */
const DEMO_AREAS = [
  { id: 'area-indiranagar', label: 'Indiranagar, Bengaluru', latitude: 12.9784, longitude: 77.6408 },
  { id: 'area-koramangala', label: 'Koramangala, Bengaluru', latitude: 12.9345, longitude: 77.6265 },
  { id: 'area-jayanagar', label: 'Jayanagar, Bengaluru', latitude: 12.9299, longitude: 77.5826 },
  { id: 'area-mg-road', label: 'MG Road / Central, Bengaluru', latitude: 12.9756, longitude: 77.6066 },
  { id: 'area-malleswaram', label: 'Malleswaram, Bengaluru', latitude: 13.0068, longitude: 77.5713 },
  { id: 'area-hsr', label: 'HSR Layout, Bengaluru', latitude: 12.9121, longitude: 77.6446 },
  { id: 'area-whitefield', label: 'Whitefield, Bengaluru', latitude: 12.9698, longitude: 77.7500 }
];

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/**
 * Calculate great-circle distance between two lat/lng points using the Haversine formula.
 * @param {number} lat1
 * @param {number} lon1
 * @param {number} lat2
 * @param {number} lon2
 * @returns {number} Distance in kilometers rounded to 2 decimal places.
 */
function haversineKm(lat1, lon1, lat2, lon2) {
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

/**
 * Calculate bearing in degrees (0-360, 0 = North) from point 1 to point 2.
 */
function bearingDegrees(lat1, lon1, lat2, lon2) {
  const phi1 = toRadians(lat1);
  const phi2 = toRadians(lat2);
  const dLambda = toRadians(lon2 - lon1);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  const theta = (Math.atan2(y, x) * 180) / Math.PI;
  return Math.round(((theta + 360) % 360) * 10) / 10;
}

function parseFiniteNumber(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') {
    return NaN;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : NaN;
}

function validateCoordinates(latitude, longitude) {
  const lat = parseFiniteNumber(latitude);
  const lng = parseFiniteNumber(longitude);
  const fieldErrors = {};

  if (!Number.isFinite(lat)) {
    fieldErrors.latitude = 'Latitude is required and must be a valid number.';
  } else if (lat < -90 || lat > 90) {
    fieldErrors.latitude = 'Latitude must be between -90 and 90.';
  }

  if (!Number.isFinite(lng)) {
    fieldErrors.longitude = 'Longitude is required and must be a valid number.';
  } else if (lng < -180 || lng > 180) {
    fieldErrors.longitude = 'Longitude must be between -180 and 180.';
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    latitude: lat,
    longitude: lng,
    fieldErrors
  };
}

function matchNgos(latitude, longitude, limit) {
  const check = validateCoordinates(latitude, longitude);
  if (!check.valid) {
    return {
      valid: false,
      error: 'Please provide valid latitude (-90 to 90) and longitude (-180 to 180).',
      fieldErrors: check.fieldErrors
    };
  }

  const sorted = NGOS.map((ngo) => ({
    ...ngo,
    distanceKm: haversineKm(check.latitude, check.longitude, ngo.latitude, ngo.longitude),
    bearingDeg: bearingDegrees(check.latitude, check.longitude, ngo.latitude, ngo.longitude)
  })).sort((a, b) => a.distanceKm - b.distanceKm);

  const maxItems = Number.isInteger(limit) && limit > 0 ? limit : sorted.length;

  return {
    valid: true,
    origin: {
      latitude: check.latitude,
      longitude: check.longitude
    },
    ngos: sorted.slice(0, maxItems),
    totalMatched: sorted.length,
    disclaimer: 'Demo NGO directory with fictional contact information. Distances are straight-line Haversine estimates.'
  };
}

function parseDateValue(value) {
  if (typeof value !== 'string' || !value.trim()) {
    return null;
  }
  const date = new Date(value.trim());
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date;
}

function isSafePhotoUrl(urlString) {
  if (!urlString) return true;
  if (typeof urlString !== 'string') return false;
  const trimmed = urlString.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function validateListing(input, nowInput) {
  const payload = input && typeof input === 'object' ? input : {};
  const now = nowInput instanceof Date ? nowInput : new Date();
  const fieldErrors = {};

  const foodName = typeof payload.foodName === 'string' ? payload.foodName.trim() : '';
  const donorName = typeof payload.donorName === 'string' ? payload.donorName.trim() : '';
  const description = typeof payload.description === 'string' ? payload.description.trim() : '';
  const category = typeof payload.category === 'string' ? payload.category.trim() : '';
  const pickupArea = typeof payload.pickupArea === 'string' ? payload.pickupArea.trim() : '';
  const allergens = typeof payload.allergens === 'string' ? payload.allergens.trim() : '';
  const storageInstructions =
    typeof payload.storageInstructions === 'string' ? payload.storageInstructions.trim() : '';
  const photoUrl = typeof payload.photoUrl === 'string' ? payload.photoUrl.trim() : '';
  const illustration = typeof payload.illustration === 'string' ? payload.illustration.trim() : '';

  if (!foodName) {
    fieldErrors.foodName = 'Food name is required.';
  } else if (foodName.length < 2 || foodName.length > 120) {
    fieldErrors.foodName = 'Food name must be between 2 and 120 characters.';
  }

  if (!donorName) {
    fieldErrors.donorName = 'Donor name is required.';
  } else if (donorName.length < 2 || donorName.length > 100) {
    fieldErrors.donorName = 'Donor name must be between 2 and 100 characters.';
  }

  if (!description) {
    fieldErrors.description = 'Description is required.';
  } else if (description.length < 5 || description.length > 600) {
    fieldErrors.description = 'Description must be between 5 and 600 characters.';
  }

  if (!VALID_CATEGORIES.includes(category)) {
    fieldErrors.category = `Category must be one of: ${VALID_CATEGORIES.join(', ')}.`;
  }

  const portionsRaw = parseFiniteNumber(payload.portions);
  if (!Number.isFinite(portionsRaw) || !Number.isInteger(portionsRaw) || portionsRaw < 1 || portionsRaw > 1000) {
    fieldErrors.portions = 'Portion count must be a whole number between 1 and 1000.';
  }

  if (!pickupArea) {
    fieldErrors.pickupArea = 'Pickup address or area label is required.';
  } else if (pickupArea.length < 3 || pickupArea.length > 180) {
    fieldErrors.pickupArea = 'Pickup address or area must be between 3 and 180 characters.';
  }

  if (!allergens) {
    fieldErrors.allergens = 'Allergen details are required (write "None declared" if none apply).';
  }

  if (photoUrl && !isSafePhotoUrl(photoUrl)) {
    fieldErrors.photoUrl = 'Photo URL must start with http:// or https://.';
  }

  const coordCheck = validateCoordinates(payload.latitude, payload.longitude);
  if (!coordCheck.valid) {
    if (coordCheck.fieldErrors.latitude) fieldErrors.latitude = coordCheck.fieldErrors.latitude;
    if (coordCheck.fieldErrors.longitude) fieldErrors.longitude = coordCheck.fieldErrors.longitude;
  }

  const pickupStartRaw = typeof payload.pickupStart === 'string' ? payload.pickupStart.trim() : '';
  const pickupEndRaw = typeof payload.pickupEnd === 'string' ? payload.pickupEnd.trim() : '';
  const expiryRaw = typeof payload.foodExpiry === 'string' ? payload.foodExpiry.trim() : '';

  const pickupStartDate = parseDateValue(pickupStartRaw);
  const pickupEndDate = parseDateValue(pickupEndRaw);
  const expiryDate = parseDateValue(expiryRaw);

  if (!pickupStartRaw) {
    fieldErrors.pickupStart = 'Pickup start date and time is required.';
  } else if (!pickupStartDate) {
    fieldErrors.pickupStart = 'Pickup start must be a valid date and time.';
  }

  if (!pickupEndRaw) {
    fieldErrors.pickupEnd = 'Pickup end date and time is required.';
  } else if (!pickupEndDate) {
    fieldErrors.pickupEnd = 'Pickup end must be a valid date and time.';
  }

  if (pickupStartDate && pickupEndDate && pickupEndDate.getTime() <= pickupStartDate.getTime()) {
    fieldErrors.pickupEnd = 'Pickup end time must be after pickup start time.';
  }

  if (!expiryRaw) {
    fieldErrors.foodExpiry = 'Food expiry date and time is required.';
  } else if (!expiryDate) {
    fieldErrors.foodExpiry = 'Food expiry must be a valid date and time.';
  } else if (expiryDate.getTime() <= now.getTime()) {
    fieldErrors.foodExpiry = 'Food expiry date and time must be in the future.';
  }

  if (pickupEndDate && expiryDate && pickupEndDate.getTime() > expiryDate.getTime()) {
    fieldErrors.pickupEnd = fieldErrors.pickupEnd
      ? fieldErrors.pickupEnd
      : 'Pickup window must end at or before the food expiry date and time.';
    if (!fieldErrors.foodExpiry) {
      fieldErrors.foodExpiry = 'Food expiry must be at or after the pickup end time.';
    }
  }

  if (pickupStartDate && expiryDate && pickupStartDate.getTime() >= expiryDate.getTime()) {
    if (!fieldErrors.pickupStart) {
      fieldErrors.pickupStart = 'Pickup start time must be before the food expiry time.';
    }
  }

  const errors = Object.values(fieldErrors);
  const valid = errors.length === 0;

  return {
    valid,
    errors,
    fieldErrors,
    normalized: valid
      ? {
          foodName,
          donorName,
          description,
          category,
          portions: portionsRaw,
          pickupArea,
          pickupStart: pickupStartRaw,
          pickupEnd: pickupEndRaw,
          foodExpiry: expiryRaw,
          allergens,
          storageInstructions,
          photoUrl,
          illustration: illustration || category.toLowerCase(),
          latitude: coordCheck.latitude,
          longitude: coordCheck.longitude
        }
      : null
  };
}

function createDemoAlerts(input, nowInput) {
  const now = nowInput instanceof Date ? nowInput : new Date();
  const validation = validateListing(input, now);
  if (!validation.valid) {
    return {
      valid: false,
      errors: validation.errors,
      fieldErrors: validation.fieldErrors
    };
  }

  const listing = validation.normalized;
  const matched = matchNgos(listing.latitude, listing.longitude, 3);
  const createdAt = now.toISOString();

  const alerts = matched.ngos.map((ngo, idx) => ({
    id: `alert-${Date.now()}-${idx}-${ngo.id}`,
    ngoId: ngo.id,
    ngoName: ngo.name,
    ngoArea: ngo.area,
    ngoDemoContact: ngo.demoContact,
    distanceKm: ngo.distanceKm,
    foodName: listing.foodName,
    category: listing.category,
    donorName: listing.donorName,
    portions: listing.portions,
    pickupArea: listing.pickupArea,
    pickupStart: listing.pickupStart,
    pickupEnd: listing.pickupEnd,
    foodExpiry: listing.foodExpiry,
    allergens: listing.allergens,
    storageInstructions: listing.storageInstructions,
    createdAt,
    read: false,
    simulated: true,
    channel: 'In-app demo notification only'
  }));

  return {
    valid: true,
    alerts,
    matchedNgos: matched.ngos,
    disclaimer:
      'Simulated in-app demo alerts only. No real emails, SMS messages, or external notifications were sent.'
  };
}

function sendJson(res, statusCode, body) {
  const payload = JSON.stringify(body);
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Length', Buffer.byteLength(payload));
  res.end(payload);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    // Support runtimes where the request body may already be parsed.
    if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      resolve(req.body);
      return;
    }
    if (typeof req.body === 'string') {
      try {
        resolve(req.body ? JSON.parse(req.body) : {});
      } catch {
        const err = new Error('Invalid JSON request body.');
        err.statusCode = 400;
        reject(err);
      }
      return;
    }

    const chunks = [];
    let totalBytes = 0;

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        const err = new Error('Request payload too large.');
        err.statusCode = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          const err = new Error('Request body must be a JSON object.');
          err.statusCode = 400;
          reject(err);
          return;
        }
        resolve(parsed);
      } catch {
        const err = new Error('Invalid JSON request body.');
        err.statusCode = 400;
        reject(err);
      }
    });

    req.on('error', () => {
      const err = new Error('Failed to read request body.');
      err.statusCode = 400;
      reject(err);
    });
  });
}

async function handler(req, res) {
  const method = (req.method || 'GET').toUpperCase();
  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  const pathname = parsedUrl.pathname.replace(/\/+$/, '') || '/';

  if (method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    res.end();
    return;
  }

  try {
    if (pathname === '/api/health') {
      if (method !== 'GET') {
        sendJson(res, 405, { error: 'Method not allowed. Use GET.' });
        return;
      }
      sendJson(res, 200, { status: 'ok', service: 'shareplate-backend' });
      return;
    }

    if (pathname === '/api/ngos') {
      if (method !== 'GET') {
        sendJson(res, 405, { error: 'Method not allowed. Use GET.' });
        return;
      }
      sendJson(res, 200, {
        ngos: NGOS,
        demoAreas: DEMO_AREAS,
        disclaimer: 'Fictional demo NGO directory for SharePlate hackathon prototype.'
      });
      return;
    }

    if (pathname === '/api/location/match-ngos') {
      if (method !== 'POST') {
        sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
        return;
      }
      const body = await readJsonBody(req);
      const limit = parseFiniteNumber(body.limit);
      const result = matchNgos(
        body.latitude,
        body.longitude,
        Number.isInteger(limit) && limit > 0 ? limit : undefined
      );
      if (!result.valid) {
        sendJson(res, 400, {
          error: result.error,
          fieldErrors: result.fieldErrors
        });
        return;
      }
      sendJson(res, 200, result);
      return;
    }

    if (pathname === '/api/listings/validate') {
      if (method !== 'POST') {
        sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
        return;
      }
      const body = await readJsonBody(req);
      const result = validateListing(body);
      if (!result.valid) {
        sendJson(res, 400, {
          valid: false,
          error: 'Please correct the highlighted listing fields.',
          errors: result.errors,
          fieldErrors: result.fieldErrors
        });
        return;
      }
      sendJson(res, 200, result);
      return;
    }

    if (pathname === '/api/alerts/demo') {
      if (method !== 'POST') {
        sendJson(res, 405, { error: 'Method not allowed. Use POST.' });
        return;
      }
      const body = await readJsonBody(req);
      const result = createDemoAlerts(body);
      if (!result.valid) {
        sendJson(res, 400, {
          valid: false,
          error: 'Listing validation failed. Cannot create demo alerts.',
          errors: result.errors,
          fieldErrors: result.fieldErrors
        });
        return;
      }
      sendJson(res, 200, result);
      return;
    }

    sendJson(res, 404, {
      error: `API endpoint not found: ${method} ${pathname}`,
      availableEndpoints: [
        'GET /api/health',
        'GET /api/ngos',
        'POST /api/location/match-ngos',
        'POST /api/listings/validate',
        'POST /api/alerts/demo'
      ]
    });
  } catch (err) {
    const statusCode = err && err.statusCode ? err.statusCode : 500;
    const message =
      statusCode >= 500 ? 'Internal server error.' : err.message || 'Bad request.';
    sendJson(res, statusCode, { error: message });
  }
}

module.exports = handler;
module.exports.handler = handler;
module.exports.NGOS = NGOS;
module.exports.DEMO_AREAS = DEMO_AREAS;
module.exports.VALID_CATEGORIES = VALID_CATEGORIES;
module.exports.haversineKm = haversineKm;
module.exports.bearingDegrees = bearingDegrees;
module.exports.matchNgos = matchNgos;
module.exports.validateListing = validateListing;
module.exports.createDemoAlerts = createDemoAlerts;
