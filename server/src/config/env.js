import 'dotenv/config';

// Reads the settings from .env once, so the rest of the code never touches process.env directly.
const required = ['MONGODB_URI', 'JWT_SECRET'];
for (const name of required) {
    if (!process.env[name]) {
        console.error(`Missing ${name}. Copy server/.env.example to server/.env and fill it in.`);
        process.exit(1);
    }
}

export const env = {
    port: Number(process.env.PORT) || 5001,
    mongoUri: process.env.MONGODB_URI,
    jwtSecret: process.env.JWT_SECRET,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
    clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    isProduction: process.env.NODE_ENV === 'production',
};
