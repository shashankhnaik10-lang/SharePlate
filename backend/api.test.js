'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const api = require('./index');

function futureIso(hoursAhead) {
  const d = new Date(Date.now() + hoursAhead * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function buildValidListing(overrides = {}) {
  return {
    foodName: 'Vegetable Pulao Trays',
    donorName: 'Spice Garden Cafe',
    description: 'Freshly prepared surplus vegetable pulao packed in insulated trays.',
    category: 'Meals',
    portions: 24,
    pickupArea: 'Indiranagar 100 Feet Road, Bengaluru',
    pickupStart: futureIso(1),
    pickupEnd: futureIso(3),
    foodExpiry: futureIso(6),
    allergens: 'Contains trace cashews and ghee (dairy)',
    storageInstructions: 'Keep warm above 60C or refrigerate within 2 hours.',
    latitude: 12.9784,
    longitude: 77.6408,
    ...overrides
  };
}

describe('SharePlate backend pure functions', () => {
  it('calculates Haversine distance accurately between Indiranagar and Koramangala', () => {
    const distance = api.haversineKm(12.9719, 77.6412, 12.9352, 77.6245);
    assert.ok(distance > 4.0 && distance < 5.0, `Expected ~4.46 km, got ${distance}`);
    assert.equal(api.haversineKm(12.97, 77.64, 12.97, 77.64), 0);
  });

  it('sorts NGOs nearest to farthest from Indiranagar', () => {
    const res = api.matchNgos(12.9719, 77.6412);
    assert.equal(res.valid, true);
    assert.equal(res.ngos.length, api.NGOS.length);
    assert.equal(res.ngos[0].id, 'ngo-indiranagar-harvest');
    for (let i = 1; i < res.ngos.length; i++) {
      assert.ok(
        res.ngos[i].distanceKm >= res.ngos[i - 1].distanceKm,
        'NGOs must be sorted ascending by distanceKm'
      );
    }
  });

  it('rejects out-of-range coordinates', () => {
    const res = api.matchNgos(95, 200);
    assert.equal(res.valid, false);
    assert.ok(res.fieldErrors.latitude);
    assert.ok(res.fieldErrors.longitude);
  });

  it('validates a complete valid listing', () => {
    const res = api.validateListing(buildValidListing());
    assert.equal(res.valid, true);
    assert.equal(res.errors.length, 0);
    assert.equal(res.normalized.portions, 24);
  });

  it('rejects listing missing food expiry', () => {
    const res = api.validateListing(buildValidListing({ foodExpiry: '' }));
    assert.equal(res.valid, false);
    assert.ok(res.fieldErrors.foodExpiry);
  });

  it('rejects listing with food expiry in the past', () => {
    const res = api.validateListing(buildValidListing({ foodExpiry: futureIso(-2) }));
    assert.equal(res.valid, false);
    assert.match(res.fieldErrors.foodExpiry, /future/i);
  });

  it('rejects listing when pickup end is after food expiry', () => {
    const res = api.validateListing(
      buildValidListing({
        pickupStart: futureIso(1),
        pickupEnd: futureIso(5),
        foodExpiry: futureIso(4)
      })
    );
    assert.equal(res.valid, false);
    assert.ok(res.fieldErrors.pickupEnd);
    assert.ok(res.fieldErrors.foodExpiry);
  });

  it('rejects invalid category, non-integer portions, and unsafe photo URL', () => {
    const res = api.validateListing(
      buildValidListing({
        category: 'Desserts',
        portions: 2.5,
        photoUrl: 'javascript:alert(1)'
      })
    );
    assert.equal(res.valid, false);
    assert.ok(res.fieldErrors.category);
    assert.ok(res.fieldErrors.portions);
    assert.ok(res.fieldErrors.photoUrl);
  });

  it('creates exactly three simulated alerts for the nearest NGOs', () => {
    const res = api.createDemoAlerts(buildValidListing());
    assert.equal(res.valid, true);
    assert.equal(res.alerts.length, 3);
    assert.equal(res.alerts[0].ngoName, 'Indiranagar Harvest Collective');
    assert.equal(res.alerts[0].simulated, true);
    assert.equal(res.alerts[0].read, false);
    assert.ok(res.alerts[0].foodExpiry);
    assert.match(res.disclaimer, /simulated in-app/i);
  });
});

describe('SharePlate HTTP API routes', () => {
  let server;
  let baseUrl;

  before(async () => {
    server = http.createServer(api);
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  async function request(path, options = {}) {
    const res = await fetch(`${baseUrl}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options
    });
    const data = await res.json();
    return { status: res.status, data };
  }

  it('GET /api/ngos returns NGO directory and demo areas', async () => {
    const { status, data } = await request('/api/ngos');
    assert.equal(status, 200);
    assert.ok(Array.isArray(data.ngos) && data.ngos.length >= 6);
    assert.ok(Array.isArray(data.demoAreas) && data.demoAreas.length >= 5);
  });

  it('POST /api/location/match-ngos returns sorted NGOs', async () => {
    const { status, data } = await request('/api/location/match-ngos', {
      method: 'POST',
      body: JSON.stringify({ latitude: 12.9698, longitude: 77.7499 })
    });
    assert.equal(status, 200);
    assert.equal(data.ngos[0].id, 'ngo-whitefield-table');
    assert.equal(data.ngos[0].distanceKm, 0);
  });

  it('POST /api/location/match-ngos returns 400 for invalid input', async () => {
    const { status, data } = await request('/api/location/match-ngos', {
      method: 'POST',
      body: JSON.stringify({ latitude: 'abc', longitude: 77.6 })
    });
    assert.equal(status, 400);
    assert.ok(data.fieldErrors.latitude);
  });

  it('POST /api/listings/validate accepts valid payload and rejects missing expiry', async () => {
    const good = await request('/api/listings/validate', {
      method: 'POST',
      body: JSON.stringify(buildValidListing())
    });
    assert.equal(good.status, 200);
    assert.equal(good.data.valid, true);

    const bad = await request('/api/listings/validate', {
      method: 'POST',
      body: JSON.stringify(buildValidListing({ foodExpiry: '' }))
    });
    assert.equal(bad.status, 400);
    assert.equal(bad.data.valid, false);
    assert.ok(bad.data.fieldErrors.foodExpiry);
  });

  it('POST /api/alerts/demo returns 3 simulated alerts', async () => {
    const { status, data } = await request('/api/alerts/demo', {
      method: 'POST',
      body: JSON.stringify(buildValidListing())
    });
    assert.equal(status, 200);
    assert.equal(data.alerts.length, 3);
    assert.ok(data.matchedNgos.length === 3);
  });

  it('returns 404 for unknown API route and 405 for wrong method', async () => {
    const notFound = await request('/api/does-not-exist');
    assert.equal(notFound.status, 404);

    const wrongMethod = await request('/api/ngos', { method: 'POST', body: '{}' });
    assert.equal(wrongMethod.status, 405);
  });
});
