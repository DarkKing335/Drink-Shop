const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const FacebookStrategy = require("passport-facebook").Strategy;
const User = require("../models/User");
const createLogger = require("../utils/logger");
const logger = createLogger("Passport");

// Serialize user for session
passport.serializeUser((user, done) => {
  done(null, user.id);
});

// Deserialize user from session
passport.deserializeUser(async (id, done) => {
  try {
    const user = await User.findById(id);
    done(null, user);
  } catch (error) {
    done(error, null);
  }
});

// Google OAuth Strategy
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: `${
          process.env.BACKEND_URL || "http://localhost:5002"
        }/api/auth/google/callback`,
        scope: ["profile", "email"],
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          // Check if user already exists
          let user = await User.findOne({ googleId: profile.id });

          if (user) {
            // User exists, return user
            return done(null, user);
          }

          // Check if user exists with same email
          user = await User.findOne({
            email: profile.emails[0].value.toLowerCase(),
          });

          if (user) {
            // Link Google account to existing user
            user.googleId = profile.id;
            user.provider = "google";
            if (!user.avatar && profile.photos && profile.photos.length > 0) {
              user.avatar = profile.photos[0].value;
            }
            await user.save({ validateBeforeSave: false });
            return done(null, user);
          }

          // Create new user
          user = await User.create({
            name: profile.displayName,
            email: profile.emails[0].value.toLowerCase(),
            googleId: profile.id,
            provider: "google",
            avatar:
              profile.photos && profile.photos.length > 0
                ? profile.photos[0].value
                : null,
            status: "active",
          });

          done(null, user);
        } catch (error) {
          logger.error("Google OAuth error:", error);
          done(error, null);
        }
      }
    )
  );
}

// Facebook OAuth Strategy
if (process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET) {
  passport.use(
    new FacebookStrategy(
      {
        clientID: process.env.FACEBOOK_APP_ID,
        clientSecret: process.env.FACEBOOK_APP_SECRET,
        callbackURL: `${
          process.env.BACKEND_URL || "http://localhost:5002"
        }/api/auth/facebook/callback`,
        profileFields: ["id", "displayName", "email", "photos"],
      },
      async (accessToken, refreshToken, profile, done) => {
        try {
          // Check if user already exists
          let user = await User.findOne({ facebookId: profile.id });

          if (user) {
            // User exists, return user
            return done(null, user);
          }

          // Check if user exists with same email
          if (profile.emails && profile.emails.length > 0) {
            user = await User.findOne({
              email: profile.emails[0].value.toLowerCase(),
            });

            if (user) {
              // Link Facebook account to existing user
              user.facebookId = profile.id;
              user.provider = "facebook";
              if (!user.avatar && profile.photos && profile.photos.length > 0) {
                user.avatar = profile.photos[0].value;
              }
              await user.save({ validateBeforeSave: false });
              return done(null, user);
            }
          }

          // Create new user
          user = await User.create({
            name: profile.displayName,
            email:
              profile.emails && profile.emails.length > 0
                ? profile.emails[0].value.toLowerCase()
                : `${profile.id}@facebook.com`, // Fallback if no email
            facebookId: profile.id,
            provider: "facebook",
            avatar:
              profile.photos && profile.photos.length > 0
                ? profile.photos[0].value
                : null,
            status: "active",
          });

          done(null, user);
        } catch (error) {
          logger.error("Facebook OAuth error:", error);
          done(error, null);
        }
      }
    )
  );
}

module.exports = passport;
