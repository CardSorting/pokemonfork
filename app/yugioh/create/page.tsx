import { Metadata } from 'next';
import { YugiohEditorNew } from '../../../src/features/yugiohEditor';

export const metadata: Metadata = {
  title: 'YuGiOh Card Creator',
  description: 'Create custom YuGiOh cards with our card maker tool',
};

export default function YugiohCreatePage() {
  return <YugiohEditorNew />;
}