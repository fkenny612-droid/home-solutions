/** @type {import('next').NextConfig} */

// Latest Android test build (EAS "preview" APK). Point this at the newest
// build page each time a new APK is built, then redeploy.
const ANDROID_BUILD_URL =
  'https://expo.dev/accounts/fkenny612/projects/home-solutions/builds/8c4aa686-a35f-4654-8e6a-15e88fb1edec';

const nextConfig = {
  async redirects() {
    return [
      // easy-fix.co.za/android -> Android download page.
      // Temporary (307) so browsers don't cache it and it can move to newer builds.
      { source: '/android', destination: ANDROID_BUILD_URL, permanent: false },
    ];
  },
};

export default nextConfig;
