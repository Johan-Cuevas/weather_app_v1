import { useEffect } from 'react';
import { useRouter } from 'next/router';

export default function Home() {
  const router = useRouter();
  
  useEffect(() => {
    router.replace('/weather-search');
  }, [router]);
  
  return (
    <div style={{ padding: '40px', textAlign: 'center' }}>
      <p>Redirecting to Weather Search...</p>
    </div>
  );
}
