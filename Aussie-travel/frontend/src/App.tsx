// src/App.tsx
import React from "react";
import AppRouter from "./router";
import NavBar from "./components/NavBar";

const App: React.FC = () => {
  return (
    <>
      <NavBar />
      <AppRouter />
    </>
  );
};

export default App;
