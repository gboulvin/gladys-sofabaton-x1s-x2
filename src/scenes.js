// -----------------------------------------------------------------------------
// Scene actions, declared in the manifest `scene_actions` and keyed by the
// same `key`. Fields arrive resolved; the returned object holds the declared
// scalar `outputs`. Throwing fails this action only.
// -----------------------------------------------------------------------------

import { createLogger } from '@gladysassistant/integration-sdk';
import { MESSAGES } from './messages.js';
import { getClient } from './session.js';

const logger = createLogger({ name: 'scenes' });

function connectedClient() {
  const client = getClient();
  if (!client?.connected) {
    throw new Error(MESSAGES.notConnected.en);
  }
  return client;
}

export const SCENE_ACTIONS = {
  // `activity` is a name or a numeric id, as shown by the hub.
  async start_activity(gladys, { fields }) {
    const client = connectedClient();
    const activity = client.findActivity(fields.activity);
    if (!activity) {
      throw new Error(`Unknown activity "${fields.activity}"`);
    }
    logger.info(`Scene action start_activity <- ${activity.name}`);
    client.startActivity(activity.id);
    return { activity: activity.name };
  },

  async power_off(_gladys) {
    const client = connectedClient();
    logger.info('Scene action power_off');
    // `false` = nothing was running: an output, not a failure.
    return { stopped: client.powerOff() };
  },

  async send_command(gladys, { fields }) {
    const client = connectedClient();
    logger.info(`Scene action send_command <- ${fields.device}/${fields.key}`);
    client.sendKey(Number(fields.device), Number(fields.key));
    return { sent: true };
  },
};
