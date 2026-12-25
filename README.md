# Dərin Qaz

Piksel-fizikalı qazma oyunu. Qazıcını sür, filiz yığ, külçə ərit, sat, gücləndir və daha dərinə en.
Telefonda və kompüterdə brauzerdə işləyir. Reklam yoxdur, internet lazım deyil.

| Ev | Gecə | Emalatxana |
|---|---|---|
| ![Ev](docs/ev.jpg) | ![Gecə](docs/gece.jpg) | ![Emalatxana](docs/emalatxana.jpg) |

| Buzlaq | Maqma | Kristal nüvə |
|---|---|---|
| ![Buzlaq](docs/buzlaq.jpg) | ![Maqma](docs/maqma.jpg) | ![Kristal nüvə](docs/nuve.jpg) |

## Necə oynanır

- **Telefon:** barmağını basıb sürüşdür.
- **Kompüter:** siçanı basılı saxla, qazıcı ona tərəf gedir. WASD və oxlar da işləyir, `Esc` ayarları açır.
- Filiz damarını qır, parçalar özü qazıcıya uçur. Yük dolanda və ya yanacaq azalanda yuxarı qayıt.
- Evdə sat, sobada külçə ərit (4 filiz + 1 kömür), qazıcını gücləndir.
- Kvotanı ödə, dibdəki lay açılsın və növbəti qata en.

## Nə var

- 5 fərqli qat, sonra getdikcə çətinləşən sonsuz Uçurum
- Axan su və lava, tökülən qum; su ilə lava birləşəndə obsidian yaranır
- 10 filiz, 5 külçə, 45 saniyədən bir dəyişən birja qiymətləri
- 9 təkmilləşdirmə; emalatxanadakı sxem hər birinin qazıcının harasını gücləndirdiyini göstərir
- Qazıcının pərləri 5, 10, 15, 20 və 30-cu səviyyədə yenilənir: paslı dəmirdən plazmaya
- Pərlər sərt daşda qızarır, suda buxarlanıb soyuyur
- Yanacaq bitəndə qazıcı yavaş da olsa qazır; ilişəndə "Evə qayıt" var (yükün yarısı itir)
- Soba oyun bağlı olanda da işləyir (ən çox 2 saat)
- Gün dövrü: səhər, gündüz, qürub, gecə. Ayarlarda sevdiyin vaxtda saxlaya bilərsən
- 8 dil: Azərbaycan, ingilis, türk, rus, ispan, alman, fransız, portuqal
- Avtomatik yadda saxlama

## İşə salmaq

`index.html` faylını iki dəfə kliklə. Quraşdırma və yığma addımı yoxdur.

Lokal serverlə (Node.js lazımdır):

```
npm start
```

Sonra `http://localhost:5178` ünvanını aç.

## GitHub Pages

Repo-da **Settings → Pages → Deploy from a branch → main / (root)** seç. Bir neçə dəqiqəyə oyun
`https://<istifadəçi>.github.io/<repo>/` ünvanında açılır və telefona tətbiq kimi quraşdırılır.

## Kod

| Fayl | Nə edir |
|---|---|
| `js/config.js` | Bütün balans: filizlər, qatlar, qiymətlər, təkmilləşdirmələr |
| `js/world.js` | Dünyanın yaradılması, su/lava/qum fizikası, yaddaş formatı |
| `js/game.js` | Qazma, yanacaq, yük, soba, satış, kvota (DOM-suz) |
| `js/render.js` | Görüntü; bütün qrafika kodla çəkilir |
| `js/drill.js` | Qazıcının 6 mərhələsi və üstünə taxılan hissələr |
| `js/audio.js` | Səslər və musiqi, WebAudio ilə yaradılır |
| `js/ui.js`, `js/icons.js` | İnterfeys və piksel ikonlar |
| `js/lang.js`, `js/i18n.js` | 8 dildə yazılar və tərcümə köməkçiləri |
| `tools/make-font.js` | Piksel rəqəm şriftini yaradır (`css/numbers.css`) |
| `tests/` | Məntiq testləri və oyunu özü oynayan balans botu |

```
npm test        # məntiq testləri
npm run bot     # bot 5 qatı keçir və vaxtları yazır
```

## In English

A pixel-physics digging game for phones and desktop browsers. Drag to steer, break ore, smelt, sell, upgrade,
fill the quota and drill down to the next layer. No ads, works offline. Open `index.html` to play;
the language follows your browser and can be changed in the settings (gear icon).

## İlham

Dig Inc. (KAYAC Inc.) tipli qazma oyunlarından ilhamlanıb. Kod, qrafika və səslər sıfırdan yazılıb.
