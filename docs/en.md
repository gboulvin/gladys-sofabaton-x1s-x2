# Sofabaton X1S / X2

Control your Sofabaton X1S / X2 universal remotes from Gladys, locally.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Sofabaton X1S / X2** and click **Install**.
3. Wait for the container to start.

## Configuration

Enter the **IP address of the hub** and the **address of the machine running Gladys**. The hub does not accept connections: the integration asks it over UDP (port 8102) to connect back, and the hub then connects to the **listening port** (TCP 8100). The container must therefore be reachable by the hub on that port (host network, or a published port). Use **Test the connection** to check.

## Usage

Once connected, the hub shows up in the Discovery tab as **Sofabaton hub**: one switch per activity (on starts it, off stops it, the state follows the hub) and a **Power off** button. Only one hub is supported.

## Scenes and dashboards

- **Triggers**: _Activity changed_ (filter by activity name; variables: activity, activity_id, previous_activity, running) and _Hub connection changed_.
- **Actions**: _Start an activity_ (name or id), _Power off_, _Send a command_ (device id and key code, 0 to 255).
- **Widget** _Sofabaton hub_: connection, running activity and a power-off button.

## Known limitation

The wire protocol was written from community documentation, without access to a hub: opcodes and payloads (`src/hub/protocol.js`) may need adjusting after a capture on a real X1S / X2. Please report what you observe.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-sofabaton-x1s-x2/issues).
