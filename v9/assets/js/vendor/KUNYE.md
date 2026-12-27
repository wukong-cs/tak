# vendor

| Dosya | Ne | Lisans |
|---|---|---|
| ts-fsrs-6.0.1.mjs | [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) 6.0.1 ve tek bağımlılığı srs-kit 1.0.1, tek ES modülü | MIT (ts-fsrs-LICENSE.txt), BSD-3-Clause (srs-kit-LICENSE.txt) |

- npm özetleri doğrulandı. ts-fsrs: `sha512-0p24HPUDf1THvanl/pyq2p0jfst111BKl9lB9p7NiByHhwkEPtNOkBUd6YV2jxiucI8cD/X9DnrQs1PbcrOFmQ==` · srs-kit: `sha512-3lByXcLQjnsfoovEQabKLrGQVmjEDjbJMF7f8/d8Zeak/kqCSLtPBKrmYdT8ZxDTqBIZ37lYBbKRcStse57a5Q==`
- Derleme sitenin dışında, bir kez yapıldı: `export { DefaultScheduler, Rating, State } from 'ts-fsrs'` girişi, esbuild-wasm 0.28.2, `--bundle --format=esm --platform=browser --target=es2022`. Site derlemesiz kalır.
- Dosyanın SHA-256 özeti: `61307986198e0cf0fccd3587649cdd9e4543fc9eb6b23e534cf3ccf55338a130`
- Tarayıcı dosyayı aynı siteden yükler, dış ağ istemez. Yüklenmezse `tekrar-plan.js` 1-3-7-21'e döner.
