// -----------------------------------------------------------------------------
// Sofabaton hub wire format (X1S / X2, local network).
//
// A frame is: A5 5A | opcode (2 bytes, big endian) | payload length (1 byte) |
// payload | checksum (sum of every previous byte, modulo 256).
//
// IMPORTANT: the framing and the opcode table below come from the community
// reverse engineering of the hub, written without a hub at hand. They are the
// ONE place to fix after a capture from a real X1S / X2: nothing else in the
// code knows a byte value. The payload layouts are documented next to each
// codec function.
// -----------------------------------------------------------------------------

export const SYNC = Buffer.from([0xa5, 0x5a]);

export const OPCODES = {
  // Sent over UDP to the hub: "connect back to me" (payload: IPv4 + port).
  CALL_ME: 0x0001,
  REQ_ACTIVITIES: 0x003a,
  ACTIVITIES: 0x003b,
  REQ_START_ACTIVITY: 0x013f,
  REQ_SEND_KEY: 0x0140,
  ACTIVITY_STATE: 0x0103,
};

const HEADER_LENGTH = 5;
const MAX_PAYLOAD = 255;

function checksum(bytes) {
  let sum = 0;
  for (const byte of bytes) {
    sum = (sum + byte) & 0xff;
  }
  return sum;
}

export function encodeFrame(opcode, payload = Buffer.alloc(0)) {
  if (payload.length > MAX_PAYLOAD) {
    throw new RangeError(`Payload too long (${payload.length} bytes)`);
  }
  const body = Buffer.concat([
    SYNC,
    Buffer.from([(opcode >> 8) & 0xff, opcode & 0xff, payload.length]),
    payload,
  ]);
  return Buffer.concat([body, Buffer.from([checksum(body)])]);
}

/**
 * Incremental frame reader: TCP delivers arbitrary chunks. Bytes before a
 * sync marker and frames failing their checksum are dropped, so a corrupted
 * frame never blocks the stream.
 */
export class FrameParser {
  constructor() {
    this.buffer = Buffer.alloc(0);
  }

  push(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    const frames = [];
    for (;;) {
      const start = this.buffer.indexOf(SYNC);
      if (start === -1) {
        // Keep a trailing first sync byte: its partner may come next.
        this.buffer = this.buffer.at(-1) === SYNC[0] ? this.buffer.subarray(-1) : Buffer.alloc(0);
        return frames;
      }
      this.buffer = this.buffer.subarray(start);
      if (this.buffer.length < HEADER_LENGTH) {
        return frames;
      }
      const total = HEADER_LENGTH + this.buffer[4] + 1;
      if (this.buffer.length < total) {
        return frames;
      }
      const frame = this.buffer.subarray(0, total);
      if (checksum(frame.subarray(0, total - 1)) === frame[total - 1]) {
        frames.push({
          opcode: (frame[2] << 8) | frame[3],
          payload: Buffer.from(frame.subarray(HEADER_LENGTH, total - 1)),
        });
        this.buffer = this.buffer.subarray(total);
      } else {
        this.buffer = this.buffer.subarray(1); // resynchronise on the next marker
      }
    }
  }
}

/** CALL_ME payload: the IPv4 address (4 bytes) and TCP port (2 bytes) to connect to. */
export function encodeCallMe(ip, port) {
  const octets = ip.split('.').map(Number);
  if (octets.length !== 4 || octets.some((o) => !Number.isInteger(o) || o < 0 || o > 255)) {
    throw new Error(`Not an IPv4 address: ${ip}`);
  }
  return encodeFrame(OPCODES.CALL_ME, Buffer.from([...octets, (port >> 8) & 0xff, port & 0xff]));
}

/** ACTIVITIES payload: records of [id, active (0/1), name length, name (UTF-8)]. */
export function decodeActivities(payload) {
  const activities = [];
  let offset = 0;
  while (offset + 3 <= payload.length) {
    const nameLength = payload[offset + 2];
    const end = offset + 3 + nameLength;
    if (end > payload.length) {
      break;
    }
    activities.push({
      id: payload[offset],
      active: payload[offset + 1] === 1,
      name: payload.toString('utf8', offset + 3, end),
    });
    offset = end;
  }
  return activities;
}

/** ACTIVITY_STATE payload: [id, state]. Id 0 with state 0 means "everything off". */
export function decodeActivityState(payload) {
  if (payload.length < 2) {
    throw new Error('ACTIVITY_STATE payload too short');
  }
  return { id: payload[0], active: payload[1] === 1 };
}

/** REQ_START_ACTIVITY payload: [id, 1 to start | 0 to stop]. */
export function encodeStartActivity(id, start = true) {
  return encodeFrame(OPCODES.REQ_START_ACTIVITY, Buffer.from([id, start ? 1 : 0]));
}

/** REQ_SEND_KEY payload: [device id, key code]. */
export function encodeSendKey(deviceId, keyCode) {
  return encodeFrame(OPCODES.REQ_SEND_KEY, Buffer.from([deviceId, keyCode]));
}
