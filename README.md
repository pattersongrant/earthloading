# Earth Loading

An endless loading screen inspired by [this TikTok](https://www.tiktok.com/t/ZT5hvAfkr/). It shows landscape photos in the classic Wikipedia thumbnail frame, with a short description beneath each photo. Cards crossfade every three seconds when photos are ready.

Open `index.html` in a browser, or serve the project directory with any static web host. There are no build steps or dependencies. A short starter rotation is backed by live Wikipedia category discovery. The site looks for captioned figures depicting everyday scenes, animals, plants, and natural sights. The selection rules favor captions that describe a scene or action and keep the original Wikipedia links. The image icon opens the file’s credits and license.

Live discovery screens category and article titles, captions, image alt text, and filenames for sexual content, nudity, gore, and violence. This is a conservative text filter, not visual moderation: it can miss images with innocuous descriptions and exclude some harmless images.

The site avoids repeating article titles or photo files during the session and remembers the last 500 cards across reloads when local storage is available. When fresh Wikipedia photos are unavailable, it rotates through bundled thumbnails while discovery continues in the background. The bundled photos are resized from these Wikimedia Commons files.

| Photo | Credit | License |
| --- | --- | --- |
| [Classroom](https://commons.wikimedia.org/wiki/File:Classroom2.jpg) | Darklanlan | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| [Clothes line](https://commons.wikimedia.org/wiki/File:Clothes_line.JPG) | Evil Monkey | [CC BY 2.5](https://creativecommons.org/licenses/by/2.5/) |
| [Bus stop on Toppelundintie](https://commons.wikimedia.org/wiki/File:Bus_stop_on_Toppelundintie.jpg) | JIP | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Two red panda cubs](https://commons.wikimedia.org/wiki/File:Two_Red_Panda_Cubs_in_the_Tree_01.jpg) | Ganga Raj Sunuwar, edited by UnpetitproleX | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Japanese macaque at an onsen](https://commons.wikimedia.org/wiki/File:Japanese_Macaque_Onsen_Day_2015.jpg) | azkin | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |

- **Music note** toggles the looping “Coloured Candles” MP3. Music starts on by default. If the browser blocks autoplay, it starts when you interact with the page.
- **Language icon** rotates the language of the loading label.
- **Moon** switches to a black sky with sparse stars, occasional shooting stars, and a spinning Moon.
- **Globe or Moon** stretches when dragged and springs back on release. It also responds to touch and keyboard activation.
