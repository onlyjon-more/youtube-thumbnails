# YouTube Thumbnail Saver

A Chrome extension. On a YouTube channel's **Videos**, **Shorts** or **Live** tab, it lists the channel's videos. You tick the ones you want, and it saves their thumbnails in the size and file type you choose, with clear, ordered names.

![The window of YouTube Thumbnail Saver](pictures/window.webp)

<sub>The real window. The video in it is made up.</sub>

## Install

![Four steps: download, open the page, load it, pin it](pictures/install.webp)

1. Click the green **Code** button on this page, then **Download ZIP**. Unpack it in a place where it can stay: Chrome keeps reading the files from there.
2. Type `chrome://extensions` in the address bar and press Enter. Switch on **Developer mode**, at the top right.
3. Click **Load unpacked** and pick the unpacked folder: the one with `manifest.json` in it.
4. Click the puzzle piece beside the address bar, then the pin at the amber picture icon.

It also loads in Microsoft Edge: there the page is `edge://extensions`.

**Update:** download the ZIP again, put the new files in the same place, and press the round arrow of the extension on `chrome://extensions`. **Remove:** press **Remove** there.

## Use

1. Open a channel, for example `youtube.com/@NASA`, and go to its **Videos** tab (or **Shorts**).
2. Click the icon. The videos YouTube has loaded are listed with their thumbnails, newest first.
3. **Load more videos** scrolls the channel page so YouTube adds the next batch. Repeat until it says all are loaded.
4. Tick videos, or use **All** / **None**. You can type in the filter to find titles.
5. Choose the **Size** (1280×720, 640×480 or 480×360) and **File type** (JPG or WebP), then press **Save**.

The files go to `Downloads/YouTube Thumbnails/<channel>/`, named `01 - Video title.jpg`, `02 - …`. The number is the video's position on the channel page, so the files sort the same way. Shorts go into a `Shorts` subfolder and live streams into `Live`, so their numbering stays separate.

Videos uploaded below HD have no 1280×720 thumbnail. For those, the next size down is saved, and the progress line says how many that happened to.

## Settings

<img src="pictures/settings.webp" width="460" alt="The settings of YouTube Thumbnail Saver">

Default size and file type, file name pattern (`{title}` `{channel}` `{id}` `{n}`), folder (`{channel}` allowed), remove #hashtags, and ask where to save.

## If something does not work

| What you see | What to do |
|---|---|
| Chrome says the manifest is missing | Open the folder once more: pick the one with `manifest.json` in it |
| No videos are listed | Go to the **Videos** or **Shorts** tab of the channel, then click the icon |
| It worked before and now it does not | YouTube changed something. Look here for a newer version |

## Please use it fairly

Save only what is yours or what you have permission to save. YouTube has its own rules about downloading, so check them. This extension is not made or approved by YouTube.

## Licence

My own code is MIT, see [LICENSE](LICENSE): use it, change it and share it, and keep the copyright line. The photos seen in the pictures are free ones from Unsplash and Wikimedia Commons and are not part of it.

Made by Jonathan George: [YouTube](https://www.youtube.com/@onlyjon_more), [Instagram](https://www.instagram.com/onlyjon.more/), [LinkedIn](https://www.linkedin.com/in/jonathgeo/). More of my projects: [github.com/onlyjon-more](https://github.com/onlyjon-more)
