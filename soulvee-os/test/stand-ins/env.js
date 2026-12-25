// The pretend setup shared by the tests and by npm run demo: which stand-ins to start, and the settings
// that point a Soulvee OS server at them instead of the real services. Every key here is made up.
const path = require('node:path');

const DIR = __dirname;
const SAMPLE = path.join(DIR, 'sample.jpg');
// The stand-ins' ports. social.js and media.js have theirs built in, so change them there too.
const PORTS = { claude: 8799, buffer: 8797, hook: 8796, media: 8794, platforms: 8792 };
const local = port => `http://127.0.0.1:${port}`;
const M = local(PORTS.platforms);

// Each stand-in: its file, what it's given, and the ports it answers on. With demo set, the pretend
// Claude answers with demo replies instead of test replies.
const standIns = ({ demo } = {}) => [
  [path.join(DIR, 'claude.js'), [String(PORTS.claude), ...(demo ? ['--demo'] : [])], [PORTS.claude]],
  [path.join(DIR, 'social.js'), [], [PORTS.buffer, PORTS.hook]],
  [path.join(DIR, 'media.js'), [SAMPLE], [PORTS.media]],
  [path.join(DIR, 'platforms.js'), [String(PORTS.platforms), SAMPLE], [PORTS.platforms]],
];

// What a server needs to use the stand-ins: made-up keys, and every service address pointed at one.
const SERVER_ENV = {
  ANTHROPIC_BASE_URL: local(PORTS.claude), ANTHROPIC_API_KEY: 'sk-ant-test-key',
  BUFFER_API_KEY: 'buf_test_key', BUFFER_API_URL: local(PORTS.buffer) + '/',
  SOCIAL_WEBHOOK_URL: local(PORTS.hook) + '/hook', SOCIAL_WEBHOOK_SECRET: 's3cret',
  OPENAI_API_KEY: 'sk-openai-test', SOULVEE_IMAGE_API_URL: local(PORTS.media) + '/v1',
  CLOUDINARY_URL: 'cloudinary://cloudkey:cloudsecret@democloud', CLOUDINARY_API_URL: local(PORTS.media),
  TELEGRAM_API_URL: `${M}/telegram`,
  META_GRAPH_URL: `${M}/graph`, META_DIALOG_URL: `${M}/facebook`, META_APP_ID: 'metaapp', META_APP_SECRET: 'metasecret',
  THREADS_API_URL: `${M}/threads`, THREADS_AUTH_URL: `${M}/threads/oauth/authorize`, THREADS_APP_ID: 'thapp', THREADS_APP_SECRET: 'thsecret',
  X_API_URL: `${M}/x`, X_AUTH_URL: `${M}/x/i/oauth2/authorize`, X_CLIENT_ID: 'xclient', X_CLIENT_SECRET: 'xsecret',
  LINKEDIN_API_URL: `${M}/linkedin`, LINKEDIN_AUTH_URL: `${M}/linkedin/oauth/v2`, LINKEDIN_CLIENT_ID: 'liclient', LINKEDIN_CLIENT_SECRET: 'lisecret',
  LINKEDIN_SCOPES: 'openid,profile,w_member_social,w_organization_social,rw_organization_admin',
  GOOGLE_API_URL: `${M}/google`, GOOGLE_AUTH_URL: `${M}/google/auth`, GOOGLE_TOKEN_URL: `${M}/google/token`, GOOGLE_CLIENT_ID: 'gclient', GOOGLE_CLIENT_SECRET: 'gsecret',
  REDDIT_API_URL: `${M}/reddit`, REDDIT_AUTH_URL: `${M}/reddit-auth`,
  // The server never reads .env, so your real keys can't reach the stand-ins' servers.
  SOULVEE_ENV_FILE: 'none',
};

// Only what programs need to start is passed on, so keys set in your terminal never reach them either.
const KEEP = new Set(['PATH', 'HOME', 'USERPROFILE', 'SYSTEMROOT', 'WINDIR', 'COMSPEC', 'TEMP', 'TMP', 'TMPDIR', 'APPDATA', 'LOCALAPPDATA', 'XDG_CACHE_HOME', 'PLAYWRIGHT_BROWSERS_PATH', 'NODE_PATH', 'LANG', 'TZ']);
const cleanEnv = () => Object.fromEntries(Object.entries(process.env).filter(([k]) => KEEP.has(k.toUpperCase())));

module.exports = { PORTS, SAMPLE, SERVER_ENV, standIns, cleanEnv, local };
