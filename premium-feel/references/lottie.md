# Lottie

A Lottie file is a vector animation exported from a design tool as JSON (or as `.lottie`, a zipped and smaller form). A player library draws it natively. It is how a designer's animation reaches an app without anyone rebuilding it in code.

## First, is it the right tool?

Try the platform first. It costs no dependency, follows dark mode and Dynamic Type, and never looks pasted in.

| Need | Before Lottie, try |
| --- | --- |
| A spinner or progress | `ProgressView`, `CircularProgressIndicator` |
| An icon that reacts | SF Symbols `symbolEffect` on iOS, an animated vector or `animate*AsState` on Android |
| A checkmark on success | A trimmed path or an SF Symbol with `.bounce` (see `ios.md`), `AnimatedVisibility` with a scale on Android |
| A number changing | `contentTransition(.numericText())`, `AnimatedContent` |

Use Lottie when the moment is rare and deserves a drawn animation: the success screen after the app's main action, a long wait, an empty state, onboarding. One or two per app is normal. Ten is a sign it has become decoration.

## Getting the file

- **The user gives a link or a file.** If it is a link to a public library such as LottieFiles, ask before downloading anything, and download only the animation file (`.json` or `.lottie`). Never run scripts from an asset pack.
- **Read the licence on the asset's page** before using it in a shipped app. Free files on public libraries are published under each site's own licence, and some assets carry different terms from the rest. If the page does not make the terms clear, say so and let the user decide.
- **Record the source.** Add a line to the project's credits file, or create one: the animation's name, its page, its author and the licence shown there, with the date. This is the difference between an app that can answer a rights question and one that cannot.

## Check it

```bash
python3 <skill>/scripts/lottie_check.py path/to/animation.json
```

| The checker says | What it means | What to do |
| --- | --- | --- |
| FIX: raster images embedded | The "animation" is a bitmap in a JSON wrapper: heavy, blurry when scaled | Ask for a vector export, or choose another |
| FIX: external images referenced | It will render blank without the image files beside it | Ship the images in the right folder, or choose another |
| FIX: expressions | After Effects code the native players do not run | Ask for expressions baked into keyframes |
| CHECK: text layers | Needs the font bundled, or renders in a fallback | Convert text to shapes, or bundle the font |
| CHECK: heavy (over about 150 KB) | Large for something shown for a second | Optimise, or use the `.lottie` form |
| CHECK: masks and mattes | The usual cause of dropped frames | Test on an older phone |
| CHECK: long one-shot | More than four seconds on a success screen keeps the user waiting | Trim it, or play a segment |

Also look at it. Does it match the app's colours and line weight? A cartoon confetti burst in a restrained banking app reads as someone else's design.

## Where it goes

- **iOS:** add the file to the app target (a `Resources` or `Animations` group) and confirm it is in Copy Bundle Resources.
- **Android:** `app/src/main/res/raw/`, with a lowercase name using underscores (`success_check.json`).

Adding the player library is a dependency, and that is the user's call. Say what you would add and why before touching the package manifest:

- iOS: the `lottie-spm` Swift package from Airbnb.
- Android: `com.airbnb.android:lottie-compose`.

Use the current release of each, and check the API names against the version that gets installed; they have changed between major versions.

## Playing it

Play once for a result, loop only while waiting, and stop when the screen goes away.

**SwiftUI** (lottie-ios 4.4 or later):

```swift
import Lottie
import SwiftUI

struct SuccessAnimation: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        LottieView(animation: .named("success_check"))
            .playbackMode(reduceMotion
                ? .paused(at: .progress(1))
                : .playing(.fromProgress(0, toProgress: 1, loopMode: .playOnce)))
            .frame(width: 160, height: 160)
            .accessibilityHidden(true)
    }
}
```

**Compose:**

```kotlin
@Composable
fun SuccessAnimation(modifier: Modifier = Modifier) {
    val reduceMotion = rememberReduceMotion()
    val composition by rememberLottieComposition(LottieCompositionSpec.RawRes(R.raw.success_check))
    val progress by animateLottieCompositionAsState(composition, iterations = 1)

    LottieAnimation(
        composition = composition,
        progress = { if (reduceMotion) 1f else progress },
        modifier = modifier.size(160.dp),
    )
}
```

With Reduce Motion on, show the final frame. The user still sees the checkmark; it just does not perform.

## Around the animation

- **Pair it with the result, not with the tap.** Start it when the action has succeeded. Fire the success haptic at the same moment.
- **Do not make the user watch it.** The screen stays usable while it plays. If the next step is automatic, move on when the work is done, not when the animation ends.
- **Hide it from assistive technology** and say the result in text. An animation is not a status message.
- **Size it in points or dp**, never at the file's pixel size.
- **Dark mode:** a file with fixed colours can vanish on a dark background. Check both appearances. Both players can override colours by layer path if a file almost fits.
- **One at a time.** Two Lotties on one screen compete, and each costs frames.
