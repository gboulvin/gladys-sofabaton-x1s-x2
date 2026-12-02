import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { validateWidgetContent } from '@gladysassistant/integration-sdk';
import { createFakeGladys } from '@gladysassistant/integration-sdk/testing';
import { normalizeConfig } from '../src/config.js';
import {
  FrameParser,
  OPCODES,
  decodeActivities,
  encodeCallMe,
  encodeFrame,
} from '../src/hub/protocol.js';
import { buildDiscoveredDevices, DEVICE_BLUEPRINTS } from '../src/devices/index.js';
import { hubDevice } from '../src/devices/hub.js';
import { SCENE_ACTIONS } from '../src/scenes.js';
import {
  ACTIVITY_CHANGED_TRIGGER,
  HUB_CONNECTION_TRIGGER,
  getClient,
  startSession,
  stopSession,
} from '../src/session.js';
import { HUB_STATUS_WIDGET, WIDGETS } from '../src/widgets.js';

// A link that plays the hub: it records what is sent and answers the activity list.
class FakeLink extends EventEmitter {
  constructor() {
    super();
    this.sent = [];
  }
  async open() {}
  close() {}
  send(buffer) {
    this.sent.push(buffer);
    const parsed = new FrameParser().push(buffer)[0];
    if (parsed.opcode === OPCODES.REQ_ACTIVITIES) {
      const record = (id, active, name) =>
        Buffer.concat([Buffer.from([id, active, Buffer.byteLength(name)]), Buffer.from(name)]);
      const payload = Buffer.concat([record(101, 0, 'Watch TV'), record(102, 1, 'Music')]);
      queueMicrotask(() => this.emit('data', encodeFrame(OPCODES.ACTIVITIES, payload)));
    }
  }
}

const config = normalizeConfig({ hub_host: '192.168.1.50', advertise_host: '192.168.1.10' });
const tick = () => new Promise((resolve) => setImmediate(resolve));

async function connectedSession() {
  const gladys = createFakeGladys();
  let link;
  const hub = await startSession(gladys, config, {}, () => (link = new FakeLink()));
  link.emit('open');
  await tick();
  return { gladys, hub, link };
}

test('frames round-trip, even split in chunks and after garbage', () => {
  const frame = encodeFrame(OPCODES.ACTIVITY_STATE, Buffer.from([101, 1]));
  const parser = new FrameParser();
  const noisy = Buffer.concat([Buffer.from([0x00, 0xa5]), frame]);
  assert.deepEqual(parser.push(noisy.subarray(0, 4)), []);
  assert.deepEqual(parser.push(noisy.subarray(4)), [
    { opcode: OPCODES.ACTIVITY_STATE, payload: Buffer.from([101, 1]) },
  ]);
});

test('a frame with a bad checksum is dropped, the next one still parses', () => {
  const bad = encodeFrame(OPCODES.ACTIVITY_STATE, Buffer.from([1, 1]));
  bad[bad.length - 1] ^= 0xff;
  const good = encodeFrame(OPCODES.ACTIVITY_STATE, Buffer.from([2, 1]));
  const frames = new FrameParser().push(Buffer.concat([bad, good]));
  assert.equal(frames.length, 1);
  assert.deepEqual([...frames[0].payload], [2, 1]);
});

test('payload codecs reject what they cannot encode or decode', () => {
  assert.throws(() => encodeCallMe('not-an-ip', 8100), /IPv4/);
  assert.deepEqual(decodeActivities(Buffer.from([1, 0, 9, 65])), [], 'truncated record ignored');
});

test('the client loads the activities and the running one on connection', async () => {
  const { hub } = await connectedSession();
  try {
    assert.deepEqual(
      [...hub.activities.values()].map((a) => a.name),
      ['Watch TV', 'Music'],
    );
    assert.equal(hub.currentActivity.name, 'Music');
  } finally {
    stopSession();
  }
});

test('the device exposes one switch per activity plus a power off button', async () => {
  const { gladys } = await connectedSession();
  try {
    const [device] = buildDiscoveredDevices(gladys, config);
    assert.equal(device.features.length, 3);
    await gladys.publishDiscoveredDevices([device]);
    for (const feature of device.features) {
      assert.ok(Number.isFinite(feature.min) && Number.isFinite(feature.max));
      assert.equal(typeof feature.read_only, 'boolean');
      assert.equal(typeof feature.has_feedback, 'boolean');
    }
  } finally {
    stopSession();
  }
});

test('switching a feature on starts the activity, off stops it', async () => {
  const { gladys, link } = await connectedSession();
  try {
    const ids = gladys.externalIds('hub', 'hub-1');
    link.sent.length = 0;
    await hubDevice.onSetValue(gladys, {
      feature: { external_id: ids.feature('activity-101') },
      value: 1,
    });
    await hubDevice.onSetValue(gladys, {
      feature: { external_id: ids.feature('activity-102') },
      value: 0,
    });
    const frames = link.sent.map((b) => new FrameParser().push(b)[0]);
    assert.deepEqual(
      frames.map((f) => [f.opcode, ...f.payload]),
      [
        [OPCODES.REQ_START_ACTIVITY, 101, 1],
        [OPCODES.REQ_START_ACTIVITY, 102, 0],
      ],
    );
  } finally {
    stopSession();
  }
});

test('an activity change updates the states and fires one scene event', async () => {
  const { gladys, link } = await connectedSession();
  try {
    link.emit('data', encodeFrame(OPCODES.ACTIVITY_STATE, Buffer.from([101, 1])));
    await tick();
    const ids = gladys.externalIds('hub', 'hub-1');
    assert.equal(gladys.fake.lastState(ids.feature('activity-101')), 1);
    assert.equal(gladys.fake.lastState(ids.feature('activity-102')), 0);
    const events = gladys.fake.sceneEvents.filter((e) => e.key === ACTIVITY_CHANGED_TRIGGER);
    assert.equal(events.length, 1);
    assert.deepEqual(events[0].data, {
      activity: 'Watch TV',
      activity_id: 101,
      previous_activity: 'Music',
      running: true,
    });
  } finally {
    stopSession();
  }
});

test('connection changes fire hub_connection_changed', async () => {
  const { gladys, link } = await connectedSession();
  try {
    link.emit('close');
    await tick();
    const states = gladys.fake.sceneEvents
      .filter((e) => e.key === HUB_CONNECTION_TRIGGER)
      .map((e) => e.data.state);
    assert.deepEqual(states, ['connected', 'disconnected']);
  } finally {
    stopSession();
  }
});

test('commands fail clearly while the hub is not connected', async () => {
  stopSession();
  const gladys = createFakeGladys();
  await assert.rejects(
    SCENE_ACTIONS.start_activity(gladys, { fields: { activity: 'x' } }),
    /not connected/,
  );
  assert.equal(getClient(), null);
});

test('scene actions start an activity by name, power off and send keys', async () => {
  const { gladys, link } = await connectedSession();
  try {
    assert.deepEqual(
      await SCENE_ACTIONS.start_activity(gladys, { fields: { activity: 'watch tv' } }),
      {
        activity: 'Watch TV',
      },
    );
    assert.deepEqual(await SCENE_ACTIONS.power_off(gladys, { fields: {} }), { stopped: true });
    assert.deepEqual(await SCENE_ACTIONS.send_command(gladys, { fields: { device: 3, key: 7 } }), {
      sent: true,
    });
    await assert.rejects(
      SCENE_ACTIONS.start_activity(gladys, { fields: { activity: 'nope' } }),
      /Unknown activity/,
    );
    await assert.rejects(
      SCENE_ACTIONS.send_command(gladys, { fields: { device: 300, key: 1 } }),
      /0 to 255/,
    );
    assert.equal(link.sent.length, 4, 'REQ_ACTIVITIES + three commands');
  } finally {
    stopSession();
  }
});

test('the hub_status widget is valid and its button powers off', async () => {
  const { gladys } = await connectedSession();
  try {
    const widget = WIDGETS[HUB_STATUS_WIDGET];
    const content = await widget.get(gladys, { settings: {}, language: 'en', units: 'metric' });
    assert.deepEqual(validateWidgetContent(content), []);
    const { action } = content.components.find((c) => c.type === 'button');
    const message = await widget.action(gladys, { actionKey: action.key, params: action.params });
    assert.ok(message.en);
    await assert.rejects(widget.action(gladys, { actionKey: 'other' }), /Unknown widget action/);
  } finally {
    stopSession();
  }
});

test('the widget renders while the hub is disconnected', async () => {
  stopSession();
  const content = await WIDGETS[HUB_STATUS_WIDGET].get(createFakeGladys(), {});
  assert.deepEqual(validateWidgetContent(content), []);
});

test('test_connection reports the number of activities', async () => {
  const { gladys } = await connectedSession();
  try {
    const message = await DEVICE_BLUEPRINTS[0].actions.test_connection(gladys, {});
    assert.match(message.en, /2 activities/);
  } finally {
    stopSession();
  }
});

test('an unconfigured integration reports it and opens no link', async () => {
  const gladys = createFakeGladys();
  const hub = await startSession(gladys, normalizeConfig(), {}, () => {
    throw new Error('no link expected');
  });
  assert.equal(hub, null);
});
