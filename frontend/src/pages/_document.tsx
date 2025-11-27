import { Html, Head, Main, NextScript } from 'next/document';

export default function Document() {
  return (
    <Html lang="en">
      <Head>
        <meta charSet="utf-8" />
        <meta name="description" content="Weather Search - Look up current weather by city" />
      </Head>
      <body>
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
