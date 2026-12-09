# Earth Loading

An endless loading screen inspired by [this TikTok](https://www.tiktok.com/t/ZT5hvAfkr/). It shows landscape photos in the classic Wikipedia thumbnail frame, with a short description beneath each photo. Cards crossfade every three seconds when photos are ready.

Open `index.html` in a browser, or serve the project directory with any static web host. There are no build steps or dependencies. A short starter rotation is backed by live Wikipedia category discovery. The site looks for captioned figures depicting everyday scenes, animals, plants, and natural sights. The selection rules favor captions that describe a scene or action and keep the original Wikipedia links. The image icon opens the file’s credits and license.

The site avoids repeating article titles or photo files during the session and remembers the last 500 cards across reloads when local storage is available. If no new photos are ready for a while, it can reuse earlier cards while discovery continues. Wikipedia supplies the rotating photos and article captions live. If they take a while to load, the site can start with a bundled thumbnail of [Bus stop on Toppelundintie](https://commons.wikimedia.org/wiki/File:Bus_stop_on_Toppelundintie.jpg) by JIP, licensed [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

- **Music note** toggles the looping “Coloured Candles” MP3. Music starts on by default. If the browser blocks autoplay, it starts when you interact with the page.
- **Language icon** rotates the language of the loading label.
- **Moon** switches to a black sky with sparse stars, occasional shooting stars, and a spinning Moon.
- **Globe or Moon** stretches when dragged and springs back on release. It also responds to touch and keyboard activation.
