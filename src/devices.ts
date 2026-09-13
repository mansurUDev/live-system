/**
 * Устройства, на которых велась разработка «Системы жизни».
 *
 * Статичные данные, а не часть документа: окно с ними открывается и до входа,
 * когда никакого документа ещё нет. Только характеристики модели — серийных
 * номеров и прочих идентификаторов конкретного экземпляра здесь быть не должно,
 * страница видна любому, кто откроет сайт.
 */

export interface DeviceSpec {
  label: string
  value: string
}

export interface DevDevice {
  id: string
  name: string
  /** ноутбук, настольный ПК, телефон */
  kind: string
  /** конфигурация одной строкой: чип, память, накопитель, год */
  config: string
  specs: DeviceSpec[]
}

export const DEV_DEVICES: DevDevice[] = [
  {
    id: 'macbook-pro-14-m4',
    name: 'MacBook Pro 14″',
    kind: 'ноутбук',
    config: 'M4 · 16 ГБ · 512 ГБ · 2024',
    specs: [
      { label: 'Процессор', value: 'Apple M4, 10 ядер: 4 производительных и 6 энергоэффективных' },
      { label: 'Графика', value: '10 ядер GPU, Metal 4' },
      { label: 'Нейроядро', value: 'Neural Engine, 16 ядер' },
      { label: 'Память', value: '16 ГБ единой памяти' },
      { label: 'Накопитель', value: 'SSD 512 ГБ' },
      { label: 'Экран', value: '14,2″ Liquid Retina XDR, 3024 × 1964, 254 ppi, до 1600 нит в HDR' },
      { label: 'Порты', value: '3 × Thunderbolt 4 (USB-C), HDMI 2.1, слот SDXC, MagSafe 3, разъём 3,5 мм' },
      { label: 'Связь', value: 'Wi-Fi 6E, Bluetooth 5.3' },
      { label: 'Система', value: 'macOS 26.6' },
      { label: 'Цвет', value: 'космический чёрный' },
      { label: 'Модель', value: 'Mac16,1 · MW2U3LL/A' },
    ],
  },
  {
    id: 'desktop-i5-14400f',
    name: 'Настольный ПК',
    kind: 'сборка',
    config: 'i5-14400F · RTX 4060 · 32 ГБ · 1,5 ТБ',
    specs: [
      { label: 'Процессор', value: 'Intel Core i5-14400F, 10 ядер: 6 производительных и 4 энергоэффективных, 16 потоков, до 4,7 ГГц' },
      { label: 'Видеокарта', value: 'NVIDIA GeForce RTX 4060, 8 ГБ' },
      { label: 'Память', value: '32 ГБ DDR5: 2 × 16 ГБ TeamGroup, 4800 МГц' },
      { label: 'Накопители', value: 'Lexar NM620 1 ТБ и 512 ГБ, NVMe PCIe 3.0 ×4' },
      { label: 'Плата', value: 'ASUS PRIME Z790-P WIFI' },
      { label: 'Монитор', value: '4K, 3840 × 2160, 60 Гц' },
      { label: 'Связь', value: 'Wi-Fi 6, Bluetooth 5.2, Ethernet 2,5 Гбит/с' },
      { label: 'Система', value: 'Windows 11 Pro 25H2' },
    ],
  },
]

/**
 * Событие, которым любая кнопка открывает окно устройств. Через событие по той
 * же причине, что и «Установить приложение»: кнопки живут и на приветственном
 * экране, и в настройках вошедшего — это разные ветки дерева.
 */
export const DEVICES_EVENT = 'sz:devices'

export function askDevices(): void {
  window.dispatchEvent(new Event(DEVICES_EVENT))
}
