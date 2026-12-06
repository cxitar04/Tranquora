# Tranquora Coach: voice setup

Tranquora Coach is the glowing orb in the corner of the app. Tap it, ask "What should I post today?", and it answers out loud in a few calm sentences. It reads your plan and calendar. It never changes anything.

Voice needs a small online server, so this version runs on a normal website host instead of inside Claude. These steps use GitHub and Vercel. You don't need to write any code.

## What it costs

OpenAI charges $0.05 per minute of voice, billed per second. A 5-minute chat is about 25 cents. Starting a session also counts 15 seconds up front. Each chat stops by itself after 5 minutes. Vercel's free plan is enough for personal use.

## Step 1: Get an OpenAI key

1. Sign in at platform.openai.com and add billing credit. GPT-Live isn't available on the Free usage tier.
2. Open Settings, then Limits, and set a monthly budget. This is your safety net.
3. Open API keys, choose Create new secret key, and name it "Tranquora Coach".
4. Copy the key somewhere private. Never paste it into a chat, an email, or a GitHub file.

## Step 2: Add the new files to GitHub

1. Unzip `tranquora-coach-update.zip`. You'll see two folders, `api` and `src`, plus this guide.
2. Open your Tranquora repository on GitHub. Choose Add file, then Upload files.
3. Drag the `api` folder, the `src` folder and this guide into the page.
4. Choose Commit changes.

GitHub will list what changed. Only one existing file is replaced: `src/App.tsx`. It gains two lines to show the orb. Everything else is new.

## Step 3: Put it online with Vercel

1. Sign in at vercel.com with your GitHub account.
2. Choose Add New, then Project, and pick your Tranquora repository. Vercel detects the settings by itself.
3. Open Environment Variables and add these two:
   - `OPENAI_API_KEY`: the key from Step 1.
   - `TRANQUORA_ACCESS_CODE`: a code you invent, like a password. It stops strangers from using your OpenAI credit.
4. Choose Deploy and wait about a minute.

## Step 4: Try it

1. Open your new site on a phone or computer.
2. Tap the orb. The first time, type your access code. It stays on that device.
3. Allow the microphone when your browser asks.
4. Say: "What should I post today?"

Tap the orb again to stop. The orb breathes slowly when idle, ripples softly while it listens, and glows warmer while it speaks.

## If something goes wrong

| What you see | What it means |
| --- | --- |
| "Voice isn't set up on this site yet" | One of the two settings in Step 3 is missing. Add it in Vercel, then Deployments, then Redeploy. |
| "That access code didn't match" | Retype it. It must match `TRANQUORA_ACCESS_CODE` exactly. |
| "OpenAI did not accept the API key, or the key does not have GPT-Live access" | Check that the key was copied fully and that your account has credit. |
| "OpenAI could not start the voice session" | A short note follows it. Send me that note and I'll sort it out. |
| "I need your microphone" | Allow the microphone for this site in your browser settings. |

Two settings you probably won't need. Add them in Vercel only if the note above points to them:

- `OPENAI_LIVE_MODEL`: the voice model name. It defaults to `gpt-live-1`.
- `TRANQUORA_BACKEND_MODEL`: only if OpenAI says a backend model is required.

## Good to know

- On this host, the Claude-powered extras (saving plans between visits, AI-written ideas) don't run. The app falls back to its built-in text, as it does anywhere outside Claude.
- While you talk, a summary of your plan and calendar goes to OpenAI. The microphone is only on while the orb is active.
- The coach gives no health advice. If asked, it points you to a doctor.
- To undo everything, redeploy an earlier version in Vercel, or delete the new files in GitHub.
