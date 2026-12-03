import type { Messages } from './types';

/** The sauna of the Climat page: its card, its badge on the plan and its notification. */
export const SAUNA = {
  'Sauna': ['Sauna', 'Сауна'],
  'Sauna et bien-être': ['Sauna and wellness', 'Сауна и велнес'],
  'Démarrer': ['Start', 'Запустить'],
  'Arrêter': ['Stop', 'Остановить'],
  'À l’arrêt': ['Off', 'Выключена'],
  'En chauffe': ['Heating up', 'Нагревается'],
  'Prêt dans environ {n} min': ['Ready in about {n} min', 'Будет готова примерно через {n} мин'],
  'Consigne {n} °C': ['Setpoint {n} °C', 'Заданная {n} °C'],
  'Séance : {n} min': ['Session: {n} min', 'Сеанс: {n} мин'],
  'Séance de sauna': ['Sauna session', 'Сеанс сауны'],
  'Baisser la température du sauna': ['Lower the sauna temperature', 'Понизить температуру сауны'],
  'Monter la température du sauna': ['Raise the sauna temperature', 'Повысить температуру сауны'],
  'Le sauna est prêt': ['The sauna is ready', 'Сауна готова'],
  'Pièce de sauna': ['Sauna room', 'Помещение сауны'],
  'Hors de l’échelle des températures du plan, avec son propre badge.': ['Kept off the plan’s temperature scale, with its own badge.', 'Вне шкалы температур плана, с собственным значком.'],
  'Sauna indisponible': ['Sauna unavailable', 'Сауна недоступна'],
} as const satisfies Messages;
