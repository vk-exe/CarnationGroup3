// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
    apiKey: "AIzaSyDWabbsb4gFaVdfLwcfSdHhCfPSQtz4h9M",
    authDomain: "dough-re-mi-bakery-52479.firebaseapp.com",
    projectId: "dough-re-mi-bakery-52479",
    storageBucket: "dough-re-mi-bakery-52479.firebasestorage.app",
    messagingSenderId: "597423016144",
    appId: "1:597423016144:web:03d92ae6d9893b3a6d36d5",
    measurementId: "G-BPV8K7MV04"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);