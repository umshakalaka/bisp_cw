# TCF Canada Quiz Application

A modern React application for TCF Canada practice tests, built with Next.js, Effector state management, Patronum utilities, and Ant Design.

## Features

- 🔐 **Authentication System**: Secure 6-digit code authentication
- 📝 **Two Test Types**:
  - Compréhension Orale (Oral Comprehension) - 40 tests
  - Compréhension Écrite (Written Comprehension) - 40 tests
- 🎧 **Audio Playback**: Auto-play functionality for audio questions
- 🖼️ **Image Support**: Full image support for visual questions
- 📊 **Progress Tracking**: Real-time progress and score calculation
- ⏱️ **Timer**: Built-in timer to track test duration
- 💾 **State Persistence**: Saves progress and preferences to localStorage
- 📱 **Responsive Design**: Works on desktop, tablet, and mobile

## Tech Stack

- **Framework**: Next.js 16.1 with TypeScript
- **State Management**: Effector + Patronum
- **UI Components**: Ant Design
- **Styling**: CSS Modules + Ant Design

## Getting Started

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build

```bash
npm run build
npm run start
```

## Project Structure

```
tcf-umar/
├── public/
│   ├── audio_files/       # MP3 audio files
│   ├── image_files/       # Test images
│   ├── quiz_data/         # Oral test data
│   └── quiz_data_ecrite/  # Written test data
├── src/
│   ├── models/            # Effector stores
│   ├── pages/             # React pages
│   ├── types/             # TypeScript types
│   ├── lib/               # Utilities
│   └── styles/            # CSS styles
```

## State Management

This app uses **Effector** for predictable, type-safe state management:

- `models/auth.ts` - Authentication
- `models/quiz.ts` - Quiz logic
- `models/router.ts` - Routing

## Available Scripts

- `npm run dev` - Development server
- `npm run build` - Production build
- `npm run start` - Production server
- `npm run lint` - Run linter

## License

Educational purposes only.
