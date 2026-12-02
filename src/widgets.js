// -----------------------------------------------------------------------------
// Dashboard widget: hub connection, running activity and a power-off shortcut.
// Declarative content, rendered by the Gladys core.
// -----------------------------------------------------------------------------

import { createLogger, WIDGET_COLORS } from '@gladysassistant/integration-sdk';
import { MESSAGES } from './messages.js';
import { getClient } from './session.js';

const logger = createLogger({ name: 'widgets' });

export const HUB_STATUS_WIDGET = 'hub_status';
const ACTIONS = { POWER_OFF: 'power_off' };

const LABELS = {
  connection: { en: 'Hub', fr: 'Hub', de: 'Hub', es: 'Hub' },
  connected: { en: 'Connected', fr: 'Connecté', de: 'Verbunden', es: 'Conectado' },
  disconnected: { en: 'Disconnected', fr: 'Déconnecté', de: 'Getrennt', es: 'Desconectado' },
  activity: { en: 'Activity', fr: 'Activité', de: 'Aktivität', es: 'Actividad' },
  none: { en: 'None', fr: 'Aucune', de: 'Keine', es: 'Ninguna' },
  powerOff: { en: 'Power off', fr: 'Tout éteindre', de: 'Alles ausschalten', es: 'Apagar todo' },
};

export const WIDGETS = {
  [HUB_STATUS_WIDGET]: {
    async get() {
      const client = getClient();
      const connected = Boolean(client?.connected);
      return {
        // Refreshed by requestWidgetRefresh on every hub event.
        ttl_seconds: 300,
        components: [
          {
            type: 'status',
            items: [
              {
                label: LABELS.connection,
                icon: 'wifi',
                value: connected ? LABELS.connected : LABELS.disconnected,
                color: connected ? WIDGET_COLORS.SUCCESS : WIDGET_COLORS.DANGER,
              },
              {
                label: LABELS.activity,
                icon: 'play',
                value: client?.currentActivity?.name ?? LABELS.none,
                color: client?.currentActivity ? WIDGET_COLORS.INFO : WIDGET_COLORS.NEUTRAL,
              },
            ],
          },
          {
            type: 'button',
            label: LABELS.powerOff,
            icon: 'power',
            style: 'secondary',
            action: { key: ACTIONS.POWER_OFF, params: {} },
          },
        ],
      };
    },

    async action(gladys, { actionKey }) {
      logger.info(`onWidgetAction <- ${HUB_STATUS_WIDGET}.${actionKey}`);
      if (actionKey !== ACTIONS.POWER_OFF) {
        throw new Error(`Unknown widget action: ${actionKey}`);
      }
      const client = getClient();
      if (!client?.connected) {
        throw new Error(MESSAGES.notConnected.en);
      }
      return client.powerOff() ? MESSAGES.poweredOff : MESSAGES.nothingRunning;
    },
  },
};

export function refreshWidgets(gladys) {
  for (const key of Object.keys(WIDGETS)) {
    gladys.requestWidgetRefresh(key);
  }
}
