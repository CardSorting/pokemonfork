const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://playmoretcg.com';

export default function Head({ params }: { params: { id: string } }) {
  const url = `${SITE_URL}/embed/card/${params.id}`;
  return (
    <>
      <meta name="robots" content="noindex, nofollow" />
      <meta httpEquiv="X-Frame-Options" content="ALLOWALL" />
      <meta httpEquiv="Content-Security-Policy" content="frame-ancestors *" />
      <link rel="canonical" href={url} />
    </>
  );
}


