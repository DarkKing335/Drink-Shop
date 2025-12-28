/**
 * Simple logger utility for consistent console logging
 */
const createLogger = (module) => {
  const prefix = `[${module}]`;

  return {
    info: (...args) => console.log(prefix, ...args),
    warn: (...args) => console.warn(prefix, ...args),
    error: (...args) => console.error(prefix, ...args),
    debug: (...args) => {
      if (process.env.REACT_APP_ENV === 'development') {
        console.log(prefix, '[DEBUG]', ...args);
      }
    },
  };
};

export default createLogger;
