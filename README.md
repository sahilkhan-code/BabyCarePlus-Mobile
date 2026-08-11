# BabyCarePlus

BabyCarePlus is a React Native mobile application designed to help parents track and manage essential baby care activities from a single app.

## Tech Stack

* React Native
* JavaScript / TypeScript
* Redux
* React Navigation
* PostgreSQL
* Node.js / Express.js
* REST APIs
* AsyncStorage
* Notifee
* React Native Calendars
* React Native Gifted Charts
* Google Sign-In
* React Native Image Crop Picker

## Features

* 🔐 User authentication
* 👶 Baby profile management
* 📈 Growth tracking
* 🍼 Feeding tracking
* 😴 Sleep tracking
* 💉 Vaccine tracking
* ⏰ Reminders & notifications
* 📝 Notes
* 📊 Growth charts
* 🔒 PIN & biometric app lock
* 🔑 Password reset
* 📅 Date-based history
* 👤 Profile management
* 🔔 Local notifications

## Screens

```text
Authentication
├── Login
├── Register
└── Reset Password

Main
├── Dashboard
├── Growth
├── Vaccines
└── Profile

Drawer
├── Home
├── Notes
└── Reminders

Tracking
├── Growth
├── Feeding History
└── Sleep History

Security
├── Set PIN
├── PIN Unlock
└── Biometric Lock
```

## Project Structure

```text
src/
├── components/
├── screens/
├── navigation/
├── redux/
├── services/
├── hooks/
├── utils/
├── constants/
└── assets/

android/
ios/

App.js
package.json
```

## Getting Started

### Prerequisites

* Node.js
* npm
* React Native development environment
* Android Studio / Xcode
* JDK

### Installation

```bash
git clone <repository-url>
cd babycareplus
npm install
```

### Android

```bash
npx react-native run-android
```

### iOS

```bash
cd ios
pod install
cd ..
npx react-native run-ios
```

## Environment Configuration

Configure the backend API URL according to your environment.

```env
BASE_URL=<backend-api-url>
```

For local development, make sure the mobile device/emulator can access the backend server.

## Backend

The mobile application communicates with the BabyCarePlus REST API.

```text
React Native App
       │
       ▼
REST API
       │
       ▼
Node.js + Express
       │
       ▼
PostgreSQL
```

## Core Modules

### Growth Tracking

Track and visualize:

* Weight
* Height
* Head circumference
* Arm circumference
* Historical measurements
* Growth charts

### Vaccines

* Vaccine schedule
* Vaccination records
* Upcoming vaccines

### Reminders

* Create reminders
* Schedule notifications
* Manage upcoming reminders

### Security

* JWT authentication
* Secure PIN lock
* Biometric authentication
* Protected application screens

## Scripts

```bash
npm start
npm run android
npm run ios
```

## Build

### Android Debug

```bash
npx react-native run-android
```

### Android Release

```bash
cd android
./gradlew assembleRelease
```

## Related Repository

**Backend:** BabyCarePlus Backend
