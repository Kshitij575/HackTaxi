import React from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import RiderPage from './pages/RiderPage';
import AdminPage from './pages/AdminPage';

const Layout = ({ children }) => {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin');

  return (
    <div className="min-h-screen flex flex-col">
      <header className="flex items-center justify-between px-6 py-3 bg-slate-950 border-b border-slate-800">
        <h1 className="font-bold text-xl text-amber-400">HackTaxi – Surge Demo</h1>
        <nav className="flex gap-3 text-sm">
          <Link
            to="/"
            className={`px-3 py-1 rounded-full ${
              !isAdmin ? 'bg-amber-500 text-black' : 'hover:bg-slate-800'
            }`}
          >
            Rider
          </Link>
          <Link
            to="/admin"
            className={`px-3 py-1 rounded-full ${
              isAdmin ? 'bg-amber-500 text-black' : 'hover:bg-slate-800'
            }`}
          >
            Admin
          </Link>
        </nav>
      </header>
      <main className="flex-1 p-4">{children}</main>
      <footer className="text-xs text-slate-500 text-center py-2 border-t border-slate-800">
        Local-only MERN demo · Backend: Express + Mongo · Optional in-browser mock backend
      </footer>
    </div>
  );
};

const App = () => {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<RiderPage />} />
        <Route path="/admin" element={<AdminPage />} />
      </Routes>
    </Layout>
  );
};

export default App;
