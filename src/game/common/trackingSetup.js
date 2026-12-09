export const defaultTrackingSettings = {
  serverUrl: '',
  deviceId: '',
  accuracy: 'highest',
  distanceMeters: 10,
  intervalSeconds: 30,
  angleDegrees: 30,
  heartbeatIntervalSeconds: 60,
  buffer: true,
  wakeLock: true,
  stopDetection: false,
  preferPlatformProviders: false,
};

export const normalizeTrackingSettings = (settings, defaultServerUrl = '') => {
  const provided = Object.fromEntries(
    Object.entries(settings || {}).filter(([, value]) => value !== null && value !== undefined),
  );
  return {
    ...defaultTrackingSettings,
    ...provided,
    serverUrl: provided.serverUrl || defaultServerUrl || '',
    deviceId: provided.deviceId || '',
  };
};

export const validateTrackingSettings = (settings) => {
  let url;
  try {
    url = new URL(settings.serverUrl.trim());
  } catch {
    return 'serverUrl';
  }
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    !url.hostname ||
    url.username ||
    url.password
  ) {
    return 'serverUrl';
  }
  if (!settings.deviceId.trim()) return 'deviceId';

  const numbers = [settings.distanceMeters, settings.intervalSeconds, settings.angleDegrees];
  if (
    numbers.some((value) => value === '' || !Number.isInteger(Number(value)) || Number(value) < 0)
  ) {
    return 'number';
  }
  if (Number(settings.angleDegrees) > 360) return 'angle';

  const heartbeat = settings.heartbeatIntervalSeconds;
  if (
    heartbeat === '' ||
    !Number.isInteger(Number(heartbeat)) ||
    Number(heartbeat) < 0 ||
    (Number(heartbeat) > 0 && Number(heartbeat) < 60)
  ) {
    return 'heartbeat';
  }

  return null;
};

export const toTrackingSetupPayload = (settings) => {
  const normalized = normalizeTrackingSettings(settings);
  return {
    ...normalized,
    serverUrl: normalized.serverUrl.trim(),
    deviceId: normalized.deviceId.trim(),
    distanceMeters: Number(normalized.distanceMeters),
    intervalSeconds: Number(normalized.intervalSeconds),
    angleDegrees: Number(normalized.angleDegrees),
    heartbeatIntervalSeconds: Number(normalized.heartbeatIntervalSeconds),
  };
};

export const buildClientSetupLink = (setup) => {
  const settings = normalizeTrackingSettings(setup);
  if (!settings.serverUrl || !settings.deviceId) return '';
  const params = new URLSearchParams({
    url: settings.serverUrl,
    id: settings.deviceId,
    accuracy: settings.accuracy,
    distance: String(settings.distanceMeters),
    interval: String(settings.intervalSeconds),
    angle: String(settings.angleDegrees),
    heartbeat: String(settings.heartbeatIntervalSeconds),
    buffer: String(settings.buffer),
    wakelock: String(settings.wakeLock),
    stop_detection: String(settings.stopDetection),
    prefer_platform_providers: String(settings.preferPlatformProviders),
  });
  return `org.traccar.client://setup?${params}`;
};
