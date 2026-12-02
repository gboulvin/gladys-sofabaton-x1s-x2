import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_CONFIG, normalizeConfig } from '../src/config.js';

test('normalizeConfig fills the defaults', () => {
  assert.deepEqual(normalizeConfig(), DEFAULT_CONFIG);
});

test('normalizeConfig coerces ports and trims addresses', () => {
  const config = normalizeConfig({ hub_host: ' 10.0.0.2 ', hub_port: '9000', listen_port: 'x' });
  assert.equal(config.hub_host, '10.0.0.2');
  assert.equal(config.hub_port, 9000);
  assert.equal(config.listen_port, DEFAULT_CONFIG.listen_port);
});
