// -----------------------------------------------------------------------------
// Integration configuration, filled in by the user from the manifest
// `config_schema`. Defaults MUST stay consistent with the manifest defaults.
// -----------------------------------------------------------------------------

export const DEFAULT_CONFIG = {
  hub_host: '',
  hub_port: 8102, // UDP port the hub listens on for the "call me" request
  listen_port: 8100, // TCP port the hub connects back to
  advertise_host: '', // address the hub must connect to (this machine)
};

/**
 * Merge the user config with the defaults and force the types (a form may
 * deliver numbers as strings).
 */
export function normalizeConfig(raw = {}) {
  const text = (key) => String(raw[key] ?? DEFAULT_CONFIG[key]).trim();
  const port = (key) => Number(raw[key] ?? DEFAULT_CONFIG[key]) || DEFAULT_CONFIG[key];
  return {
    hub_host: text('hub_host'),
    hub_port: port('hub_port'),
    listen_port: port('listen_port'),
    advertise_host: text('advertise_host'),
  };
}
