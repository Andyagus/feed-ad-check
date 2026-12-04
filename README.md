# Feed Ad Check

A Chrome extension that checks sponsored posts as you scroll Facebook and Instagram on desktop. Expand **Ad check** on a post to see which visible links and wording triggered the result. You can also paste an ad or link into the toolbar popup.

## Install

1. Download **feed-ad-check.zip** from the [latest GitHub release](https://github.com/Andyagus/feed-ad-check/releases/latest/download/feed-ad-check.zip) and extract it.
2. Open `chrome://extensions` in Chrome and enable **Developer mode**.
3. Choose **Load unpacked** and select the extracted folder containing `manifest.json`. Refresh open Facebook and Instagram tabs.

For an update, replace the extracted files with the latest release, click **Reload** on the extension card, and refresh the feed. To install from source, load the repository’s `extension` folder directly.

## Reading a result

| Label | Evidence |
| --- | --- |
| Domain listed in an FCA warning | A visible link matches a hostname in the bundled snapshot. Open the linked UK Financial Conduct Authority notice to read its findings. |
| Possible scam | The ad contains a phrase or combination associated with a scam, such as a fee to claim a prize or guaranteed investment gains. Expand the label for the reason. |
| No warning signs found | A link was available and the checks returned no matches. The offer may still be fraudulent. |
| Limited evidence | No external web address was available and the text checks found no warning signs. |

The snapshot covers selected recent UK warnings with an unambiguous website field. It includes a source URL for every hostname. The checker compares exact hosts after normalizing case, a trailing dot, and a leading www. It can read a destination embedded in a Meta link wrapper. Redirect chains, image text, deepfakes, advertiser identity, and the final page a visitor receives are outside its checks.

Automatic detection depends on Facebook and Instagram exposing a sponsored marker in the desktop feed. Layout changes, an unfamiliar language, and ads that send viewers into private messages can leave ads unchecked. An unlabelled post has no verdict. Text rules target English copy. Use the toolbar checker when a post is missed.

## Privacy and setup

All checks run locally. The extension makes zero network requests, stores no feed history, and requires no account or API key. Following an evidence link opens the FCA website. Chrome grants content-script access on the Facebook and Instagram hosts listed in the manifest.

The extension uses plain JavaScript and Manifest V3. Feed discovery lives in `extension/feed.js`. The popup and feed both use `extension/checker.js`. No build step or runtime dependencies.

## Development

Use Node.js 22 or later, then run:

```sh
npm ci
npx playwright install chromium
npm test
```

The tests load the actual extension in Chromium, serve local fixtures at the supported origins, and exercise dynamic feeds, Meta link wrappers, changing destinations, organic posts, and the toolbar checker. The fixtures do not measure accuracy on live accounts.

To refresh the bundled data, run `python3 scripts/refresh-warnings.py` with curl installed. Review every changed hostname and source, especially shared hosting domains, before releasing. The script reads the suspect firm's website field from recent FCA notices and omits ambiguous entries. A new release replaces the previous snapshot. The [complete FCA warning list](https://www.fca.org.uk/consumers/warning-list-unauthorised-firms) can contain additional or newer notices.

Code is available under the [MIT License](LICENSE). FCA notices are linked to their original publisher. This is an independent project.
