# AetherCraft Launcher

AetherCraft Launcher is a personal desktop application designed to provide a streamlined and secure way to access Minecraft Java Edition using Microsoft authentication.

## 🚀 Features

- Microsoft OAuth 2.0 login (secure, official flow)
- Xbox Live → XSTS → Minecraft authentication chain
- Automatic modpack, resource pack, and update delivery
- Whitelist-based access control (by Minecraft username)
- One-click play (no need to manually add servers)
- Backend-driven configuration and updates

## 🧠 How it works

1. User logs in using their Microsoft account
2. The launcher performs the official authentication flow:
   - Microsoft OAuth
   - Xbox Live authentication
   - XSTS token
   - Minecraft services login
3. The system verifies if the user is whitelisted
4. If authorized, the launcher syncs all required files (mods, configs, assets)
5. The game launches automatically and connects to the server

## 🔐 Security & Compliance

- Uses only official Microsoft and Minecraft authentication services
- Does NOT store user credentials
- Requires users to own a legitimate copy of Minecraft
- Does NOT distribute the base game or paid content
- Fully aligned with Minecraft EULA and Usage Guidelines

## 🧩 Project Scope

This is a **personal and educational project** focused on:
- Authentication systems (OAuth, Xbox Live, XSTS)
- Backend architecture
- Secure content delivery

It is not intended for commercial use.

## 📦 Tech Stack

- Backend: Node.js / TypeScript
- Auth: Microsoft OAuth + Xbox Live APIs
- Storage: (your choice, e.g. Redis, S3, etc.)
- Launcher: (Java / Electron / other)

## ⚙️ Setup (Development)

```bash
npm install
npm run dev