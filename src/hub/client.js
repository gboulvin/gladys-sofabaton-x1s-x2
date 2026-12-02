// -----------------------------------------------------------------------------
// Hub client: the state of one Sofabaton hub and the commands it accepts.
//
// It talks to a `link` (see link.js): { open(), close(), send(buffer) } that
// emits 'data' (Buffer), 'open' and 'close'. Keeping the sockets behind that
// small seam lets the tests drive the client with a fake link, no network.
// -----------------------------------------------------------------------------

import { EventEmitter } from 'node:events';
import {
  FrameParser,
  OPCODES,
  decodeActivities,
  decodeActivityState,
  encodeFrame,
  encodeSendKey,
  encodeStartActivity,
} from './protocol.js';

export class HubClient extends EventEmitter {
  constructor(link, { requestTimeoutMs = 5000 } = {}) {
    super();
    this.link = link;
    this.requestTimeoutMs = requestTimeoutMs;
    this.parser = new FrameParser();
    this.activities = new Map(); // id -> { id, name }
    this.currentActivityId = null;
    this.connected = false;
    this.waiting = null; // { opcode, resolve } of the request in flight

    link.on('data', (chunk) => {
      for (const frame of this.parser.push(chunk)) {
        this.handleFrame(frame);
      }
    });
    link.on('open', () => {
      this.connected = true;
      this.emit('connection', true);
      this.refresh().catch((err) => this.emit('error-refresh', err));
    });
    link.on('close', () => {
      this.parser = new FrameParser();
      this.connected = false;
      this.emit('connection', false);
    });
  }

  async start() {
    await this.link.open();
  }

  stop() {
    this.link.close();
  }

  get currentActivity() {
    return this.activities.get(this.currentActivityId) ?? null;
  }

  handleFrame({ opcode, payload }) {
    if (opcode === OPCODES.ACTIVITIES) {
      this.activities = new Map();
      for (const { id, name, active } of decodeActivities(payload)) {
        this.activities.set(id, { id, name });
        if (active) {
          this.currentActivityId = id;
        }
      }
      if (this.currentActivityId !== null && !this.activities.has(this.currentActivityId)) {
        this.currentActivityId = null;
      }
      this.emit('activities');
    } else if (opcode === OPCODES.ACTIVITY_STATE) {
      const { id, active } = decodeActivityState(payload);
      const previous = this.currentActivity;
      this.currentActivityId = active ? id : null;
      this.emit('activity-changed', { activity: this.currentActivity, previous });
    }
    if (this.waiting?.opcode === opcode) {
      this.waiting.resolve();
    }
  }

  /** Ask the hub for its activities; resolves once the answer is in. */
  async refresh() {
    const answered = new Promise((resolve, reject) => {
      const timer = setTimeout(
        () => reject(new Error('The hub did not answer in time')),
        this.requestTimeoutMs,
      );
      this.waiting = {
        opcode: OPCODES.ACTIVITIES,
        resolve: () => {
          clearTimeout(timer);
          resolve();
        },
      };
    });
    this.link.send(encodeFrame(OPCODES.REQ_ACTIVITIES));
    try {
      await answered;
    } finally {
      this.waiting = null;
    }
    return [...this.activities.values()];
  }

  assertConnected() {
    if (!this.connected) {
      throw new Error('The hub is not connected');
    }
  }

  /** Find an activity by id or by name (case-insensitive). */
  findActivity(idOrName) {
    const text = String(idOrName).trim().toLowerCase();
    return (
      [...this.activities.values()].find(
        (a) => String(a.id) === text || a.name.toLowerCase() === text,
      ) ?? null
    );
  }

  startActivity(id) {
    this.assertConnected();
    if (!this.activities.has(id)) {
      throw new Error(`Unknown activity ${id}`);
    }
    this.link.send(encodeStartActivity(id, true));
  }

  /** Stop the running activity (the hub switches its devices off). */
  powerOff() {
    this.assertConnected();
    if (this.currentActivityId === null) {
      return false;
    }
    this.link.send(encodeStartActivity(this.currentActivityId, false));
    return true;
  }

  sendKey(deviceId, keyCode) {
    this.assertConnected();
    for (const [name, value] of [
      ['device', deviceId],
      ['key', keyCode],
    ]) {
      if (!Number.isInteger(value) || value < 0 || value > 255) {
        throw new RangeError(`The ${name} must be a whole number from 0 to 255`);
      }
    }
    this.link.send(encodeSendKey(deviceId, keyCode));
  }
}
