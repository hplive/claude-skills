# Android: Jetpack Compose

Some APIs named here arrived in recent Compose releases. Check the project's Compose version (the BOM in the Gradle files) before using them; the notes say what to fall back to.

## Contents

- Shared timing
- Reduce Motion
- State changes
- Lists
- Loading into content
- Press feedback
- Navigation
- Haptics
- Things to avoid

## Shared timing

One file. Everything else refers to it.

```kotlin
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween

object Motion {
    const val QUICK = 150      // taps, toggles, small state changes
    const val STANDARD = 300   // content appearing, expanding, changing place
    const val EMPHASIS = 450   // the one celebratory moment on a screen

    fun <T> quick(): FiniteAnimationSpec<T> = tween(QUICK, easing = FastOutSlowInEasing)
    fun <T> standard(): FiniteAnimationSpec<T> = tween(STANDARD, easing = FastOutSlowInEasing)

    /** For anything the user can reverse half-way. */
    fun <T> bouncy(): FiniteAnimationSpec<T> =
        spring(dampingRatio = Spring.DampingRatioLowBouncy, stiffness = Spring.StiffnessMediumLow)
}
```

## Reduce Motion

Compose animations follow the system animator duration scale, so "Remove animations" in the accessibility settings already shortens them to nothing. What that does not cover is anything on your own timers, infinite transitions, and Lottie. For those, read the setting:

```kotlin
import android.provider.Settings
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalContext

@Composable
fun rememberReduceMotion(): Boolean {
    val resolver = LocalContext.current.contentResolver
    return remember {
        Settings.Global.getFloat(resolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
    }
}
```

Use it to choose a quieter design, not only to skip: a fade where there was a slide, the final frame where there was a loop.

## State changes

`AnimatedVisibility` for things that come and go, `AnimatedContent` for one thing replacing another.

```kotlin
AnimatedVisibility(
    visible = error != null,
    enter = fadeIn(Motion.standard()) + expandVertically(Motion.standard()),
    exit = fadeOut(Motion.quick()) + shrinkVertically(Motion.quick()),
) {
    ErrorBanner(text = error.orEmpty())
}

AnimatedContent(
    targetState = uiState,
    transitionSpec = { fadeIn(Motion.standard()) togetherWith fadeOut(Motion.quick()) },
    label = "screen state",
) { state ->
    when (state) {
        is UiState.Loading -> LoadingView()
        is UiState.Content -> ContentView(state.items)
        is UiState.Failed -> ErrorView(state.message)
    }
}
```

For a single property, `animate*AsState`:

```kotlin
val scale by animateFloatAsState(if (selected) 1.05f else 1f, Motion.quick(), label = "selected scale")
```

`Modifier.animateContentSize(Motion.standard())` smooths a container whose content changes height, such as an expanding card.

## Lists

Stable keys plus the item modifier animate insertions, removals and reordering.

```kotlin
LazyColumn {
    items(items, key = { it.id }) { item ->
        Row(Modifier.animateItem()) { ItemRow(item) }
    }
}
```

`animateItem()` is in Compose 1.7 and later. On older versions use `Modifier.animateItemPlacement()`, which animates moves only. Without `key`, neither works.

## Loading into content

Model the screen as one state and let `AnimatedContent` or `Crossfade` change it, as above. A spinner replaced by content in one frame is the flattest moment in most apps.

Show the destination at once and let data arrive into it. Do not hold the previous screen until the request returns.

## Press feedback

Material components already ripple. For custom surfaces, scale on press without recomposing on every frame:

```kotlin
val interaction = remember { MutableInteractionSource() }
val pressed by interaction.collectIsPressedAsState()
val scale by animateFloatAsState(if (pressed) 0.97f else 1f, Motion.quick(), label = "press")

Box(
    Modifier
        .graphicsLayer { scaleX = scale; scaleY = scale }
        .clickable(interactionSource = interaction, indication = ripple(), onClick = onClick)
) { content() }
```

Reading the animated value inside the `graphicsLayer` lambda keeps the work in the draw phase.

## Navigation

Set transitions once on the `NavHost`, so every screen moves the same way.

```kotlin
NavHost(
    navController, startDestination = Home,
    enterTransition = { fadeIn(Motion.standard()) + slideIntoContainer(SlideDirection.Start, Motion.standard()) },
    exitTransition = { fadeOut(Motion.quick()) },
    popEnterTransition = { fadeIn(Motion.standard()) },
    popExitTransition = { fadeOut(Motion.quick()) + slideOutOfContainer(SlideDirection.End, Motion.standard()) },
) { /* destinations */ }
```

A shared element, where one thing visibly becomes the next screen, uses `SharedTransitionLayout` with `Modifier.sharedElement(...)` (Compose 1.7 and later). Use it for a card opening into its detail and little else.

Support predictive back if the app targets a recent Android version; a transition that fights the system back gesture feels broken.

## Haptics

The View constants are the dependable route. They need no permission and they respect the user's touch feedback setting.

```kotlin
import android.os.Build
import android.view.HapticFeedbackConstants
import android.view.View

object Haptics {
    fun success(view: View) = view.perform(
        if (Build.VERSION.SDK_INT >= 30) HapticFeedbackConstants.CONFIRM else HapticFeedbackConstants.CONTEXT_CLICK)

    fun error(view: View) = view.perform(
        if (Build.VERSION.SDK_INT >= 30) HapticFeedbackConstants.REJECT else HapticFeedbackConstants.LONG_PRESS)

    fun selection(view: View) = view.perform(
        if (Build.VERSION.SDK_INT >= 34) HapticFeedbackConstants.SEGMENT_TICK else HapticFeedbackConstants.CLOCK_TICK)

    fun toggle(view: View, on: Boolean) = view.perform(
        when {
            Build.VERSION.SDK_INT >= 34 && on -> HapticFeedbackConstants.TOGGLE_ON
            Build.VERSION.SDK_INT >= 34 -> HapticFeedbackConstants.TOGGLE_OFF
            else -> HapticFeedbackConstants.CLOCK_TICK
        })

    private fun View.perform(constant: Int) { performHapticFeedback(constant) }
}
```

In a composable:

```kotlin
val view = LocalView.current
LaunchedEffect(saveResult) {
    when (saveResult) {
        is Result.Saved -> Haptics.success(view)
        is Result.Failed -> Haptics.error(view)
        else -> Unit
    }
}
```

Tying the haptic to the result, in an effect keyed on it, makes it mark the outcome and not the tap.

Which one:

| What happened | Constant |
| --- | --- |
| The main action finished well | `CONFIRM` (API 30) |
| It failed or was refused | `REJECT` (API 30) |
| A switch changed | `TOGGLE_ON`, `TOGGLE_OFF` (API 34) |
| A selection moved between discrete options, a slider crossed a step | `SEGMENT_TICK` (API 34), else `CLOCK_TICK` |
| A drag started, a threshold was crossed | `DRAG_START`, `GESTURE_THRESHOLD_ACTIVATE` (API 34) |
| A long press was recognised | `LONG_PRESS` |

Two differences from iOS worth knowing. Compose's `Switch`, `Checkbox` and `Slider` do not tap back by themselves, so a toggle is a fair place to add one. And haptic hardware varies a great deal between Android phones: what is crisp on one is a rattle on another, so keep to the light, short constants and avoid custom `VibrationEffect` patterns unless the user asks for them.

`LocalHapticFeedback` works too, but older Compose versions expose only two types (long press and text handle move).

## Things to avoid

- `delay(...)` in a coroutine so that an animation can finish before navigating. Navigate at once and let the transition carry it.
- Reading an animated value in composition when it only affects drawing. Use the lambda forms: `Modifier.graphicsLayer { }`, `Modifier.offset { }`.
- `rememberInfiniteTransition` on screen with nothing happening. Loops are for waiting.
- Lists without `key`. Nothing can animate, and scroll position jumps on change.
- Custom vibration patterns through `Vibrator`. They need a permission, ignore the touch feedback setting on some devices, and feel different on every phone.
