import test from 'node:test';
import assert from 'node:assert/strict';
import { getDefaultTabForRole, getNextHistory, getPreviousHistory } from './navigationHistory.js';

test('pushes a new tab onto the history stack', () => {
  const history = ['home'];
  const next = getNextHistory(history, 'electronics');
  assert.deepEqual(next, ['home', 'electronics']);
});

test('does not duplicate the current tab in history', () => {
  const history = ['home', 'electronics'];
  const next = getNextHistory(history, 'electronics');
  assert.deepEqual(next, ['home', 'electronics']);
});

test('pops back to the previous tab', () => {
  const history = ['home', 'electronics', 'mobile'];
  const next = getPreviousHistory(history, 'home');
  assert.deepEqual(next, ['home', 'electronics']);
});

test('falls back to the default role tab when history is empty', () => {
  const history = ['home'];
  const next = getPreviousHistory(history, 'admin-dashboard');
  assert.deepEqual(next, ['admin-dashboard']);
});

test('always defaults the admin app to the admin dashboard', () => {
  assert.equal(getDefaultTabForRole('admin'), 'admin-dashboard');
  assert.equal(getDefaultTabForRole('seller'), 'admin-dashboard');
  assert.equal(getDefaultTabForRole('customer'), 'admin-dashboard');
});
