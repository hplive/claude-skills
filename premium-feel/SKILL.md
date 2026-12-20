---
name: premium-feel
description: Give a native iOS (SwiftUI) or Android (Jetpack Compose) app the feel of a finished product - motion on state changes and screen transitions, haptics tied to what just happened, and a Lottie animation for the few moments that deserve one. Use when the user says the app feels flat, cheap, static or unfinished, asks to make it feel premium, polished, smooth or "like a real app", asks for animations, transitions, haptics, vibration feedback, micro-interactions, a nicer loading or success screen, or hands over a Lottie or LottieFiles link. Scans the project first to find where it matters, proposes a short list, then applies it with shared timing, Reduce Motion support and no added delay.
---

# Premium feel

An app feels expensive when it answers. You tap and something moves the right amount, in the right direction, at the moment your thumb expects it. Three things carry most of that: motion when state changes, a haptic when something happens, and the occasional drawn animation where the platform has nothing to offer. This skill adds them where they pay and keeps them out of everywhere else.

The second half of that sentence is the hard part. An app where everything bounces and buzzes feels cheaper than one where nothing does. Restraint and consistency are what people read as quality.

## The pass

**1. Map the app.** Run the scanner on the project. It lists where users act, where the app waits, and what the code already does about it.

```bash
python3 <skill>/scripts/feel_scan.py path/to/project          # add --json for the data
```

It reads source with regular expressions, so treat the output as a map of where to look. Then read the files it points at.

**2. Pick the moments.** Choose at most seven for one pass, ranked by how often they happen and how much they mean:

| Moment | Usually wants |
| --- | --- |
| The main action succeeds (saved, sent, paid, done) | A clear visual confirmation and a success haptic. The one place a Lottie can earn its keep. |
| Loading turns into content | A crossfade or skeleton, never a hard swap |
| Content appears, disappears or reorders (lists, expanding rows, errors) | Insert, remove and move animations |
| Moving between the main screens | The platform's navigation transition, plus a shared element when one thing visibly becomes the next screen |
| A toggle, selection or stepped value changes | A quick state animation and a light haptic |
| Something fails or is refused | An error haptic and a message that animates in, once |
| A destructive action completes | The item animating away, so the user sees what was removed |

On a project with work in progress, prefer screens nobody is changing right now, and do the pass on its own branch. A polish pass that collides with feature work gets thrown away at the merge. Recent history shows which files are hot: `git log --since="3 days ago" --name-only`.

**3. Propose before changing.** Show a short table in your reply: the moment, what happens now, what you would add, and what it touches. Then do it. If the user asked you to just go ahead, skip the wait but still show the table, so they can see what changed and why.

**4. Build the shared pieces first.** One place for timing and one for haptics, then use them everywhere:

- A `Motion` file with three or four named durations and curves.
- A haptics helper named after meaning (`success`, `selection`, `warning`), not after hardware.
- A Reduce Motion switch that every animation passes through.

Details and code: `references/ios.md` for SwiftUI, `references/android.md` for Compose. Read the one for the platform in front of you before writing code.

**5. Apply, then check.** Build. If a full build is not possible (no machine for that platform, or one too loaded to build safely), type-check what you can in isolation, say exactly what was and was not compiled, and leave the full build as the first thing the user does. If a simulator or emulator is available, run the changed flows. Say plainly what you could not verify: haptics cannot be felt in a simulator, and frame drops rarely show on a development machine.

**6. Report** what changed, where the shared pieces live, and what the user should feel-test on a real phone.

## Motion

- **Animate the change, not the screen.** Motion answers three questions: where did this come from, where did it go, what just changed. If an animation answers none of them, leave it out.
- **Short.** Most interface motion sits between 150 and 350 ms. Under about 200 ms it reads as instant, which is what you want for taps and toggles. Longer is for large movements and for the one emphasis moment on a screen.
- **Never make the user wait for an animation.** No delay before navigating so that something can finish, no blocking input while it plays. Start the transition on the tap; let the data arrive into it. This is where the feeling of speed comes from: the app reacts at once even when the work takes longer.
- **Interruptible.** Springs for anything the user can reverse mid-way. A second tap must redirect the motion, not queue behind it.
- **One rhythm.** Every duration and curve comes from the shared file. A project with twenty hand-typed durations has no rhythm, and the scanner flags it.
- **Cheap to draw.** Animate opacity, scale and offset. Animating layout, blur or shadow radius on a long list costs frames.
- **Reduce Motion is a different design, not an off switch.** Replace movement and scaling with a short fade. Keep the state change visible.

## Haptics

- **A haptic marks an outcome.** Success, failure, a threshold crossed, a selection that snapped. It is not a click sound for every button.
- **Always with something visible, at the same instant.** A buzz with nothing on screen feels like a fault.
- **Named by meaning.** Call `Haptics.success()`, not "medium impact". The mapping to hardware lives in one file and can be tuned there.
- **Do not double the system.** Standard controls already tap back on iOS (switches, pickers, pull to refresh, context menus). Adding your own on top makes two.
- **Rare enough to mean something.** If more than a handful of places in a flow produce a haptic, cut the weakest. Errors especially: one per failure, never on each keystroke of validation.
- **Silent fallbacks are fine.** No haptic engine, haptics turned off, an old OS version: do nothing, and do not replace it with sound.

## Lottie

Lottie plays a designer-made vector animation from a small file. It is the right tool for a handful of moments and the wrong one for most.

**Reach for it when** the moment is rare and worth celebrating (a success screen, a completed goal), when a wait is long enough to need company (more than a second or two), or for an illustration on an empty state or onboarding page.

**Do not use it for** spinners, icons, button states or anything on screen all the time. The platform draws those better: SF Symbols effects on iOS, animated vectors and plain Compose animation on Android. A looping Lottie in a list is a battery cost with a face.

Before adding one, read `references/lottie.md`. It covers checking the file, the licence, where it goes in the project, Reduce Motion, and what to do when the user only has a link.

```bash
python3 <skill>/scripts/lottie_check.py path/to/animation.json
```

The checker reports size, duration and the features that fail on phones: embedded raster images, external image references, After Effects expressions, and heavy masks. A file marked FIX should not ship as it is.

## What to say honestly

- A simulator has no haptic engine. You can confirm the call is made, not that it feels right. Ask the user to try it on a phone, and say which flows.
- "Premium" is mostly restraint. If the scan shows an app that already animates and taps back sensibly, the right pass is small, or is about unifying timing. Say so; do not add motion to justify the visit.
- A free animation from a public library is recognisable. It is fine for a loading state; for a brand moment, a custom one is worth asking a designer for.
- You cannot judge smoothness from code. Flag the risky spots (animated lists, blur, many masks in a Lottie) and name them for device testing.
