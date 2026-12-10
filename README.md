# GoStore · Компьютер угсрагч (загвар)

Таван бэлэн компьютерээс нэгийг дарахад 3D дээр задарч, процессор, хөргөлт, видео карт, санах ой, диск, кейсийн өнгө, гэрлийн өнгийг сольж үнээ шууд хардаг загвар сайт.

## Ажиллуулах

```powershell
powershell -ExecutionPolicy Bypass -File serve.ps1
```

Дараа нь http://localhost:5173 хаягийг нээнэ. Build алхам байхгүй, Three.js CDN-ээс ачаална.

## Бүтэц

- `js/data.js`: эд анги, сонголт, үнэ, 5 бэлэн угсралт
- `js/parts.js`: эд ангийн 3D дүрс (кодоор бүтээсэн), задрах байрлал
- `js/main.js`: камер, задрах хөдөлгөөн, сонгох цонх, сагс
- `css/style.css`, `index.html`

## Анхаарах

Эд ангийн нэр, үзүүлэлт, үнэ бүгд жишээ. GoStore-ийн бодит жагсаалт, үнээр `js/data.js`-ийг солино. Эд ангийн нийцлийг шалгадаггүй, сагс захиалга илгээдэггүй.

## 3D загварууд (CC BY 4.0, Sketchfab)

- "MotherBoard + Components" — DanielCardonaArt (эх хавтан, санах ой)
- "GeForce RTX 3080 Graphics Card" — samuelsurovic
- "RTX 3070" — DatSketch
- "Cooler Master CPU Cooler" — BlenderFace1
- "AMD 9600x CPU - LOW POLY" — PolyDavid
- SSD / HDD багц — blue-odym

Загваруудыг хэмжээ багасгаж (`models/`), зарим өнгийг сайтын гэрэлтэй уялдуулсан. Кейс, тэжээл, сэнс, шингэн хөргөлт кодоор бүтээгдсэн хэвээр.
