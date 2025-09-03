import { ReactNode } from 'react';

interface MTGCreatorLayoutProps {
  children: ReactNode;
}

export default function MTGCreatorLayout({ children }: MTGCreatorLayoutProps) {
  return (
    <div className="mtg-creator-layout">
      <header className="bg-purple-900 text-white px-4 py-3 shadow-lg">
        <div className="container mx-auto">
          <h1 className="text-xl font-bold">MTG Card Creator</h1>
          <p className="text-sm text-purple-200">Create custom Magic: The Gathering cards</p>
        </div>
      </header>
      <main className="flex-1">
        {children}
      </main>
    </div>
  );
}