// -----------------------------------------------------------------------------
// The live session with the hub: owns the HubClient and bridges its events to
// Gladys (feature states, scene triggers, connection status, widget nudges).
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { HubClient } from './hub/client.js';
import { TcpCallbackLink } from './hub/link.js';
import { MESSAGES } from './messages.js';

const logger = createLogger({ name: 'session' });

// Scene trigger keys, as declared in the manifest. Keys are forever.
export const ACTIVITY_CHANGED_TRIGGER = 'activity_changed';
export const HUB_CONNECTION_TRIGGER = 'hub_connection_changed';

let client = null;
let stopBridge = () => {};

export function getClient() {
  return client;
}

export function activityFeatureId(gladys, id) {
  return gladys.externalIds('hub', 'hub-1').feature(`activity-${id}`);
}

export function stopSession() {
  stopBridge();
  stopBridge = () => {};
  client?.stop();
  client = null;
}

/**
 * (Re)start the session for a configuration. `hooks.onActivities` lets the
 * caller re-publish the device when the hub reports a new activity list, and
 * `hooks.onChange` nudges the widgets.
 */
export async function startSession(gladys, config, hooks = {}, createLink = defaultLink) {
  stopSession();
  if (!config.hub_host) {
    await gladys.setConnectionStatus(false, MESSAGES.notConfigured);
    return null;
  }
  const hub = new HubClient(createLink(config));
  client = hub;
  const publishStates = async () => {
    for (const { id } of hub.activities.values()) {
      await gladys.publishState(
        activityFeatureId(gladys, id),
        hub.currentActivityId === id ? 1 : 0,
      );
    }
  };
  const guard =
    (fn) =>
    (...args) =>
      Promise.resolve(fn(...args)).catch((err) => logger.error('Hub event handling failed', err));

  const onConnection = guard(async (connected) => {
    await gladys.setConnectionStatus(connected, connected ? undefined : MESSAGES.waitingForHub);
    await gladys.publishSceneEvent(HUB_CONNECTION_TRIGGER, {
      state: connected ? 'connected' : 'disconnected',
    });
    hooks.onChange?.();
  });
  const onActivities = guard(async () => {
    await hooks.onActivities?.();
    await publishStates();
    hooks.onChange?.();
  });
  const onActivityChanged = guard(async ({ activity, previous }) => {
    await publishStates();
    await gladys.publishSceneEvent(ACTIVITY_CHANGED_TRIGGER, {
      activity: activity?.name ?? '',
      activity_id: activity?.id ?? 0,
      previous_activity: previous?.name ?? '',
      running: activity !== null,
    });
    hooks.onChange?.();
  });
  hub.on('connection', onConnection);
  hub.on('activities', onActivities);
  hub.on('activity-changed', onActivityChanged);
  hub.on('error-refresh', (err) => logger.warn(`Activity refresh failed: ${err.message}`));
  stopBridge = () => hub.removeAllListeners();

  await gladys.setConnectionStatus(false, MESSAGES.waitingForHub);
  await hub.start();
  return hub;
}

function defaultLink(config) {
  return new TcpCallbackLink({
    hubHost: config.hub_host,
    hubPort: config.hub_port,
    listenPort: config.listen_port,
    advertiseHost: config.advertise_host,
  });
}
