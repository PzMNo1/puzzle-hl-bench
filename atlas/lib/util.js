'use strict';

function clone(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value));
}

function deepFreeze(value) {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const v of Object.values(value)) deepFreeze(v);
  }
  return value;
}

// Verifier return convention: true / false / {ok, reason}. Normalise it.
function normalizeVerification(result) {
  if (result === true) return { ok: true };
  if (result === false) return { ok: false, reason: 'verifier returned false' };
  if (result && typeof result === 'object') {
    return {
      ok: Boolean(result.ok),
      reason: result.reason === undefined ? undefined : String(result.reason),
    };
  }
  return { ok: false, reason: 'verifier returned invalid value' };
}

function assertVerification(result) {
  const r = normalizeVerification(result);
  if (!r.ok) throw new Error(r.reason || 'verification failed');
  return true;
}

function fmt(obj) {
  return JSON.stringify(obj);
}

module.exports = { clone, deepFreeze, normalizeVerification, assertVerification, fmt };
