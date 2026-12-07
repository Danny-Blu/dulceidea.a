import assert from 'node:assert/strict';
import test from 'node:test';
import { checkDateAvailability } from './mockData.js';

const today = new Date(2026, 6, 14);

test('rejects malformed and impossible calendar dates', () => {
    assert.equal(checkDateAvailability('not-a-date', today).status, 'invalid');
    assert.equal(checkDateAvailability('2026-02-30', today).status, 'invalid');
});

test('rejects dates before today', () => {
    const result = checkDateAvailability('2026-07-13', today);

    assert.equal(result.isAvailable, false);
    assert.equal(result.status, 'past');
});

test('allows unconfirmed dates but rejects fully booked dates', () => {
    const unconfirmed = checkDateAvailability('2026-07-15', today);
    const busy = checkDateAvailability('2026-07-16', today, {
        '2026-07-16': { status: 'busy', capacity: 4, reservedCount: 4 }
    });

    assert.equal(unconfirmed.isAvailable, true);
    assert.equal(unconfirmed.status, 'unconfirmed');
    assert.equal(busy.isAvailable, false);
    assert.equal(busy.status, 'busy');
    assert.equal(busy.spotsRemaining, 0);
});
