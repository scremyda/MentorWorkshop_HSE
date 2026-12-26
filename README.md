# LUCID DRIFT · Бесконечный город

**[Играть в браузере](https://scremyda.github.io/MentorWorkshop_HSE/)** · [Техкарта в PDF](output/pdf/LUCID-Drift.pdf) · [Техкарта в Markdown](LUCID-Drift.md) · [Скачать ZIP](https://github.com/scremyda/MentorWorkshop_HSE/archive/refs/heads/main.zip)

![Полёт над водой в мире 30713](drift/flight.jpg)

Веди аппарат над затопленным городом или доверь маршрут автопилоту. Световые ворота дают ускорение. По мере движения появляются новые районы, а при возвращении город восстанавливается по коду мира.

Игра открывается на телефоне или компьютере в браузере с WebGL 2. [Мир 30713](https://scremyda.github.io/MentorWorkshop_HSE/?world=30713) показан на скриншоте. Для запуска без интернета на компьютере распакуй архив и открой **LUCID-Drift.html**.

## На телефоне

[<img src="drift/play.png" width="148" alt="Открыть игру по QR-коду">](https://scremyda.github.io/MentorWorkshop_HSE/)

Удерживай **Газ** или **Турбо** справа и рули джойстиком слева. Потяни его вниз для заднего хода. Чтобы осмотреться, проведи пальцем по городу. Автопилот берёт управление на себя до следующего касания руля или педали. Играть можно в любой ориентации.

![Управление на телефоне](drift/mobile.jpg)

В ангаре по кнопке паузы можно выбрать графику. В режиме «Авто» игра на телефоне подбирает качество по частоте кадров. Доступны также «Эконом», «Баланс» и «Ультра». Выбор сохраняется в этом браузере.

## На компьютере

| Действие | Управление |
| --- | --- |
| Перейти на ручное управление и двигаться | WASD или стрелки |
| Ускориться или затормозить | Shift или пробел |
| Осмотреться | Перемещение мыши с зажатой левой кнопкой |
| Автопилот | G |
| Интерфейс и звук | H и M |
| Пауза, возврат на старт и смена мира | Esc |

## Ворота и награды

Каждые пройденные ворота дают импульс. Если между проходами проходит не больше 4,5 секунды, растёт серия. На третьих воротах можно разогнаться до 338 км/ч. Пять достижений открывают новые цвета реактивного следа. Рекорды и награды хранятся локально в браузере.

## Сборка и проверка DRIFT

Используются Node.js 24, pnpm 11 и Google Chrome. Тест с флагом --live проверяет опубликованную игру. Остальные команды работают с локальной сборкой.

~~~sh
pnpm install --frozen-lockfile
node --test drift/*.test.mjs
node drift/build.mjs
node drift/check.cjs 30713
node drift/flight-check.cjs
node drift/flash-check.cjs
node drift/visual-check.cjs
node drift/render-check.cjs
node drift/touch-check.cjs
node drift/check.cjs 30713 --live
node drift/touch-check.cjs --live
~~~

В каталоге **drift** находятся генератор, сцена, шейдеры, управление и тесты. Панорама и синтез звуков находятся в **src**. Для публикации на GitHub Pages сборку **LUCID-Drift.html** сохраняют как **index.html** в корне ветки **gh-pages**.

---

**LUCID Classic**　·　[**Играть в браузере**](https://scremyda.github.io/MentorWorkshop_HSE/classic/)　·　[Техкарта в PDF](https://github.com/scremyda/MentorWorkshop_HSE/blob/main/output/pdf/LUCID.pdf)　·　[Версия в Markdown](https://github.com/scremyda/MentorWorkshop_HSE/blob/main/LUCID.md)　·　[Скачать ZIP](https://github.com/scremyda/MentorWorkshop_HSE/archive/refs/heads/main.zip)
