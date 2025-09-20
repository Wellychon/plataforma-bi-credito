import passport from 'passport';
import { Strategy as JwtStrategy, ExtractJwt } from 'passport-jwt';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { getDatabase } from './database';

export function setupPassport() {
  const db = getDatabase();

  // JWT Strategy
  passport.use(new JwtStrategy({
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: process.env.JWT_SECRET || 'your-secret-key',
    algorithms: ['HS256']
  }, async (payload, done) => {
    try {
      const user = await db('usuarios')
        .where({ id: payload.sub, ativo: true })
        .first();

      if (user) {
        return done(null, user);
      } else {
        return done(null, false);
      }
    } catch (error) {
      return done(error, false);
    }
  }));

  // Google OAuth Strategy
  if (process.env.OAUTH_GOOGLE_CLIENT_ID && process.env.OAUTH_GOOGLE_CLIENT_SECRET) {
    passport.use(new GoogleStrategy({
      clientID: process.env.OAUTH_GOOGLE_CLIENT_ID,
      clientSecret: process.env.OAUTH_GOOGLE_CLIENT_SECRET,
      callbackURL: '/api/auth/google/callback'
    }, async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value;
        if (!email) {
          return done(new Error('No email found in Google profile'), null);
        }

        // Check if user exists
        let user = await db('usuarios')
          .where({ email })
          .first();

        if (!user) {
          // Create new user if doesn't exist
          const [newUser] = await db('usuarios')
            .insert({
              nome: profile.displayName || '',
              email: email,
              perfil: 'cliente',
              ativo: true
            })
            .returning('*');
          
          user = newUser;
        }

        return done(null, user);
      } catch (error) {
        return done(error, null);
      }
    }));
  }
}