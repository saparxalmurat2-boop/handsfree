# Handsfree

An Android app that carries out spoken tasks by operating the phone's screen.

Say **"hey phone, set a five minute timer"**. It opens the app, taps and types until the task is done, then tells you the result. Say **"stop"** at any time.

## Install

You need Android 11 or newer and a Claude API key from https://platform.claude.com (usage is billed to that key).

1. Open this folder in Android Studio and press Run with the phone connected, or run `gradle assembleDebug` and install `app/build/outputs/apk/debug/app-debug.apk`.
2. In the app, paste the API key and press **Save**.
3. Press **Allow microphone**.
4. Press **Allow screen control** and turn on Handsfree. If Android greys it out, open the phone's Settings > Apps > Handsfree > ⋮ > **Allow restricted settings**, then try again.
5. Press **Start listening**.

This setup is the only part that needs touching, except that Android requires you to open the app and press **Start listening** again after a restart.

## How it works

| File | Job |
|---|---|
| `VoiceService` | Wake phrase, speech in and out, starting and stopping tasks |
| `core/Agent` | The loop: ask Claude for one action, perform it, send back the new screen |
| `ControlService` | Accessibility service that reads the screen, taps, types, scrolls, takes screenshots |
| `core/Risk` | Decides which taps need a spoken yes |

Claude gets a text list of what is on screen after each action, and a screenshot when it asks for one or the list is nearly empty. The model and effort are constants in `core/Agent.kt`.

## Safety

- Sending, paying, deleting, calling, installing and similar taps need a spoken "yes". Silence or anything unclear counts as no. Button labels are checked in code as well as by the model, but that word list is English only.
- It refuses to type into password fields.
- While a task runs, screen contents go to Claude. Don't run tasks with things on screen you wouldn't share.
- Anyone within earshot can give commands; it does not recognise voices.

## Limits

- It can't get past a secure lock screen.
- Apps that block screenshots (many banking apps) may be unusable.
- Many phones beep each time speech recognition restarts, and constant listening uses battery and can interrupt music.

## Tests

`gradle testDebugUnitTest`
