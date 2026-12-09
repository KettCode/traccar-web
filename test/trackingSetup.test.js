import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildClientSetupLink,
  defaultTrackingSettings,
  normalizeTrackingSettings,
  toTrackingSetupPayload,
  validateTrackingSettings,
} from '../src/game/common/trackingSetup.js';

test('builds a Client link with correctly encoded tracking settings', () => {
  const link = buildClientSetupLink({
    serverUrl: 'https://example.test:5055/path?x=1&y=hello world',
    deviceId: 'phone +/ä&=',
    accuracy: 'highest',
    distanceMeters: 10,
    intervalSeconds: 30,
    angleDegrees: 30,
    heartbeatIntervalSeconds: 60,
    buffer: true,
    wakeLock: true,
    stopDetection: false,
    preferPlatformProviders: false,
  });
  const url = new URL(link);
  assert.equal(url.protocol, 'org.traccar.client:');
  assert.equal(url.host, 'setup');
  assert.equal(url.searchParams.get('url'), 'https://example.test:5055/path?x=1&y=hello world');
  assert.equal(url.searchParams.get('id'), 'phone +/ä&=');
  assert.equal(url.searchParams.get('heartbeat'), '60');
  assert.equal(url.searchParams.get('stop_detection'), 'false');
  assert.equal(url.searchParams.get('prefer_platform_providers'), 'false');
});

test('does not build a link without a server or device', () => {
  assert.equal(buildClientSetupLink(null), '');
  assert.equal(buildClientSetupLink({ serverUrl: 'https://example.test' }), '');
});

test('normalizes missing setup fields to editable defaults', () => {
  assert.deepEqual(normalizeTrackingSettings(null), defaultTrackingSettings);
  assert.deepEqual(normalizeTrackingSettings({ serverUrl: 'https://example.test' }), {
    ...defaultTrackingSettings,
    serverUrl: 'https://example.test',
  });
  assert.deepEqual(
    normalizeTrackingSettings(
      {
        serverUrl: null,
        deviceId: 'player-1',
        accuracy: null,
        distanceMeters: null,
      },
      'https://tracking.example:5055/',
    ),
    {
      ...defaultTrackingSettings,
      serverUrl: 'https://tracking.example:5055/',
      deviceId: 'player-1',
    },
  );
});

test('validates required connection and numeric settings', () => {
  const valid = {
    ...defaultTrackingSettings,
    serverUrl: 'https://example.test:5055/',
    deviceId: 'player-1',
  };
  assert.equal(validateTrackingSettings(valid), null);
  assert.equal(
    validateTrackingSettings({ ...valid, serverUrl: 'ftp://example.test' }),
    'serverUrl',
  );
  assert.equal(validateTrackingSettings({ ...valid, deviceId: '' }), 'deviceId');
  assert.equal(validateTrackingSettings({ ...valid, angleDegrees: 361 }), 'angle');
  assert.equal(validateTrackingSettings({ ...valid, heartbeatIntervalSeconds: 30 }), 'heartbeat');
});

test('converts edited numeric fields before creating a Client setup link', () => {
  const payload = toTrackingSetupPayload({
    ...defaultTrackingSettings,
    serverUrl: ' https://example.test ',
    deviceId: ' player-1 ',
    distanceMeters: '25',
  });
  assert.equal(payload.serverUrl, 'https://example.test');
  assert.equal(payload.deviceId, 'player-1');
  assert.equal(payload.distanceMeters, 25);
});

test('fills client-side defaults when building a link from connection data', () => {
  const url = new URL(
    buildClientSetupLink({
      serverUrl: 'https://example.test:5055/',
      deviceId: 'player-1',
    }),
  );
  assert.equal(url.searchParams.get('accuracy'), 'highest');
  assert.equal(url.searchParams.get('distance'), '10');
  assert.equal(url.searchParams.get('interval'), '30');
  assert.equal(url.searchParams.get('heartbeat'), '60');
  assert.equal(url.searchParams.get('buffer'), 'true');
});
