// -----------------------------------------------------------------------------
// Real transport to the hub. The hub does not accept connections: it is asked
// over UDP to "call us back", then opens a TCP connection to the port we
// listen on. Only the configured hub address is accepted.
//
// Needs the container to be reachable from the hub on `listen_port` (host
// network, or a published port plus `advertise_host`).
// -----------------------------------------------------------------------------

import dgram from 'node:dgram';
import net from 'node:net';
import { EventEmitter } from 'node:events';
import { encodeCallMe } from './protocol.js';

const CALL_ME_INTERVAL_MS = 5000;

export class TcpCallbackLink extends EventEmitter {
  constructor({ hubHost, hubPort, listenPort, advertiseHost }) {
    super();
    Object.assign(this, { hubHost, hubPort, listenPort, advertiseHost });
    this.socket = null;
    this.server = null;
    this.timer = null;
  }

  async open() {
    this.server = net.createServer((socket) => this.accept(socket));
    await new Promise((resolve, reject) => {
      this.server.once('error', reject);
      this.server.listen(this.listenPort, resolve);
    });
    this.callHub();
    this.timer = setInterval(() => this.callHub(), CALL_ME_INTERVAL_MS);
  }

  accept(socket) {
    // Ignore anything but the hub, and a second connection while one is live.
    const remote = socket.remoteAddress?.replace(/^::ffff:/, '');
    if (remote !== this.hubHost || this.socket) {
      socket.destroy();
      return;
    }
    this.socket = socket;
    socket.on('data', (chunk) => this.emit('data', chunk));
    socket.on('error', () => {});
    socket.on('close', () => {
      this.socket = null;
      this.emit('close');
    });
    this.emit('open');
  }

  callHub() {
    if (this.socket) {
      return;
    }
    const udp = dgram.createSocket('udp4');
    udp.on('error', () => udp.close());
    udp.send(encodeCallMe(this.advertiseHost, this.listenPort), this.hubPort, this.hubHost, () =>
      udp.close(),
    );
  }

  send(buffer) {
    if (!this.socket) {
      throw new Error('The hub is not connected');
    }
    this.socket.write(buffer);
  }

  close() {
    clearInterval(this.timer);
    this.socket?.destroy();
    this.server?.close();
    this.socket = null;
    this.server = null;
  }
}
