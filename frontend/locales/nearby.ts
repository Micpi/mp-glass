import type { Messages } from './types';

/** Phones, watches and tags shown on the plan, in the room of the Bluetooth receiver that hears them best. */
export const NEARBY = {
  'Appareils à proximité': ['Nearby devices', 'Устройства поблизости'],
  'Afficher les téléphones, montres et balises suivis': ['Show tracked phones, watches and tags', 'Показать отслеживаемые телефоны, часы и метки'],
  '{name} · {room} · à environ {n} m du récepteur': ['{name} · {room} · about {n} m from the receiver', '{name} · {room} · примерно {n} м от приёмника'],
  '{name} · {room}': ['{name} · {room}', '{name} · {room}'],
} satisfies Messages;
