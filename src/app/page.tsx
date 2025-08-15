
'use client';
import { useEffect, useState } from 'react';

export default function Home() {
  const [user, setUser] = useState<{ username?: string; uid?: string } | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const loggedIn = localStorage.getItem('loggedIn');
      if (loggedIn === 'true') {
        setUser({
          username: localStorage.getItem('username') || undefined,
          uid: localStorage.getItem('uid') || undefined,
        });
      }
    }
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4">
      <h1 className="text-4xl font-bold mb-8">Welcome to Creator App</h1>
      {user ? (
        <div className="mb-8 text-center">
          <div className="text-lg font-medium">Logged in as: <span className="font-bold">{user.username}</span></div>
          {user.uid && <div className="text-sm text-gray-600">UID: {user.uid}</div>}
        </div>
      ) : (
        <div className="flex gap-6">
          <a href="/signin" className="bg-blue-600 text-white px-6 py-3 rounded shadow hover:bg-blue-700 transition">Sign In</a>
          <a href="/signup" className="bg-green-600 text-white px-6 py-3 rounded shadow hover:bg-green-700 transition">Sign Up</a>
        </div>
      )}
    </main>
  );
}
           
