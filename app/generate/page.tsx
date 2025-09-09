import { Metadata } from 'next';
import GenerateImagePage from './GenerateImagePage';

export const metadata: Metadata = {
  title: 'AI Image Generator | PlayMore TCG',
  description:
    "Generate custom images using Google's Gemini 2.0 Flash AI. Create stunning artwork for your cards and projects.",
  keywords: [
    'AI image generation',
    'Gemini',
    'custom artwork',
    'image creator',
  ],
};

export default function Page() {
  return <GenerateImagePage />;
}