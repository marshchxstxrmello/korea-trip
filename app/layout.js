import '@fontsource/roboto/latin-400.css';
import '@fontsource/roboto/latin-500.css';
import '@fontsource/roboto/latin-700.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import './globals.css';

export const metadata = {
  title: 'Korea Trip Dashboard',
  description: 'Shared visit list and personal itineraries for our Seoul trip',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Korea Trip' },
};

// Colours the browser bar on phones to match the app.
export const viewport = {
  themeColor: '#202124',
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
