// -----------------------------------------------------------------------------
// Device: the Sofabaton hub. One binary switch per activity of the hub (on =
// start it, off = stop it, state follows what the hub reports) and a "power
// off" button.
//
// The external id is built from a fixed platform id: one hub is supported, and
// the hub serial is not exposed on its local protocol.
// -----------------------------------------------------------------------------

import {
  createLogger,
  DEVICE_FEATURE_CATEGORIES,
  DEVICE_FEATURE_TYPES,
} from '@gladysassistant/integration-sdk';
import { MESSAGES } from '../messages.js';
import { ACTIVITY_CHANGED_TRIGGER, HUB_CONNECTION_TRIGGER, getClient } from '../session.js';

const logger = createLogger({ name: 'hub-device' });

const PLATFORM_ID = 'hub-1';
const POWER_OFF_FEATURE = 'power-off';
const ACTIVITY_PREFIX = 'activity-';

export const hubDevice = {
  key: 'hub',
  sceneTriggers: [ACTIVITY_CHANGED_TRIGGER, HUB_CONNECTION_TRIGGER],

  // Manifest action: the "Test the connection" button of the Configuration screen.
  actions: {
    async test_connection() {
      const client = getClient();
      if (!client?.connected) {
        return MESSAGES.notConnected;
      }
      const activities = await client.refresh();
      return MESSAGES.connected(activities.length);
    },
  },

  deviceExternalId(gladys) {
    return gladys.externalIds('hub', PLATFORM_ID).device;
  },

  buildDevice(gladys) {
    const ids = gladys.externalIds('hub', PLATFORM_ID);
    const client = getClient();
    const activities = [...(client?.activities.values() ?? [])];
    return {
      name: 'Sofabaton hub',
      external_id: ids.device,
      features: [
        ...activities.map(({ id, name }) => ({
          name,
          external_id: ids.feature(`${ACTIVITY_PREFIX}${id}`),
          category: DEVICE_FEATURE_CATEGORIES.SWITCH,
          type: DEVICE_FEATURE_TYPES.SWITCH.BINARY,
          min: 0,
          max: 1,
          read_only: false,
          has_feedback: true,
          keep_history: true,
        })),
        {
          name: 'Power off',
          external_id: ids.feature(POWER_OFF_FEATURE),
          category: DEVICE_FEATURE_CATEGORIES.BUTTON,
          type: DEVICE_FEATURE_TYPES.BUTTON.CLICK,
          min: 0,
          max: 1,
          read_only: false,
          has_feedback: false,
          keep_history: false,
        },
      ],
    };
  },

  async onSetValue(gladys, { feature, value }) {
    const client = getClient();
    if (!client?.connected) {
      throw new Error(MESSAGES.notConnected.en);
    }
    const id = gladys.externalIds('hub', PLATFORM_ID);
    const featureKey = feature.external_id.slice(id.device.length + 1);
    if (featureKey === POWER_OFF_FEATURE) {
      logger.info('Power off requested');
      client.powerOff();
      return;
    }
    const activityId = Number(featureKey.slice(ACTIVITY_PREFIX.length));
    logger.info(`Activity ${activityId} -> ${value}`);
    if (value === 1) {
      client.startActivity(activityId);
    } else if (client.currentActivityId === activityId) {
      client.powerOff();
    }
  },
};
