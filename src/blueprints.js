/* Láminas técnicas (blueprint) de cada dispositivo. Son HTML con estilos en línea,
   exportadas desde el diseño "CareSense · Sensores (blueprint)". Se cargan como texto. */
import hub from './blueprints/hub.html?raw';
import fridgeSensor from './blueprints/fridgeSensor.html?raw';
import bathSensor from './blueprints/bathSensor.html?raw';
import motionSensor from './blueprints/motionSensor.html?raw';
import tempSensor from './blueprints/tempSensor.html?raw';
import pills from './blueprints/pills.html?raw';

export const blueprints = {
  hub: { html: hub, label: 'Lámina 01 · Hub central' },
  fridgeSensor: { html: fridgeSensor, label: 'Lámina 02 · Sensor de refrigerador' },
  bathSensor: { html: bathSensor, label: 'Lámina 03 · Sensor de puerta' },
  motionSensor: { html: motionSensor, label: 'Lámina 04 · Sensor de movimiento' },
  tempSensor: { html: tempSensor, label: 'Lámina 05 · Sensor de cocina' },
  pills: { html: pills, label: 'Lámina 06 · Pastillero inteligente' },
};
