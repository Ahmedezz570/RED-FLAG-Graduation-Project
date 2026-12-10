# 🚩 RED FLAG – Graduation Project


## Project Supervisor 
- Dr. Hend Dawood

## Team Members 
1. Ahmed Ezzeldin
2. Ahmed mousaad
3. Andrew Ashraf
4. FatmaEl-zaha ali 
5. Aya Eid 


## Academic Information

- University: Cairo University
- Faculty: Faculty of Science
- Department: Computer Science
- Academic Year: 2026 / 2027 - Firse term 
- Project Type: Graduation Project



##  Project Development Plan

The project development journey is organized into weekly sprints, with each sprint covering specific development goals, tasks, and deliverables.

If you want to explore the complete project roadmap and development plan week by week, you can find all sprint documents in the following directory:

 *[View Project Sprints](Sprints/)*

Each sprint includes its duration, objectives, and detailed tasks.

## Check the local web setup

From the repo root, run `.\scripts\check-local-setup.cmd` on Windows or `node scripts/check-local-setup.cjs` on macOS or Linux. The checker reports missing dependencies, model files, Express settings, and local services. The Expo web preview uses Vercel for login and profiles and local Express for scans and history.

## Test mobile scanning locally

Run the model service on port `8000` using the [model setup instructions](Model/Readme). Run the Express backend with `PORT=7000`, a development `MONGO_URI`, a `JWT_SECRET`, `AI_MODEL_URL=http://127.0.0.1:8000`, and an `AI_API_KEY` that matches the model service's `REDFLAG_API_KEY`.

Set `EXPO_PUBLIC_API_URL` in `Mobile-app/.env.local` to the Express URL including `/api`. Use `http://10.0.2.2:7000/api` on the Android emulator or your computer's LAN address on a physical device. Use an Android development build for notification access. After signing in, turn on notification scanning from Home to allow sending notification text to the backend.
