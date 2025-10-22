🎵 MelodyHub

A high-fidelity, full-stack music streaming web application built with React, Firebase, and the YouTube API.

This project is a feature-rich "Spotify clone" designed to provide a seamless and modern music listening experience. It integrates with the YouTube Data API for a virtually unlimited music library and uses Firebase for secure user authentication and persistent, real-time database features like "Liked Songs" and custom playlists.

(You can replace this with a link to your own screenshot, like the one you sent me!)

✨ Key Features

Full User Authentication: Secure sign-up, login, and persistent sessions powered by Firebase Authentication.

Dynamic Music Sourcing: All music, playlists, and artist data are fetched in real-time from the YouTube Data API v3.

Live Search: A debounced search bar that provides instant results for songs and artists as you type.

Advanced Music Player:

Full playback controls (play, pause, next, previous).

Seekable progress bar and volume control.

Shuffle mode for your current queue.

Repeat modes (repeat all and repeat one song).

Real-time Play Queue:

An interactive queue that shows your "Now Playing," "Next Up," and "Recently Played" history.

Clicking a song in any list (search, playlist, etc.) automatically makes that list your active queue.

Personal Library (Firestore):

Liked Songs: Save your favorite songs to your profile with a single click.

Playlist Management: Create custom playlists, add any song via a context menu, and view your playlists.

Rich Content Discovery:

Home Page: A dynamic dashboard with a personalized greeting and curated playlists (Featured, Top Telugu, Hindi, and Punjabi hits).

Artist Pages: Clickable artist names that lead to a dedicated page with their top tracks.

Immersive Lyrics:

A full-screen, real-time lyrics view for the currently playing song (via Lyrics.ovh API).

User Customization:

Profile Page: View your user details and listening stats.

Settings Page: A switchable Dark/Light theme with your preference saved locally.

Social Sharing: A "Share" button on every song to copy a link to your clipboard.

🚀 Technology Stack

Frontend: React (Vite), Tailwind CSS, Lucide-React

Backend (BaaS): Firebase Authentication, Cloud Firestore

APIs: YouTube Data API v3, Lyrics.ovh

Build Tool: Vite

🛠️ Getting Started: Local Setup

Follow these instructions to get a copy of the project running on your local machine for development and testing.

1. Prerequisites

You must have Node.js (which includes npm) installed on your computer.

2. Installation & Setup

Clone the repository (or download the files):

git clone [https://your-repo-link.git](https://your-repo-link.git)
cd melody-hub


Install NPM packages:

npm install


Set up your Firebase Project:

Go to the Firebase Console and create a new project.

Inside your project, go to Authentication > "Sign-in method" and enable the "Email/Password" provider.

Go to Firestore Database > "Create database". Start in Test Mode and select a server location.

Go to your Project Settings > "General" and find your web app's firebaseConfig object.

Set up your Google Cloud Project:

Go to the Google Cloud Console.

Select the same project you created in Firebase.

Go to APIs & Services > Library.

Search for and enable the "YouTube Data API v3".

Note: Google may require you to link a billing account to use this API. They provide a large free quota, and you will not be charged for this project's usage.

Go to APIs & Services > Credentials and create a new API Key.

Create your Environment File:

In the root of your melody-hub folder, create a new file named .env.local.

Copy and paste your Firebase project keys into this file in the following format:

VITE_FIREBASE_API_KEY=YOUR_API_KEY
VITE_FIREBASE_AUTH_DOMAIN=YOUR_AUTH_DOMAIN
VITE_FIREBASE_PROJECT_ID=YOUR_PROJECT_ID
VITE_FIREBASE_STORAGE_BUCKET=YOUR_STORAGE_BUCKET
VITE_FIREBASE_MESSAGING_SENDER_ID=YOUR_SENDER_ID
VITE_FIREBASE_APP_ID=YOUR_APP_ID


Add Your YouTube API Key:

Open the main application file: src/App.jsx.

Find the placeholder variable const YOUTUBE_API_KEY = "YOUR_API_KEY_HERE";.

Replace "YOUR_API_KEY_HERE" with the YouTube API key you created in Step 4.

Update Firestore Security Rules:

In your Firebase Console, go to Firestore Database > Rules.

Delete the existing rules and paste in the following:

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can only manage their own 'likedSongs'
    match /users/{userId}/likedSongs/{songId} {
      allow read, write, delete: if request.auth != null && request.auth.uid == userId;
    }

    // Playlist documents
    match /playlists/{playlistId} {
      allow read: if request.auth != null;
      allow create, update, delete: if request.auth != null && request.resource.data.ownerId == request.auth.uid;
    }

    // Songs within a playlist
    match /playlists/{playlistId}/songs/{songId} {
        allow read: if request.auth != null;
        allow write, delete: if request.auth != null && get(/databases/$(database)/documents/playlists/$(playlistId)).data.ownerId == request.auth.uid;
    }
  }
}


Click "Publish".

Run the app:

npm run dev
