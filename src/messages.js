// User-facing texts shown by the code, in the four languages of the manifest.

export const MESSAGES = {
  notConfigured: {
    en: 'Enter the hub IP address in the configuration.',
    fr: "Saisissez l'adresse IP du hub dans la configuration.",
    de: 'Geben Sie die IP-Adresse des Hubs in der Konfiguration ein.',
    es: 'Introduzca la dirección IP del hub en la configuración.',
  },
  waitingForHub: {
    en: 'Waiting for the hub to connect.',
    fr: 'En attente de la connexion du hub.',
    de: 'Warten auf die Verbindung des Hubs.',
    es: 'Esperando la conexión del hub.',
  },
  initFailed: {
    en: 'Initialization failed, check the integration logs.',
    fr: "L'initialisation a échoué, consultez les logs de l'intégration.",
    de: 'Initialisierung fehlgeschlagen, prüfen Sie die Protokolle der Integration.',
    es: 'La inicialización falló, consulte los registros de la integración.',
  },
  connected: (count) => ({
    en: `Hub connected, ${count} activities found.`,
    fr: `Hub connecté, ${count} activités trouvées.`,
    de: `Hub verbunden, ${count} Aktivitäten gefunden.`,
    es: `Hub conectado, ${count} actividades encontradas.`,
  }),
  notConnected: {
    en: 'The hub is not connected.',
    fr: "Le hub n'est pas connecté.",
    de: 'Der Hub ist nicht verbunden.',
    es: 'El hub no está conectado.',
  },
  activityStarted: (name) => ({
    en: `Activity "${name}" requested.`,
    fr: `Activité « ${name} » demandée.`,
    de: `Aktivität „${name}“ angefordert.`,
    es: `Actividad «${name}» solicitada.`,
  }),
  poweredOff: {
    en: 'Power off requested.',
    fr: 'Extinction demandée.',
    de: 'Ausschalten angefordert.',
    es: 'Apagado solicitado.',
  },
  nothingRunning: {
    en: 'No activity is running.',
    fr: "Aucune activité n'est en cours.",
    de: 'Es läuft keine Aktivität.',
    es: 'No hay ninguna actividad en curso.',
  },
};
