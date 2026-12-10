// Жишээ өгөгдөл. Нэр, үзүүлэлт, үнэ бүгд загварын зориулалттай: бодит жагсаалтаар солино.
export const BASE = { name: 'B650 эх хавтан · 750W тэжээл · ATX кейс · 4 сэнс', price: 329 };

export const CATS = [
  {
    id: 'cpu', name: 'Процессор', options: [
      { name: 'AMD Ryzen 5 7600', spec: '6 цөм · 5.1 GHz', price: 199, label: ['RYZEN 5', '7600'] },
      { name: 'AMD Ryzen 5 9600X', spec: '6 цөм · 5.4 GHz', price: 249, label: ['RYZEN 5', '9600X'] },
      { name: 'AMD Ryzen 7 7800X3D', spec: '8 цөм · 3D V-Cache', price: 399, label: ['RYZEN 7', '7800X3D'] },
      { name: 'AMD Ryzen 7 9800X3D', spec: '8 цөм · 5.2 GHz', price: 479, label: ['RYZEN 7', '9800X3D'] },
      { name: 'AMD Ryzen 9 9950X', spec: '16 цөм · 5.7 GHz', price: 599, label: ['RYZEN 9', '9950X'] },
    ],
  },
  {
    id: 'cooler', name: 'Хөргөлт', options: [
      { name: 'Tower Air 120', spec: 'Агаар · 1 цамхаг', price: 35, type: 'air', towers: 1 },
      { name: 'Tower Air 140', spec: 'Агаар · том цамхаг', price: 69, type: 'air', towers: 1, big: true },
      { name: 'Liquid AIO 240', spec: 'Шингэн · 240 мм', price: 109, type: 'aio', fans: 2 },
      { name: 'Liquid AIO 360', spec: 'Шингэн · 360 мм', price: 159, type: 'aio', fans: 3 },
    ],
  },
  {
    id: 'gpu', name: 'Видео карт', options: [
      { name: 'GeForce RTX 3060 Ti', spec: '8 GB · 1080p', price: 399, model: 'gpu3070', len: 2.42, th: 0.42, fans: 2, tint: '#76b900', label: ['GEFORCE', 'RTX 3060 Ti'] },
      { name: 'GeForce RTX 3070', spec: '8 GB · 1440p', price: 499, model: 'gpu3070', len: 2.42, th: 0.42, fans: 2, tint: '#76b900', label: ['GEFORCE', 'RTX 3070'] },
      { name: 'GeForce RTX 3080', spec: '10 GB · 4K', price: 699, model: 'gpu3080', len: 2.85, th: 0.46, fans: 2, tint: '#76b900', label: ['GEFORCE', 'RTX 3080'] },
      { name: 'GeForce RTX 3080 Ti', spec: '12 GB · 4K', price: 1199, model: 'gpu3080', len: 2.85, th: 0.46, fans: 2, tint: '#76b900', label: ['GEFORCE', 'RTX 3080 Ti'] },
      { name: 'GeForce RTX 3090', spec: '24 GB · 4K+', price: 1499, model: 'gpu3080', len: 3.13, th: 0.6, fans: 2, tint: '#76b900', label: ['GEFORCE', 'RTX 3090'] },
    ],
  },
  {
    id: 'ram', name: 'Санах ой', options: [
      { name: '16 GB DDR5-5600', spec: '2 × 8 GB', price: 55, sticks: 2, rgb: false },
      { name: '32 GB DDR5-6000', spec: '2 × 16 GB', price: 105, sticks: 2, rgb: false },
      { name: '32 GB DDR5-6000 RGB', spec: '2 × 16 GB · гэрэлтэй', price: 125, sticks: 2, rgb: true },
      { name: '64 GB DDR5-6000 RGB', spec: '4 × 16 GB · гэрэлтэй', price: 219, sticks: 4, rgb: true },
    ],
  },
  {
    id: 'storage', name: 'Хатуу диск', options: [
      { name: '500 GB NVMe SSD', spec: 'M.2 · 3500 MB/s', price: 45, label: '500GB', sink: false, hdd: false },
      { name: '1 TB NVMe SSD', spec: 'M.2 · 5000 MB/s', price: 75, label: '1TB', sink: false, hdd: false },
      { name: '2 TB NVMe SSD', spec: 'M.2 · 7000 MB/s · хөргөгчтэй', price: 135, label: '2TB', sink: true, hdd: false },
      { name: '1 TB NVMe + 4 TB HDD', spec: 'M.2 + 3.5" диск', price: 165, label: '1TB', sink: false, hdd: true },
      { name: '4 TB NVMe SSD', spec: 'M.2 · 7000 MB/s · хөргөгчтэй', price: 289, label: '4TB', sink: true, hdd: false },
    ],
  },
  {
    id: 'case', name: 'Кейсийн өнгө', swatch: true, options: [
      { name: 'Хар', spec: 'Шилэн хажуутай', price: 0, color: '#17181c' },
      { name: 'Цагаан', spec: 'Шилэн хажуутай', price: 15, color: '#e8e9ed' },
    ],
  },
  {
    id: 'rgb', name: 'Гэрлийн өнгө', swatch: true, options: [
      { name: 'Цэнхэр', spec: '', price: 0, color: '#19d3ff' },
      { name: 'Ягаан', spec: '', price: 0, color: '#ff2fd6' },
      { name: 'Улаан', spec: '', price: 0, color: '#ff3324' },
      { name: 'Ногоон', spec: '', price: 0, color: '#4dff5e' },
      { name: 'Цагаан', spec: '', price: 0, color: '#ffffff' },
    ],
  },
];

export const BUILDS = [
  { name: 'Старт', tag: 'Сурлага, оффис, хөнгөн тоглоом', pick: { cpu: 0, cooler: 0, gpu: 0, ram: 0, storage: 0, case: 0, rgb: 4 } },
  { name: 'Геймер', tag: '1440p тоглоом', pick: { cpu: 1, cooler: 0, gpu: 1, ram: 1, storage: 1, case: 0, rgb: 2 } },
  { name: 'Стример', tag: 'Тоглоом + шууд дамжуулалт', pick: { cpu: 2, cooler: 2, gpu: 2, ram: 2, storage: 2, case: 1, rgb: 1 } },
  { name: 'Про', tag: '4K тоглоом', pick: { cpu: 3, cooler: 1, gpu: 3, ram: 2, storage: 3, case: 0, rgb: 0 } },
  { name: 'Ультра', tag: 'Дээд зэргийн хүчин чадал', pick: { cpu: 4, cooler: 3, gpu: 4, ram: 3, storage: 4, case: 1, rgb: 3 } },
];

export const catById = Object.fromEntries(CATS.map((c) => [c.id, c]));
export const totalOf = (pick) => BASE.price + CATS.reduce((s, c) => s + c.options[pick[c.id]].price, 0);
export const money = (n) => '$' + n.toLocaleString('en-US');
