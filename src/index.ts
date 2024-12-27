const DEBUG = process.env.NODE_ENV === 'development';
export const debug = (...args: any[]) => {
  if (DEBUG) {
    console.log('[notion-blogs]:', ...args);
  }
};

export * from './utils';
export * from './components';
export * from './services';
export * from './types';
