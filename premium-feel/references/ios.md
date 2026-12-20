# iOS: SwiftUI

Written for iOS 17 and later, where most of the good APIs live. Notes mark what needs iOS 18 and what to use on older targets. Check the project's deployment target before choosing.

## Contents

- Shared timing
- Reduce Motion
- State changes
- Lists
- Loading into content
- Numbers and symbols
- Press feedback
- Navigation
- Haptics
- Things to avoid

## Shared timing

One file. Everything else refers to it.

```swift
import SwiftUI

enum Motion {
    /// Taps, toggles, small state changes. Reads as instant.
    static let quick = Animation.snappy(duration: 0.2)
    /// Content appearing, expanding, changing place.
    static let standard = Animation.smooth(duration: 0.3)
    /// The one celebratory moment on a screen.
    static let emphasis = Animation.bouncy(duration: 0.45)
}
```

`.snappy`, `.smooth` and `.bouncy` are springs, so they stay interruptible. On iOS 16 use `.spring(response:dampingFraction:)` with the same three roles.

## Reduce Motion

Put the switch in one modifier so no call site can forget it. With Reduce Motion on, the change still happens and still fades; it just does not travel or bounce.

```swift
struct MotionModifier<V: Equatable>: ViewModifier {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let animation: Animation
    let value: V

    func body(content: Content) -> some View {
        content.animation(reduceMotion ? .easeInOut(duration: 0.15) : animation, value: value)
    }
}

extension View {
    /// Animates changes of `value`, honouring Reduce Motion.
    func motion<V: Equatable>(_ animation: Animation = Motion.standard, value: V) -> some View {
        modifier(MotionModifier(animation: animation, value: value))
    }
}
```

For transitions, swap the travelling one for a fade:

```swift
@Environment(\.accessibilityReduceMotion) private var reduceMotion

var rowTransition: AnyTransition {
    reduceMotion ? .opacity : .move(edge: .bottom).combined(with: .opacity)
}
```

On iOS 17 and later, a custom `Transition` keeps the switch out of every call site. The call site writes `.transition(.notice)` and never mentions Reduce Motion:

```swift
/// Moves a view while it is entering or leaving. Under Reduce Motion it only fades.
private struct TravelModifier: ViewModifier {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let active: Bool
    let offsetY: CGFloat

    func body(content: Content) -> some View {
        content
            .opacity(active ? 0 : 1)
            .offset(y: active && !reduceMotion ? offsetY : 0)
    }
}

/// A line that comes and goes (an error, a notice): fades and drops into place.
struct NoticeTransition: Transition {
    func body(content: Content, phase: TransitionPhase) -> some View {
        content.modifier(TravelModifier(active: !phase.isIdentity, offsetY: -8))
    }
}

extension Transition where Self == NoticeTransition {
    static var notice: NoticeTransition { NoticeTransition() }
}
```

When an animation is started imperatively:

```swift
withAnimation(reduceMotion ? .easeInOut(duration: 0.15) : Motion.standard) {
    isExpanded.toggle()
}
```

Changing the curve is not enough when the view itself scales, slides or rotates: with a gentler curve it still travels. Neutralise the transform and keep the fade:

```swift
Image(systemName: "checkmark.circle.fill")
    .scaleEffect(shown || reduceMotion ? 1 : 0.6)   // no growth under Reduce Motion
    .opacity(shown ? 1 : 0)                          // the fade stays
    .motion(Motion.emphasis, value: shown)
```

## State changes

Conditional content needs two things: a transition on the view that comes and goes, and an animation tied to the value that decides it.

```swift
VStack {
    header
    if let message = errorMessage {
        ErrorBanner(text: message)
            .transition(rowTransition)
    }
}
.motion(value: errorMessage)
```

Always pass `value:`. The form without it, `.animation(.default)`, is deprecated and animates every change in the view, including ones you did not mean.

## Lists

Give rows stable identity and wrap the mutation, and SwiftUI animates insertions, removals and moves.

```swift
ForEach(items) { item in          // Identifiable, not indices
    Row(item: item)
}
.onDelete { offsets in
    withAnimation(Motion.standard) { items.remove(atOffsets: offsets) }
}
```

`ForEach(items.indices, id: \.self)` breaks this: rows have no identity, so deletions redraw instead of animating.

## Loading into content

A hard swap from spinner to content is the most common flat moment. Two better shapes:

```swift
// Crossfade
ZStack {
    if isLoading {
        ProgressView().transition(.opacity)
    } else {
        ContentList(items: items).transition(.opacity)
    }
}
.motion(value: isLoading)

// Skeleton: the layout is already there, the content fades in
ContentList(items: isLoading ? .placeholder : items)
    .redacted(reason: isLoading ? .placeholder : [])
    .motion(value: isLoading)
```

Start showing the destination at once and let data arrive into it. Do not hold the user on the previous screen until the request returns.

## Numbers and symbols

Often all a moment needs, and no asset to ship.

```swift
Text(total, format: .currency(code: "EUR"))
    .contentTransition(.numericText(value: total))
    .motion(Motion.quick, value: total)

Image(systemName: isSaved ? "bookmark.fill" : "bookmark")
    .contentTransition(.symbolEffect(.replace))

Image(systemName: "checkmark.circle.fill")
    .symbolEffect(.bounce, value: completedCount)
```

A drawn checkmark for a success state, with no library:

```swift
Circle()
    .trim(from: 0, to: done ? 1 : 0)
    .stroke(.green, style: StrokeStyle(lineWidth: 4, lineCap: .round))
    .rotationEffect(.degrees(-90))
    .motion(Motion.emphasis, value: done)
```

Try these before reaching for Lottie.

## Press feedback

A button that responds while the finger is still down feels connected.

```swift
struct PressableStyle: ButtonStyle {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed && !reduceMotion ? 0.97 : 1)
            .opacity(configuration.isPressed ? 0.9 : 1)
            .animation(Motion.quick, value: configuration.isPressed)
    }
}
```

Apply it to buttons the app draws itself: a label with its own background, a card that acts as a button. A plain `Button("Add")` with the default style, and anything using `.bordered` or `.borderedProminent`, is system-styled and already responds to the press. Leave those alone.

## Navigation

Use the system push and sheet transitions. People know them and they are interruptible. Add a shared element only where one thing on screen visibly becomes the next screen, such as a card opening into its detail.

iOS 18 and later:

```swift
@Namespace private var namespace

NavigationLink(value: item) {
    Card(item: item)
        .matchedTransitionSource(id: item.id, in: namespace)
}
.navigationDestination(for: Item.self) { item in
    Detail(item: item)
        .navigationTransition(.zoom(sourceID: item.id, in: namespace))
}
```

Within one screen, `matchedGeometryEffect(id:in:)` moves an element between two layouts. Both views must exist in the same hierarchy for the moment of the change.

## Haptics

One helper named by meaning. On iOS 17 and later, prefer the declarative modifier: it fires when a value changes, which ties the haptic to the outcome and not to the tap.

```swift
// The outcome drives the haptic
.sensoryFeedback(.success, trigger: savedCount)
.sensoryFeedback(.selection, trigger: selectedTab)

// Only on some changes
.sensoryFeedback(trigger: status) { _, new in
    switch new {
    case .failed: .error
    case .done: .success
    default: nil
    }
}
```

A trigger fires when its value changes, so choose a value that changes every time the outcome happens. A `Bool` that stays `true`, or an error message that repeats word for word, fires once and then never again. Count the outcomes instead:

```swift
@State private var saveCount = 0        // saveCount += 1 each time a save succeeds
@State private var failureCount = 0     // failureCount += 1 each time one fails

.sensoryFeedback(.success, trigger: saveCount)
.sensoryFeedback(.error, trigger: failureCount)
```

For a success screen or sheet, attach the modifier to the view that presents it, keyed on that same count. The haptic then lands as the screen appears, and does not depend on anything inside it.

For code that runs outside a view, or on iOS 16:

```swift
import UIKit

@MainActor
enum Haptics {
    static func success() { UINotificationFeedbackGenerator().notificationOccurred(.success) }
    static func warning() { UINotificationFeedbackGenerator().notificationOccurred(.warning) }
    static func error() { UINotificationFeedbackGenerator().notificationOccurred(.error) }
    static func selection() { UISelectionFeedbackGenerator().selectionChanged() }
    static func tap() { UIImpactFeedbackGenerator(style: .light).impactOccurred() }
}
```

Which one:

| What happened | Feedback |
| --- | --- |
| The main action finished well | `.success` |
| It failed or was refused | `.error` |
| Something needs attention but did not fail | `.warning` |
| A selection moved between discrete options | `.selection` |
| A value went up or down in steps | `.increase`, `.decrease` |
| Two things snapped together, a drag crossed a threshold | `.impact(weight: .light)` or `.alignment` |
| A long-running thing started or stopped | `.start`, `.stop` |

Already handled by the system, so do not add your own: `Toggle`, wheel `Picker`, `.refreshable`, context menus, `Stepper`, the keyboard.

There is no haptic engine in the simulator or on iPad. The calls do nothing there. Confirm they are reached, and ask for a test on a phone.

## Things to avoid

- `Task.sleep` or `asyncAfter` to let an animation finish before doing the next thing. Use the animation's completion (`withAnimation(_:completionCriteria:_:completion:)`, iOS 17) or restructure so nothing waits.
- Animating a whole `List` or `ScrollView` with one `.animation` modifier on the container. Scope it to the value that changed.
- A looping animation on screen with nothing happening. Loops are for waiting.
- `.animation(nil)` to silence something. Find what is animating it and scope that.
- Blur, shadow radius or mask animation on many rows at once.
