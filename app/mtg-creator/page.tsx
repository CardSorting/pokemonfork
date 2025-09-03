import { Metadata } from 'next';
import MTGCardEditor from '@mtgCardEditor/components/MTGCardEditor';

export const metadata: Metadata = {
  title: 'MTG Card Creator - Create Custom Magic: The Gathering Cards',
  description: 'Create custom Magic: The Gathering cards with our powerful MTG card editor. Design frames, add artwork, set mana costs, and more.',
  keywords: 'MTG, Magic The Gathering, card creator, custom cards, card maker, MTG editor',
};

export default function MTGCreatorPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <MTGCardEditor />
    </div>
  );
}