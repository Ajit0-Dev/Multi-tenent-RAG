// src/App.jsx
import React from "react";
import { AuthProvider } from "./context/AuthContext";
import Routes from "./Routes";
import { ThemeProvider } from "./context/ThemeContext";

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <Routes />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;